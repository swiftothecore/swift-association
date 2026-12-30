/* ---------- The addresses people send each other ----------
   Every link the game makes for a friend, and the one reader of them all, the Daily's aside (readFriend in js/app.js).
   Pure: no page, no storage. js/app.js hands over what only it knows, the words the game deals and how long an album is.

     /word/gold                             one word, first page of a run
     /dare/vanishing-word?11                a challenge, and the pages its sender cleared
     /play/spot-the-slip?8                  a bonus game, and its score
     /play/track-by-track?e21.11240         an album by its letter, how many tracks, and the hundredths of a second
     /ruthless?verse-2.16435                a section, and the hundredths
     /album/lover?11-hard                   a run of thirteen on an album
     /guest/olivia-rodrigo?9-normal         and on a guest
     /infinite?60-easy, ?8-normal-sudden    the page an Infinite run got to
     /same?c-<52 characters>-<13 marks>52   a run of thirteen, words and all

   A small page at each address sends a person on (.github/build/links.mjs, and sw.js and 404.html, which make the same
   hop), so what is read here is the first name below with whatever stood after the ? behind it: /dare/x?11 is
   ?challenge=x&11. The bare ?challenge= and ?bonus= are also what the first links said. All of them are in people's
   chats, so a shape that has been sent is read for good.

   THE ADDRESSES ARE PUBLIC AND ANYBODY CAN WRITE ONE. So only an exact shape is read, every part of it is held against
   the game's own lists, a number has to be one the game could have given, and what comes back is the list's own entry and
   never the address's text. A score that makes no sense is left off and the game still opens. Nothing here is kept, and
   nothing may rank it. */
import { BONUS_GAMES, BONUS_ROUNDS, CHALLENGE_BY_ID, GUESTS, STUDIO_ALBUMS, TOTAL_ROUNDS } from "./config.js";
import { ruthlessLens } from "./bonus.js";
import { SITE_URL } from "./share.js";
import { fnv1a } from "./util.js";

const DOORS = ["challenge", "bonus", "sent", "album", "guest", "infinite", "same"];
const COUNT = /^[1-9]\d?$/;
// A time cut to three figures is too quick for anybody, so what is left of the link is the album or the section alone (readTime).
const TRACKS = /^([a-l])(\d{2})(?:\.(\d{0,6}))?$/;
const LENS = /^([a-z0-9-]{5,14})(?:\.(\d{0,6}))?$/;
const RUN = /^(\d{1,4})-([a-z]{4,8})(-sudden)?$/;
const SAME = /^([a-f])-([0-9a-z]{52})-([a-lsx]{13})(\d{1,4})?$/;
// How each of them starts, for one a chat has cut the end off. It says nothing, but it goes out of the bar with the rest.
const MARKISH = /^(\d|[a-l]\d|[a-f]-)/;

