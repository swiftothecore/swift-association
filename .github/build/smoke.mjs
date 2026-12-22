// Opens the stripped site in a real browser and plays a page of it, before it is published.
//
//   node .github/build/smoke.mjs [dir]      (default: _site)
//
// CHROME can point at any Chromium-based browser; without it, installed Chrome is used.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = resolve(process.argv[2] || join(HERE, "../../_site"));
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
  ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg",
};

// GitHub Pages in miniature: folders answer with their index, anything missing with 404.html.
const server = createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://x");
  let file = join(SITE, decodeURIComponent(pathname));
  if (file !== SITE && !file.startsWith(SITE + sep)) return res.writeHead(403).end();
  try {
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith("/")) return res.writeHead(301, { location: pathname + "/" + search }).end();
      file = join(file, "index.html");
    }
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/html" }).end(await readFile(join(SITE, "404.html")));
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const HOME = `http://localhost:${server.address().port}`;

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });

async function visit(name, steps, { missing = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  // Nothing outside the site itself: no visitor counted, no failure that isn't ours.
  await context.route((url) => url.origin !== HOME, (route) => route.fulfill({ status: 200, body: "" }));
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const wrong = [];
  page.on("pageerror", (e) => wrong.push(`threw: ${e.stack || e}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !(missing && /404/.test(m.text()))) wrong.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && !(missing && r.request().isNavigationRequest())) wrong.push(`${r.status()}: ${r.url()}`);
  });
  try {
    await steps(page, context);
    assert.deepEqual(wrong, []);
    console.log(`ok    ${name}`);
  } catch (e) {
    process.exitCode = 1;
    console.error(`FAIL  ${name}\n${e.message}\n${wrong.join("\n")}`);
  }
  await context.close();
}

const visits = [];
visits.push(visit("a page of the game can be answered", async (page) => {
  await page.goto(`${HOME}/?intro=0&word=love`);
  const input = page.locator("#songInput");
  await input.waitFor({ state: "visible" });
  await input.click();
  // Not a song with "love" in its title: the page refuses those. And it is the score that is
  // checked, because a page that runs out of time names plenty of songs in its verdict too.
  await page.keyboard.type("Cruel Summer");
  await page.keyboard.press("Enter");
  await page.getByText(/\b1 correct so far/).waitFor({ state: "attached" });
}));

visits.push(visit("a panel's address opens its panel", async (page) => {
  await page.goto(`${HOME}/glossary`);
  await page.waitForURL(`${HOME}/glossary`);
  await page.locator("#glossaryBody > *").first().waitFor();
}, { missing: true }));

visits.push(visit("the searcher finds a lyric", async (page) => {
  await page.goto(`${HOME}/search/`);
  await page.locator("#q").fill("cardigan");
  await page.locator("mark", { hasText: /cardigan/i }).first().waitFor();
}));

visits.push(visit("a dead link gets the 404 page", async (page) => {
  await page.goto(`${HOME}/no-such-page`);
  assert.match(await page.title(), /not found/i);
}, { missing: true }));

visits.push(visit("the service worker saves the game for offline", async (page, context) => {
  await page.goto(`${HOME}/?intro=0`);
  await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 60000 });
  await context.setOffline(true);
  await page.goto(`${HOME}/?word=love`);
  await page.locator("#songInput").waitFor({ state: "visible" });
}));

await Promise.all(visits);
await browser.close();
server.close();
