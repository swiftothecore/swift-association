// Writes a small page for every address of the game's that gets sent to somebody, into the stripped site.
//
//   node .github/build/links.mjs [site]      (default: _site)
//
// The game is one page, so none of these addresses has a file of its own, and an app that draws a card under a
// link reads the file without running any script. All it found was the 404 page, or the front page's words for
// everything. So each address gets its own title, line, and picture, and one script that sends a person on:
//
//   /records ... /credits    to /?/records, the hop 404.html has always made (it still does, for /records/)
//   /about                   is the game itself, for search engines (aboutPage)
//   /dare/<challenge>        to /?challenge=<challenge>
//   /play/<bonus game>       to /?bonus=<game>
//   /word/<word>             to /?sent=<word>, for every word the game deals
//   /album/<album>           to /?album=<album>
//   /guest/<guest>           to /?guest=<guest>
//   /infinite, /same         to /?infinite and /?same
//   /daily?16...             to /?16..., a friend's strand and all
//
// The searcher's, /search/<word>, come from searchcards.mjs.
//
// js/sentlinks.js makes these addresses and reads them, and says what each may carry after the ?.
//
// The page a person lands on is always the real one. A copy of the game at each address would save the hop, but
// a browser still on the last version's worker would run its old modules under the new page (see sw.js).
// sw.js and 404.html make the same hops, and links.test.mjs holds the three of them to one answer.
//
// The lists come out of js/config.js, so a new challenge, bonus game, or page cannot be forgotten: with no words
// or no picture here, this stops, and the site that is already up stays up. The pictures are files in links/,
// drawn from the game's own parts and checked in, never drawn on deploy.
//
// The front page's own picture shows a page in play, and its word changes every day. An app reads the address off
// the page and nothing on GitHub Pages can answer two people differently, so the day's word is written in here, on
// publish, and deploy.yml publishes once a day for it. Each word is its own file, because an app keeps a picture by
// its address and would show yesterday's under the same one.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { nameSlug, wordSlug } from "../../js/sentlinks.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const HOME = "https://swiftassociation.com", NAME = "Swift to the Song Association";
const NUMBERS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

/* The words that take turns, one a day, in this order. Each is a word the game deals, and every one of
   those has a picture in links/word/. A day here starts at 05:00 UTC, midnight in New York in winter, which is when deploy.yml runs: a
   push at any other hour comes out with the same word as that morning's. */
export const DAY_WORDS = ["street", "rain", "kiss", "crown", "kitchen", "lipstick", "champagne", "garden", "ghost", "porch", "snow", "dress", "summer"];
export const dayWord = (now) => DAY_WORDS[Math.floor((now - 5 * 36e5) / 864e5) % DAY_WORDS.length];

// index.html and the feedback page keep the picture they were first given, with "midnight" on it, for anybody running the source.
export function wearWord(html, word, name = "index.html") {
  const swap = (from, to, times) => {
    const parts = html.split(from);
    if (parts.length !== times + 1) throw new Error(`${name} says "${from}" ${parts.length - 1} times, not ${times}, so the day's word can't go on its card`);
    html = parts.join(to);
  };
  swap("/icons/og-image-play.png", `/links/word/${word}.jpg`, 2);
  swap("song with midnight,", `song with ${word},`, 1);
  swap("song with “midnight” in it", `song with “${word}” in it`, name === "index.html" ? 2 : 0);   // its title asks for the same word
  return html;
}

// The front page's own card, read off it so the two can't part.
function homeCard(html) {
  const tag = (name) => {
    const found = new RegExp(`<meta property="og:${name}" content="([^"]*)"`).exec(html);
    if (!found) throw new Error(`index.html has no og:${name}`);
    return unesc(found[1]);
  };
  return { title: tag("title"), desc: tag("description"), image: tag("image").replace(HOME, ""), alt: tag("image:alt") };
}

/* What a card says about each page with an address: its name in a browser's tab, the card's title, and the line under that. Some
   apps print the title and no line, so it has to say what the page is by itself. PRIVATE is a page about whoever is reading it: a
   friend opens an empty one, so its card is the front page's. */
