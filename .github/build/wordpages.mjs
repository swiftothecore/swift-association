// The pages a search engine can list: the searcher itself at a word's own address, /search/gold, for the game's words; the list
// of them all, /words/; and the sitemap. searchcards.mjs has the searcher count the songs, and hands them here. Pure.
//
// Each is search/index.html with its own head and its own start, so a person gets the searcher with no hop, and a reader that
// runs no script gets the count, the songs, and the albums. Never a lyric line: only the searcher prints those.
//
// A word she sings that the game does not deal, or sings in fewer than LEAST songs, keeps the small page that is kept out of
// the listings. There are thousands, each with next to nothing on it, and a search engine marks a whole site down for that.
import { addressTerm, HOME_LINE, wordLine, wordTitle } from "../../search/cards.js";

const HOME = "https://swiftassociation.com";
export const LEAST = 3;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const curly = (s) => s.replaceAll("'", "’");
const many = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`;

// Every change to the searcher's page is to something that has to be there, or the publish stops.
function swap(html, changes) {
  for (const [what, to] of changes) {
    if (html.split(what).length !== 2 && !(what instanceof RegExp && what.test(html))) throw new Error(`search/index.html has no ${what} to change`);
    html = html.replace(what, () => to);
  }
  return html;
}
const meta = (name) => new RegExp(`<meta (?:name|property)="${name}" content="[^"]*" ?/?>`);
const tag = (name, says) => `<meta ${name.startsWith("og:") ? "property" : "name"}="${name}" content="${esc(says)}">`;
const EMPTY = '<div id="results" class="sx-results" tabindex="-1"></div>';

const COMMON = 60;   // in so many songs that it is beside every word, and says nothing about one
// The tab's ink, as albumTabInk in search.js chooses it: dark on a pale album, pale on a dark one.
const inkOn = (hex) => (hex.slice(1).match(/../g).reduce((sum, part, i) => sum + [0.2126, 0.7152, 0.0722][i] * (parseInt(part, 16) / 255) ** 2.2, 0) > 0.18 ? "#2b2722" : "#fff8ec");
/* The words that share the most songs with each, and are not a form of it: a map of slug to slugs. `words` is a list of
   { slug, shown, found }, where found is the searcher's own list of songs. */
export function kindred(words, most = 8) {
  const sets = words.map((w) => new Set(w.found.map((s) => `${s.album}|${s.title}`)));
  const formOf = (a, b) => a.slice(0, 4) === b.slice(0, 4) || a.includes(b) || b.includes(a);
  return new Map(words.map((w, i) => {
    const near = [];
    words.forEach((other, j) => {
      if (i === j || other.found.length > COMMON || formOf(w.slug, other.slug)) return;
      let both = 0;
      for (const song of sets[i]) if (sets[j].has(song)) both += 1;
      if (both > 1) near.push({ other, score: both / Math.sqrt(sets[i].size * sets[j].size) });
    });
    near.sort((a, b) => b.score - a.score || (a.other.slug < b.other.slug ? -1 : 1));
    return [w.slug, near.slice(0, most).map((n) => n.other)];
  }));
}

/* `card` is searchPage's, for what an app prints under the link. Like that page it names no address of its own in its markup,
   or an app would swap the link for it and lose how the search was made; search.js writes the address in as it opens. */
