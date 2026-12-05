const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const script = readFileSync(join(__dirname, "../public/sw.js"), "utf8");

function startWorker(delivered, showNotification) {
  const listeners = {};
  const origin = "https://wallet.example";
  const cache = {
    match: async key => delivered.has(key) ? new Response(delivered.get(key)) : undefined,
    put: async (key, response) => delivered.set(key, await response.text()),
  };
  vm.runInNewContext(script, {
    URL, Response, caches: { open: async () => cache },
    self: {
      location: { origin },
      registration: { scope: origin + "/", showNotification },
      addEventListener: (type, fn) => { listeners[type] = fn; },
    },
  });
  return async (expenses, month = "2026-12", limit = 200000) => {
    let done, result;
    listeners.message({
      origin, data: { type: "budget-alert", month, expenses, limit },
      ports: [{ postMessage: value => { result = value; } }],
      waitUntil: promise => { done = promise; },
    });
    await done;
    return result;
  };
}

test("avisa desde el 80 %, distingue el exceso por un centavo y recuerda el mes tras reiniciar", async () => {
  const delivered = new Map();
  const tags = [];
  const notify = async (_, options) => { tags.push(options.tag); };
  let send = startWorker(delivered, notify);
  await send(159999);
  assert.deepEqual(tags, []);
  await Promise.all([send(160000), send(160000)]);
  await send(200000);
  assert.deepEqual(tags, ["pixel-cartera-2026-12-1"]);
  send = startWorker(delivered, notify);
  await send(160000);
  await send(200001);
  await send(180000);
  await send(200001);
  await send(200001, "2027-01");
  assert.deepEqual(tags, ["pixel-cartera-2026-12-1", "pixel-cartera-2026-12-2", "pixel-cartera-2027-01-2"]);
});

test("un fallo de entrega permite reintentar el mismo aviso", async () => {
  const delivered = new Map();
  let calls = 0;
  const send = startWorker(delivered, async () => {
    if (++calls === 1) throw new Error("Notificación no disponible");
  });
  assert.equal(await send(160000), false);
  assert.equal(delivered.size, 0);
  assert.equal(await send(160000), true);
  assert.equal(delivered.size, 1);
});
