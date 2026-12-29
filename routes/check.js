import express from 'express';
import { allEntries, listsLoaded } from '../db/lists.js';
import { refuse } from '../errors.js';
import { inWords, lastDay, readMonth, today } from '../rules/dates.js';
import { check } from '../rules/match.js';
import { expired, sentence } from '../rules/words.js';

const router = express.Router();

function readForm(body) {
  const form = {};
  for (const field of ['name', 'ingredient', 'maker', 'batch', 'expiry']) {
    form[field] = String(body?.[field] ?? '').trim();
    if (form[field].length > 200) refuse(400, 'Please write less here.', field);
  }
  if (!form.name) refuse(400, 'Please write the name of the medicine.', 'name');
  if (form.expiry && !readMonth(form.expiry)) refuse(400, 'Please write the month and year, like 03/2027, or leave this box empty.', 'expiry');
  return form;
}

// Nothing is saved here. It only compares what was typed with the lists.
router.post('/', express.json(), async (req, res) => {
  const form = readForm(req.body);
  const { checked } = await listsLoaded();
  if (!checked) refuse(503, 'No government list is loaded yet, so nothing can be checked. Please try again later.');

  const { result, records } = check(form, await allEntries());
  const month = readMonth(form.expiry);

  res.json({
    result,
    message: sentence(result, { ...records[0], list: records[0]?.entry.month, checked }),
    expired: month && lastDay(month) < today() ? expired(form.name, month) : null,
    checked,
    records: records.map(({ entry, same, missing }) => ({
      id: entry.id,
      list: inWords(entry.month.month),
      sample: entry.month.sample,
      name: entry.name,
      brand: entry.brand,
      maker: entry.maker,
      batch: entry.batch,
      made: entry.made,
      expiry: entry.expiry,
      reason: entry.reason,
      lab: entry.lab,
      same,
      missing,
    })),
  });
});

export default router;
