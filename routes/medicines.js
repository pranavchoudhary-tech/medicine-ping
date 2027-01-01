import express from 'express';
import { listsNow } from '../db/lists.js';
import { addMedicine, changeMedicine, medicinesOf, removeMedicine } from '../db/medicines.js';
import { refuse } from '../errors.js';
import { answerFor } from '../rules/answer.js';
import { readBoxes } from '../rules/boxes.js';
import { asPrinted, readMonth, stage } from '../rules/dates.js';
import { isMissing } from '../rules/match.js';
import { expiryLines, nextPing } from '../rules/words.js';
import { needsHome } from './home.js';

const router = express.Router();
router.use(needsHome);

// null means "I can't read it". An empty box could also be one that was overlooked, so we ask.
function readMedicine(body) {
  const form = readBoxes(body);
  const boxes = ['ingredient', 'maker', 'batch', 'expiry'];
  const empty = boxes.filter(box => !form[box] && body[box] !== null);
  if (empty.length) refuse(400, 'This box is empty.', empty);

  for (const box of boxes) if (isMissing(form[box])) form[box] = null; // "NA" counts too
  if (form.expiry) {
    form.expiry = readMonth(form.expiry);
    if (!form.expiry) refuse(400, 'Please write the month and year, like 03/2027.', 'expiry');
  }
  return form;
}

function forScreen({ id, version, name, ingredient, maker, batch, expiry, answer }) {
  const [expires, advice] = expiryLines(expiry);
  const printed = expiry && asPrinted(expiry);
  return { id, version, name, ingredient, maker, batch, expiry: printed, expires, advice, ping: nextPing(expiry), answer };
}

// What needs a look comes first, then what expires soonest.
function urgency({ expiry, answer }) {
  if (answer.result === 'failed') return 0;
  if (stage(expiry)) return 1; // expired, or this is its last month
  return expiry && answer.result === 'not on the list' ? 3 : 2;
}
const bySoonest = (a, b) =>
  urgency(a) - urgency(b) || (a.expiry || '9999').localeCompare(b.expiry || '9999') || a.name.localeCompare(b.name);

router.get('/', async (req, res) => {
  const [medicines, lists] = await Promise.all([medicinesOf(req.homeId), listsNow()]);
  const checked = medicines.map(medicine => ({ ...medicine, answer: answerFor(medicine, lists) }));
  res.json({ medicines: checked.sort(bySoonest).map(forScreen) });
});

router.post('/', express.json(), async (req, res) => {
  const details = readMedicine(req.body);
  const { requestId } = req.body;
  if (typeof requestId !== 'string' || !/^[\w-]{8,64}$/.test(requestId)) refuse(400, 'The request ID is missing.');
  const { medicine, added } = await addMedicine(req.homeId, requestId, details);
  res.status(added ? 201 : 200).json({ id: medicine.id });
});

router.param('id', (req, res, next, id) => {
  if (!/^\d{1,9}$/.test(id)) refuse(404, 'Not found.');
  req.medicineId = Number(id);
  next();
});

router.put('/:id', express.json(), async (req, res) => {
  const details = readMedicine(req.body);
  const { version } = req.body;
  if (!Number.isInteger(version) || version > 1e9) refuse(400, 'The version is missing.');
  const { id } = await changeMedicine(req.homeId, req.medicineId, version, details);
  res.json({ id });
});

router.delete('/:id', async (req, res) => {
  await removeMedicine(req.homeId, req.medicineId);
  res.json({});
});

export default router;
