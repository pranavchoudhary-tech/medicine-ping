// The expiry ping (F03). A stand-in takes the pings, so the tests reach no real push service.
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, hkdfSync, randomBytes, randomUUID } from 'node:crypto';
import { beforeEach, test } from 'node:test';
import { sendAllPings, sendPings, startPings } from '../pings.js';
import { device, five, home, load, prisma, strip } from './start.js';

beforeEach(() => Promise.all([prisma.home.deleteMany(), prisma.listMonth.deleteMany()]));

const NEW_ONE = 'If you still need it, please ask your chemist for a new one.';
const CHROME = 'https://fcm.googleapis.com/fcm/send/';

// One browser with its own keys. Only it can read what was locked for it.
function browser(address = CHROME + randomUUID()) {
  const keys = createECDH('prime256v1');
  const secret = randomBytes(16);
  const about = { address, publicKey: keys.generateKeys('base64url'), secret: secret.toString('base64url') };
  function read(body) {
    const derive = (from, extra, info, length) => Buffer.from(hkdfSync('sha256', from, extra, info, length));
    const [salt, theirs, locked, tag] = [body.subarray(0, 16), body.subarray(21, 86), body.subarray(86, -16), body.subarray(-16)];
    const info = Buffer.concat([Buffer.from('WebPush: info\0'), keys.getPublicKey(), theirs]);
    const shared = derive(keys.computeSecret(theirs), secret, info, 32);
    const key = derive(shared, salt, 'Content-Encoding: aes128gcm\0', 16);
    const unlock = createDecipheriv('aes-128-gcm', key, derive(shared, salt, 'Content-Encoding: nonce\0', 12)).setAuthTag(tag);
    return JSON.parse(Buffer.concat([unlock.update(locked), unlock.final()]).toString().replace(/\x02$/, ''));
  }
  return { ...about, about, read };
}

// The stand-in writes down each ping. "answer" gives the status for an address.
function pushService(t, answer = () => 201) {
  const pings = [];
  const real = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async (address, options) => {
    if (address.startsWith('http://127.0.0.1')) return real(address, options);
    pings.push({ address, ...options });
    return new Response(null, { status: await answer(address) });
  });
  return pings;
}

// Sets the clock to a time in India.
function clock(t, time) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['Date'], now: new Date(`${time}:00+05:30`) });
}

async function homeWithPings(email) {
  const family = await home(email);
  const chrome = browser();
  assert.equal((await family.phone('POST', '/pings/on', chrome.about)).status, 201);
  return { ...family, chrome };
}

test('one ping when the last month starts, and one more when it has expired', async t => {
  const pings = pushService(t);
  const { chrome, save } = await homeWithPings();
  const { id } = await save({ name: 'Demo Syrup', expiry: '03/2027' });

  const days = [
    ['2027-02-28T20:59', 0],
    ['2027-03-01T08:59', 0],
    ['2027-03-01T09:00', 1],
    ['2027-03-01T10:00', 1],
    ['2027-03-31T20:59', 1],
    ['2027-04-01T09:00', 2],
    ['2027-04-02T09:00', 2],
    ['2028-04-01T09:00', 2],
  ];
  for (const [time, count] of days) {
    clock(t, time);
    await sendAllPings();
    assert.equal(pings.length, count, time);
  }
  const [first, second] = pings.map(ping => chrome.read(ping.body));
  assert.deepEqual(first, { title: 'Demo Syrup', body: `Expires on 31 March 2027. ${NEW_ONE}`, tag: `expires-${id}`, page: `/#medicines/${id}` });
  assert.deepEqual(second, { title: 'Demo Syrup', body: `Expired on 31 March 2027. ${NEW_ONE}`, tag: `expired-${id}`, page: `/#medicines/${id}` });
  assert.equal(pings[0].address, chrome.address);
});

