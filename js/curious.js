/* ---------- The curious charms ----------
   Fifteen secret charms for trying something odd to see whether there is a charm for it. This is
   the pure half: what a line sent as an answer amounts to, with no game state in it. The hooks are
   in js/app.js (search "curious"), and two are off the page altogether: 404.html and the searcher
   each leave a flag in FOUND_KEY, which the game reads and clears when it is next opened.

   Every one can be tried again on any notebook, and none reads anything but what the player did,
   so none of them can tell a player whether an answer was right. */
import { normalizeTitle } from "./util.js";

// The ones a player can type one after another on a single page. Three Times leaves them out: three
// jokes in a row are not three charms off a run.
export const TYPED_CURIOUS = new Set(["submit-own-signature", "submit-delicate-chant", "submit-taylor-swift",
  "submit-title-backwards", "submit-guest-artist-song", "submit-only-punctuation", "submit-i-dont-know",
  "submit-album-that-is-no-song"]);

// How many times a thing has to be done over for the three that are about doing it over.
export const CURIOUS_TIMES = 13;

// Letters and digits only, accents folded, so spacing and punctuation never decide it.
const bare = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^\p{L}\p{N}]/gu, "");

const DONT_KNOW = new Set(["idk", "idek", "dunno", "idunno", "idontknow", "noidea", "ihavenoidea", "ivenoidea",
  "noclue", "ihavenoclue", "notsure", "help", "helpme"]);
// The Delicate chant. Its last word is optional and any word in b will do, since plenty of people
// would star it out or leave it off.
const CHANT = /^(?:123|onetwothree)letsgo(?:b[a-z]*)?$/;

/* The charms a sent line earns, as ids. `songs` is the corpus in play, `albums` the studio albums,
   and `guest` says a guest's catalogue is on the page, where her albums and other artists' songs
   mean something else. */
export function curiousLine(raw, { name = "", songs = [], albums = [], guest = false } = {}) {
  const line = String(raw || "").trim();
  if (!line) return [];
  const out = [], key = bare(line);
  if (name && line.toLowerCase() === String(name).trim().toLowerCase()) out.push("submit-own-signature");
  // Punctuation and emoji alone. An emoji is neither a letter nor a number to \p, keycaps aside.
  if (!key) { out.push("submit-only-punctuation"); return out; }
  if (CHANT.test(key)) out.push("submit-delicate-chant");
  if (key === "taylorswift" || key === "taylorallisonswift") out.push("submit-taylor-swift");
  if (DONT_KNOW.has(key)) out.push("submit-i-dont-know");
  if (backwardsTitle(line, songs)) out.push("submit-title-backwards");
  if (!guest) {
    const said = normalizeTitle(line);
    // Her first album is her own name, which is You Look Like Taylor Swift's and not a second charm for one line.
    if (albums.some((a) => a !== "Taylor Swift" && normalizeTitle(a) === said) &&
        !songs.some((s) => normalizeTitle(s.title) === said)) out.push("submit-album-that-is-no-song");
  }
  return out;
}

// The title a line spells backwards, or null. Letter for letter, brackets left on or off. Two
// letters are too few to be a reading of anything ("em" for ME!), and a title that reads the same
// both ways (22) is just the title.
export function backwardsTitle(line, songs) {
  const said = bare(line), back = [...said].reverse().join("");
  if (said.length < 3 || said === back) return null;
  let hit = null;
  for (const s of songs) {
    const keys = [bare(s.title), bare(String(s.title).replace(/\s*[([].*$/, ""))];
    if (keys.includes(said)) return null;   // a real title first, whatever it spells the other way
    if (!hit && keys.includes(back)) hit = s.title;
  }
  return hit;
}

// Whether a line names another artist's song and none of hers. `titles` is GUEST_TITLES
// (js/guesttitles.js), already keyed.
export function guestTitle(line, titles, songs) {
  const said = normalizeTitle(String(line || ""));
  return !!said && titles.has(said) && !songs.some((s) => normalizeTitle(s.title) === said);
}

/* What the page says to a guest's song. `guests` are the ones with a song of that title, as
   { id, name }, and `last` is the line said before, so none comes twice running. A visit opens on the
   first. A title two of them share is nobody's in particular, so only the line with no name in it is
   true of it. `line` is on for a page that takes a sung line, where asking for a song would be wrong.
   A new guest needs a word in WRONG, or that line is left out for them. */
const WRONG = { "olivia-rodrigo": "girl", "hannah-montana": "girl", "billie-eilish": "girl", "ariana-grande": "girl",
  "harry-styles": "guy", "sabrina-carpenter": "girl", "beyonce": "girl", "miley-cyrus": "girl" };
export function guestNote(guests, last = -1, { line = false, random = Math.random } = {}) {
  const good = "Good song. Not <b>Taylor's</b>, though.";
  if (guests.length !== 1) return { at: 2, html: good };
  const [{ id, name }] = guests, who = `<b>${name}</b>`, wicked = id === "wicked-soundtrack";
  const song = wicked ? `a song from ${who}` : `${/^[AEIOU]/.test(name) ? "an" : "a"} ${who} song`;
  const lines = [
    line ? null : `Haha, nice try. That's ${song}. Name one of <b>Taylor's</b>.`,
    WRONG[id] ? `That's ${who}. Wrong ${WRONG[id]}.` : null,
    good,
    `${who} doesn't count here.`,
    `So close. Except that's ${who}.`,
  ];
  if (last < 0 && lines[0]) return { at: 0, html: lines[0] };
  const open = lines.map((html, at) => ({ html, at })).filter((l) => l.html && l.at !== last);
  return open[Math.floor(random() * open.length)];
}

/* The same thing done over and over: hand it what was touched each time, and it says how many
   times running that has now been. Another thing starts the count again. */
export function runningCount() {
  let last = null, n = 0;
  return {
    hit(what = true) { n = what === last ? n + 1 : 1; last = what; return n; },
    clear() { last = null; n = 0; },
    get n() { return n; },
  };
}
