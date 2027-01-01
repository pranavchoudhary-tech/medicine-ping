import { refuse } from '../errors.js';
import { prisma } from './client.js';

const MOST = 20;

export const devicesOf = homeId => prisma.device.findMany({ where: { homeId } });

export async function homesWithPings() {
  const homes = await prisma.home.findMany({ where: { devices: { some: {} } }, select: { id: true } });
  return homes.map(home => home.id);
}

export const findDevice = (homeId, address) => prisma.device.findFirst({ where: { homeId, address } });

// The same address again means that our first reply got lost. The address of another home stays with that home.
export async function addDevice(homeId, device) {
  if ((await prisma.device.count({ where: { homeId } })) >= MOST) refuse(400, `Pings can be on in up to ${MOST} browsers.`);
  await prisma.device.createMany({ data: [{ homeId, ...device }], skipDuplicates: true });
  if (!(await findDevice(homeId, device.address))) refuse(409, 'This browser belongs to another home. Please try again.');
}

export const removeDevice = (homeId, address) => prisma.device.deleteMany({ where: { homeId, address } });