test('a card names the day of its ping, and in the last month what to do', async t => {
  clock(t, '2027-03-15T12:00');
  await load(five);
  const { save, list } = await home();
  await save({ name: 'Later', batch: 'B1001', expiry: '04/2027' });
  await save({ name: 'Cut', batch: null, expiry: null });
  await save({ name: 'This month', batch: 'B1001', expiry: '03/2027' });
  await save({ name: 'Over', batch: 'B1001', expiry: '02/2027' });

  const cards = (await list()).map(({ name, expires, advice, ping }) => [name, expires, advice, ping?.day]);
  assert.deepEqual(cards, [
    ['Over', 'Expired on 28 February 2027', NEW_ONE, '15 March 2027'],
    ['This month', 'Expires on 31 March 2027', NEW_ONE, '15 March 2027'],
    ['Cut', 'Expiry date not known', 'Please look on the box or the bill, or ask your chemist.', undefined],
    ['Later', 'Expires on 30 April 2027', null, '1 April 2027'],
  ]);
  assert.equal((await list())[3].ping.text, `Expires on 30 April 2027. ${NEW_ONE}`);
});

test('no ping at night, and none without an expiry date', async t => {
  const pings = pushService(t);
  const { save } = await homeWithPings();
  await save({ expiry: null });
  await save({ expiry: '03/2027' });
  for (const time of ['2027-03-05T00:00', '2027-03-05T08:59', '2027-03-05T21:00', '2027-03-05T23:59']) {
    clock(t, time);
    await sendAllPings();
  }
  assert.equal(pings.length, 0);
  clock(t, '2027-03-05T20:59');
  await sendAllPings();
  assert.equal(pings.length, 1);
});

test('the app looks right after its start, and then every hour', async t => {
  const pings = pushService(t);
  const { save } = await homeWithPings();
  await save({ name: 'Over', expiry: '02/2027' });
  await save({ name: 'Next month', expiry: '04/2027' });
  const due = async count => {
    for (let i = 0; i < 200 && pings.length < count; i++) await new Promise(next => setTimeout(next, 5));
    assert.equal(pings.length, count);
  };

  t.mock.timers.enable({ apis: ['Date', 'setInterval'], now: new Date('2027-03-31T20:30:00+05:30') });
  startPings();
  await due(1);
  for (let hour = 0; hour < 12; hour++) t.mock.timers.tick(60 * 60 * 1000); // 8:30 on 1 April
  await new Promise(next => setTimeout(next, 100));
  await due(1);
  t.mock.timers.tick(60 * 60 * 1000);
  await due(2);
});

test('a missed day is caught up, and only with what is still true', async t => {
  const pings = pushService(t);
  const { chrome, save } = await homeWithPings();
  await save({ name: 'Demo Syrup', expiry: '03/2027' });
  await save({ name: 'Demo Drops', expiry: '04/2027' });
  clock(t, '2027-04-12T15:00');
  await sendAllPings();
  const texts = pings.map(ping => chrome.read(ping.body)).map(({ title, body }) => `${title}: ${body.split('.')[0]}`);
  assert.deepEqual(texts.sort(), ['Demo Drops: Expires on 30 April 2027', 'Demo Syrup: Expired on 31 March 2027']);
});

test('the page gets what is due at once, also at night', async t => {
  clock(t, '2027-03-05T23:30');
  const pings = pushService(t);
  const { phone, save } = await homeWithPings();
  await save({ expiry: '03/2027' });
  assert.equal((await phone('POST', '/pings')).status, 200);
  assert.equal((await phone('POST', '/pings')).status, 200);
  assert.equal(pings.length, 1);
});

test('two runs at the same moment send one ping', async t => {
  clock(t, '2027-03-01T09:00');
  const pings = pushService(t, () => new Promise(done => setTimeout(done, 50, 201)));
  const { id, save } = await homeWithPings();
  for (const name of ['One', 'Two', 'Three']) await save({ name, expiry: '03/2027' });
  await Promise.all([sendPings(id), sendPings(id), sendAllPings()]);
  assert.equal(pings.length, 3);
  assert.equal(await prisma.alert.count({ where: { sentOn: { not: null } } }), 3);
});

