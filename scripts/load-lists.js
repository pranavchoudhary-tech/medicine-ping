// Downloads the government's failed lists and hands them to the app, which must be running.
// The page opens from India only. Run this once a day at most.
// With the word "online" the lists go to the online app and not to the one on this computer.
import fs from 'node:fs';
import { inWords, monthBefore, today } from '../rules/dates.js';

const online = process.argv.includes('online');
const address = online ? process.env.ONLINE_URL : 'http://127.0.0.1:4000';
// Over plain http, others on the way could read the key.
if (online && !address?.startsWith('https://')) {
  console.error('Please write the address of the online app into .env, like ONLINE_URL="https://example.vercel.app"');
  process.exit(1);
}

const APP = new URL('/api/lists', address);
const PAGE = 'https://cdscoonline.gov.in/CDSCO/filteredNsqDrugTable';
const LONGEST_LIFE = 60;    // months a medicine may last after it was made (Drugs Rules, rule 96)
const STILL_CHANGING = 13;  // newer lists are loaded again each time, because they can change later

async function download(month) {
  const [year, number] = month.split('-');
  const name = new Date(Date.UTC(year, number - 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const answer = await fetch(`${PAGE}?month=${name.toUpperCase()}-${year}&source=All&tab=nsq`, { signal: AbortSignal.timeout(30_000) });
  if (!answer.ok) throw new Error(`the government page answered ${answer.status}`);
  // The page is not in UTF-8, so .json() would break some letters.
  const page = JSON.parse(new TextDecoder('windows-1252').decode(await answer.arrayBuffer()));
  if (page.aaData.length !== page.iTotalRecords) throw new Error('only a part of the list arrived');
  return page.aaData;
}

async function send(list) {
  const answer = await fetch(APP, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-list-key': process.env.LIST_KEY },
    body: JSON.stringify(list),
  });
  const result = await answer.json();
  if (!answer.ok) throw new Error(result.message);
  return `${result.entries} on the list, ${result.added} new, ${result.removed} removed`;
}

const { months: loaded } = await fetch(APP).then(answer => answer.json()).catch(() => {
  console.error(online ? `The online app does not answer. Is ${address} right?`
    : 'The app is not running. Start it with npm start, then run this in a second terminal.');
  process.exit(1);
});

if (process.argv[2] === 'sample') {
  console.log('Sample list:', await send({ ...JSON.parse(fs.readFileSync('sample/failed-list.json')), sample: true }));
  process.exit();
}

const months = [today().slice(0, 7)];
while (months.length < LONGEST_LIFE) months.push(monthBefore(months.at(-1)));
const wanted = months.filter((month, i) => i < STILL_CHANGING || !loaded.includes(month));

async function load(month) {
  try {
    const rows = await download(month);
    const isNew = !loaded.includes(month);
    console.log(`${inWords(month)}: ${isNew && !rows.length ? 'not on the page yet' : await send({ month, rows })}`);
  } catch (error) {
    console.error(`${inWords(month)}: NOT LOADED, ${error.message}`);
    process.exitCode = 1;
  }
}

// Three at a time, to be gentle with the government page.
while (wanted.length) await Promise.all(wanted.splice(0, 3).map(load));
