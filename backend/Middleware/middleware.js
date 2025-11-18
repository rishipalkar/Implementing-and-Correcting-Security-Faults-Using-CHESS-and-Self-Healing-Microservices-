// middleware.js
import jwt from 'jsonwebtoken';
// import { SECRET_KEY } from './config.js';
const SECRET_KEY="stc_secret_key";

/**
 * auth middleware
 * - If no Authorization header -> 401
 * - If token expired or invalid -> 403 with specific message
 * - On success: attaches decoded payload to req.user and calls next()
 */
export function auth(req, res, next) {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  if (!authHeader) {
    return res.status(401).json({ error: 'Missing token' });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Malformed authorization header' });
  }

  const token = parts[1];

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) {
      // TokenExpiredError has name === 'TokenExpiredError'
      if (err.name === 'TokenExpiredError') {
        return res.status(403).json({ error: 'TokenExpired' });
      }
      return res.status(403).json({ error: 'InvalidToken' });
    }
    req.user = decoded;
    next();
  });
}