test('a corrected date gets its own pings, and a removed medicine gets none', async t => {
  clock(t, '2027-03-01T09:00');
  const pings = pushService(t);
  const { phone, save, chrome } = await homeWithPings();
  const { id } = await save({ expiry: '03/2027' });
  const removed = await save({ expiry: '05/2027' });
  await sendAllPings();
  await phone('PUT', `/medicines/${id}`, { ...strip, expiry: '05/2027', version: 1 });
  await phone('DELETE', `/medicines/${removed.id}`);
  clock(t, '2027-04-01T09:00');
  await sendAllPings();
  assert.equal(pings.length, 1);
  clock(t, '2027-05-01T09:00');
  await sendAllPings();
  assert.equal(pings.length, 2);
  assert.match(chrome.read(pings[1].body).body, /^Expires on 31 May 2027/);
});

test('when the push service fails, the next run tries again', async t => {
  clock(t, '2027-03-01T09:00');
  const log = t.mock.method(console, 'error', () => {});
  const answers = [500, 429, 403, 201, 201];
  const pings = pushService(t, () => answers.shift());
  const { save } = await homeWithPings();
  await save({ name: 'Private Syrup', expiry: '03/2027' });
  for (let run = 0; run < 5; run++) await sendAllPings();
  assert.equal(pings.length, 4);
  assert.equal(log.mock.callCount(), 3);
  const written = log.mock.calls.map(call => call.arguments.join(' ')).join('\n');
  assert.match(written, /fcm\.googleapis\.com answered 500/);
  assert.doesNotMatch(written, /Private|example\.com|fcm\/send/);
});

test('without the internet nothing is lost', async t => {
  clock(t, '2027-03-01T09:00');
  t.mock.method(console, 'error', () => {});
  let online = false;
  const pings = pushService(t, () => {
    if (!online) throw new TypeError('fetch failed');
    return 201;
  });
  const { save } = await homeWithPings();
  await save({ expiry: '03/2027' });
  await sendAllPings();
  online = true;
  await sendAllPings();
  await sendAllPings();
  assert.equal(pings.length, 2);
});

test('a browser that is gone is forgotten, and the others still get the ping', async t => {
  clock(t, '2027-03-01T09:00');
  const family = await home();
  const [gone, here] = [browser(), browser('https://updates.push.services.mozilla.com/wpush/v2/demo')];
  const pings = pushService(t, address => (address === gone.address ? 410 : 201));
  for (const { about } of [gone, here]) await family.phone('POST', '/pings/on', about);
  await family.save({ expiry: '03/2027' });
  await sendAllPings();
  assert.equal(pings.length, 2);
  assert.deepEqual((await prisma.device.findMany()).map(one => one.address), [here.address]);
  assert.match(here.read(pings.find(ping => ping.address === here.address).body).body, /^Expires on/);
});

test('a ping that was cut off in the middle goes out ten minutes later', async t => {
  clock(t, '2027-03-01T09:00');
  const pings = pushService(t);
  const { save } = await homeWithPings();
  const { id } = await save({ expiry: '03/2027' });
  await prisma.alert.create({ data: { medicineId: id, kind: 'expires', month: '2027-03', madeOn: new Date() } });
  await sendAllPings();
  assert.equal(pings.length, 0);
  clock(t, '2027-03-01T09:11');
  await sendAllPings();
  assert.equal(pings.length, 1);
});

test('a phone that is off gets the ping later, but never "expires" after the month', async t => {
  const pings = pushService(t);
  const { save } = await homeWithPings();
  await save({ expiry: '03/2027' });
  const day = 24 * 60 * 60;
  clock(t, '2027-03-30T12:00');
  await sendAllPings();
  clock(t, '2027-04-01T09:00');
  await sendAllPings();
  await save({ expiry: '05/2027' });
  clock(t, '2027-05-01T09:00');
  await sendAllPings();
  assert.deepEqual(pings.map(ping => Number(ping.headers.ttl)), [1.5 * day, 28 * day, 28 * day]);
});

