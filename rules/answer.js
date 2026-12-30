import { inWords, isOver, readMonth } from './dates.js';
import { check } from './match.js';
import { expired, sentence } from './words.js';

// The answer for one medicine: the result, the exact words and the official entries.
// It is worked out fresh each time, so a new list or a better rule counts at once.
export function answerFor(medicine, { checked, entries }) {
  const { result, records } = checked ? check(medicine, entries) : { result: 'no list', records: [] };
  const month = readMonth(medicine.expiry);

  return {
    result,
    message: sentence(result, { ...records[0], list: records[0]?.entry.month, checked }),
    expired: month && isOver(month) ? expired(medicine.name, month) : null,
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
  };
}
