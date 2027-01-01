// Starts the app for one test file. The tests empty the tables first, so they only run on the test database.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before } from 'node:test';

assert.match(process.env.DATABASE_URL || '', /medicine_ping_test$/, 'Run the tests with: npm test');
process.env.LIST_KEY = 'key for the tests';
process.env.PUSH_KEY = '1'.repeat(64);
const { default: app } = await import('../app.js');
export const { prisma } = await import('../db/client.js');
const { startSession } = await import('../db/homes.js');

let server, address;
before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise(ready => server.once('listening', ready));
  address = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  server.close();
  await prisma.$disconnect();
});

// One phone or computer. It keeps its cookie, like a browser does.
export function device(cookie = '') {
  return async (method, path, body, headers = {}) => {
    const answer = await fetch(address + path, {
      method,
      headers: { ...(body && { 'content-type': 'application/json' }), cookie, ...headers },
      body: body && JSON.stringify(body),
    });
    const [set] = answer.headers.getSetCookie();
    if (set) cookie = set.split(';')[0];
    return { status: answer.status, headers: answer.headers, cookie: set, ...(await answer.json()) };
  };
}

// Sample data, never real strips.
export const row = (batch, more) => ({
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
export const five = ['DEMO123', 'A1001', 'A2002', 'A3003', 'A4004'].map(batch => row(batch));
export const strip = { name: 'Demo Tablet 40', ingredient: 'Demozole', maker: 'Sample Pharma', batch: 'DEMO123', expiry: '12/2027' };

// A home that is signed in already, without the slow password check.
export async function home(email = 'demo@example.com') {
  const { id } = await prisma.home.create({ data: { email, passwordHash: 'none', agreedOn: new Date() } });
  const phone = device(`medicine_ping=${await startSession(id)}`);
  return {
    id,
    phone,
    save: (more, requestId = randomUUID()) => phone('POST', '/medicines', { ...strip, requestId, ...more }),
    list: async () => (await phone('GET', '/medicines')).medicines,
  };
}

const script = device();
export const load = (rows, more) =>
  script('POST', '/lists', { month: '2026-11', rows, ...more }, { 'x-list-key': process.env.LIST_KEY });
