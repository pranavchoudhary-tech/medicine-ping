import express from 'express';
import { listsNow } from '../db/lists.js';
import { refuse } from '../errors.js';
import { answerFor } from '../rules/answer.js';
import { readBoxes } from '../rules/boxes.js';
import { readMonth } from '../rules/dates.js';

const router = express.Router();

// Nothing is saved here. It only compares what was typed with the lists.
router.post('/', express.json(), async (req, res) => {
  const form = readBoxes(req.body);
  if (form.expiry && !readMonth(form.expiry)) refuse(400, 'Please write the month and year, like 03/2027, or leave this box empty.', 'expiry');

  const answer = answerFor(form, await listsNow());
  if (!answer.checked) refuse(503, answer.message);
  res.json(answer);
});

export default router;
