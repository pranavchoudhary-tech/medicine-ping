import { refuse } from '../errors.js';
import { inWords, monthBefore } from '../rules/dates.js';
import { prisma } from './client.js';

// Saves one monthly list, all of it or nothing.
export function saveList({ month, sample, entries }) {
  const now = new Date();
  const keys = entries.map(entry => entry.key);

  return prisma.$transaction(async db => {
    // Two runs can save the same month at the same moment. The update makes the second one wait.
    await db.listMonth.createMany({ data: [{ month, sample, loadedOn: now }], skipDuplicates: true });
    const { id } = await db.listMonth.update({
      where: { month_sample: { month, sample } },
      data: { loadedOn: now },
    });

    const before = await db.listEntry.count({ where: { monthId: id, removedOn: null } });
    const removed = await db.listEntry.updateMany({
      where: { monthId: id, removedOn: null, key: { notIn: keys } },
      data: { removedOn: now },
    });
    // This looks like a broken page and not like a correction, so everything is undone.
    if (!sample && removed.count > before / 2) {
      refuse(400, `${removed.count} of ${before} entries are suddenly gone or changed.`);
    }

    const added = await db.listEntry.createMany({
      data: entries.map(entry => ({ ...entry, monthId: id })),
      skipDuplicates: true,
    });
    await db.listEntry.updateMany({
      where: { monthId: id, removedOn: { not: null }, key: { in: keys } },
      data: { removedOn: null },
    });
    return { added: added.count, removed: removed.count };
  });
}

// Which government lists we have. The range goes back from the newest one until a month is missing,
// so the app never says that it checked a list it doesn't have.
export async function listsLoaded() {
  const lists = await prisma.listMonth.findMany({ where: { sample: false }, orderBy: { month: 'desc' } });
  if (!lists.length) return { months: [], checked: null, loadedOn: null };

  const months = lists.map(list => list.month);
  let from = months[0];
  while (months.includes(monthBefore(from))) from = monthBefore(from);
  return { months, checked: `${inWords(from)} to ${inWords(months[0])}`, loadedOn: lists[0].loadedOn };
}

// What a medicine is compared with.
export async function listsNow() {
  const [{ checked }, entries] = await Promise.all([listsLoaded(), allEntries()]);
  return { checked, entries };
}

let kept = { version: null, entries: [] };

// The entries stay in memory. Reading all of them for every check would use up the free online database.
export async function allEntries() {
  const lists = await prisma.listMonth.findMany({ orderBy: { id: 'asc' } });
  // Every save changes the time of its list, so the next check reads the new entries.
  const version = lists.map(list => `${list.id} ${list.loadedOn.getTime()}`).join();
  if (version !== kept.version) {
    const entries = await prisma.listEntry.findMany({ include: { month: true }, orderBy: { month: { month: 'desc' } } });
    kept = { version, entries };
  }
  return kept.entries;
}