const PRIVATE = {};
function panelWords(C) {
  const guests = C.GUESTS.map((g) => g.name), named = ["Sabrina Carpenter", "Olivia Rodrigo", "Beyoncé"];
  for (const name of named) if (!guests.includes(name)) throw new Error(`the Guests card names ${name}, who isn't on the shelf`);
  const more = guests.length - named.length;
  return {
    challenges: ["Challenges", `${C.CHALLENGES.length} ways to make a Taylor Swift lyric game harder`, "Pick one and see how far you get. Free, no sign-up."],
    bonus: ["Bonus games", `${readyGames(C).length} small Taylor Swift games`, "Spot the wrong word, name the song from pictures, and more. Free, no sign-up."],
    guests: ["Guests", `Name a ${named.slice(0, -1).join(", ")}, or ${named.at(-1)} song`, `One word a page: name a song of theirs that sings it. ${capital(NUMBERS[more] || String(more))} more guests inside.`],
    "album-focus": ["Album Focus", "13 words, one Taylor Swift album. Pick yours.", "Name a song from that album for each word. Free, no sign-up."],
    ruthless: ["The Ruthless Game", "How soon can you name a Taylor Swift song?", "It writes itself out, a word a second. Free, no sign-up."],
    "how-to-play": ["How to play", "How to play this Taylor Swift lyric game", "One word a page. Name a Taylor Swift song that sings it."],
    glossary: ["Glossary", "The words this Taylor Swift game made up", "And what they mean."],
    graveyard: ["Graveyard", "Things this Taylor Swift game used to have", "And why I took them out."],
    about: ["About the game", "A free Taylor Swift song association game", "What it is, how many ways there are to play, and which songs count."],
    credits: ["Credits", "Who made this Taylor Swift game", "What it borrows, and who it’s for."],
    records: PRIVATE, charms: PRIVATE, stats: PRIVATE, mastery: PRIVATE, songbook: PRIVATE,
  };
}
const capital = (said) => said.replace(/^./, (letter) => letter.toUpperCase());
/* What a dare is, for somebody who has never seen the game: what you do, and then what is in the way. It is the line on the
   challenge's own picture (CHALLENGE_SAID), because the shelf's words count on a reader who plays. The six that are not about naming
   a song for a word have nothing to put before it. */
const ALONE = new Set(["lyric-lover", "lyric-ink", "sea-of-songs", "common-thread", "odd-one-out", "whose-line"]);
function dareLine(c, said) {
  if (!said) throw new Error(`${c.name} has no line for its card. Add it to CHALLENGE_SAID in js/config.js.`);
  return `${ALONE.has(c.id) ? capital(said) : `Name a song for each word. The twist: ${said}`}.`;
}
const readyGames = (C) => C.BONUS_GAMES.filter((g) => g.ready);

// A guest's card never calls their songs hers: the game's own name is the only place she is in it.
const aSongBy = (name) => `${/^[AEIOU]/.test(name) ? "an" : "a"} ${name} song`;
const firstAlbum = (album) => album === "Taylor Swift";

/* The words printed on each challenge's, bonus game's, album's, and guest's picture, out of the game. drawn.json beside this file
   keeps what was on them when they were last drawn, so a rename shows up as a picture to draw again. */
export const printed = (C) => ({
  ...Object.fromEntries(C.CHALLENGES.map((c) => [`dare/${c.id}`, [...(c.mastery ? ["ONE TO EARN"] : []), c.name, c.win.split(". ")[0]].join(" | ")])),
  ...Object.fromEntries(readyGames(C).map((g) => [`play/${g.id}`, [g.kicker, g.name, g.line].join(" | ")])),
  ...Object.fromEntries(C.STUDIO_ALBUMS.map((a) => [`album/${nameSlug(a)}`, a])),
  ...Object.fromEntries(C.GUESTS.map((g) => [`guest/${g.id}`, g.name])),
});

