import express from 'express';
import { addHome, endSession, extendSession, findHome, homeOf, SIGNED_IN, startSession } from '../db/homes.js';
import { refuse } from '../errors.js';

const router = express.Router();
const COOKIE = 'medicine_ping';
const EMAIL = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+\.[^\s@\p{Cc}]+$/u;

// Scripts in the page can't read this cookie, and other websites can't make the browser send it.
// Only this computer may use it without https.
const settings = req => ({ httpOnly: true, sameSite: 'strict', secure: !['localhost', '127.0.0.1'].includes(req.hostname) });
const keepToken = (req, res, token) => res.cookie(COOKIE, token, { ...settings(req), maxAge: SIGNED_IN });
const tokenOf = req => (req.get('cookie') || '').match(/(?:^|; )medicine_ping=([\w-]+)/)?.[1];

// Everything about medicines goes through here. The home comes from the sign-in, never from the form.
export async function needsHome(req, res, next) {
  const token = tokenOf(req);
  const home = token && (await homeOf(token));
  if (!home) refuse(401, 'Please sign in first.');
  req.homeId = home.id;
  next();
}

function readSignIn(body) {
  const { email, password } = body || {};
  const address = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!EMAIL.test(address) || address.length > 200) refuse(400, 'Please write your email, like name@example.com.', 'email');
  if (typeof password !== 'string' || !password) refuse(400, 'Please write your password.', 'password');
  if (password.length > 200) refuse(400, 'Please use a shorter password.', 'password');
  return { email: address, password };
}

async function signOut(req) {
  const token = tokenOf(req);
  if (token) await endSession(token);
}

async function signIn(req, res, home) {
  await signOut(req);
  keepToken(req, res, await startSession(home.id));
  res.json({ email: home.email });
}

// Who is signed in here?
router.get('/', async (req, res) => {
  const token = tokenOf(req);
  const home = token && (await extendSession(token));
  if (home) keepToken(req, res, token);
  res.json({ email: home?.email ?? null });
});

// A new account. NIST asks for 15 characters when the password is the only check, and for no other rules.
router.post('/', express.json(), async (req, res) => {
  const { email, password } = readSignIn(req.body);
  if ([...password].length < 15) refuse(400, 'Please use at least 15 characters. Three words are easy to remember.', 'password');
  if (req.body.agree !== true) refuse(400, 'Please tick this box if you agree. Without it we may not keep anything.', 'agree');
  await signIn(req, res, await addHome(email, password));
});

router.post('/sign-in', express.json(), async (req, res) => {
  const { email, password } = readSignIn(req.body);
  await signIn(req, res, await findHome(email, password));
});

router.post('/sign-out', async (req, res) => {
  await signOut(req);
  res.clearCookie(COOKIE, settings(req)).json({});
});

export default router;
