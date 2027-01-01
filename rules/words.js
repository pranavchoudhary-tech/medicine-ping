// Every sentence about a medicine is written here, word for word as in docs/REQUIREMENTS.md.
// Never "safe", "fake", "genuine" or "100%", and never tell anyone to stop a medicine.
import { inWords, isOver, lastDay, stage, today } from './dates.js';

const listName = ({ month, sample }) =>
  sample ? 'the sample list for the demo' : `the government's failed list (${inWords(month)})`;

const NAMES = { batch: 'batch number', maker: 'maker', medicine: 'medicine', ingredient: 'main ingredient', expiry: 'expiry date' };
const inOneLine = words => new Intl.ListFormat('en-GB').format(words); // "a, b and c"

// "list" is the month and kind of the list that has the entry. "checked" is the range of lists we looked at.
// "same" and "missing" come from the check, and only "detail missing" needs them.
export function sentence(result, { list, checked, same, missing }) {
  switch (result) {
    case 'failed':
      return `This batch is on ${listName(list)}. Please show this to your doctor or chemist today. Don't stop a medicine on your own.`;
    case 'detail missing': {
      const found = Object.keys(same).filter(detail => same[detail]).map(detail => NAMES[detail]);
      const wanted = missing.map(detail => `the ${NAMES[detail]}`);
      return `The ${inOneLine(found)} ${found.length > 1 ? 'are' : 'is'} the same as on ${listName(list)}. ` +
        `Please add ${inOneLine(wanted)} to be sure, because other medicines can have the same batch number. ` +
        "If you can't read that, look on the box or the bill, or ask your chemist.";
    }
    case 'not sure':
      return 'A very similar entry is on the failed list. Please check the batch number, maker, name and expiry on your strip again.';
    case 'removed':
      return `This batch was on ${listName(list)}, but it is not there now. We don't know why. Please ask your doctor or chemist.`;
    case 'not on the list':
      return `Not on the government lists from ${checked}. This does not mean the medicine was tested or is good.`;
    case 'no list':
      return 'No government list is loaded yet, so nothing can be checked. Please try again later.';
    default:
      return "We can't check this without a batch number. Please look on the box or the bill, or ask your chemist.";
  }
}

const NEW_ONE = 'If you still need it, please ask your chemist for a new one.';

export const expired = (name, month) => `${name} expired on ${inWords(lastDay(month))}. ${NEW_ONE}`;

// The same for the list of medicines: a short line, and what to do now.
export function expiryLines(month) {
  if (!month) return ['Expiry date not known', 'Please look on the box or the bill, or ask your chemist.'];
  return [`${isOver(month) ? 'Expired' : 'Expires'} on ${inWords(lastDay(month))}`, stage(month) ? NEW_ONE : null];
}

// What a ping says. Its title is the name of the medicine.
export const pingText = month => `${expiryLines(month)[0]}. ${NEW_ONE}`;
export const TEST_PING = { title: 'Test ping', body: 'This is a test. Your pings will look like this.', tag: 'test', page: '/#medicines' };

// The next ping of a medicine, and its day. What is due already comes today.
export const nextPing = month => month && { day: inWords(stage(month) ? today() : `${month}-01`), text: pingText(month) };
