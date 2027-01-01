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

// Six pages at a time. All of them at once left GitHub's small machine loading some for longer than the twenty seconds
// a step is given, and a slow page looked the same as a broken one.
let places = 6;
const queue = [];
const place = () => (places > 0 ? (places--, Promise.resolve()) : new Promise((go) => queue.push(go)));
const leave = () => { const next = queue.shift(); if (next) next(); else places++; };

async function visit(name, steps, { missing = false, firstVisit = false } = {}) {
  await place();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: firstVisit ? "block" : "allow" });
  // Nothing outside the site itself: no visitor counted, no failure that isn't ours.
  await context.route((url) => url.origin !== HOME, (route) => route.fulfill({ status: 200, body: "" }));
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const wrong = [];
  page.on("pageerror", (e) => wrong.push(`threw: ${e.stack || e}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !(missing && /404/.test(m.text()))) wrong.push(`console: ${m.text()} ${m.location().url}`);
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
    // Pinned to the run's own page, where it can be read without opening the log.
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=${name}::${[e.message, ...wrong].join("%0A").replaceAll("\n", "%0A")}`);
  }
  await context.close();
  leave();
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

// Somebody from a search, who has never been here: the page is the About page, under its own name, until they leave it.
visits.push(visit("the About page opens from a search, and leads to the game", async (page) => {
  await page.goto(`${HOME}/about`);
  await page.locator("#screen-about.active .about-play button").first().waitFor();
  assert.match(await page.title(), /^About/);
  assert.equal(new URL(page.url()).pathname, "/about");
  assert.equal(await page.locator("#firstRun.open").count(), 0, "nothing stands over what they came to read");
  await page.locator("#aboutBody button").first().click();
  await page.waitForURL(`${HOME}/`);
  assert.ok(!/^About/.test(await page.title()), "the game has its own name back");
  await page.locator("#firstRun.open").waitFor();   // never been here, so the welcome was only put off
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

// The links the game copies. Each is sent on to the game with the right thing up, what the friend did, and a clean address.
for (const [name, path, title, tag] of [
  ["a dare", "dare/vanishing-word?11", "Vanishing Word", "a friend got 11 of 13, your turn"],
  ["a dare from before they said a score", "dare/vanishing-word", "Vanishing Word", "from a friend, your turn"],
  ["a bonus game", "play/spot-the-slip?8", "Spot the Slip", "a friend got 8 of 10, your turn"],
  ["an album written out", "play/track-by-track?e21.11240", "1989, all 21 tracks", "a friend took 1:52.40, your turn"],
  ["a Ruthless run", "ruthless?verse-2.16435", "verse 2 only", "a friend took 2:44.35, your turn"],
  ["a word", "word/gold", "gold", "from a friend, your turn"],
  ["an album", "album/lover?11-hard", "Lover", "a friend got 11 of 13, on Hard"],
  ["a guest", "guest/olivia-rodrigo?9-normal", "Olivia Rodrigo", "a friend got 9 of 13, on Normal"],
  ["an Infinite run", "infinite?60-easy", "Three lives", "a friend got to page 60, on Easy"],
]) visits.push(visit(`${name} opens on its own sheet`, async (page) => {
  await page.goto(`${HOME}/${path}`);
  await page.locator(".sent-sheet", { hasText: title }).waitFor();
  assert.equal(await page.locator(".sent-sheet .friend-tag svg").getAttribute("aria-label"), tag);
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

// A shared search: its page has the word on its card, and sends a person to the lines, searched as the link says.
visits.push(visit("a word sent from the searcher shows itself and opens its search", async (page) => {
  const html = await (await page.request.get(`${HOME}/search/don_t`)).text(), image = /property="og:image" content="https:\/\/swiftassociation\.com([^"]+)"/.exec(html)[1];
  assert.match(html, /property="og:title" content="“don’t” is in \d+ Taylor Swift songs"/);
  assert.equal((await page.request.get(HOME + image)).headers()["content-type"], "image/jpeg");
  await page.goto(`${HOME}/search/don_t?mode=exact`);
  await page.locator("mark", { hasText: /don[’']t/i }).first().waitFor();
  assert.equal(await page.locator("#q").inputValue(), "don't");
  assert.equal(await page.locator('[data-mode="exact"]').getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://swiftassociation.com/search/don_t?mode=exact");
}));

// A word with a page a search engine lists: the searcher, at the word's own address until the search is for something else.
visits.push(visit("a word's own page is the searcher, and the A to Z leads to it", async (page) => {
  await page.goto(`${HOME}/words/`);
  await page.locator('a[href="/search/gold"]').click();
  await page.locator("mark", { hasText: /gold/i }).first().waitFor();
  assert.equal(page.url(), `${HOME}/search/gold`);
  assert.match(await page.title(), /^\d+ Taylor Swift songs with the word “gold”/);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://swiftassociation.com/search/gold");
  await page.locator("#moreWords a").first().waitFor();
  await page.locator("#q").fill("cardigan");
  await page.waitForURL(`${HOME}/search/`);
  assert.match(await page.title(), /^Taylor Swift Lyric Search/);
  assert.equal(await page.locator("#moreWords").count(), 0);
  // As a search engine, or a first visit, gets it. Once the service worker is in, it answers with its own copy of the searcher,
  // which has no words that go with this one, and on a quick enough machine it was in before the press.
}, { firstVisit: true }));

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
  await page.goto(`${HOME}/search/gold?mode=exact`);
  await page.locator("mark", { hasText: /gold/i }).first().waitFor();
  assert.equal(page.url(), `${HOME}/search/gold?mode=exact`);
  assert.match(await page.title(), /with the word “gold”/);
}));

await Promise.all(visits);
await browser.close();
server.close();