export function wordPage(shell, { slug, shown, found, albums }, near, card) {
  const word = curly(shown), color = new Map(albums.map((a) => [a.name, a.color]));
  const [top, next] = [...albums].sort((a, b) => b.n - a.n), most = next && next.n < top.n ? `, most of all on ${esc(curly(top.name))}` : "";
  const desc = `Taylor Swift sings “${word}” in ${many(found.length, "song")}, on ${many(albums.length, "album")}. See every song and line, by album, from ${found.slice(0, 3).map((s) => curly(s.title)).join(", ")}${found.length > 3 ? ", and more" : ""}.`;
  const list = albums.map(({ name }) => `<section class="sx-album" style="--album:${color.get(name)};--album-ink:${inkOn(color.get(name))}"><div class="sx-album-rule"></div><h3 class="sx-album-tab"><span class="sx-album-era">${esc(curly(name))}</span></h3><div class="sx-album-body">${
    found.filter((s) => s.album === name).map((s) => `<div class="sx-song" style="--hits:0"><div class="sx-song-head"><span class="sx-song-title">${esc(curly(s.title))}</span><span class="sx-song-count">${many(s.n, "line")}</span></div></div>`).join("")}</div></section>`).join("\n");
  const more = near.length ? `\n<nav id="moreWords" class="sx-more" aria-labelledby="moreHead"><h2 id="moreHead" class="sx-recent-head">often in the same songs</h2><div class="sx-recent-list">${
    near.map((w) => `<a class="sx-recent-item" href="/search/${w.slug}">${esc(curly(w.shown))}</a>`).join("")}</div></nav>` : "";
  return swap(shell, [
    [/<title>[^<]*<\/title>/, `<title>${esc(wordTitle(shown, found.length))}</title>`],
    [meta("description"), tag("description", desc)],
    [/<link rel="canonical"[^>]*>/, ""],
    [meta("og:url"), ""],
    ...["og:title", "twitter:title"].map((name) => [meta(name), tag(name, card.title)]),
    ...["og:description", "twitter:description"].map((name) => [meta(name), tag(name, card.desc)]),
    ...["og:image", "twitter:image"].map((name) => [meta(name), tag(name, HOME + card.image)]),
    [meta("og:image:alt"), tag("og:image:alt", card.alt)],
    [`>${HOME_LINE}<`, `>${esc(wordLine(shown))}<`],
    [EMPTY, `<div id="results" class="sx-results" tabindex="-1"><p class="sx-hint">“${esc(word)}” is in ${many(found.length, "Taylor Swift song")}${most}. Its other forms count too.</p>\n${list}</div>${more}`],
  ]);
}

/* The list. The base is the searcher's folder, because that is where all of its files are found from. */
export function wordsPage(shell, words) {
  const line = "Words in Taylor Swift songs, A to Z", desc = `${words.length} words from Taylor Swift’s lyrics, A to Z, with how many songs sing each one. Pick a word to see every song and line it is in.`;
  const letters = new Map();
  for (const w of [...words].sort((a, b) => a.slug.localeCompare(b.slug, "en"))) {
    const letter = /^[a-z]/.test(w.slug) ? w.slug[0].toUpperCase() : "0-9";
    letters.set(letter, [...(letters.get(letter) || []), w]);
  }
  const main = `<main class="sx-page">
<p class="sx-hint" style="margin-top:0">How many of her songs sing each word. Pick one to read the lines.</p>
<nav class="sx-letters" aria-label="Jump to a letter">${[...letters.keys()].map((l) => `<a href="/words/#${l}">${l}</a>`).join("")}</nav>
${[...letters].map(([l, list]) => `<h3 class="sx-letter" id="${l}">${l}</h3>
<ul class="sx-words">${list.map((w) => `<li><a href="/search/${w.slug}">${esc(curly(w.shown))} <span>${w.found.length}</span></a></li>`).join("")}</ul>`).join("\n")}
</main>`;
  return swap(shell.replace(/<link rel="(?:modulepreload|preload)" href="(?!\.\.\/fonts\/)[^>]*>\s*/g, ""), [
    ["<head>", '<head>\n<base href="/search/">'],
    [/<title>[^<]*<\/title>/, `<title>${line} | Swift to the Lyric</title>`],
    [meta("description"), tag("description", desc)],
    [/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${HOME}/words/">`],
    [meta("og:url"), tag("og:url", `${HOME}/words/`)],
    ...["og:title", "twitter:title"].map((name) => [meta(name), tag(name, line)]),
    ...["og:description", "twitter:description"].map((name) => [meta(name), tag(name, desc)]),
    [`>${HOME_LINE}<`, `>${line}<`],
    [/<a class="sx-back"[^>]*>[^<]*<\/a>/, '<a class="sx-back" href="/search/">&larr; the searcher</a>'],
    [/<main class="sx-page">[^]*<\/main>/, main],
    [/<nav id="rail"[^>]*><\/nav>/, ""],
    ['<script type="module" src="search.js"></script>', ""],
  ]);
}

export const sitemap = (xml, words) => swap(xml, [["</urlset>", ["words/", ...words.map((w) => `search/${w.slug}`)].map((path) => `  <url><loc>${HOME}/${path}</loc></url>\n`).join("") + "</urlset>"]]);

/* Which of them get one: dealt by the game, and sung in enough songs. */
export const listed = (words, dealt) => words.filter((w) => dealt.has(w.slug) && w.found.length >= LEAST && addressTerm(`/search/${w.slug}`));
