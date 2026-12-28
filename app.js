import express from 'express';
import check from './routes/check.js';
import lists from './routes/lists.js';

const app = express();
app.disable('x-powered-by');

app.use('/api/lists', lists);
app.use('/api/check', check);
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
