// Decides if a medicine is on the government's failed list.
// Only these fixed rules may say "failed". The table is in docs/REQUIREMENTS.md.
import { readMonth } from './dates.js';

const LABEL = /^(\s*(B\.?\s*NO|(BATCH|LOT)\s*(NUMBER|NO)?)\s*[.:-]*)+/i;
const ADDRESS = /,|\bplot\b|\bvill|\bkhasra\b|\bat\b/i;

// Texts that mean "we don't know", on the list or typed by a person. A lone "-" or "?" counts too.
export const isMissing = text =>
  !/[a-z0-9]/i.test(text) ||
  /^\W*(not\s*(mention|given|available|applicable|printed|legible|known|specified|readable|visible|clear)\w*|n\W*a|n\W*m|nil|none)\W*$/i.test(text) ||
  /^\W*(unknown|unlabell?ed|under\s+investigation|spurious|unreadable|missing|cut(\s*off)?|(can\W?t|cannot|don\W?t)\s+(read|see|know))\W*$/i.test(text);

// These words don't tell which company or which medicine it is.
const COMPANY_WORDS = new Set(`ms dr mfg mfd manufactured marketed supplied repacked allegedly by in the and of india
  new life nil pharma shri sri shree pvt private ltd limited llp co company inc corp corporation works unit division`.split(/\s+/));
const MEDICINE_WORDS = new Set(`tablet tablets capsule capsules injection syrup oral suspension solution drops
  cream ointment powder churna infusion with each pack brand name coated uncoated film enteric gastro resistant
  dispersible sustained prolonged extended release plus forte soft compound acid sodium potassium hydrochloride
  dihydrochloride hydrobromide maleate phosphate sulphate sulfate citrate succinate tartrate fumarate valerate
  trihydrate`.split(/\s+/));

// "B.No. gt-24 01" and "GT2401" are the same number.
export function cleanBatch(printed) {
  const text = (printed || '').replace(LABEL, '');
  return isMissing(text) ? '' : text.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

// Some entries hold two numbers, like "MVRW25002, MVAR25002", or a note in brackets.
// So the whole text counts, and each part of it too. Each text is cleaned only once, to save time.
const cleaned = new Map();
function listedBatches(printed) {
  if (!cleaned.has(printed)) {
    const parts = (printed || '').split(/[,;&()\n]|\band\b/i);
    cleaned.set(printed, [printed, ...parts].map(cleanBatch).filter(batch => batch.length >= 3));
  }
  return cleaned.get(printed);
}

// True if one letter was changed, added or left out.
function oneApart(a, b) {
  const [long, short] = a.length >= b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1) return false;
  let i = 0;
  while (i < short.length && long[i] === short[i]) i++;
  return long.slice(i + 1) === short.slice(long.length === short.length ? i + 1 : i);
}

// Easy to mix up on a shiny strip: 0 and O, 1 and I or L, 5 and S, 8 and B, 2 and Z.
const TWINS = { O: '0', I: '1', L: '1', S: '5', B: '8', Z: '2' };
const withoutTwins = batch => batch.replace(/[OILSBZ]/g, letter => TWINS[letter]);

// Twins count as the same character. "close" means that one more character differs.
const CLOSENESS = ['same', 'looks the same', 'close'];
function compareBatch(a, b) {
  if (a === b) return 'same';
  if (Math.abs(a.length - b.length) > 1) return null;
  a = withoutTwins(a);
  b = withoutTwins(b);
  if (a === b) return 'looks the same';
  return Math.min(a.length, b.length) >= 4 && oneApart(a, b) ? 'close' : null;
}

// One wrong letter is fine in a word of 7 letters or more.
const sameWord = (a, b) => a === b || (Math.max(a.length, b.length) >= 7 && oneApart(a, b));

