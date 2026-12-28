// Every sentence about a medicine is written here, word for word as in docs/REQUIREMENTS.md.
// Never "safe", "fake", "genuine" or "100%", and never tell anyone to stop a medicine.
import { inWords, lastDay } from './dates.js';

const listName = ({ month, sample }) =>
  sample ? 'the sample list for the demo' : `the government's failed list (${inWords(month)})`;

// "list" is the month and kind of the list that has the entry. "checked" is the range of lists we looked at.
export function sentence(result, { list, checked }) {
  switch (result) {
    case 'failed':
      return `This batch is on ${listName(list)}. Please show this to your doctor or chemist today. Don't stop a medicine on your own.`;
    case 'not sure':
      return 'A very similar entry is on the failed list. Please check the batch number, maker, name and expiry on your strip again.';
    case 'removed':
      return `This batch was on ${listName(list)}, but it is not there now. We don't know why. Please ask your doctor or chemist.`;
    case 'not on the list':
      return `Not on the government lists from ${checked}. This does not mean the medicine was tested or is good.`;
    default:
      return "We can't check this without a batch number. Please look on the box or the bill, or ask your chemist.";
  }
}

export const expired = (name, month) =>
  `${name} expired on ${inWords(lastDay(month))}. If you still need it, please ask your chemist for a new one.`;
