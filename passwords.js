import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

// Argon2id with the settings that OWASP names. Each try needs 19 MB, so guessing millions of passwords is slow.
const SETTINGS = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };
const makeHash = promisify(argon2);
const hashOf = (password, salt) => makeHash('argon2id', { ...SETTINGS, message: password.normalize('NFKC'), nonce: salt });

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await hashOf(password, salt)).toString('hex')}`;
}

export async function samePassword(password, stored) {
  const [salt, hash] = stored.split(':').map(part => Buffer.from(part, 'hex'));
  return timingSafeEqual(hash, await hashOf(password, salt));
}
