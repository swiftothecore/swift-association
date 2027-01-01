// Gives every word Taylor Swift sings, and every title she sings out, a page and a picture in the stripped site, so that a
// search sent to somebody shows its word: /search/gold.
//
//   node .github/build/searchcards.mjs [site]                  (default: _site)
//   node .github/build/searchcards.mjs [site] --only gold,love --out <folder>     draws a few to look at, and writes no pages
//
// links.mjs does the same for the game's own links, from pictures that are checked in. There are thousands of these, and each
// has a count on it that a new song changes, so they are drawn here, on publish, in the Chrome that smoke.mjs uses. The words are
// search/cards.js's and the counts are asked of the searcher itself (cardCount), so a picture never says what its page does not.
// The game's own words get the searcher itself at their address, and a place in the sitemap: wordpages.mjs.
//
// CHROME can point at any Chromium-based browser, as it does for smoke.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cardSlug, cardTerm } from "../../search/cards.js";
import { pageHTML } from "./links.mjs";
import { kindred, listed, sitemap, wordPage, wordsPage } from "./wordpages.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const NAME = "Swift to the Lyric";
const songsSaid = (n) => (n === 1 ? "one Taylor Swift song" : `${n} Taylor Swift songs`);
const curly = (s) => s.replaceAll("'", "’");

/* The page at one of these. It sends a person to the searcher with the word up, searched the usual way unless the link says
   otherwise: what the link says stands first, and the first is the one search.js reads. 404.html makes the same hop. */
export function searchPage(slug, shown, songs) {
  const word = curly(shown);
  return {
    path: `search/${slug}`, title: `“${word}” is in ${songsSaid(songs)}`, desc: "See every line that sings it.", site: NAME, icon: "/icons/favicon-search.svg", to: `/search/#term=${encodeURIComponent(cardTerm(slug))}`,
    image: `/links/search/${slug}.jpg`, alt: `${word}, highlighted in pen on notebook paper. In ${songsSaid(songs)}. ${NAME}.`, carries: true,
  };
}