// The first main word of the company. The address after it is ignored, and J.M. is the same as JM.
function makerWord(printed) {
  if (isMissing(printed || '')) return undefined;
  const words = (printed || '').toLowerCase().replace(/m\/s[.,]?/g, ' ').split(ADDRESS)[0]
    .replace(/['’]/g, '').replace(/[^a-z]+/g, ' ')
    .replace(/\b([a-z]) (?=[a-z]\b)/g, '$1');
  return words.split(' ').find(word => word.length > 1 && !COMPANY_WORDS.has(word));
}

const medicineWords = printed => (printed || '').toLowerCase().split(/[^a-z]+/)
  .filter(word => word.length > 3 && !MEDICINE_WORDS.has(word));

// The three details below give true, false, or null when one side is missing.
function sameMaker(mine, listed) {
  const a = makerWord(mine), b = makerWord(listed);
  return a && b ? sameWord(a, b) : null;
}

const listedMedicine = entry => medicineWords(`${entry.name || ''} ${entry.brand || ''}`);

function sameMedicine(mine, entry) {
  const a = medicineWords(`${mine.name} ${mine.ingredient || ''}`);
  const b = listedMedicine(entry);
  if (a.some(x => b.some(y => sameWord(x, y)))) return true;
  // Most entries have no brand name. A strip typed without its ingredient can't be told apart then.
  const canTell = a.length && b.length && (mine.ingredient || medicineWords(entry.brand).length);
  return canTell ? false : null;
}

function sameExpiry(mine, listed) {
  const a = readMonth(mine), b = readMonth(listed);
  return a && b ? a === b : null;
}

// Boxes that were left empty although the list has this detail.
function emptyBoxes(mine, entry, same) {
  const boxes = [];
  if (same.maker === null && makerWord(entry.maker)) boxes.push('maker');
  if (same.medicine === null && !mine.ingredient && listedMedicine(entry).length) boxes.push('ingredient');
  return boxes;
}

// The table in docs/REQUIREMENTS.md. For the maker, medicine and expiry, null means "not known".
function decide(number, { maker, medicine, expiry }, missing) {
  if (number === 'same' && maker && medicine) return expiry === false ? 'not sure' : 'failed';
  // Batch numbers repeat, so the number alone is not enough.
  if (maker === false && medicine === false) return null;
  const different = [maker, medicine, expiry].includes(false);
  // With a wrong character in the number, nothing else may differ, and the maker or the medicine must match.
  if (number === 'close' && (different || !(maker || medicine))) return null;
  // Ask for a detail only if that can settle it. Some entries don't name the maker themselves.
  const unknown = [maker, medicine].filter(one => one === null).length;
  if (number === 'same' && !different && missing.length === unknown) return 'detail missing';
  return 'not sure';
}

// One medicine against one entry. Gives "failed", "detail missing", "not sure" or null,
// which details are the same, and which boxes were left empty.
function compare(mine, batch, entry) {
  const found = listedBatches(entry.batch).map(listed => compareBatch(batch, listed));
  const number = CLOSENESS.find(kind => found.includes(kind));
  if (!number) return { result: null };

  const same = {
    batch: number === 'same',
    maker: sameMaker(mine.maker, entry.maker),
    medicine: sameMedicine(mine, entry),
    expiry: sameExpiry(mine.expiry, entry.expiry),
  };
  const missing = emptyBoxes(mine, entry, same);
  return { result: decide(number, same, missing), number, same, missing };
}

// One medicine against all entries. "failed" wins over "detail missing", and that over "not sure".
export function check(mine, entries) {
  if (isMissing(mine.ingredient || '')) mine = { ...mine, ingredient: '' }; // "NA" is an empty box too
  const batch = cleanBatch(mine.batch);
  if (batch.length < 3) return { result: "can't check", records: [] };
  const found = [];
  for (const entry of entries) {
    const one = compare(mine, batch, entry);
    if (one.result) found.push({ entry, ...one });
  }
  found.sort((a, b) => CLOSENESS.indexOf(a.number) - CLOSENESS.indexOf(b.number));
  const now = found.filter(one => !one.entry.removedOn);

  for (const result of ['failed', 'detail missing', 'not sure']) {
    const records = now.filter(one => one.result === result);
    if (records.length) return { result, records };
  }
  const removed = found.filter(one => one.entry.removedOn && one.result === 'failed');
  return removed.length ? { result: 'removed', records: removed } : { result: 'not on the list', records: [] };
}
