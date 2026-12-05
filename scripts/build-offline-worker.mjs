import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// Pair the production HTML with the exact chunks and public assets it uses.
const files = new Map([["/", ".next/server/app/index.html"]]);
async function collect(directory, url) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    const key = url + "/" + entry.name;
    if (entry.isDirectory()) await collect(file, key);
    else if (!key.endsWith(".map") && !["/offline-sw.js", "/sw.js"].includes(key)) files.set(key, file);
  }
}
await collect(".next/static", "/_next/static");
await collect("public", "");
const urls = [...files.keys()].sort();
const digest = createHash("sha256");
for (const url of urls) digest.update(url).update(await readFile(files.get(url)));
const offline = await readFile("scripts/offline-runtime.js", "utf8");
const notifications = await readFile("public/sw.js", "utf8");
const version = digest.update(offline).update(notifications).digest("hex").slice(0, 20);
const header = `const shellCache = "pixel-cartera-shell-${version}";\nconst shellUrls = ${JSON.stringify(urls)};\n`;
await writeFile("public/offline-sw.js", header + offline + "\n" + notifications);
console.log(`Cartera sin conexión: ${urls.length} recursos, versión ${version}.`);
