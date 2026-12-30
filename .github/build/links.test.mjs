import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { DAY_WORDS, build, dayWord, linkPages, pageHTML } from "./links.mjs";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (file) => readFileSync(join(ROOT, file), "utf8");
const C = await import("../../js/config.js");
const HTML = read("index.html"), PAGES = linkPages(C, HTML);
const at = (path) => PAGES.find((p) => p.path === path);

// Where a page's own first script sends somebody who opens it at `address`, or null if it lets them stay.
function sentBy(html, address) {
  let to = null;
  const { pathname, search, hash } = new URL(address, "https://x");
  vm.runInNewContext(/<script>([^]*?)<\/script>/.exec(html)[1], {
    location: { pathname, search, hash, replace: (url) => { to = url; } },
    localStorage: { getItem: () => null, setItem() {} }, matchMedia: () => ({}), document: {},
  });
  return to;
}
// What the worker does with the same address, with no network: a place it sends them, or the file it answers with.
async function workerSends(address) {
  const listeners = {}, asked = [];
  const self = { registration: { scope: "https://x/" }, location: new URL("https://x/sw.js"), addEventListener: (type, fn) => { listeners[type] = fn; } };
  vm.runInNewContext(read("sw.js"), { self, location: self.location, URL, Response, console,
    Request: class { constructor(url) { this.url = url; } }, fetch: () => Promise.reject(new Error("offline")),
    caches: { open: async () => ({ match: async (key) => { asked.push(key); return new Response("saved"); } }), match: async () => undefined } });
  let answer;
  listeners.fetch({ request: { method: "GET", mode: "navigate", url: new URL(address, "https://x").href }, respondWith: (p) => { answer = p; }, waitUntil() {} });
  const to = (await answer).headers.get("location");
  return to ? to.replace("https://x", "") : asked[0];
}

test("every page, challenge, and bonus game with an address has a card of its own", () => {
  const { CHALLENGES, BONUS_GAMES, PANEL_ROUTES } = C;
  assert.equal(PAGES.length, Object.keys(PANEL_ROUTES).length + CHALLENGES.length + BONUS_GAMES.length + 1);
  assert.equal(at("dare/vanishing-word").title, "I dare you: Vanishing Word");
  assert.equal(at("challenges").desc, `${CHALLENGES.length} ways to make a Taylor Swift lyric game harder.`);
  assert.equal(at("records").desc, "Every page gives you a word. Name a Taylor Swift song that sings it. 13 pages, free, no sign-up.");
});

test("a new page with no words, or a new challenge with no picture, stops the publish", async () => {
  assert.throws(() => linkPages({ ...C, PANEL_ROUTES: { ...C.PANEL_ROUTES, attic: "attic" } }, HTML), /\/attic has no words/);
  assert.throws(() => linkPages({ ...C, CHALLENGES: [...C.CHALLENGES, { id: "New One", name: "New", desc: "New." }] }, HTML), /isn't an address/);
  const site = mkdtempSync(join(tmpdir(), "links-"));
  try {
    for (const part of ["js/config.js", "index.html", "feedback/index.html", "icons", "links"]) { mkdirSync(join(site, part, ".."), { recursive: true }); cpSync(join(ROOT, part), join(site, part), { recursive: true }); }
    rmSync(join(site, "links/dare/the-1.jpg"));
    rmSync(join(site, "links/play/redacted.jpg"));
    writeFileSync(join(site, "glossary.html"), "");
    await assert.rejects(build(site), (e) => ["dare/the-1", "play/redacted", "glossary.html"].every((x) => e.message.includes(x)));
  } finally { rmSync(site, { recursive: true }); }
});

test("the front page's picture changes its word every morning, and its pages go with it", async () => {
  const at = (day) => Date.parse(day), first = dayWord(at("2026-12-31T05:00Z"));
  assert.equal(dayWord(at("2027-01-01T04:59Z")), first, "a push that evening keeps the morning's word");
  assert.equal(new Set(DAY_WORDS.map((_, i) => dayWord(at("2026-12-31T05:20Z") + i * 864e5))).size, DAY_WORDS.length, "every word gets a day");
  const site = mkdtempSync(join(tmpdir(), "links-"));
  try {
    for (const part of ["js/config.js", "index.html", "feedback/index.html", "icons", "links"]) { mkdirSync(join(site, part, ".."), { recursive: true }); cpSync(join(ROOT, part), join(site, part), { recursive: true }); }
    await build(site, at("2026-12-31T05:20Z"));
    const front = readFileSync(join(site, "index.html"), "utf8"), url = `https://swiftassociation.com/links/word/${first}.jpg`;
    for (const tag of ['property="og:image"', 'name="twitter:image"']) assert.ok(front.includes(`<meta ${tag} content="${url}" />`), tag);
    assert.ok(front.includes(`song with ${first},`) && !front.includes("og-image-play"));
    for (const page of ["records.html", "feedback/index.html"]) assert.ok(readFileSync(join(site, page), "utf8").includes(url), page);
    await assert.rejects(build(site), /can't go on its card/, "a front page with some other card on it stops the publish");
  } finally { rmSync(site, { recursive: true }); }
});

test("the small page, the worker, and the 404 page send an address to the same place", async () => {
  const lost = read("404.html");
  for (const p of PAGES) for (const extra of ["", "?fbclid=a&b=2", "?16abcdxfghijkls97"]) {
    const to = sentBy(pageHTML(p), `/${p.path}${extra}#top`);
    assert.equal(to, `${p.to}${p.to.includes("?") ? extra.replace("?", "&") : extra}#top`);
    assert.equal(sentBy(lost, `/${p.path}/${extra}#top`), to, `404.html, /${p.path}/`);
    // A panel is the game itself to the worker. The browser keeps the hash.
    for (const slash of ["", "/"]) assert.equal(await workerSends(`/${p.path}${slash}${extra}`), p.path in C.PANEL_ROUTES ? "index.html" : to.replace("#top", ""), `sw.js, /${p.path}${slash}`);
  }
  for (const wrong of ["/dare", "/dare/", "/dare/a/b", "/dares/the-1", "/dare/<b>", "/dailys", "/no-such-page"]) assert.equal(sentBy(lost, wrong), null, wrong);
});

test("every link the game copies is one of these pages", () => {
  const app = read("js/app.js"), paths = new Set(PAGES.map((p) => p.path));
  const invite = (name) => new Function("SITE_URL", `return ${app.match(new RegExp(`const ${name} = (.*);\\n`))[1]}`)("https://x");
  const copied = [...C.CHALLENGES.map(invite("challengeInvite")), ...C.BONUS_GAMES.filter((g) => g.ready).map(invite("bonusInvite"))];
  for (const words of copied) assert.ok(paths.has(new URL(words.split("\n").at(-1)).pathname.slice(1)), words);
  assert.match(app, /return `\$\{SITE_URL\}\/daily\?/);
});

test("search engines are told each one is the front page, and the Daily's never says an address to swap a friend's for", () => {
  for (const p of PAGES) {
    const html = pageHTML(p);
    for (const tag of ["og:title", "og:description", "og:image", "og:image:alt"]) assert.match(html, new RegExp(`property="${tag}" content="[^"]+"`), p.path);
    if (p.path === "daily") assert.ok(html.includes("noindex") && !html.includes("canonical") && !html.includes("og:url"));
    else assert.ok(html.includes(`<link rel="canonical" href="https://swiftassociation.com/">`) && !html.includes("noindex"), p.path);
  }
  assert.ok(!pageHTML({ ...at("credits"), title: `"<b>&` }).includes("<b>"));
});
