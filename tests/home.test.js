// Signing in (F09), saving a medicine (F01), and completing a cut strip (F11).
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { beforeEach, test } from 'node:test';
import { startSession } from '../db/homes.js';
import { today } from '../rules/dates.js';
import { device, five, load, prisma, row, strip } from './start.js';

beforeEach(() => Promise.all([prisma.home.deleteMany(), prisma.listMonth.deleteMany()]));

const account = { email: 'demo@example.com', password: 'three easy words', agree: true };
const signUp = (more, phone = device()) => phone('POST', '/home', { ...account, ...more });

// A home that is signed in already, without the slow password check.
async function home(email = 'demo@example.com') {
  const { id } = await prisma.home.create({ data: { email, passwordHash: 'none', agreedOn: new Date() } });
  const phone = device(`medicine_ping=${await startSession(id)}`);
  return {
    id,
    phone,
    save: (more, requestId = randomUUID()) => phone('POST', '/medicines', { ...strip, requestId, ...more }),
    list: async () => (await phone('GET', '/medicines')).medicines,
  };
}
const inMinutes = minutes => new Date(Date.now() + minutes * 60_000);

test('nobody sees or changes a medicine without signing in', async () => {
  const { save } = await home();
  const { id } = await save();
  for (const cookie of ['', 'medicine_ping=wrong', `medicine_ping=${'A'.repeat(43)}`]) {
    const stranger = device(cookie);
    const answers = [
      await stranger('GET', '/medicines'),
      await stranger('POST', '/medicines', { ...strip, requestId: randomUUID() }),
      await stranger('PUT', `/medicines/${id}`, { ...strip, version: 1 }),
      await stranger('DELETE', `/medicines/${id}`),
    ];
    for (const answer of answers) assert.deepEqual([answer.status, answer.message], [401, 'Please sign in first.']);
  }
  assert.equal(await prisma.medicine.count(), 1);
});

test('a new account needs an email, 15 characters and a clear yes', async () => {
  const wrong = [
    ['email', { email: 'demo' }],
    ['email', { email: `${'x'.repeat(200)}@example.com` }],
    ['email', { email: { not: null } }],
    ['email', { email: 'de\u0000mo@example.com' }],
    ['password', { password: '' }],
    ['password', { password: 'two easy words' }],
    ['password', { password: 'x'.repeat(201) }],
    ['agree', { agree: false }],
    ['agree', { agree: 'yes' }],
  ];
  for (const [field, more] of wrong) {
    const answer = await signUp(more);
    assert.deepEqual([answer.status, answer.field], [400, field]);
    assert.equal(answer.cookie, undefined);
  }
  assert.equal(await prisma.home.count(), 0);

  const phone = device();
  assert.equal((await signUp({ email: ' Demo@Example.com ' }, phone)).email, 'demo@example.com');
  assert.equal((await phone('GET', '/home')).email, 'demo@example.com');
  const saved = await prisma.home.findFirst();
  assert.ok(Date.now() - saved.agreedOn < 10_000);
});

test('one email has one account, also when two are made at the same moment', async () => {
  const answers = await Promise.all([signUp(), signUp({ password: 'other easy words' })]);
  assert.deepEqual(answers.map(answer => answer.status).sort(), [200, 409]);
  assert.equal((await signUp({ email: 'DEMO@example.com' })).field, 'email');
  assert.equal(await prisma.home.count(), 1);
});

test('the password and the cookie are saved only as a hash', async () => {
  const { cookie } = await signUp();
  const tables = JSON.stringify([await prisma.home.findMany(), await prisma.session.findMany()]);
  assert.ok(!tables.includes(account.password));
  assert.ok(!tables.includes(cookie.match(/=([\w-]+)/)[1]));
});

test('the cookie is out of reach for scripts and other websites', async () => {
  const { cookie } = await signUp();
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.doesNotMatch(cookie, /Secure/); // this computer has no https
});

