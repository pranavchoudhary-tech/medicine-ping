import { refuse } from '../errors.js';
import { prisma } from './client.js';

const MOST = 200;

// Every query here has the home in it. Without it, one family could see the medicines of another.
export const medicinesOf = homeId => prisma.medicine.findMany({ where: { homeId } });

export async function addMedicine(homeId, requestId, details) {
  if ((await prisma.medicine.count({ where: { homeId } })) >= MOST) refuse(400, `You can save up to ${MOST} medicines.`);
  // The same request ID again means that Save was tapped twice, or that our first reply got lost.
  const { count } = await prisma.medicine.createMany({ data: [{ homeId, requestId, ...details }], skipDuplicates: true });
  const medicine = await prisma.medicine.findUnique({ where: { homeId_requestId: { homeId, requestId } } });
  return { medicine, added: count === 1 };
}

// Two phones can correct the same medicine. Only a change that started from the newest details counts.
export async function changeMedicine(homeId, id, version, details) {
  const { count } = await prisma.medicine.updateMany({
    where: { id, homeId, version },
    data: { ...details, version: { increment: 1 } },
  });
  const medicine = await prisma.medicine.findFirst({ where: { id, homeId } });
  if (!medicine) refuse(404, 'Not found.');
  if (!count) refuse(409, 'Someone changed this medicine in the meantime. These are the newest details.');
  return medicine;
}

export async function removeMedicine(homeId, id) {
  const { count } = await prisma.medicine.deleteMany({ where: { id, homeId } });
  if (!count) refuse(404, 'Not found.');
}
