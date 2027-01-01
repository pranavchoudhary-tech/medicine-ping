// Locking and signing a ping, compared with the standards.
import assert from 'node:assert/strict';
import { createECDH, createPublicKey, verify } from 'node:crypto';
import { test } from 'node:test';
import { lock, publicKey, push } from '../push.js';

process.env.PUSH_KEY = '1'.repeat(64);

test('locks the example of RFC 8291 to the same bytes', () => {
  const keys = createECDH('prime256v1');
  keys.setPrivateKey('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', 'base64url');
  const browser = {
    publicKey: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    secret: 'BTBZMqHH6r4Tts7J_aSIgg',
  };
  const locked = lock('When I grow up, I want to be a watermelon', browser, keys, Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url'));
  assert.equal(
    locked.toString('base64url'),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_' +
      'yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
  );
});

test('signs for one push service, for less than a day, and uses the note again', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2027-03-01T09:00:00+05:30') });
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (address, { headers }) => {
    seen.push(headers.authorization);
    return new Response(null, { status: 201 });
  });
  const keys = createECDH('prime256v1');
  const browser = { address: 'https://web.push.apple.com/demo', publicKey: keys.generateKeys('base64url'), secret: 'BTBZMqHH6r4Tts7J_aSIgg' };
  const after = async hours => {
    t.mock.timers.setTime(Date.parse('2027-03-01T09:00:00+05:30') + hours * 3_600_000);
    await push(browser, {}, 60);
  };
  await after(0);
  await after(10);
  await after(11.5);
  assert.equal(seen[1], seen[0]);
  assert.notEqual(seen[2], seen[0]);

  const [, head, claims, signature, key] = seen[0].match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/);
  const read = part => JSON.parse(Buffer.from(part, 'base64url'));
  assert.deepEqual(read(head), { typ: 'JWT', alg: 'ES256' });
  assert.equal(read(claims).aud, 'https://web.push.apple.com');
  assert.equal(read(claims).exp, Date.parse('2027-03-01T21:00:00+05:30') / 1000);
  assert.match(read(claims).sub, /^mailto:/);

  assert.equal(key, publicKey());
  const point = Buffer.from(key, 'base64url');
  const x = point.subarray(1, 33).toString('base64url');
  const y = point.subarray(33).toString('base64url');
  const ours = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x, y } });
  const signed = Buffer.from(`${head}.${claims}`);
  assert.ok(verify('sha256', signed, { key: ours, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')));
});
