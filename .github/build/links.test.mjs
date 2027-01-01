import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { DAY_WORDS, build, dayWord, linkPages, pageHTML, wearWord } from "./links.mjs";
import { searchPage } from "./searchcards.mjs";
import { kindred, listed, sitemap, wordPage, wordsPage } from "./wordpages.mjs";
import { addressTerm, cardSlug, cardTerm, cardWords, HOME_LINE, HOME_TITLE } from "../../search/cards.js";
import * as sent from "../../js/sentlinks.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (file) => readFileSync(join(ROOT, file), "utf8");
const C = await import("../../js/config.js");
const HTML = read("index.html"), WORDS = JSON.parse(read("data/words.json")), PAGES = linkPages(C, HTML, WORDS);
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

test("everything with an address has a card of its own", () => {
  const { CHALLENGES, BONUS_GAMES, GUESTS, PANEL_ROUTES, STUDIO_ALBUMS } = C;
  assert.equal(PAGES.length, Object.keys(PANEL_ROUTES).length + CHALLENGES.length + BONUS_GAMES.length + WORDS.length + STUDIO_ALBUMS.length + GUESTS.length + 3);
  assert.equal(new Set(PAGES.map((p) => p.path)).size, PAGES.length);
  assert.equal(at("dare/thirty-one").title, "One to earn: Thirty-One, a Taylor Swift game");
  assert.equal(at("dare/thirty-one").desc, "Name a song for each word. The twist: 31 words in a row, and one miss ends it. It opens at Mastery level 6.");
  for (const g of GUESTS) assert.doesNotMatch([at(`guest/${g.id}`).title, at(`guest/${g.id}`).desc, at(`guest/${g.id}`).alt].join(), /Taylor/, g.id);
  assert.equal(at("dare/vanishing-word").title, "I dare you: Vanishing Word, a Taylor Swift game");
  assert.equal(at("dare/whose-line").title, "I dare you: Whose Line? A Taylor Swift game");
  assert.equal(at("dare/whose-line").desc, "One lyric line, four songs to pick from, and 5 seconds.");
  assert.equal(at("dare/whose-line").alt, "I dare you: Whose Line?, in pen on notebook paper beside a red wax seal.");
  assert.equal(at("challenges").title, `${CHALLENGES.length} ways to make a Taylor Swift lyric game harder`);
  assert.equal(at("records").desc, "One word a page: name a Taylor Swift song that sings it. Free, no sign-up.");
});

test("a word's card shows that word, whatever the front page's says today", () => {
  for (const html of [HTML, wearWord(HTML, "kitchen")]) {
    const pages = linkPages(C, html, WORDS), of = (slug) => pages.find((p) => p.path === `word/${slug}`);
    assert.equal(of("london").image, "/links/word/london.jpg");
    for (const [slug, word] of [["london", "London"], ["la", "L.A."], ["new-york", "New York"], ["kitchen", "kitchen"]]) assert.ok(of(slug).alt.includes(`song with ${word},`), of(slug).alt);
  }
});

test("a card's title says what the link is by itself, and a browser's tab keeps the game's name", () => {
  for (const p of PAGES) {
    assert.ok(p.title.length <= 70, `Discord cuts "${p.title}"`);
    if (/^(dare|play)\/|^[a-z-]+$/.test(p.path) && !["guests", "infinite", "daily", "same"].includes(p.path)) assert.match(p.title, /Taylor Swift/, p.path);
    if (p.tab) assert.match(pageHTML(p), new RegExp(`<title>${p.tab}</title>`), p.path);
  }
  for (const c of C.CHALLENGES) assert.ok(at(`dare/${c.id}`).desc.length <= 150, c.id);
  assert.throws(() => linkPages({ ...C, CHALLENGE_SAID: {} }, HTML, WORDS), /has no line for its card/);
});

