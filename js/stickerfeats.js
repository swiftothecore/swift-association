/* ---------- What the noticing stickers ask ----------
   The pure half of the sticker triggers that need more than a line: given the titles, the lyrics, or the words that were
   sent, has the thing been noticed? No game state is read here and nothing is given out. The hooks are in js/app.js
   (search "sticker"), and what each sticker wants and why is in scripts/stickers/STICKERS.md. */
import { normalizeTitle } from "./util.js";

// A title without the note in brackets at its end, so a remix is the song it is a mix of.
const bare = (title) => String(title || "").replace(/\s*[([][^()[\]]*[)\]]\s*$/, "").trim();
const plain = (title) => normalizeTitle(bare(title));

/* ---- The poet's bust: two titles that rhyme ---- */
// Kept by hand and kept strict: only titles anybody would say rhyme. A title is on one list or none, so the whole
// question is whether two of them are on the same one.
export const RHYMES = [
  ["Fifteen", "Mean", "Clean"],
  ["22", "Don't You", "Nothing New", "I Knew It, I Knew You", "I Can See You"],
  ["Stay Stay Stay", "All You Had To Do Was Stay", "The Best Day", "New Year's Day"],
  ["The Very First Night", "Daylight", "Silent Night", "Starlight", "Opalite"],
  ["Getaway Car", "Superstar"],
  ["Run", "the 1"],
  ["Come In With The Rain", "Midnight Rain"],
  ["Say Don't Go", "it's time to go", "willow"],
  ["This Love", "When Emma Falls In Love", "You Are In Love"],
  ["The Alchemy", "The Prophecy", "epiphany", "ivy", "betty", "marjorie", "Honey", "ME!", "Who's Afraid of Little Old Me?", "Don't Blame Me"],
  ["Half of My Heart", "I Can Do It With a Broken Heart", "A Perfectly Good Heart", "King Of My Heart"],
  ["The Man", "Better Man", "Superman"],
  ["Down Bad", "I Did Something Bad"],
  ["How Did It End?", "It's Nice To Have A Friend"],
];
const soundOf = new Map(RHYMES.flatMap((titles, i) => titles.map((t) => [plain(t), i])));
export function titlesRhyme(a, b) {
  const one = plain(a), two = plain(b);
  return one !== two && soundOf.has(one) && soundOf.get(one) === soundOf.get(two);
}

/* ---- The toy chihuahua: titles that fit in a handbag ---- */
export const TINY_TITLE = 4;
export function tinyTitle(title) {
  const n = bare(title).replace(/[^\p{L}\p{N}]/gu, "").length;
  return n > 0 && n <= TINY_TITLE;
}

/* ---- The chess queen, the vault door, and the cat: a set of songs in one sitting ---- */
export const CHESS_SET = ["White Horse", "Castles Crumbling", "King Of My Heart"];
export const MAGIC_PAIR = ["Enchanted", "Starlight"];
export const VAULT_ALBUMS = ["Fearless", "Speak Now", "Red", "1989"];
export const CATS_WANTED = 3;
// Read off the lyrics, never listed, so a corrected line moves the sticker with it. A figure of speech counts: a
// cat's eye and a game of cat and mouse have a cat in them as far as anybody singing along is concerned.
const CAT = /\b(?:cats?|kitt(?:y|en)s?)\b/i;
export function singsOfCat(song) {
  return !!song && CAT.test(song.lyrics || "");
}
// `named` is this sitting's songs, title -> { album, vault, cat }. A remix is the song it is a mix of.
export function sittingStickers(named) {
  const titles = new Set([...named.keys()].map(plain)), all = (list) => list.every((t) => titles.has(plain(t)));
  const notes = [...named.entries()];
  return [
    all(MAGIC_PAIR) && "pegacorn",
    all(CHESS_SET) && "chess-queen",
    VAULT_ALBUMS.every((a) => notes.some(([, s]) => s.vault && s.album === a)) && "vault-door",
    new Set(notes.filter(([, s]) => s.cat).map(([t]) => plain(t))).size >= CATS_WANTED && "cat-in-a-tiara",
  ].filter(Boolean);
}

/* ---- The snake: a hiss, sent as an answer ---- */
export function isHiss(raw) {
  return /^(?:t?s{3,}|h[iy]?s{2,})$/.test(String(raw || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
}

/* ---- The paper ring: the song a game opened on is the song it closed on ---- */
// `songs` and `results` are this game's own pages. A game of one page has no two ends to join.
export function closesTheRing(songs, results) {
  const last = results.length - 1;
  return last > 0 && !!results[0] && !!results[last] && !!songs[0] && !!songs[last] && plain(songs[0]) === plain(songs[last]);
}