test('sign in and sign out', async () => {
  await signUp();
  const phone = device();
  const wrong = [await phone('POST', '/home/sign-in', { ...account, password: 'three wrong words' }),
    await phone('POST', '/home/sign-in', { ...account, email: 'other@example.com' })];
  for (const answer of wrong) assert.deepEqual([answer.status, answer.message], [401, 'The email or the password is not right.']);
  assert.equal((await phone('GET', '/home')).email, null);

  const { cookie } = await phone('POST', '/home/sign-in', { ...account, email: 'Demo@example.com' });
  const copy = device(cookie.split(';')[0]);
  assert.equal((await copy('GET', '/medicines')).status, 200);
  await phone('POST', '/home/sign-out');
  // The server forgets the sign-in, so an old copy of the cookie is worth nothing.
  assert.equal((await copy('GET', '/medicines')).status, 401);
  assert.equal((await phone('GET', '/home')).email, null);
});

test('after 10 wrong passwords even the right one has to wait', async () => {
  await signUp();
  const signIn = password => device()('POST', '/home/sign-in', { ...account, password });
  const tries = await Promise.all(Array.from({ length: 15 }, () => signIn('three wrong words')));
  assert.equal(tries.filter(answer => answer.status === 401).length, 10);
  assert.equal(tries.filter(answer => answer.status === 429).length, 5);
  assert.equal((await signIn(account.password)).status, 429);

  await prisma.home.updateMany({ data: { triesSince: inMinutes(-16) } });
  assert.equal((await signIn('three wrong words')).status, 401);
  assert.equal((await signIn(account.password)).status, 200);
  assert.equal((await prisma.home.findFirst()).tries, 0);
});

test('a sign-in ends 90 days after the last visit', async () => {
  const { phone } = await home();
  await prisma.session.updateMany({ data: { endsOn: inMinutes(5) } });
  assert.equal((await phone('GET', '/home')).email, 'demo@example.com');
  assert.ok((await prisma.session.findFirst()).endsOn > inMinutes(89 * 24 * 60));

  await prisma.session.updateMany({ data: { endsOn: inMinutes(-1) } });
  assert.equal((await phone('GET', '/medicines')).status, 401);
  assert.equal((await phone('GET', '/home')).email, null);
});

test('home A never sees, changes or removes a medicine of home B', async () => {
  const [a, b] = [await home('a@example.com'), await home('b@example.com')];
  const { id } = await b.save();
  const before = await prisma.medicine.findFirst();

  assert.deepEqual(await a.list(), []);
  const answers = [await a.phone('PUT', `/medicines/${id}`, { ...strip, name: 'Changed', version: 1 }), await a.phone('DELETE', `/medicines/${id}`)];
  for (const answer of answers) assert.deepEqual([answer.status, answer.message], [404, 'Not found.']);
  assert.deepEqual(await prisma.medicine.findFirst(), before);

  // The home always comes from the sign-in, whatever the form says.
  await a.save({ homeId: b.id, home_id: b.id, home: { connect: { id: b.id } } });
  assert.equal((await a.list()).length, 1);
  assert.equal((await b.list()).length, 1);
});

test('two homes can use the same request ID', async () => {
  const [a, b] = [await home('a@example.com'), await home('b@example.com')];
  const requestId = randomUUID();
  assert.equal((await a.save({}, requestId)).status, 201);
  assert.equal((await b.save({}, requestId)).status, 201);
});

test('Save tapped twice, or a lost reply, keeps one medicine', async () => {
  const { save, list } = await home();
  const requestId = randomUUID();
  const answers = await Promise.all([save({}, requestId), save({}, requestId)]);
  assert.deepEqual(answers.map(answer => answer.status).sort(), [200, 201]);
  assert.equal(answers[0].id, answers[1].id);
  assert.equal((await save({}, requestId)).status, 200);
  assert.equal((await list()).length, 1);
});