test('each home gets only its own pings', async t => {
  clock(t, '2027-03-01T09:00');
  const [a, b] = [await homeWithPings('a@example.com'), await homeWithPings('b@example.com')];
  const pings = pushService(t);
  await a.save({ name: 'Of home A', expiry: '03/2027' });
  await b.save({ name: 'Of home B', expiry: '03/2027' });
  await sendAllPings();
  assert.equal(pings.length, 2);
  for (const ping of pings) {
    const [mine, name] = ping.address === a.chrome.address ? [a, 'Of home A'] : [b, 'Of home B'];
    assert.equal(mine.chrome.read(ping.body).title, name);
  }

  // Knowing the address of another browser is not enough to take it, to turn it off or to write to it.
  const { address } = b.chrome;
  assert.equal((await a.phone('POST', '/pings/on', b.chrome.about)).status, 409);
  assert.equal((await a.phone('POST', '/pings/find', { address })).on, false);
  assert.equal((await a.phone('POST', '/pings/test', { address })).status, 404);
  assert.equal((await a.phone('POST', '/pings/off', { address })).status, 200);
  assert.equal(pings.length, 2);
  assert.equal((await b.phone('POST', '/pings/find', { address })).on, true);
});

test('pings go on after the sign-in has ended, and stop when they are turned off', async t => {
  const pings = pushService(t);
  const { chrome, phone, save } = await homeWithPings();
  await save({ expiry: '03/2027' });
  await prisma.session.deleteMany();
  clock(t, '2027-03-01T09:00');
  await sendAllPings();
  assert.equal(pings.length, 1);
  assert.equal((await phone('POST', '/pings/off', chrome.about)).status, 401);

  const again = await homeWithPings('b@example.com');
  await again.save({ expiry: '03/2027' });
  await again.phone('POST', '/pings/off', again.chrome.about);
  await sendAllPings();
  assert.equal(pings.length, 1);
  assert.equal((await again.phone('POST', '/pings/find', again.chrome.about)).on, false);
});

test('a test ping goes to this browser only', async t => {
  const answers = [201, 500, 410];
  const pings = pushService(t, () => answers.shift());
  t.mock.method(console, 'error', () => {});
  const { chrome, phone } = await homeWithPings();
  await phone('POST', '/pings/on', browser().about);
  const send = () => phone('POST', '/pings/test', { address: chrome.address });
  assert.equal((await send()).status, 200);
  assert.deepEqual(pings.map(ping => ping.address), [chrome.address]);
  assert.equal(chrome.read(pings[0].body).body, 'This is a test. Your pings will look like this.');
  assert.equal((await send()).status, 500);
  const gone = await send();
  assert.deepEqual([gone.status, gone.message], [404, 'Pings are off in this browser. Please turn them on again.']);
  assert.equal((await phone('POST', '/pings/find', chrome.about)).on, false);
});

test('turned on twice, or a lost reply, keeps one browser', async () => {
  const { phone, chrome } = await homeWithPings();
  const answers = await Promise.all([1, 2].map(() => phone('POST', '/pings/on', chrome.about)));
  assert.deepEqual(answers.map(answer => answer.status), [201, 201]);
  assert.equal(await prisma.device.count(), 1);
  for (let i = 0; i < 19; i++) assert.equal((await phone('POST', '/pings/on', browser().about)).status, 201);
  assert.equal((await phone('POST', '/pings/on', browser().about)).status, 400);
});

