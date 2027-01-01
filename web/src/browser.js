// What only the browser can do for the pings: ask for the permission, and give this browser an address.
import { ask } from './api.js';

const possible = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function findAddress() {
  const worker = possible && (await navigator.serviceWorker.getRegistration());
  return worker ? worker.pushManager.getSubscription() : null;
}

// This browser gets no more pings, and the ones that still show go away too, because they name medicines.
async function forget(subscription) {
  await subscription.unsubscribe();
  const worker = await navigator.serviceWorker.getRegistration();
  for (const ping of await worker.getNotifications()) ping.close();
}

// What is due goes out at once. If this fails, the server sends it within the hour.
export const sendDue = () => ask('/pings', 'POST').catch(() => {});

// Pings are only "on" when our server knows this browser, for the home that is signed in now.
export async function lookUp() {
  if (!possible) return 'impossible';
  if (Notification.permission === 'denied') return 'blocked';
  const subscription = await findAddress();
  if (!subscription) return 'off';
  const { on } = await ask('/pings/find', 'POST', { address: subscription.endpoint });
  // It was turned on for another home. Nothing of that home may show up here any more.
  if (!on) await forget(subscription);
  return on ? 'on' : 'off';
}

// A browser gets its address in about a second. Only a brand-new one needs longer, and behind some firewalls it waits forever.
async function waitFor(job, say) {
  const slow = setTimeout(say, 3000, 'The first time, this can take a minute.');
  const tooLong = new Promise((_, stop) => setTimeout(stop, 60_000, new Error('The push service does not answer.')));
  return Promise.race([job, tooLong]).finally(() => clearTimeout(slow));
}

// "say" shows a line under the button.
export async function turnOn(say) {
  if (Notification.permission === 'default') say('Your browser asks you now. Please choose "Allow".');
  // This comes first, because Safari only asks right after a tap.
  const answer = await Notification.requestPermission();
  say('');
  if (answer !== 'granted') return answer === 'denied' ? 'blocked' : 'off';

  const { key } = await ask('/pings');
  await navigator.serviceWorker.register('/sw.js');
  const { pushManager } = await navigator.serviceWorker.ready;
  // A new address each time, so an old one can't stay with another home.
  await (await pushManager.getSubscription())?.unsubscribe();
  const subscription = await waitFor(pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }), say);
  const { endpoint, keys } = subscription.toJSON();
  await ask('/pings/on', 'POST', { address: endpoint, publicKey: keys.p256dh, secret: keys.auth });
  sendDue();
  return 'on';
}

export async function turnOff() {
  const subscription = await findAddress();
  if (!subscription) return lookUp();
  try {
    await ask('/pings/off', 'POST', { address: subscription.endpoint });
  } catch (error) {
    // Signed out already. Then the server forgets this browser when the next ping comes back.
    if (error.status !== 401) throw error;
  }
  await forget(subscription);
  return 'off';
}

export async function sendTest() {
  const subscription = await findAddress();
  if (!subscription) return lookUp();
  await ask('/pings/test', 'POST', { address: subscription.endpoint });
  return 'on';
}
