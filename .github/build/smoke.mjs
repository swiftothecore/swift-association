// Opens the stripped site in a real browser and plays a page of it, before it is published.
//
//   node .github/build/smoke.mjs [dir]      (default: _site)
//
// CHROME can point at any Chromium-based browser; without it, installed Chrome is used.
import assert from "node:assert/strict";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright-core";
import { servePages } from "./pages.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = resolve(process.argv[2] || join(HERE, "../../_site"));
const server = await servePages(SITE);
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
}));

visits.push(visit("and with a slash on the end, which has no file", async (page) => {
  await page.goto(`${HOME}/glossary/`);
  await page.waitForURL(`${HOME}/glossary`);
  await page.locator("#glossaryBody > *").first().waitFor();
}, { missing: true }));

// The links the game copies. Each is sent on to the game with the right thing up and a clean address.
visits.push(visit("a dare opens its challenge", async (page) => {
  await page.goto(`${HOME}/dare/vanishing-word`);
  await page.locator(".sent-sheet", { hasText: "Vanishing Word" }).waitFor();
  assert.equal(page.url(), `${HOME}/`);
}));

visits.push(visit("a bonus game's link opens its game", async (page) => {
  await page.goto(`${HOME}/play/so-many-signs`);
  await page.locator(".sent-sheet", { hasText: "So Many Signs" }).waitFor();
  assert.equal(page.url(), `${HOME}/`);
}));

visits.push(visit("a copied Daily ties the friend's tag to the ticket", async (page) => {
  // Today's number, give or take a time zone: a day behind is still spoken of, and a day ahead is still kept.
  const { LAUNCH_DATE } = await import(pathToFileURL(join(SITE, "js/config.js")));
  const no = Math.floor((Date.now() - Date.parse(LAUNCH_DATE)) / 864e5) + 1;
  await page.goto(`${HOME}/daily?${no}abcdxfghijkls97`);
  await page.locator("#friendTag").waitFor({ state: "attached" });
  assert.equal(page.url(), `${HOME}/`);
}));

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
  await page.goto(`${HOME}/dare/vanishing-word`);
  await page.locator(".sent-sheet", { hasText: "Vanishing Word" }).waitFor();
}));

await Promise.all(visits);
await browser.close();
server.close();
