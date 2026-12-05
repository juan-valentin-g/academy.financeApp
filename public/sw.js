// Each origin has one active worker. Serialize requests from all open tabs.
let pendingAlerts = Promise.resolve();
const deliveryCache = "pixel-cartera-budget-alerts-v1";

self.addEventListener("message", event => {
  const data = event.data;
  if (data?.type !== "budget-alert" || event.origin !== self.location.origin) return;
  const reply = event.ports[0];
  const delivery = pendingAlerts.then(() => deliver(data));
  pendingAlerts = delivery.catch(() => {});
  event.waitUntil(delivery.then(() => reply?.postMessage(true), () => reply?.postMessage(false)));
});

async function deliver({ month, expenses, limit }) {
  if (!/^\d{4}-\d{2}$/.test(month) || !Number.isSafeInteger(expenses)
    || !Number.isSafeInteger(limit) || limit <= 0) return;
  const level = expenses > limit ? 2 : expenses >= Math.ceil(limit * 0.8) ? 1 : 0;
  if (!level) return;

  const cache = await caches.open(deliveryCache);
  const key = new URL("budget-alerts/" + month, self.registration.scope).href;
  const previous = await cache.match(key);
  if (previous && Number(await previous.text()) >= level) return;

  const money = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
  const tag = "pixel-cartera-" + month + "-" + level;
  const title = level === 2 ? "Presupuesto mensual excedido" : "Alcanzaste el 80 % de tu presupuesto";
  const body = level === 2
    ? "Superaste tu límite mensual por " + money.format((expenses - limit) / 100) + "."
    : "Has gastado " + money.format(expenses / 100) + ". Te quedan " + money.format((limit - expenses) / 100) + " este mes.";

  await self.registration.showNotification(title, { body, tag, icon: "/art/chest.png", lang: "es-MX" });
  await cache.put(key, new Response(String(level)));
}

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const wallet = windows.find(client => new URL(client.url).pathname === new URL(self.registration.scope).pathname);
    if (wallet) await wallet.focus();
    else await self.clients.openWindow(self.registration.scope);
  })());
});
