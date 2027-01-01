import { prisma } from './client.js';

const TEN_MINUTES = 10 * 60 * 1000;

// A ping is written down before it goes out. The unique rule on medicine, kind and month lets only one run
// do that, so two runs at the same moment can't send the same ping twice.
export async function claim(alert) {
  // No sent date after ten minutes means that the app was stopped in the middle. Then it may go out again.
  await prisma.alert.deleteMany({ where: { ...alert, sentOn: null, madeOn: { lt: new Date(Date.now() - TEN_MINUTES) } } });
  const { count } = await prisma.alert.createMany({ data: [{ ...alert, madeOn: new Date() }], skipDuplicates: true });
  return count === 1;
}

export const markSent = alert => prisma.alert.updateMany({ where: alert, data: { sentOn: new Date() } });

export const giveBack = alert => prisma.alert.deleteMany({ where: alert });
