// The searcher's links that carry a picture of their own: /search/gold, for a word she sings or a title she sings out.
// An app that draws a card under a link reads the page at its address, and never hears what comes after a #, so the word
// has to be in the address itself. .github/build/searchcards.mjs writes a small page and draws a picture for each on
// publish, and search.js only makes a link of this kind for one that has them. Pure: it is handed the songs.
// The game's own words get more: the page at theirs is the searcher itself, which a search engine can list
// (.github/build/wordpages.mjs). What one is called is said here, for the build that writes it and for search.js.
import { canonicalMatchText, plainWords } from "../js/match.js";

const plain = (text) => plainWords(canonicalMatchText(text)).toLowerCase();
/* A word as an address spells it, so that it can be read back: a space is -, a hyphen --, an apostrophe _, a dot ~.
   "" for one with anything else in it, a bracket or a clock's colon. sw.js and 404.html read it back by the same rule. */
const SPELT = { " ": "-", "-": "--", "'": "_", ".": "~" };
const READ = { "-": " ", "--": "-", _: "'", "~": "." };
export function cardSlug(term) {
  const word = plain(term).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /^[a-z0-9][a-z0-9 '.-]*$/.test(word) ? word.replace(/[ '.-]/g, (c) => SPELT[c]) : "";
}
export const cardTerm = (slug) => slug.replace(/--|[-_~]/g, (c) => READ[c]);

/* Every one there is: a map of the address to the word as it is printed on the picture. `songs` is search.js's own list, and
   `dealt` is data/words.json, whose spelling is the game's own. Any other word is printed the way she writes it inside a
   line, since any word can be large at the start of one, and a title is printed as a title. */
export function cardWords(songs, dealt = []) {
  const seen = new Map(), lines = new Set(songs.flatMap((s) => s.sections.flatMap((sec) => sec.lines || [])));
  const note = (slug, word, first) => {
    const at = seen.get(slug) || seen.set(slug, { inside: new Map(), first: word }).get(slug);
    if (!first) at.inside.set(word, (at.inside.get(word) || 0) + 1);
  };
  let sung = "\n";
  for (const line of lines) {
    let first = true;
    for (const raw of line.split(/\s+/)) {
      const word = plainWords(canonicalMatchText(raw)), slug = cardSlug(word);
      if (slug && slug.length > 1) note(slug, word, first);
      // What is quoted or bracketed starts again with a large letter, and so does what follows a full stop.
      first = /[.?!:"”)]$/.test(raw);
    }
    sung += ` ${plain(line)} \n`;
  }
  const printed = ({ inside, first }) => {
    if (!inside.size) return /^I('|$)/.test(first) ? first : first.toLowerCase();
    return [...inside].sort((a, b) => b[1] - a[1])[0][0];
  };
  const words = new Map([...seen].map(([slug, at]) => [slug, printed(at)]));
  for (const { title } of songs) {
    const slug = cardSlug(title);
    if (slug && !words.has(slug) && sung.includes(` ${plain(title)} `)) words.set(slug, plainWords(canonicalMatchText(title)));
  }
  for (const word of dealt) if (cardSlug(word)) words.set(cardSlug(word), word === "L.A" ? "L.A." : word);
  return words;
}

/* The browser tab's words and the line under the name: the searcher's own, which search/index.html also has, and a word's. */
export const HOME_TITLE = "Taylor Swift Lyric Search: Find Any Word in Any Song | Swift to the Lyric";
export const HOME_LINE = "Taylor Swift lyric search: find any word in any song";
const curly = (s) => s.replaceAll("'", "’");
export const wordTitle = (shown, songs) => `${songs === 1 ? "One Taylor Swift song" : `${songs} Taylor Swift songs`} with the word “${curly(shown)}” | Swift to the Lyric`;
export const wordLine = (shown) => `Taylor Swift songs with the word “${curly(shown)}”`;
/* The word an address is for, or "": /search/gold. */
export const addressTerm = (pathname) => cardTerm(/\/search\/([a-z0-9][a-z0-9_~-]*)$/.exec(pathname)?.[1] || "");