test('an empty box names itself and saves nothing', async () => {
  const { save, list } = await home();
  for (const box of ['ingredient', 'maker', 'batch', 'expiry']) {
    for (const value of ['', '  ', undefined]) {
      const answer = await save({ [box]: value });
      assert.deepEqual([answer.status, answer.field], [400, [box]]);
    }
  }
  assert.deepEqual((await save({ maker: '', expiry: '' })).field, ['maker', 'expiry']);
  assert.equal((await save({ name: ' ' })).field, 'name');
  for (const more of [{ name: null }, { expiry: '13/2027' }, { expiry: '2027' }, { maker: 'x'.repeat(201) }]) {
    const answer = await save(more);
    assert.deepEqual([answer.status, answer.field], [400, Object.keys(more)[0]]);
  }
  assert.deepEqual((await save({ batch: 5 })).field, ['batch']);
  assert.equal((await save({}, 'short')).status, 400);
  assert.deepEqual(await list(), []);
});

test('a saved medicine shows its expiry date and its list result', async () => {
  await load(five);
  const { save, list } = await home();
  await save();
  await save({ batch: 'OTHER999', expiry: 'MAR.28' });
  const [failed, other] = await list();
  assert.deepEqual([failed.expires, failed.expiry, failed.answer.result], ['Expires on 31 December 2027', '12/2027', 'failed']);
  assert.deepEqual([other.expires, other.expiry, other.answer.result], ['Expires on 31 March 2028', '03/2028', 'not on the list']);
  assert.match(failed.answer.message, /doctor or chemist/);
  assert.equal(failed.answer.checked, 'November 2026 to November 2026');
});

test('a cut strip is saved, and checked as soon as the details are added', async () => {
  await load(five);
  const { phone, save, list } = await home();
  const { id } = await save({ batch: null, expiry: 'not readable' });
  const [cut] = await list();
  assert.deepEqual([cut.batch, cut.expiry, cut.expires, cut.answer.result], [null, null, 'Expiry date not known', "can't check"]);

  const wrong = await phone('PUT', `/medicines/${id}`, { ...strip, batch: null, expiry: '13/2027', version: 1 });
  assert.deepEqual([wrong.status, wrong.field], [400, 'expiry']);
  assert.equal((await list())[0].version, 1);

  assert.equal((await phone('PUT', `/medicines/${id}`, { ...strip, version: 1 })).status, 200);
  const [full] = await list();
  assert.deepEqual([full.version, full.expires, full.answer.result], [2, 'Expires on 31 December 2027', 'failed']);
});

test('two phones correct the same medicine: the second one gets the newest details first', async () => {
  const { phone, save, list } = await home();
  const { id } = await save();
  const change = (maker, version) => phone('PUT', `/medicines/${id}`, { ...strip, maker, version });
  const answers = await Promise.all([change('First Pharma', 1), change('Second Pharma', 1)]);
  assert.deepEqual(answers.map(answer => answer.status).sort(), [200, 409]);
  const winner = answers[0].status === 200 ? 'First Pharma' : 'Second Pharma';
  assert.deepEqual([(await list())[0].maker, (await list())[0].version], [winner, 2]);
  assert.equal((await change('Third Pharma', 2)).status, 200);
  assert.equal((await change('Fourth Pharma', '3')).status, 400);
});

test('a new list counts at once, also for a medicine that was saved before', async () => {
  const { save, list } = await home();
  await save();
  assert.equal((await list())[0].answer.message, 'No government list is loaded yet, so nothing can be checked. Please try again later.');
  await load([row('A1001')]);
  assert.equal((await list())[0].answer.result, 'not on the list');
  await load([row('A1001'), row('DEMO123')]);
  assert.equal((await list())[0].answer.result, 'failed');
});

