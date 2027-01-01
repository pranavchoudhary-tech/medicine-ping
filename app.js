import express from 'express';
import { refuse } from './errors.js';
import check from './routes/check.js';
import home from './routes/home.js';
import lists from './routes/lists.js';
import medicines from './routes/medicines.js';
import pings from './routes/pings.js';

const app = express();
app.disable('x-powered-by');

app.use('/api', (req, res, next) => {
  // The answers can hold health details, so nobody on the way may keep a copy.
  res.set('cache-control', 'no-store');
  // Another website must not act for a home that is signed in here.
  const from = req.get('sec-fetch-site');
  if (req.method !== 'GET' && from && from !== 'same-origin') refuse(403, 'Another website may not do this.');
  next();
});

app.use('/api/lists', lists);
app.use('/api/check', check);
app.use('/api/home', home);
app.use('/api/medicines', medicines);
app.use('/api/pings', pings);
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found.' }));

app.use('/api', (error, req, res, next) => {
  const status = error.status || 500;
  if (status === 500) console.error(new Date().toISOString(), req.method, req.originalUrl, error.message);
  res.status(status).json({
    message: status === 500 ? 'Something went wrong. Please try again.' : error.message,
    field: error.field,
  });
});

export default app;