// Runs in the searcher's page. Everything is drawn in the picture's own pixels, 1200 by 630.
async function setUp() {
  const [S, F, M] = await Promise.all([import("/search/search.js"), import("/js/pictureframe.js"), import("/search/wordpicture.js")]);
  while (!S.cardList()) await new Promise((ok) => setTimeout(ok, 50));
  await Promise.all(["700 100px Caveat", "400 30px 'Courier Prime'"].map((font) => document.fonts.load(font)));
  const { STUDIO_ALBUMS } = await import("/js/config.js");
  const W = 1200, H = 630, LEFT = 116, RIGHT = 1136, COL = RIGHT - LEFT, INK = "#2b2722", SOFT = "#665e51", GOLD = "#875e0c", MARK = "rgba(247,201,72,.55)";
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = canvas.getContext("2d");
  const inkOf = (s, px) => { g.font = F.handFont(px); const m = g.measureText(s); return { l: -m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: Math.max(0, m.actualBoundingBoxDescent) }; };
  const wide = (s, px) => { const i = inkOf(s, px); return i.r - i.l; };
  const write = (s, x, y, px, fill) => { const i = inkOf(s, px); g.fillStyle = fill; g.fillText(s, x - i.l, y); };

  // What is the same on all of them: the paper, its ruling, and the searcher's name.
  const mark = M.lyricMark({ mark: { ink: "#5a3f1e", trim: GOLD }, highlighter: MARK }, 0, 80);
  const rules = Array.from({ length: 15 }, (_, i) => `<rect y="${38 + i * 42}" width="${W}" height="2" fill="#2b2722" fill-opacity=".07"/>`).join("");
  const sheet = new Image();
  sheet.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style>${await F.fontFaceCss()}</style><rect width="${W}" height="${H}" fill="#f5efe1"/>${rules}<rect x="72" width="3" height="${H}" fill="#b23a3a" fill-opacity=".38"/><g transform="translate(${LEFT} 4)">${mark}</g></svg>`);
  await sheet.decode();
  const paper = await createImageBitmap(sheet);

  // Whose word it is, where that can be said: the one song, the one album, or the album that sings it most. The longest way first,
  // for a line that may not have the room.
  const whose = (shown, { songs, title, albums }) => {
    const [top, next] = [...albums].sort((a, b) => b.n - a.n), studio = STUDIO_ALBUMS.includes(top.name) && next?.n !== top.n;
    const on = studio ? `on ${top.name === "Taylor Swift" ? "her debut" : top.name}` : "";
    return songs === 1 ? [title.toLowerCase() !== shown.toLowerCase() && `“${title.replaceAll("'", "’")}”`, on] : [on && `${next ? "most" : "only"} ${on}`];
  };

  window.drawCard = async (shown, facts) => {
    const word = shown.replaceAll("'", "’");
    g.drawImage(paper, 0, 0);
    // The word, as large as the page takes it, in the middle of what the name and the count leave.
    const room = COL - 40, fits = (lines, px) => lines.every((l) => wide(l, px) <= room - px * .1);
    let lines = [word], px = 370;
    const high = (l) => { const i = inkOf(l, px); return i.up + i.down; };
    while (px > 60 && (!fits(lines, px) || high(word) > 272)) px -= 2;
    if (px < 150 && word.includes(" ")) { lines = F.balance(word, F.handFont(130), room); if (lines.length > 2) lines = F.balance(word, F.handFont(96), room); px = lines.length > 2 ? 96 : 160; while (px > 60 && (!fits(lines, px) || high(lines[0]) + px * .98 * (lines.length - 1) > 272)) px -= 2; }
    const step = px * .98, ink = lines.map((l) => inkOf(l, px)), top = 122, foot = 452;
    const tall = ink[0].up + step * (lines.length - 1) + ink.at(-1).down;
    let base = top + (foot - top - tall) / 2 + ink[0].up;
    // One stroke for all of its lines, laid down before any ink: apart, the second would lie over the tail of a y and over the first.
    const stroke = new Path2D(), set = [];
    lines.forEach((l, i) => {
      const { l: from, r, up, down } = ink[i], pad = Math.min(20, px * .09), h = up + down + pad * 1.7, w = r - from + pad * 2.4, one = new Path2D();
      one.roundRect(-w / 2, -h / 2, w, h, [5, 12, 7, 14]);
      stroke.addPath(one, new DOMMatrix().translate(LEFT + w / 2, base - up - pad * .85 + h / 2).rotate(-.7));
      set.push([l, LEFT + pad * 1.2, base]);
      base += step;
    });
    g.fillStyle = MARK; g.fill(stroke);
    for (const [l, x, y] of set) write(l, x, y, px, INK);
    const count = facts.songs === 1 ? "in one Taylor Swift song" : `in ${facts.songs} Taylor Swift songs`, at = 526;
    write(count, LEFT, at, 62, INK);
    const left = COL - wide(count, 62) - 50, says = whose(shown, facts).find((t) => t && wide(t, 34) <= left);
    let size = 46;
    while (says && size > 34 && wide(says, size) > left) size -= 1;
    if (says) write(says, RIGHT - wide(says, size), at, size, SOFT);
    // The searcher's own bar: a piece for every album that sings it, in the order they came out.
    const all = facts.albums.reduce((n, a) => n + a.n, 0), least = 6, spare = COL - least * facts.albums.length;
    let x = LEFT;
    g.save();
    g.beginPath(); g.roundRect(LEFT, 556, COL, 42, 5); g.clip();
    for (const a of facts.albums) { const w = least + spare * a.n / all; g.fillStyle = a.color; g.fillRect(x, 556, w + .5, 42); x += w; }
    g.restore();
    g.strokeStyle = "rgba(43,39,34,.25)"; g.lineWidth = 1.5; g.beginPath(); g.roundRect(LEFT + .75, 556.75, COL - 1.5, 40.5, 4.5); g.stroke();
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", .74));
    return F.bytesToBase64(await blob.arrayBuffer());
  };
  window.card = async (slug, shown) => { const { cardTerm } = await import("/search/cards.js"), facts = S.cardCount(cardTerm(slug)); return { ...facts, jpg: facts.songs ? await drawCard(shown, facts) : "" }; };
  return S.cardList();
}

export async function build(site, { only = null, out = "" } = {}) {
  const [{ chromium }, { servePages }] = await Promise.all([import("playwright-core"), import("./pages.mjs")]);
  const server = await servePages(site), home = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ serviceWorkers: "block" });
    await context.route((url) => url.origin !== home, (route) => route.fulfill({ status: 200, body: "" }));
    const tabs = await Promise.all(Array.from({ length: only ? 1 : Math.min(6, availableParallelism()) }, () => context.newPage()));
    const lists = await Promise.all(tabs.map(async (tab) => { await tab.goto(`${home}/search/`); return tab.evaluate(setUp); }));
    const cards = lists[0].filter(([slug]) => !only || only.includes(slug)), wrong = [], words = [], pictures = out || join(site, "links/search");
    mkdirSync(pictures, { recursive: true });
    let next = 0, bytes = 0;
    await Promise.all(tabs.map(async (tab) => {
      while (next < cards.length) {
        const [slug, shown] = cards[next++], { songs, found, albums, jpg } = await tab.evaluate(([slug, shown]) => card(slug, shown), [slug, shown]);
        const page = searchPage(slug, shown, songs), file = Buffer.from(jpg, "base64");
        for (const taken of [page.path, `${page.path}.html`]) if (!out && existsSync(join(site, taken))) wrong.push(`/${page.path} is already taken by ${taken}`);
        if (!songs) wrong.push(`/${page.path} finds no song`);
        else if (file.length > 300 * 1024) wrong.push(`${slug}.jpg is over 300 KB, and some apps give up on one that big`);
        writeFileSync(join(pictures, `${slug}.jpg`), file);
        if (!out && songs) { words.push({ slug, shown, found, albums, page }); writeFileSync(join(site, `${page.path}.html`), pageHTML(page)); }
        bytes += file.length;
      }
    }));
    if (wrong.length) throw new Error(`The searcher's link pages can't be written.\n  ${wrong.slice(0, 20).join("\n  ")}`);
    let pages = [];
    if (!out) {
      const read = (file) => readFileSync(join(site, file), "utf8"), shell = read("search/index.html");
      pages = listed(words.sort((a, b) => (a.slug < b.slug ? -1 : 1)), new Set(JSON.parse(read("data/words.json")).map(cardSlug)));
      const near = kindred(pages);
      for (const w of pages) writeFileSync(join(site, `${w.page.path}.html`), wordPage(shell, w, near.get(w.slug), w.page));
      if (existsSync(join(site, "words"))) throw new Error("/words/ is already taken");
      mkdirSync(join(site, "words"));
      writeFileSync(join(site, "words/index.html"), wordsPage(shell, pages));
      writeFileSync(join(site, "sitemap.xml"), sitemap(read("sitemap.xml"), pages));
    }
    return { cards, bytes, pages };
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), after = (name) => (args.includes(name) ? args.splice(args.indexOf(name), 2)[1] : "");
  const only = after("--only"), out = after("--out"), from = Date.now();
  const { cards, bytes, pages } = await build(resolve(args[0] || join(HERE, "../../_site")), { only: only && only.split(","), out });
  console.log(`${cards.length} words with a link of their own, ${pages.length} of them for search engines, ${Math.round(bytes / 1048576)} MB of pictures, in ${Math.round((Date.now() - from) / 1000)} seconds.`);
}
