import { ECDH } from 'node:crypto';
import express from 'express';
import { addDevice, findDevice, removeDevice } from '../db/devices.js';
import { refuse } from '../errors.js';
import { sendPings, sendTo } from '../pings.js';
import { publicKey } from '../push.js';
import { TEST_PING } from '../rules/words.js';
import { needsHome } from './home.js';

const router = express.Router();
router.use(needsHome, express.json());

// The push services of Chrome (two), Firefox, Safari and Edge. This server writes to no other address,
// so nobody can use it to reach something else.
const SERVICES = [
  'https://fcm\\.googleapis\\.com',
  'https://jmt17\\.google\\.com',
  'https://updates\\.push\\.services\\.mozilla\\.com',
  'https://[\\w-]+\\.push\\.apple\\.com',
  'https://[\\w-]+\\.notify\\.windows\\.com',
];
const KNOWN = new RegExp(`^(${SERVICES.join('|')})$`);

// A browser is known by its address at the push service, which nobody can guess.
function readAddress(body) {
  const { address } = body || {};
  const url = typeof address === 'string' && address.length <= 1000 && URL.parse(address);
  if (!url || !KNOWN.test(url.origin) || url.username || url.password) refuse(400, 'Pings do not work in this browser yet.');
  return url.href;
}

// A broken key would only show when the first ping goes out, and that can be a year later.
function readKeys(body) {
  try {
    const point = ECDH.convertKey(body.publicKey, 'prime256v1', 'base64url', undefined, 'uncompressed');
    const secret = Buffer.from(body.secret, 'base64url');
    if (point.length === 65 && secret.length === 16) {
      return { publicKey: point.toString('base64url'), secret: secret.toString('base64url') };
    }
  } catch {
    // not a point on this curve, or not text
  }
  refuse(400, 'The keys of this browser are not right.');
}

// What a browser needs before it can turn pings on.
router.get('/', (req, res) => {
  if (!process.env.PUSH_KEY) refuse(503, 'Pings are not set up here yet.');
  res.json({ key: publicKey() });
});

// The page asks for this after a save, so nobody waits for the next hour.
router.post('/', async (req, res) => {
  await sendPings(req.homeId);
  res.json({});
});

router.post('/find', async (req, res) => {
  res.json({ on: Boolean(await findDevice(req.homeId, readAddress(req.body))) });
});

router.post('/on', async (req, res) => {
  const address = readAddress(req.body);
  await addDevice(req.homeId, { address, ...readKeys(req.body) });
  res.status(201).json({});
});

router.post('/off', async (req, res) => {
  await removeDevice(req.homeId, readAddress(req.body));
  res.json({});
});

router.post('/test', async (req, res) => {
  const device = await findDevice(req.homeId, readAddress(req.body));
  if (!device || !(await sendTo(device, TEST_PING, 60))) refuse(404, 'Pings are off in this browser. Please turn them on again.');
  res.json({});
});

export default router;