// The six difficulties as an address spells them. Written out, because these have been sent and the labels in the game may change.
const LEVELS = [["relaxed", "relaxed"], ["easy", "easy"], ["normal", "medium"], ["hard", "hard"], ["ultra", "ultra"], ["lyricist", "lyricist"]];
const levelWord = (id) => LEVELS.find(([, mode]) => mode === id)[0];
// A name as an address spells it. A word loses the stop in L.A and the apostrophe in don't, and New York is new-york.
export const nameSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const wordSlug = (word) => word.toLowerCase().replace(/[.’']/g, "").replace(/\s+/g, "-");
// Four characters off the word itself, so the list can grow and be put in another order.
const wordCode = (word) => (fnv1a(word) % 36 ** 4).toString(36).padStart(4, "0");

/* What a score is out of, or 0 where its number says nothing by itself: beads, chains, characters, and One Of A Kind's one
   song mean nothing without their rules, Nashville and Only Here have no total, and Track by Track is a time. */
const UNCOUNTED = new Set(["newsong", "album5", "impostor", "verse", "ink", "insurance", "chain", "press", "wager", "doubleup"]);
export const dareMost = (c) => (UNCOUNTED.has(c.rule) ? 0 : c.rule === "survive" ? c.target || 31 : TOTAL_ROUNDS);
export const bonusMost = (g) => (g.timed || g.id === "nashville" || g.id === "only-here" ? 0 : BONUS_ROUNDS * (g.points || 1));

/* A strand as thirteen letters: a studio album's in STUDIO_ALBUMS order, s for a song off any other shelf, x for a miss. The
   Daily's link writes its strand the same way. */
export const strandMarks = (results, albums) => Array.from({ length: TOTAL_ROUNDS }, (_, i) => {
  const at = STUDIO_ALBUMS.indexOf(albums[i]);
  return !results[i] ? "x" : at < 0 ? "s" : String.fromCharCode(97 + at);
}).join("");
// The score is counted off the marks, never sent, so the two cannot disagree.
function readStrand(marks) {
  const results = [...marks].map((m) => m !== "x");
  return { marks, results, albums: [...marks].map((m) => STUDIO_ALBUMS[m.charCodeAt(0) - 97] || null), score: results.filter(Boolean).length };
}

/* ---- making them ---- */
const count = (got, most) => (got > 0 && got <= most ? "?" + got : "");
// Under a second for each song is nobody's time, and neither is most of three hours.
const hundredths = (secs, songs) => (secs >= songs && secs < 9999 ? "." + Math.round(secs * 100) : "");

export const wordLink = (word, dealt) => (dealt.includes(word) ? `${SITE_URL}/word/${wordSlug(word)}` : SITE_URL);
export const dareLink = (id, got = 0) => `${SITE_URL}/dare/${id}${count(got, dareMost(CHALLENGE_BY_ID[id]))}`;
export const bonusLink = (g, got = 0) => `${SITE_URL}/play/${g.id}${count(got, bonusMost(g))}`;
export const trackLink = ({ album, total, secs = 0 }) =>
  `${SITE_URL}/play/track-by-track?${String.fromCharCode(97 + STUDIO_ALBUMS.indexOf(album))}${total}${hundredths(secs, total)}`;
export const lensLink = (id, secs = 0) => `${SITE_URL}/ruthless?${id}${hundredths(secs, BONUS_ROUNDS)}`;
export const albumLink = (album, got, level) => `${SITE_URL}/album/${nameSlug(album)}?${got}-${levelWord(level)}`;
export const guestLink = (id, got, level) => `${SITE_URL}/guest/${id}?${got}-${levelWord(level)}`;
export const infiniteLink = (page, level, sudden) => `${SITE_URL}/infinite?${page}-${levelWord(level)}${sudden ? "-sudden" : ""}`;
// "" for a run that has none: one that was not thirteen different words off the list, on one of the six difficulties.
export function sameLink({ level, words, marks, secs }, dealt) {
  const at = LEVELS.findIndex(([, mode]) => mode === level);
  if (at < 0 || words.length !== TOTAL_ROUNDS || new Set(words).size !== TOTAL_ROUNDS || !words.every((w) => dealt.includes(w))) return "";
  return `${SITE_URL}/same?${"abcdef"[at]}-${words.map(wordCode).join("")}-${marks}${secs > 0 && secs < 9999 ? secs : ""}`;
}

/* ---- reading them ----
   In two steps, because the address is read, and cleaned out of the bar, before the songs and words it is held against have
   landed. takeSent lifts out what a link brought and leaves the rest of `params` alone. What it hands back is also what is
   kept for a reload (SENT_KEY in js/app.js). `panel` is the page the address stood at, since Ruthless has one of its own. */
export function takeSent(params, panel = "") {
  const keys = [...params.keys()], lens = panel === "ruthless" && keys.find((k) => readLens(k));
  const door = lens ? "ruthless" : DOORS.find((k) => params.has(k));
  if (!door) return "";
  const mark = lens || keys.find((k) => [COUNT, TRACKS, RUN, SAME].some((shape) => shape.test(k)));
  const raw = new URLSearchParams([[door, params.get(door) || ""], ...(mark ? [[mark, ""]] : [])]).toString();
  [...DOORS, mark, ...keys.filter((k) => MARKISH.test(k) && !params.get(k))].forEach((k) => k && params.delete(k));
  return raw;
}

/* What that asks for: { kind, ... } with everything in it known to the game, or null when it names nothing here.
   `game` is { words, tracks }: the words that are dealt, and tracks(album), how many an album has. */
export function readSent(raw, game) {
  const [[door, name] = [], [mark = ""] = []] = [...new URLSearchParams(raw)];
  switch (door) {
    case "challenge": {
      const c = Object.hasOwn(CHALLENGE_BY_ID, name) && CHALLENGE_BY_ID[name];
      return c ? { kind: "challenge", id: name, ...readCount(mark, dareMost(c)) } : null;
    }
    case "bonus": {
      const g = BONUS_GAMES.find((x) => x.ready && x.id === name);
      return g ? { kind: "bonus", id: g.id, ...(g.timed ? { sheet: readTracks(mark, game.tracks) } : readCount(mark, bonusMost(g))) } : null;
    }
    case "ruthless": return readLens(mark);
    case "sent": {
      const word = game.words.find((w) => wordSlug(w) === name);
      return word ? { kind: "word", word } : null;
    }
    case "album": {
      const album = STUDIO_ALBUMS.find((a) => nameSlug(a) === name);
      return album ? { kind: "album", album, ...readRun(mark) } : null;
    }
    case "guest": {
      const guest = GUESTS.find((g) => g.id === name);
      return guest ? { kind: "guest", guest: guest.id, ...readRun(mark) } : null;
    }
    case "infinite": return { kind: "infinite", ...readRun(mark, true) };
    case "same": return readSame(mark, game.words);
    default: return null;
  }
}
const readCount = (mark, most) => ({ got: COUNT.test(mark) && +mark <= most ? +mark : 0, of: most });
const readTime = (raw, songs) => (raw / 100 >= songs ? raw / 100 : 0);
// An edition that has gained a track since keeps the album and drops the time.
function readTracks(mark, tracks) {
  const [, letter, said, time] = TRACKS.exec(mark) || [], album = letter && STUDIO_ALBUMS[letter.charCodeAt(0) - 97], total = album && tracks(album);
  return total ? { album, total, secs: +said === total ? readTime(time, total) : 0 } : null;
}
function readLens(mark) {
  const [, id, time] = LENS.exec(mark) || [], lens = ruthlessLens(id);
  return lens && { kind: "ruthless", lens: lens.id, label: lens.label, secs: readTime(time, BONUS_ROUNDS) };
}
// `got` is null for a link that says no score, since 0 of 13 is one.
function readRun(mark, infinite = false) {
  const [, said, by, sudden] = RUN.exec(mark) || [], level = LEVELS.find(([word]) => word === by)?.[1];
  const fits = level && (infinite ? +said > 0 : +said <= TOTAL_ROUNDS && !sudden);
  return { got: fits ? +said : null, level: fits ? level : null, ...(infinite && { variant: sudden ? "sudden" : "3lives" }) };
}
// All or nothing: twelve of somebody's thirteen words are not the same thirteen.
function readSame(mark, dealt) {
  const [, level, codes, marks, secs] = SAME.exec(mark) || [];
  if (!codes) return null;
  const words = codes.match(/.{4}/g).map((code) => dealt.find((w) => wordCode(w) === code));
  if (words.includes(undefined) || new Set(words).size !== TOTAL_ROUNDS) return null;
  return { kind: "same", level: LEVELS["abcdef".indexOf(level)][1], words, ...readStrand(marks), time: secs ? +secs : null };
}
