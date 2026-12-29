// These tests empty the tables first, so they only run on the test database.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';

assert.match(process.env.DATABASE_URL || '', /medicine_ping_test$/, 'Run the tests with: npm test');
process.env.LIST_KEY = 'key for the tests';
const { default: app } = await import('../app.js');
const { prisma } = await import('../db/client.js');
const { allEntries } = await import('../db/lists.js');

let server, address;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(ready => server.once('listening', ready));
  address = `http://127.0.0.1:${server.address().port}/api`;
});
beforeEach(() => prisma.listMonth.deleteMany());
after(async () => {
  server.close();
  await prisma.$disconnect();
});

const row = (batch, more) => ({
  str_product_name: 'Demozole Tablets IP 40 mg',
  str_brand_name: 'Demo Tablet 40',
  str_batch_no: batch,
  dt_manufacturing_date: 'Jan-2026',
  dt_expiry_date: 'Dec-2027',
  str_manufactured_by: 'M/s. Sample Pharma Pvt. Ltd., 1 Example Road',
  str_nsq_result: 'Assay',
  str_reporting_source: 'Sample',
  str_reported_by_lab_or_state: 'Sample Lab',
  dt_reporting_month_year: 'Nov-2026',
  ...more,
});
const five = ['DEMO123', 'A1001', 'A2002', 'A3003', 'A4004'].map(batch => row(batch));
const strip = { name: 'Demo Tablet 40', ingredient: 'Demozole', maker: 'Sample Pharma', batch: 'DEMO123', expiry: '12/2027' };

async function post(path, body, key = '') {
  const answer = await fetch(address + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-list-key': key },
    body: JSON.stringify(body),
  });
  return { status: answer.status, ...(await answer.json()) };
}
const load = (rows, more) => post('/lists', { month: '2026-11', rows, ...more }, process.env.LIST_KEY);
const check = more => post('/check', { ...strip, ...more });

test('a wrong key adds nothing', async () => {
  for (const key of ['', 'wrong']) assert.equal((await post('/lists', { month: '2026-11', rows: five }, key)).status, 401);
  assert.equal(await prisma.listMonth.count(), 0);
});

test('without a key in .env nobody can add a list', async () => {
  const key = process.env.LIST_KEY;
  process.env.LIST_KEY = '';
  assert.equal((await post('/lists', { month: '2026-11', rows: five }, '')).status, 401);
  process.env.LIST_KEY = key;
});

test('loading a list twice adds nothing twice', async () => {
  const first = await load([...five, five[4]]); // the same row twice stays two entries
  assert.deepEqual([first.entries, first.added, first.removed], [6, 6, 0]);
  const second = await load([...five, five[4]]);
  assert.deepEqual([second.entries, second.added, second.removed], [6, 0, 0]);
  assert.equal(await prisma.listEntry.count(), 6);
});

test('two runs at the same moment add every entry once', async () => {
  const runs = await Promise.all([load(five), load(five), load(five)]);
  assert.deepEqual(runs.map(run => run.status), [200, 200, 200]);
  assert.equal(await prisma.listEntry.count(), 5);
});

test('an entry that leaves the page is marked as removed, and can come back', async () => {
  await load(five);
  assert.equal((await check()).result, 'failed');
  assert.equal((await load(five.slice(1))).removed, 1);
  const gone = await check();
  assert.equal(gone.result, 'removed');
  assert.match(gone.message, /it is not there now/);
  await load(five);
  assert.equal((await check()).result, 'failed');
});

test('the entries are read from the database only after a list was saved', async () => {
  await load(five);
  const first = await allEntries();
  assert.equal(await allEntries(), first);
  await load([...five, row('A5005')]);
  assert.equal((await allEntries()).length, 6);
  await prisma.listMonth.deleteMany();
  assert.deepEqual(await allEntries(), []);
});

test('a changed format, another month, an empty list or a half list changes nothing', async () => {
  await load(five);
  const { str_batch_no, ...renamed } = row('A5005');
  const broken = [[...five, { ...renamed, batch: 'A5005' }], [...five, row('A5005', { dt_reporting_month_year: 'Oct-2026' })], [], five.slice(3), 'text'];
  for (const rows of broken) {
    const answer = await load(rows);
    assert.equal(answer.status, 400);
    assert.ok(answer.message);
  }
  assert.equal(await prisma.listEntry.count({ where: { removedOn: null } }), 5);
});

test('a save that breaks halfway leaves nothing behind', async () => {
  const answer = await load([...five, row('A5005', { str_nsq_result: 'PostgreSQL refuses \u0000 in a text' })]);
  assert.equal(answer.status, 500);
  assert.equal(await prisma.listMonth.count(), 0);
  assert.equal(await prisma.listEntry.count(), 0);
});

test('the check says which lists it looked at, and stops at a missing month', async () => {
  await load(five);
  await load([row('B1', { dt_reporting_month_year: 'Oct-2026' })], { month: '2026-10' });
  await load([row('B2', { dt_reporting_month_year: 'Aug-2026' })], { month: '2026-08' });
  const answer = await check({ batch: 'OTHER999' });
  assert.equal(answer.result, 'not on the list');
  assert.match(answer.message, /from October 2026 to November 2026/);
});

test('a failed batch comes with the official record and the details that match', async () => {
  await load(five);
  const { result, message, records } = await check();
  assert.equal(result, 'failed');
  assert.match(message, /November 2026/);
  assert.equal(records[0].reason, 'Assay');
  assert.deepEqual(records[0].same, { batch: true, maker: true, medicine: true, expiry: true });
});

test('an empty maker box: the answer asks for the maker', async () => {
  await load(five);
  const { result, message, records } = await check({ maker: '' });
  assert.equal(result, 'detail missing');
  assert.match(message, /Please add the maker to be sure/);
  assert.deepEqual(records[0].missing, ['maker']);
});

test('wrong input names the field', async () => {
  await load(five);
  for (const [field, value] of [['name', ' '], ['expiry', '13/2027'], ['expiry', '2027'], ['maker', 'x'.repeat(201)]]) {
    const answer = await check({ [field]: value });
    assert.deepEqual([answer.status, answer.field], [400, field]);
  }
});

test('an expired medicine is told, also when it is not on the list', async () => {
  await load(five);
  const answer = await check({ batch: 'OTHER999', expiry: '01/2026' });
  assert.equal(answer.expired, 'Demo Tablet 40 expired on 31 January 2026. If you still need it, please ask your chemist for a new one.');
  assert.equal((await check()).expired, null);
});

test('without a government list nothing can be checked', async () => {
  assert.equal((await check()).status, 503);
  await load([row('DEMO123')], { sample: true });
  assert.equal((await check()).status, 503);
});

test('a sample list is never called a government list', async () => {
  await load([row('A1001')]);
  await load([row('DEMO123')], { sample: true });
  const { message, records } = await check();
  assert.match(message, /sample list for the demo/);
  assert.doesNotMatch(message, /government/);
  assert.equal(records[0].sample, true);
});
