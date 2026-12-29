// How good are the matching rules? Turns every official entry into the text of a strip,
// spoils one detail at a time, and counts the answers. The numbers are in docs/TECH_STACK.md.
import { isMainThread, Worker, workerData } from 'node:worker_threads';
import { allEntries } from '../db/lists.js';
import { prisma } from '../db/client.js';
import { readMonth } from '../rules/dates.js';
import { check, cleanBatch } from '../rules/match.js';

const entries = (await allEntries()).filter(entry => !entry.month.sample);
const pick = i => entries[(i * 7919) % entries.length]; // jumps around the lists, the same way every time

// A strip shows a short name, the maker without its address, and "B.No." in front of the number.
const short = text => (text || '').replace(/[()]/g, ' ').split(/[&,+]/)[0].trim().split(/\s+/).slice(0, 4).join(' ').toUpperCase();
const strip = entry => ({
  name: short(entry.name),
  ingredient: short(entry.name),
  maker: (entry.maker || '').split(',')[0].toUpperCase(),
  batch: `B.No. ${(entry.batch || '').toLowerCase()}`,
  expiry: entry.expiry,
});

// Most entries have no brand name, but a strip always has one.
const brandOf = entry => (entry.brand === 'NA' ? 'Somebrand 10' : entry.brand);

// Another medicine from another maker: nothing but the batch number may be the same.
const words = text => new Set(text.toLowerCase().match(/[a-z]{4,}/g));
function stranger(entry, i) {
  let other;
  do other = pick(++i); while (!words(`${entry.maker} ${entry.name} ${entry.brand}`).isDisjointFrom(words(`${strip(other).maker} ${other.name}`)));
  return strip(other);
}
function wrongLetter(entry, i) {
  const batch = cleanBatch(entry.batch);
  const at = i % batch.length;
  return batch.length < 4 ? null : batch.slice(0, at) + (batch[at] === 'X' ? 'Y' : 'X') + batch.slice(at + 1);
}
const TWINS = { 0: 'O', O: '0', 1: 'I', I: '1', L: '1', 5: 'S', S: '5', 8: 'B', B: '8', 2: 'Z', Z: '2' };
function lookAlikes(entry) {
  const batch = cleanBatch(entry.batch);
  const mixed = batch.replace(/[0O1IL5S8B2Z]/g, letter => TWINS[letter]);
  return mixed !== batch && mixed;
}
function nextYear(entry) {
  const month = readMonth(entry.expiry);
  return month && `${month.slice(5)}/${Number(month.slice(0, 4)) + 1}`;
}

const spoiled = {
  'Nothing changed': entry => strip(entry),
  'Expiry date cut off': entry => ({ ...strip(entry), expiry: '' }),
  'Batch number cut off': entry => ({ ...strip(entry), batch: '' }),
  'Maker missing': entry => ({ ...strip(entry), maker: '' }),
  'Ingredient missing': entry => ({ ...strip(entry), name: brandOf(entry), ingredient: '' }),
  'Marketing company as the maker, no ingredient': entry =>
    ({ ...strip(entry), name: brandOf(entry), ingredient: '', maker: 'Big Marketing Company' }),
  'Another medicine and maker with a failed batch number': (entry, i) => ({ ...stranger(entry, i), batch: entry.batch, expiry: '' }),
  'Look-alikes mixed up in the batch number': entry => lookAlikes(entry) && { ...strip(entry), batch: lookAlikes(entry) },
  'One wrong letter in the batch number': (entry, i) => {
    const batch = wrongLetter(entry, i);
    return batch && { ...strip(entry), batch };
  },
  'Another expiry month': entry => nextYear(entry) && { ...strip(entry), expiry: nextYear(entry) },
};

// Each kind of damage runs in its own thread, so it takes seconds and not a minute.
if (isMainThread) {
  console.log(`${entries.length} entries`);
  for (const name of Object.keys(spoiled)) new Worker(new URL(import.meta.url), { workerData: name });
} else {
  const count = {};
  entries.forEach((entry, i) => {
    const mine = spoiled[workerData](entry, i);
    if (!mine) return;
    const { result } = check(mine, entries);
    count[result] = (count[result] || 0) + 1;
  });
  console.log(workerData.padEnd(54), Object.entries(count).map(([result, n]) => `${n} ${result}`).join(', '));
}
await prisma.$disconnect();
