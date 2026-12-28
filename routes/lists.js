import { createHash, timingSafeEqual } from 'node:crypto';
import express from 'express';
import { listsLoaded, saveList } from '../db/lists.js';
import { refuse } from '../errors.js';
import { readList } from '../rules/list.js';

const router = express.Router();

// Only the list script knows the key. Without a key in .env, nobody can add a list.
function needsKey(req, res, next) {
  const hash = text => createHash('sha256').update(text).digest();
  const key = process.env.LIST_KEY;
  if (!key || !timingSafeEqual(hash(key), hash(req.get('x-list-key') || ''))) refuse(401, 'Wrong key.');
  next();
}

router.get('/', async (req, res) => {
  res.json(await listsLoaded());
});

router.post('/', needsKey, express.json({ limit: '5mb' }), async (req, res) => {
  const { month, rows, sample } = req.body || {};
  const entries = readList(month, rows);
  const saved = await saveList({ month, sample: sample === true, entries });
  res.json({ entries: entries.length, ...saved });
});

export default router;