test('what needs a look comes first, then what expires soonest', async () => {
  await load(five);
  const { save, list } = await home();
  const nextYear = Number(today().slice(0, 4)) + 1;
  await save({ name: 'Late', batch: 'B1001', expiry: `12/${nextYear + 1}` });
  await save({ name: 'Soon', batch: 'B1001', expiry: `01/${nextYear}` });
  await save({ name: 'Cut', batch: null, expiry: null });
  await save({ name: 'Expired', batch: 'B1001', expiry: '01/2026' });
  await save({ name: 'Demo Failed', expiry: '12/2027' });
  const medicines = await list();
  assert.deepEqual(medicines.map(medicine => medicine.name), ['Demo Failed', 'Expired', 'Cut', 'Soon', 'Late']);
  assert.equal(medicines[1].expires, 'Expired on 31 January 2026');
  assert.equal(medicines[1].advice, 'If you still need it, please ask your chemist for a new one.');
  assert.equal(medicines[2].advice, 'Please look on the box or the bill, or ask your chemist.');
  assert.equal(medicines[3].advice, null);
});

test('a medicine can be removed', async () => {
  const { phone, save, list } = await home();
  const { id } = await save();
  assert.equal((await phone('DELETE', `/medicines/${id}`)).status, 200);
  assert.deepEqual(await list(), []);
  assert.equal((await phone('DELETE', `/medicines/${id}`)).status, 404);
});

test('another website can not act for a home', async () => {
  const { phone, save, list } = await home();
  const { id } = await save();
  for (const from of ['cross-site', 'same-site']) {
    const headers = { 'sec-fetch-site': from };
    assert.equal((await phone('DELETE', `/medicines/${id}`, undefined, headers)).status, 403);
    assert.equal((await phone('POST', '/home/sign-out', undefined, headers)).status, 403);
  }
  assert.equal((await list()).length, 1);
});

test('strange input is refused, or kept as plain text', async () => {
  const { phone, save, list } = await home();
  await save({ name: '<script>alert(1)</script>', maker: "x'); DROP TABLE homes; --", ingredient: 'a\u0000b' });
  const [medicine] = await list();
  assert.deepEqual([medicine.name, medicine.maker, medicine.ingredient], ['<script>alert(1)</script>', "x'); DROP TABLE homes; --", 'a b']);
  for (const id of ['abc', '1%20OR%201=1', '-1', '0', '99999999999', `${medicine.id}.0`]) {
    assert.equal((await phone('DELETE', `/medicines/${id}`)).status, 404);
  }
  assert.equal((await list()).length, 1);
});

test('a save that breaks says so, stores nothing and writes no details to the log', async t => {
  const { save, list } = await home();
  const log = t.mock.method(console, 'error', () => {});
  const rename = (from, to) => prisma.$executeRawUnsafe(`ALTER TABLE ${from} RENAME TO ${to}`);
  await rename('medicines', 'medicines_away');
  const broken = await save({ name: 'Private Syrup' }, 'request-1').finally(() => rename('medicines_away', 'medicines'));
  assert.deepEqual([broken.status, broken.message], [500, 'Something went wrong. Please try again.']);
  assert.equal(log.mock.callCount(), 1);
  assert.doesNotMatch(log.mock.calls[0].arguments.join(), /Private|example\.com/);
  assert.deepEqual(await list(), []);
  assert.equal((await save({ name: 'Private Syrup' }, 'request-1')).status, 201);
});

test('a home can save up to 200 medicines', async () => {
  const { id, save } = await home();
  const data = Array.from({ length: 199 }, (_, i) => ({ homeId: id, requestId: `request-${i}`, name: 'Demo' }));
  await prisma.medicine.createMany({ data });
  assert.equal((await save()).status, 201);
  assert.equal((await save()).status, 400);
});

test('no copy of an answer is kept on the way', async () => {
  const { phone } = await home();
  for (const path of ['/medicines', '/home', '/lists']) assert.equal((await phone('GET', path)).headers.get('cache-control'), 'no-store');
});
