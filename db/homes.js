import { createHash, randomBytes } from 'node:crypto';
import { refuse } from '../errors.js';
import { hashPassword, samePassword } from '../passwords.js';
import { prisma } from './client.js';

// People open this app rarely, so a sign-in lasts long: 90 days after the last visit.
export const SIGNED_IN = 90 * 24 * 60 * 60 * 1000;
const TRIES = 10;
const WAIT = 15 * 60 * 1000;

const later = time => new Date(Date.now() + time);
const keyOf = token => createHash('sha256').update(token).digest('hex');

export async function addHome(email, password) {
  const home = { email, passwordHash: await hashPassword(password), agreedOn: new Date() };
  const { count } = await prisma.home.createMany({ data: [home], skipDuplicates: true });
  if (!count) refuse(409, 'There is already an account with this email. Please sign in.', 'email');
  return prisma.home.findUnique({ where: { email } });
}

export async function findHome(email, password) {
  const home = await prisma.home.findUnique({ where: { email } });
  if (home) await countTry(home.id);
  if (!home || !(await samePassword(password, home.passwordHash))) refuse(401, 'The email or the password is not right.');
  await prisma.home.update({ where: { id: home.id }, data: { tries: 0 } });
  return home;
}

// Counted before the password is checked, so a hundred tries at the same moment can't slip through.
async function countTry(id) {
  await prisma.home.updateMany({ where: { id, triesSince: { lt: later(-WAIT) } }, data: { tries: 0, triesSince: new Date() } });
  const { tries } = await prisma.home.update({ where: { id }, data: { tries: { increment: 1 } }, select: { tries: true } });
  if (tries > TRIES) refuse(429, 'Too many wrong passwords. Please try again in 15 minutes.');
}

// The browser keeps the token. We keep only a hash of it.
export async function startSession(homeId) {
  const token = randomBytes(32).toString('base64url');
  await prisma.session.deleteMany({ where: { endsOn: { lt: new Date() } } });
  await prisma.session.create({ data: { key: keyOf(token), homeId, endsOn: later(SIGNED_IN) } });
  return token;
}

export async function endSession(token) {
  await prisma.session.deleteMany({ where: { key: keyOf(token) } });
}

// Every visit starts the 90 days again.
export async function extendSession(token) {
  await prisma.session.updateMany({ where: { key: keyOf(token), endsOn: { gt: new Date() } }, data: { endsOn: later(SIGNED_IN) } });
  return homeOf(token);
}

export async function homeOf(token) {
  const session = await prisma.session.findFirst({
    where: { key: keyOf(token), endsOn: { gt: new Date() } },
    select: { home: { select: { id: true, email: true } } },
  });
  return session?.home;
}