/* `dealt` is data/words.json. `carries` is a page whose link can have something after the ?, a score or a friend's strand (pageHTML). */
export function linkPages(C, indexHTML, dealt) {
  const home = homeCard(indexHTML), words = panelWords(C), pages = [];
  for (const slug of Object.keys(C.PANEL_ROUTES)) {
    const said = words[slug];
    if (!said) throw new Error(`/${slug} has no words for its card. Add them to panelWords in links.mjs.`);
    const [tab, title, desc] = said === PRIVATE ? [NAME, home.title, home.desc] : [`${said[0]} · ${NAME}`, said[1], said[2]];
    pages.push({ path: slug, tab, title, desc, image: home.image, alt: home.alt, to: `/?/${slug}`, carries: slug === "ruthless" });
  }
  // A challenge that Mastery opens can't be taken on a dare, so its card says that before anybody presses it.
  for (const c of C.CHALLENGES) {
    const drawn = `${c.mastery ? "One to earn" : "I dare you"}: ${c.name.replaceAll("'", "’")}`;   // what its picture says
    pages.push({ path: `dare/${c.id}`, title: `${drawn}${/[?!.]$/.test(drawn) ? " A" : ", a"} Taylor Swift game`, image: `/links/dare/${c.id}.jpg`,
      desc: dareLine(c, C.CHALLENGE_SAID[c.id]) + (c.mastery ? ` It opens at Mastery level ${c.mastery}.` : ""),
      alt: `${drawn}, in pen on notebook paper beside a red wax seal.`, to: `/?challenge=${c.id}`, carries: true });
  }
  for (const g of readyGames(C)) pages.push({
    path: `play/${g.id}`, title: `${g.name}: a small Taylor Swift game`, desc: g.blurb, image: `/links/play/${g.id}.jpg`,
    alt: `${g.name}, a paper zine taped to a notebook page. ${g.line}`, to: `/?bonus=${g.id}`, carries: true,
  });
  // The front page's picture with this word on it. A word new to data/words.json needs one drawn, or the publish stops.
  const day = /\/links\/word\/([^.]+)\.jpg/.exec(home.image)?.[1] ?? "midnight";
  for (const w of dealt) {
    const slug = wordSlug(w), shown = w === "L.A" ? "L.A." : w;
    pages.push({ path: `word/${slug}`, title: `${shown}: can you name a Taylor Swift song that sings it?`, image: `/links/word/${slug}.jpg`, alt: home.alt.replace(`song with ${day},`, `song with ${shown},`), to: `/?sent=${slug}`,
      desc: "A friend sent you this word. Name a song for it, then see how many more you can get." });
  }
  for (const a of C.STUDIO_ALBUMS) {
    const slug = nameSlug(a), name = firstAlbum(a) ? "Taylor Swift’s debut album" : a;
    pages.push({ path: `album/${slug}`, title: `${name}: can you name 13?`, desc: `13 words. For each one, name a Taylor Swift song from ${firstAlbum(a) ? "her debut album" : a} that sings it.`,
      image: `/links/album/${slug}.jpg`, alt: `Can you name 13? ${name}, in pen on notebook paper beside a patch cut from its cloth.`, to: `/?album=${slug}`, carries: true });
  }
  for (const g of C.GUESTS) pages.push({
    path: `guest/${g.id}`, title: `${g.name}: can you name 13?`, desc: `13 words. For each one, name ${aSongBy(g.name)} that sings it.`, image: `/links/guest/${g.id}.jpg`,
    alt: `Can you name 13? ${g.name}, in pen on notebook paper beside their guest pass.`, to: `/?guest=${g.id}`, carries: true,
  });
  pages.push({
    path: "infinite", title: "How far can you get?", image: "/links/infinite.jpg", to: "/?infinite", carries: true,
    desc: "One word a page. Name a Taylor Swift song that sings it, and keep going until you can’t.",
    alt: "How far can you get? Infinite, in pen on notebook paper beside three red hearts.",
  });
  pages.push({
    path: "same", tab: `The same 13 words · ${NAME}`, title: "Your turn: the same 13 words", image: home.image, alt: home.alt, to: "/?same", carries: true,
    desc: "A friend played these. Name a Taylor Swift song for each of the 13 words.",
  });
  pages.push({
    path: "daily", tab: `Today's 13 words · ${NAME}`, title: "Your turn: today’s 13 words", image: "/links/daily.jpg", to: "/", carries: true,
    desc: "A friend played today’s. Name a Taylor Swift song for each of the 13 words.",
    alt: "A friend's finished bracelet on notebook paper, with a leather tag that says your turn. A friend has played today's. Everyone gets the same 13 words. Name a Taylor Swift song for each.",
  });
  for (const p of pages) {
    // sw.js and 404.html only know an address by this shape.
    if (!/^((dare|play|word|album|guest)\/)?[a-z0-9-]+$/.test(p.path)) throw new Error(`/${p.path} isn't an address sw.js and 404.html would send on`);
    for (const part of ["title", "desc", "image", "alt"]) if (!p[part] || /undefined/.test(p[part])) throw new Error(`/${p.path} has no ${part}`);
  }
  return pages;
}

/* For search engines every one of these but /about (aboutPage) is the front page, which is what a visitor gets, so each says so and none
   is listed twice. One whose link carries something says nothing at all about its own address: what matters in it
   comes after the ?, and an app that swaps a link for the address the page gives would lose the friend's strand or
   score. Those are kept out of the listings by name instead.
   The script comes last, for the readers that do run one: Apple's opens the page, and has the tags in hand first.
   What shows for the moment in between is the desk's own wood color, or its night. */
