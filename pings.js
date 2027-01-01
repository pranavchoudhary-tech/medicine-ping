// Sends the pings: one when the last month of a medicine starts, and one when it has expired.
import { claim, giveBack, markSent } from './db/alerts.js';
import { devicesOf, homesWithPings, removeDevice } from './db/devices.js';
import { medicinesOf } from './db/medicines.js';
import { push } from './push.js';
import { hourNow, keepFor, stage } from './rules/dates.js';
import { pingText } from './rules/words.js';

const log = error => console.error(new Date().toISOString(), 'A ping was not sent:', error.message);

// False means that this browser is gone for good, so we forget it.
export async function sendTo(device, message, seconds) {
  const taken = await push(device, message, seconds);
  if (!taken) await removeDevice(device.homeId, device.address);
  return taken;
}

// Everything that is due in one home today and did not go out yet.
export async function sendPings(homeId) {
  const devices = await devicesOf(homeId);
  if (!devices.length) return;

  for (const { id, name, expiry } of await medicinesOf(homeId)) {
    const alert = { medicineId: id, kind: stage(expiry), month: expiry };
    if (!alert.kind || !(await claim(alert))) continue;

    const message = { title: name, body: pingText(expiry), tag: `${alert.kind}-${id}`, page: `/#medicines/${id}` };
    const results = await Promise.allSettled(devices.map(device => sendTo(device, message, keepFor(expiry))));
    for (const { reason } of results) if (reason) log(reason);
    // One browser of the home is enough. If none took it, the next run tries again.
    await (results.some(result => result.value) ? markSent(alert) : giveBack(alert));
  }
}

// Every home, but only from 9 in the morning to 9 in the evening. Nobody wants a ping at night.
export async function sendAllPings() {
  const hour = hourNow();
  if (hour < 9 || hour >= 21) return;
  for (const homeId of await homesWithPings()) await sendPings(homeId).catch(log);
}

// Looks once an hour, and right after the start, so a day on which the app was off is caught up.
export function startPings() {
  const look = () => sendAllPings().catch(log);
  setInterval(look, 60 * 60 * 1000);
  look();
}