test("a new page with no words, or a new challenge with no picture, stops the publish", async () => {
  assert.throws(() => linkPages({ ...C, PANEL_ROUTES: { ...C.PANEL_ROUTES, attic: "attic" } }, HTML, WORDS), /\/attic has no words/);
  assert.throws(() => linkPages({ ...C, CHALLENGES: [...C.CHALLENGES, { id: "New One", name: "New" }], CHALLENGE_SAID: { ...C.CHALLENGE_SAID, "New One": "new" } }, HTML, WORDS), /isn't an address/);
  const site = mkdtempSync(join(tmpdir(), "links-"));
  try {
    for (const part of ["js/config.js", "js/about.js", "js/verdictmark.js", "data/words.json", "index.html", "feedback/index.html", "icons", "links"]) { mkdirSync(join(site, part, ".."), { recursive: true }); cpSync(join(ROOT, part), join(site, part), { recursive: true }); }
    rmSync(join(site, "links/dare/the-1.jpg"));
    rmSync(join(site, "links/play/redacted.jpg"));
    rmSync(join(site, "links/word/london.jpg"));
    writeFileSync(join(site, "glossary.html"), "");
    await assert.rejects(build(site), (e) => ["dare/the-1", "play/redacted", "word/london", "glossary.html"].every((x) => e.message.includes(x)));
  } finally { rmSync(site, { recursive: true }); }
});

test("the front page's picture changes its word every morning, and its pages go with it", async () => {
  const at = (day) => Date.parse(day), first = dayWord(at("2026-12-31T05:00Z"));
  assert.equal(dayWord(at("2027-01-01T04:59Z")), first, "a push that evening keeps the morning's word");
  assert.equal(new Set(DAY_WORDS.map((_, i) => dayWord(at("2026-12-31T05:20Z") + i * 864e5))).size, DAY_WORDS.length, "every word gets a day");
  const site = mkdtempSync(join(tmpdir(), "links-"));
  try {
    for (const part of ["js/config.js", "js/about.js", "js/verdictmark.js", "data/words.json", "index.html", "feedback/index.html", "icons", "links"]) { mkdirSync(join(site, part, ".."), { recursive: true }); cpSync(join(ROOT, part), join(site, part), { recursive: true }); }
    await build(site, at("2026-12-31T05:20Z"));
    const front = readFileSync(join(site, "index.html"), "utf8"), url = `https://swiftassociation.com/links/word/${first}.jpg`;
    for (const tag of ['property="og:image"', 'name="twitter:image"']) assert.ok(front.includes(`<meta ${tag} content="${url}" />`), tag);
    assert.ok(front.includes(`song with ${first},`) && !front.includes("og-image-play"));
    const title = `Can you name a Taylor Swift song with “${first}” in it?`;
    for (const html of [front, readFileSync(join(site, "records.html"), "utf8")]) assert.equal(html.split(title).length, 3, "the title asks for the picture's word");
    const about = readFileSync(join(site, "about.html"), "utf8");
    assert.ok(about.includes('<link rel="canonical" href="https://swiftassociation.com/about" />') && !about.includes("noindex"), "/about is listed as itself");
    assert.ok(/<div id="aboutBody"><p/.test(about) && front.includes('<div id="aboutBody"></div>'), "and only its own page has its words in it");
    assert.ok(/<noscript><style>[^<]*#screen-about\{display:block\}/.test(about) && !front.includes("#screen-about{display:block}"), "which show with no scripts");
    assert.ok(about.split(url).length === 3, "with the day's picture on its card");
    for (const page of ["records.html", "feedback/index.html"]) assert.ok(readFileSync(join(site, page), "utf8").includes(url), page);
    await assert.rejects(build(site), /can't go on its card/, "a front page with some other card on it stops the publish");
  } finally { rmSync(site, { recursive: true }); }
});

test("the small page, the worker, and the 404 page send an address to the same place", async () => {
  const lost = read("404.html");
  // A few of the words stand for all of them.
  for (const p of PAGES.filter((p, i) => !p.path.startsWith("word/") || i % 97 === 0)) for (const extra of ["", "?fbclid=a&b=2", "?16abcdxfghijkls97"]) {
    const to = sentBy(pageHTML(p), `/${p.path}${extra}#top`);
    assert.equal(to, `${p.to}${p.to.includes("?") ? extra.replace("?", "&") : extra}#top`);
    assert.equal(sentBy(lost, `/${p.path}/${extra}#top`), to, `404.html, /${p.path}/`);
    // A panel is the game itself to the worker. The browser keeps the hash.
    for (const slash of ["", "/"]) assert.equal(await workerSends(`/${p.path}${slash}${extra}`), p.path in C.PANEL_ROUTES ? "index.html" : to.replace("#top", ""), `sw.js, /${p.path}${slash}`);
  }
  for (const wrong of ["/dare", "/dare/", "/dare/a/b", "/dares/the-1", "/dare/<b>", "/word", "/album/", "/same/me", "/dailys", "/no-such-page"]) assert.equal(sentBy(lost, wrong), null, wrong);
});

test("every link the game makes is one of these pages, and comes through it whole", () => {
  const words = WORDS.slice(0, 13), at13 = { level: "hard", words, marks: "jafxgbjxldxax", secs: 52 };
  const links = [...C.CHALLENGES.map((c) => sent.dareLink(c.id, 9)), ...C.BONUS_GAMES.map((g) => sent.bonusLink(g, 7)), ...WORDS.map((w) => sent.wordLink(w, WORDS)),
    ...C.STUDIO_ALBUMS.flatMap((album) => [sent.albumLink(album, 11, "hard"), sent.trackLink({ album, total: 21, secs: 112.4 })]), ...C.GUESTS.map((g) => sent.guestLink(g.id, 9, "medium")),
    sent.infiniteLink(60, "easy", true), sent.lensLink("verse-2", 164.35), sent.sameLink(at13, WORDS)];
  const game = { words: WORDS, tracks: () => 21 };
  for (const link of links) {
    const { pathname, search } = new URL(link), page = at(pathname.slice(1));
    assert.ok(page, link);
    assert.ok(page.carries || !search, `${link} would lose its end to an app that takes the page's own address`);
    const to = new URL(sentBy(pageHTML(page), link), "https://x"), panel = page.path === "ruthless" ? "ruthless" : "";
    // index.html turns /?/ruthless&x into /ruthless?x before the game reads it.
    assert.ok(sent.readSent(sent.takeSent(new URLSearchParams(to.search.replace(/^\?\/ruthless&/, "?")), panel), game), link);
  }
  assert.match(read("js/app.js"), /return `\$\{SITE_URL\}\/\$\{dateStr === todayKey\(\) \? "daily" : ""\}\?/);
});

test("search engines are told each one is the front page, and one that carries something never says an address to swap a friend's for", () => {
  for (const p of PAGES) {
    const html = pageHTML(p);
    for (const tag of ["og:title", "og:description", "og:image", "og:image:alt"]) assert.match(html, new RegExp(`property="${tag}" content="[^"]+"`), p.path);
    if (p.carries) assert.ok(html.includes("noindex") && !html.includes("canonical") && !html.includes("og:url"));
    else assert.ok(html.includes(`<link rel="canonical" href="https://swiftassociation.com/">`) && !html.includes("noindex"), p.path);
  }
  assert.ok(!pageHTML({ ...at("credits"), title: `"<b>&` }).includes("<b>"));
});

const SONGS = JSON.parse(read("data/songs.json")).flatMap(({ songs }) => songs.map((s) => ({ ...s, sections: s.sections || [] })));
test("every word the game deals, and every way she spells one, has an address that reads back to it", () => {
  const cards = cardWords(SONGS, WORDS);
  for (const word of WORDS) assert.ok(cards.has(cardSlug(word)), word);
  for (const [slug] of cards) assert.equal(cardSlug(cardTerm(slug)), slug);
  for (const [term, slug, shown] of [["Gold", "gold", "gold"], ["don’t", "don_t", "don't"], ["i'm", "i_m", "I'm"], ["t-shirt", "t--shirt", "T-shirt"], ["new york", "new-york", "New York"], ["L.A.", "l~a", "L.A."], ["café", "cafe", "café"], ["blank space", "blank-space", "Blank Space"], ["well", "well", "well"], ["we'll", "we_ll", "we'll"]]) {
    assert.equal(cardSlug(term), slug);
    assert.equal(cards.get(slug), shown);
  }
  assert.ok(!cards.has(cardSlug("a line nobody sang")));
  assert.equal(cardSlug("2:30"), "");
});

test("a search sent to somebody goes to the same place from its page and the 404 page, and the worker answers with the searcher, which reads the address", async () => {
  const lost = read("404.html");
  for (const [slug, term] of [["gold", "gold"], ["don_t", "don't"], ["t--shirt", "t-shirt"], ["new-york", "new york"], ["l~a", "l.a"]]) for (const extra of ["", "?mode=exact&section=Bridge"]) {
    const page = searchPage(slug, term, 3), html = pageHTML(page), to = sentBy(html, `/search/${slug}${extra}`), said = new URLSearchParams(to.split("#")[1]);
    assert.ok(to.startsWith("/search/#"));
    assert.deepEqual([said.getAll("term"), said.get("mode"), said.get("view"), said.get("section")], [[term], extra ? "exact" : "stem", "grouped", extra ? "Bridge" : null]);
    assert.equal(sentBy(lost, `/search/${slug}/${extra}`), to);
    assert.equal(await workerSends(`/search/${slug}${extra}`), "search/index.html");
    assert.equal(await workerSends(`/search/${slug}/${extra}`), `/search/${slug}${extra}`, "its files are not found from a folder down");
    assert.equal(addressTerm(`/search/${slug}`), term);
    assert.ok(html.includes("noindex") && !html.includes("og:url") && html.includes(`/links/search/${slug}.jpg`) && html.includes('site_name" content="Swift to the Lyric"'));
  }
  for (const own of ["/search/", "/search/index.html", "/search", "/words/"]) assert.equal(addressTerm(own), "");
  for (const own of ["/search/", "/search/index.html"]) assert.equal(await workerSends(own), "search/index.html");
  assert.equal(sentBy(lost, "/search/a/b"), null);
});

test("the game's words get the searcher itself for a search engine to list, with the songs and never a line", () => {
  const shell = read("search/index.html"), album = (name) => ({ name, n: 2, color: "#123456" });
  assert.ok(shell.includes(`<title>${HOME_TITLE}</title>`) && shell.includes(`>${HOME_LINE}<`), "cards.js and search/index.html say the same");
  const song = (title, n = 1) => ({ title, album: "Lover", n });
  const words = [["gold", 4], ["rush", 3], ["golden", 3], ["rare", 2], ["undealt", 5]].map(([slug, n]) => ({ slug, shown: slug, found: Array.from({ length: n }, (_, i) => song(`Song <${i}>`)), albums: [album("Lover")] }));
  const pages = listed(words, new Set(["gold", "rush", "golden", "rare"]));
  assert.deepEqual(pages.map((w) => w.slug), ["gold", "rush", "golden"]);
  const near = kindred(pages);
  assert.deepEqual(near.get("gold").map((w) => w.slug), ["rush"], "and not a form of the word itself");
  const html = wordPage(shell, pages[0], near.get("gold"), searchPage("gold", "gold", 4));
  assert.ok(html.includes("<title>4 Taylor Swift songs with the word “gold” | Swift to the Lyric</title>") && html.includes("/links/search/gold.jpg") && html.includes('href="/search/rush"'));
  assert.ok(html.includes("Song &lt;0>") && !html.includes("Song <0>"));
  for (const no of ["noindex", 'rel="canonical"', "og:url", "location.replace", HOME_LINE]) assert.ok(!html.includes(no), no);
  const index = wordsPage(shell, pages);
  for (const w of pages) assert.ok(index.includes(`href="/search/${w.slug}"`));
  assert.ok(index.includes('rel="canonical" href="https://swiftassociation.com/words/"') && !index.includes('src="search.js"') && index.includes('<base href="/search/">'));
  const map = sitemap(read("sitemap.xml"), pages);
  assert.equal(map.match(/<loc>/g).length, read("sitemap.xml").match(/<loc>/g).length + 1 + pages.length);
  assert.throws(() => wordPage("<html></html>", pages[0], [], searchPage("gold", "gold", 4)), /to change/);
});
