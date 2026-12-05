const { randomUUID } = require("node:crypto");
const { readdir, readFile, writeFile } = require("node:fs/promises");
const path = require("node:path");

async function collectUrls(directory, prefix, urls) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const url = prefix + "/" + entry.name;
    if (entry.isDirectory()) {
      await collectUrls(path.join(directory, entry.name), url, urls);
    } else if (!url.endsWith(".map") && url !== "/sw.js" && url !== "/offline-sw.js") {
      urls.push(url);
    }
  }
}

async function buildOfflineWorker({ projectDir, distDir }) {
  const publicDir = path.join(projectDir, "public");
  // The worker fetches the rendered page from its public URL during installation.
  const urls = ["/"];
  await collectUrls(path.join(distDir, "static"), "/_next/static", urls);
  await collectUrls(publicDir, "", urls);

  const version = randomUUID();
  const header = `const shellCache = "pixel-cartera-shell-${version}";\nconst shellUrls = ${JSON.stringify(urls.sort())};\n`;
  const offline = await readFile(path.join(projectDir, "scripts/offline-runtime.js"), "utf8");
  const notifications = await readFile(path.join(publicDir, "sw.js"), "utf8");
  await writeFile(path.join(publicDir, "offline-sw.js"), header + offline + "\n" + notifications);
  console.log(`Cartera sin conexión: ${urls.length} recursos, versión ${version}.`);
}

module.exports = { buildOfflineWorker };