export function pageHTML(p) {
  // A search goes on after a #, where a link's own say on how to search comes before the usual way (searchcards.mjs).
  const on = p.to.includes("#") ? `${JSON.stringify(p.to)} + location.search.replace("?", "&") + "&mode=stem&view=grouped"`
    : p.to.includes("?")
    ? `${JSON.stringify(p.to)} + location.search.replace("?", "&") + location.hash`
    : `${JSON.stringify(p.to)} + location.search + location.hash`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.tab || p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.carries ? `<meta name="robots" content="noindex">` : `<link rel="canonical" href="${HOME}/">
<meta property="og:url" content="${HOME}/${p.path}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${p.site || NAME}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:image" content="${HOME}${p.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${HOME}${p.image}">
<link rel="icon" type="image/svg+xml" href="${p.icon || "/icons/favicon.svg"}">
<style>html { background: #cdb389 }</style>
<script>
try {
  var theme = JSON.parse(localStorage.getItem("swiftSongAssociation.settings")).theme;
  if (theme === "dark" || theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.style.background = "#1d150e";
} catch (e) {}
location.replace(${on});
</script>
</head>
<body><noscript><p><a href="${esc(p.to)}">Open ${p.site || NAME}</a></p></noscript></body>
</html>
`;
}

/* /about is the one of these a search engine can list, so it is the game itself with the page's words already in it and its own
   name on, and nobody is sent on from it. A browser that has been here before has a worker, and that one answers /about out of
   its own copy of the game. If it lets this page through instead, it is a version from before the page was made, whose modules
   would run under this markup: then it goes round by /?/about, where the worker has one version of everything. */
export function aboutPage(indexHTML, card, { aboutHTML, ABOUT_TITLE, ABOUT_DESC }) {
  let html = indexHTML;
  const swap = (what, to) => {
    if (!(what instanceof RegExp ? what.test(html) : html.split(what).length === 2)) throw new Error(`index.html has no ${what} for /about to change`);
    html = html.replace(what, () => to);
  };
  swap(/<title>[^<]*<\/title>/, `<title>${esc(ABOUT_TITLE)}</title>`);
  swap(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${HOME}/about"`);
  swap(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${HOME}/about"`);
  swap(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(ABOUT_DESC)}"`);
  for (const [tag, says] of [["og:title", card.title], ["twitter:title", card.title], ["og:description", card.desc], ["twitter:description", card.desc]]) {
    swap(new RegExp(`<meta (property|name)="${tag}" content="[^"]*"`), `<meta ${tag.startsWith("og:") ? "property" : "name"}="${tag}" content="${esc(says)}"`);
  }
  swap('<base href="/" />', '<base href="/" />\n<script>if (navigator.serviceWorker && navigator.serviceWorker.controller) location.replace("/?/about" + location.search.replace("?", "&") + location.hash);</script>');
  // With no scripts the cover would stay shut over it.
  swap("</head>", "<noscript><style>#screen-start{display:none}#screen-about{display:block}</style></noscript>\n</head>");
  swap('<div id="aboutBody"></div>', `<div id="aboutBody">${aboutHTML('<a href="/">go and play</a>')}</div>`);
  return html;
}

export async function build(site, now = Date.now()) {
  const C = await import(pathToFileURL(join(site, "js/config.js")));
  const About = await import(pathToFileURL(join(site, "js/about.js")));
  const worn = ["index.html", "feedback/index.html"].map((name) => [join(site, name), wearWord(readFileSync(join(site, name), "utf8"), dayWord(now), name)]);
  const pages = linkPages(C, worn[0][1], JSON.parse(readFileSync(join(site, "data/words.json"), "utf8")));
  const wrong = [];
  for (const { path, image } of pages) {
    // GitHub Pages answers /records with records.html, and a folder of the same name would answer first.
    for (const taken of [path, `${path}.html`]) if (existsSync(join(site, taken))) wrong.push(`/${path} is already taken by ${taken}`);
    const file = join(site, image);
    if (!existsSync(file)) wrong.push(`/${path} has no picture: ${image.slice(1)}`);
    else if (statSync(file).size > 300 * 1024) wrong.push(`${image.slice(1)} is over 300 KB, and some apps give up on one that big`);
  }
  if (wrong.length) throw new Error(`The link pages can't be written.\n  ${wrong.join("\n  ")}`);
  for (const [file, html] of worn) writeFileSync(file, html);
  for (const p of pages) {
    const file = join(site, `${p.path}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, p.path === "about" ? aboutPage(worn[0][1], p, About) : pageHTML(p));
  }
  return pages;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pages = await build(resolve(process.argv[2] || join(ROOT, "_site")));
  console.log(`${pages.length} link pages. The front page's picture says "${dayWord(Date.now())}".`);
}
