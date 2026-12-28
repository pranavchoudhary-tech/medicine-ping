// Reads one monthly list the way the government page sends it, and refuses a format we don't know.
import { createHash } from 'node:crypto';
import { refuse } from '../errors.js';
import { readMonth } from './dates.js';

// Our name on the left, their name on the right.
const FIELDS = {
  name: 'str_product_name',
  brand: 'str_brand_name',
  maker: 'str_manufactured_by',
  batch: 'str_batch_no',
  made: 'dt_manufacturing_date',
  expiry: 'dt_expiry_date',
  reason: 'str_nsq_result',
  source: 'str_reporting_source',
  lab: 'str_reported_by_lab_or_state',
};
const MONTH_FIELD = 'dt_reporting_month_year';

export function readList(month, rows) {
  if (typeof month !== 'string' || readMonth(month) !== month) refuse(400, 'Send the month like 2026-11.');
  if (!Array.isArray(rows) || !rows.length) refuse(400, 'The list is empty.');

  const seen = {};
  return rows.map(row => {
    for (const field of [...Object.values(FIELDS), MONTH_FIELD]) {
      const value = row?.[field];
      if (value !== null && typeof value !== 'string') refuse(400, `The format has changed: ${field} is missing.`);
    }
    if (readMonth(row[MONTH_FIELD]) !== month) refuse(400, `This entry is from ${row[MONTH_FIELD]}, not from ${month}.`);

    const entry = {};
    for (const [ours, theirs] of Object.entries(FIELDS)) entry[ours] = row[theirs];

    // Two samples of one batch can give the same row twice. The count keeps both.
    const text = JSON.stringify(entry);
    seen[text] = (seen[text] || 0) + 1;
    entry.key = createHash('sha256').update(text + seen[text]).digest('hex');
    return entry;
  });
}
