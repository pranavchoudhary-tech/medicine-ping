// Months are text like "2026-11" and days like "2026-11-30", so sorting and comparing them is easy.
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Reads a printed month: 03/2027, 03/27, MAR 2027, MAR.27 or 2027-03. Anything else gives null.
export function readMonth(printed) {
  const text = (printed || '').trim().toUpperCase();
  let year, month, found;
  if ((found = text.match(/^(\d{1,2})[\s./-]+(\d{4}|\d{2})$/))) [, month, year] = found;
  else if ((found = text.match(/^(\d{4})[\s./-]+(\d{1,2})$/))) [, year, month] = found;
  else if ((found = text.match(/^([A-Z]{3})[A-Z]*[\s.,/'-]*(\d{4}|\d{2})$/))) {
    month = MONTHS.indexOf(found[1]) + 1;
    year = found[2];
  }
  if (!(month >= 1 && month <= 12)) return null;
  return `${year.padStart(4, '20')}-${String(month).padStart(2, '0')}`;
}

// A printed month counts up to its last day.
export function lastDay(month) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
}

export function monthBefore(month) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 2, 1)).toISOString().slice(0, 7);
}

export const isOver = month => lastDay(month) < today();

// The date in India, also when the computer is set to another time zone.
export function today() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

// "2027-03" becomes "03/2027", like on a strip.
export const asPrinted = month => month.split('-').reverse().join('/');

// "2026-11" becomes "November 2026", and "2026-11-30" becomes "30 November 2026".
export function inWords(date) {
  const day = date.length > 7 ? 'numeric' : undefined;
  return new Date(date).toLocaleDateString('en-IN', { day, month: 'long', year: 'numeric', timeZone: 'UTC' });
}
