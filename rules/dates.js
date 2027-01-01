// Months are text like "2026-11" and days like "2026-11-30", so sorting and comparing them is easy.
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// Making one of these is slow, and a list needs them often. So each is made only once.
const INDIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });
const MONTH_IN_WORDS = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const DAY_IN_WORDS = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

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
export const today = () => INDIA.format(new Date());

// From 0 to 23, also in India.
export const hourNow = () =>
  Number(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }));

// A medicine "expires" in its last month and has "expired" after it. Before that, or without a date, nothing is due.
export function stage(month) {
  if (!month) return null;
  if (isOver(month)) return 'expired';
  return month === today().slice(0, 7) ? 'expires' : null;
}

const FOUR_WEEKS = 28 * 24 * 60 * 60;

// How many seconds a push service may keep a ping for a phone that is off. Google allows four weeks,
// and "Expires on 31 January" must not arrive in February.
export function keepFor(month) {
  if (isOver(month)) return FOUR_WEEKS;
  const end = new Date(`${lastDay(month)}T24:00:00+05:30`);
  return Math.min(FOUR_WEEKS, Math.round((end - Date.now()) / 1000));
}

// "2027-03" becomes "03/2027", like on a strip.
export const asPrinted = month => month.split('-').reverse().join('/');

// "2026-11" becomes "November 2026", and "2026-11-30" becomes "30 November 2026".
export const inWords = date => (date.length > 7 ? DAY_IN_WORDS : MONTH_IN_WORDS).format(new Date(date));
