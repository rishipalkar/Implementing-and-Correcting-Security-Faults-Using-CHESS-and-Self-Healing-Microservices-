// server.js
import express from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
// import { SECRET_KEY } from './config.js';
import { auth } from './Middleware/middleware.js';

const app = express();
app.use(express.json());
const SECRET_KEY="stc_secret_key";
// const SECRET_KEY = process.env.SECRET_KEY; will be used later when pushing to github
// Rate limiter: 50 requests per minute per IP
// detailed response logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const latency = Date.now() - start;
    console.log(`${new Date().toISOString()} ${req.method} ${req.path} ${res.statusCode} ${latency}ms ${req.ip}`);
  });
  next();
});

// custom rate-limit handler
const limiter = rateLimit({
  windowMs: 60*1000,
  max: 5000,
  handler: (req, res) => {
    console.log("Rate limit hit for", req.ip, req.headers['authorization'] ? 'has-auth' : 'no-auth');
    return res.status(429).json({ error: 'Too many requests' });
  }
});
app.use(limiter);

// Public endpoint
app.get('/hello', (req, res) => {
  res.send('Hello from the self healing service');
});

// Login route - returns short-lived access token and a refresh token
app.post('/login', (req, res) => {
  const user = { username: req.body.username || 'demoUser' };
  // short-lived access token (1 minute) for demo
  const accessToken = jwt.sign(user, SECRET_KEY, { expiresIn: '1m' });
  // refresh token longer lived (for demo purposes 10 minutes)
  const refreshToken = jwt.sign(user, SECRET_KEY + '_refresh', { expiresIn: '10m' });
  res.json({ accessToken, refreshToken });
});

// Refresh endpoint - accepts refresh token and returns new access token
app.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ error: 'Missing refreshToken' });

  // verify against the refresh secret (here we used SECRET_KEY + '_refresh')
  jwt.verify(refreshToken, SECRET_KEY + '_refresh', (err, decoded) => {
    if (err) return res.status(403).json({ error: 'InvalidRefresh' });
    const newAccess = jwt.sign({ username: decoded.username }, SECRET_KEY, { expiresIn: '1m' });
    res.json({ accessToken: newAccess });
  });
});

// Protected route (uses middleware)
app.get('/protected', auth, (req, res) => {
  res.json({ message: 'Access granted ✅', user: req.user });
});

const PORT = 8080;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
