// The browser keeps this small program, so a ping shows up also when no page of Medicine Ping is open.
self.addEventListener('push', event => {
  const { title, body, tag, page } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, { body, tag, icon: '/icon.png', data: page }));
});

// A tap on a ping opens the medicine, in a new tab, so nothing that is half typed gets lost.
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data));
});
