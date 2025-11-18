import http from 'k6/http';
import { sleep } from 'k6';

export let options = {
  vus: 575,     // virtual users
  duration: '30s'
};

export default function () {
  http.get('http://localhost:8888/hello'); // use your forwarded URL
  sleep(0.01);
}
