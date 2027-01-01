import http from 'node:http';
import { createServer as createVite } from 'vite';
import app from './app.js';
import { startPings } from './pings.js';

let vite;
app.use(async (req, res, next) => (await vite).middlewares(req, res, next));

const server = http.createServer(app);
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error('Port 4000 is already in use. Is the app running in another terminal? Look at http://localhost:4000');
  process.exit(1);
});

// 127.0.0.1 means that only this computer can open the app.
// Vite starts after the port is ours, so a second start can't disturb the first one.
server.listen(4000, '127.0.0.1', async () => {
  vite = createVite({ server: { middlewareMode: true, ws: { server } }, appType: 'spa' });
  await vite;
  console.log('Medicine Ping: http://localhost:4000');
  startPings();
});
