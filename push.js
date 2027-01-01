// Hands one ping to the push service of a browser. Node's own crypto is enough for that:
// RFC 8291 locks the text, so only that browser can read it, and RFC 8292 signs that it comes from us.
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';

const CURVE = 'prime256v1';
const CONTACT = 'mailto:push@example.com'; // a placeholder until the app goes online
const HOUR = 60 * 60;

const text64 = bytes => Buffer.from(bytes).toString('base64url');

// PUSH_KEY in .env is our private key. The public one belongs to it, and every browser with pings knows it.
function ourPoint() {
  const keys = createECDH(CURVE);
  keys.setPrivateKey(process.env.PUSH_KEY, 'hex');
  return keys.getPublicKey();
}
export const publicKey = () => text64(ourPoint());

const notes = new Map();

// The signed note is good for 12 hours and is used again, because Apple doesn't want a new one for each ping.
function noteFor(service) {
  const now = Math.floor(Date.now() / 1000);
  const last = notes.get(service);
  if (last?.end > now + HOUR) return last.note;

  const point = ourPoint();
  const key = createPrivateKey({
    format: 'jwk',
    key: {
      kty: 'EC',
      crv: 'P-256',
      d: text64(Buffer.from(process.env.PUSH_KEY, 'hex')),
      x: text64(point.subarray(1, 33)),
      y: text64(point.subarray(33)),
    },
  });
  const end = now + 12 * HOUR;
  const claims = [{ typ: 'JWT', alg: 'ES256' }, { aud: service, exp: end, sub: CONTACT }]
    .map(part => text64(JSON.stringify(part)))
    .join('.');
  const signature = sign('sha256', Buffer.from(claims), { key, dsaEncoding: 'ieee-p1363' });
  const note = `vapid t=${claims}.${text64(signature)}, k=${text64(point)}`;
  notes.set(service, { note, end });
  return note;
}

function newKeys() {
  const keys = createECDH(CURVE);
  keys.generateKeys();
  return keys;
}

// Each ping gets new keys and a new salt. Only the test brings its own, to compare with the example in the standard.
export function lock(text, device, keys = newKeys(), salt = randomBytes(16)) {
  const theirs = Buffer.from(device.publicKey, 'base64url');
  const ours = keys.getPublicKey();
  const derive = (secret, extra, info, length) => Buffer.from(hkdfSync('sha256', secret, extra, info, length));

  const info = Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours]);
  const shared = derive(keys.computeSecret(theirs), Buffer.from(device.secret, 'base64url'), info, 32);
  const key = derive(shared, salt, 'Content-Encoding: aes128gcm\0', 16);
  const nonce = derive(shared, salt, 'Content-Encoding: nonce\0', 12);

  const cipher = createCipheriv('aes-128-gcm', key, nonce);
  const locked = [cipher.update(`${text}\x02`, 'utf8'), cipher.final(), cipher.getAuthTag()]; // 2 marks the end
  const blockSize = Buffer.from([0, 0, 16, 0]); // 4096
  return Buffer.concat([salt, blockSize, Buffer.from([ours.length]), ours, ...locked]);
}

// True when the service took the ping, false when this browser is gone for good. Anything else is an error.
// "seconds" is how long the service may keep it for a phone that is off.
export async function push(device, message, seconds) {
  const { origin, host } = new URL(device.address);
  const answer = await fetch(device.address, {
    method: 'POST',
    headers: {
      authorization: noteFor(origin),
      'content-encoding': 'aes128gcm',
      'content-type': 'application/octet-stream',
      ttl: String(seconds),
    },
    body: lock(JSON.stringify(message), device),
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });
  await answer.body?.cancel();
  if (answer.status === 404 || answer.status === 410) return false;
  if (!answer.ok) throw new Error(`${host} answered ${answer.status}`);
  return true;
}