test('this server writes only to the push services of browsers', async t => {
  const pings = pushService(t);
  const { phone } = await home();
  const wrong = [
    undefined,
    5,
    { not: null },
    '',
    'fcm.googleapis.com/fcm/send/demo',
    'http://fcm.googleapis.com/fcm/send/demo',
    'https://fcm.googleapis.com:8443/fcm/send/demo',
    'https://fcm.googleapis.com./fcm/send/demo',
    'https://fcm.googleapis.com.example.com/demo',
    'https://example.com/https://fcm.googleapis.com',
    'https://fcm.googleapis.com@example.com/demo',
    'https://name:word@fcm.googleapis.com/fcm/send/demo',
    'https://fcm-googleapis.com/demo',
    'https://fcm.googleapis.c\u043em/demo',
    'https://one.two.push.apple.com/demo',
    'https://push.apple.com/demo',
    'https://localhost/demo',
    'http://127.0.0.1:5478/',
    'https://[::1]/demo',
    'https://169.254.169.254/latest/meta-data',
    'file:///etc/hosts',
    `${CHROME}${'x'.repeat(1000)}`,
  ];
  for (const address of wrong) {
    for (const path of ['/pings/on', '/pings/find', '/pings/test', '/pings/off']) {
      assert.equal((await phone('POST', path, { ...browser().about, address })).status, 400, `${path} ${address}`);
    }
  }
  for (const address of [`${CHROME}demo`, 'https://web.push.apple.com/demo', 'https://wns2-sg2p.notify.windows.com/w/?token=demo']) {
    assert.equal((await phone('POST', '/pings/on', browser(address).about)).status, 201, address);
  }
  assert.equal(await prisma.device.count(), 3);
  assert.equal(pings.length, 0);
});

test('broken keys are refused when pings are turned on, not a year later', async () => {
  const { phone } = await home();
  const { about } = browser();
  const offTheCurve = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString('base64url');
  const wrong = [
    { publicKey: undefined }, { publicKey: 5 }, { publicKey: '' }, { publicKey: 'AA' }, { publicKey: 'AAAA' }, { publicKey: offTheCurve },
    { secret: undefined }, { secret: 5 }, { secret: '' }, { secret: 'AAAA' }, { secret: 'A'.repeat(50) },
  ];
  for (const more of wrong) {
    assert.equal((await phone('POST', '/pings/on', { ...about, ...more })).status, 400, JSON.stringify(more));
  }
  assert.equal(await prisma.device.count(), 0);
});

test('nobody reaches the pings without signing in, or from another website', async () => {
  const { phone, chrome } = await homeWithPings();
  const paths = ['/pings', '/pings/on', '/pings/off', '/pings/find', '/pings/test'];
  assert.equal((await device()('GET', '/pings')).status, 401);
  for (const path of paths) {
    assert.equal((await device()('POST', path, chrome.about)).status, 401, path);
    assert.equal((await phone('POST', path, chrome.about, { 'sec-fetch-site': 'cross-site' })).status, 403, path);
  }
  assert.equal(await prisma.device.count(), 1);
});

test('a server without a push key says so', async () => {
  const { phone } = await home();
  const key = process.env.PUSH_KEY;
  assert.match((await phone('GET', '/pings')).key, /^B[\w-]{86}$/);
  process.env.PUSH_KEY = '';
  const answer = await phone('GET', '/pings').finally(() => (process.env.PUSH_KEY = key));
  assert.deepEqual([answer.status, answer.message], [503, 'Pings are not set up here yet.']);
});

test('a home or a medicine that goes takes its pings along', async t => {
  clock(t, '2027-03-01T09:00');
  pushService(t);
  const { id, phone, save } = await homeWithPings();
  const medicine = await save({ expiry: '03/2027' });
  await save({ expiry: '03/2027' });
  await sendAllPings();
  assert.equal(await prisma.alert.count(), 2);
  await phone('DELETE', `/medicines/${medicine.id}`);
  assert.equal(await prisma.alert.count(), 1);
  await prisma.home.delete({ where: { id } });
  assert.deepEqual([await prisma.alert.count(), await prisma.device.count()], [0, 0]);
});
