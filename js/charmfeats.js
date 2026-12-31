/* ---------- What the newer charms ask ----------
   The pure half of the charms the review of 2026-12-31 added: given what a page or a game was, has the feat been done?
   No game state is read here and nothing is given out. The hooks are in js/app.js, at the same places every other
   charm is read. */
import { TYPED_CURIOUS } from "./curious.js";
import { TOTAL_ROUNDS, STUDIO_ALBUMS, ALBUM_TRACKS, VAULT_TRACKS, TITLES_WITH_NAMES } from "./config.js";
import { normalizeTitle, normalizeLyric, stripLyricBrackets } from "./util.js";

/* ---- About the songs ---- */
// Everything one right answer can earn for being the song it is. `run` is the page it was on, this game's own songs a
// page at a time (null on a miss, this one last), a way back from a title to its song and from a version to the song it is of, the player's own day, and
// whether the game is one of thirteen pages.
export function songFeats(song, run) {
  const { page, songs, byTitle, baseVersionOf, day, thirteen } = run;
  // A word only the 10 minute All Too Well sings credits that one, when what was written is the name of track 5. So a longer
  // version can stand in for the song it is a version of.
  const three = songs.slice(-3).map((t) => t && byTitle(t));
  return [
    song._unreleased && "answer-unreleased-song",
    NUMBER_SONGS[page] === song.title && "answer-number-song-on-its-own-page",
    song.album === "Holiday Collection" && day.slice(5, 7) === "01" && "answer-christmas-song-in-january",
    DATED_SONGS[day.slice(5)] === song.title && "answer-song-on-the-date-it-names",
    songs.filter((t) => t === LIKE_EVER).length >= 2 && "answer-never-ever-twice-one-game",
    londonLeft(songs) && "answer-london-boy-then-so-long-london",
    spellsSwift(songs) && "spell-swift-with-5-titles",
    (tracksInOrder(three) || tracksInOrder(three.map((s) => (s && baseVersionOf(s)) || s))) && "answer-3-tracks-in-album-order",
    thirteen && new Set(songs.filter((t) => TITLES_WITH_NAMES.has(t))).size >= 5 && "answer-5-titles-with-names-one-game",
  ].filter(Boolean);
}
// The songs that are a page number. The last two are only ever reached in Infinite, or in a long Custom game.
export const NUMBER_SONGS = { 1: "the 1", 7: "seven", 15: "Fifteen", 22: "22" };
// The day each of these names. August is a whole month and has a charm of its own.
export const DATED_SONGS = { "04-29": "High Infidelity", "07-09": "Last Kiss", "01-01": "New Year's Day" };
const LIKE_EVER = "We Are Never Ever Getting Back Together";
// London Boy on some page and So Long, London on a later one. The other way round is another story, and going back to
// London after leaving it still ends in leaving it.
function londonLeft(songs) {
  const from = songs.indexOf("London Boy");
  return from >= 0 && songs.lastIndexOf("So Long, London") > from;
}
// What a title starts with once its quote marks, brackets, and dots are passed over. "The" is not: The Man starts with
// a T, as it looks on the page, and seven with an S like any other. A number is itself, so 22 is no letter.
const opensWith = (title) => (String(title || "").match(/[\p{L}\p{N}]/u) || [""])[0].toUpperCase();
// Five pages running. A miss leaves a gap where its title would be, which is no letter either.
export function spellsSwift(songs) {
  return songs.slice(-5).map(opensWith).join("") === "SWIFT";
}
// Three songs one after another on one studio album, going forward. Only as far as the album's own track numbers run:
// past that the list goes on into singles and remixes, which follow nothing.
export function tracksInOrder(three) {
  const [first] = three;
  return three.length === 3 && !!first && STUDIO_ALBUMS.includes(first.album) && three.every((s, i) =>
    s && s.album === first.album && s.track === first.track + i && s.track <= ALBUM_TRACKS[s.album]);
}

/* What was written, on a page it was the right title for. A sung line never comes here. */
// The odd capitals of thanK you aIMee, and no others. A phone puts a capital on the first letter by itself, so that one is let off.
export function aimeeCapitals(raw, song) {
  return song.title === "thanK you aIMee" && /^[tT]hanK you aIMee$/.test(String(raw || "").trim().replace(/\s+/g, " "));
}
// The tag in full at the end of the line, by any of the names the game takes for it. It takes a half-written one too,
// which nobody has written yet.
export function writesTaylorsVersion(raw) {
  return /. (?:taylors? version|tv)(?: from the vault)?$/.test(normalizeTitle(raw || ""));
}
// The whole line was the song's initials. Initials that spell a real title were never kept for the song (installCorpus).
export function justInitials(raw, song) {
  return !!song._acronym && normalizeTitle(raw || "") === song._acronym;
}

/* What the notebook has added up to, read off the saved tally whenever a game writes it. */
export function tallyFeats(tally, songs) {
  const named = (list) => list.length > 0 && list.every((s) => tally.songs[s.title]);
  return [
    // Everything the Songbook lists under the album, singles and remixes included, so the charm lands with its last tick.
    STUDIO_ALBUMS.some((album) => named(songs.filter((s) => s.album === album))) && "answer-every-song-on-one-album",
    named(songs.filter((s) => VAULT_TRACKS.has(s.title))) && "answer-every-vault-song",
  ].filter(Boolean);
}
// How many words missed in one game were answered in a later one. Asked before the game is added, or a word missed on
// page 3 and answered on page 200 would count inside the same game. `caught` is what the saved record already knows
// of (loadCaughtWords): the words answered since they were missed, whether or not they have been missed again.
// That record cannot say which answers came inside the same game, but no word comes round twice in one until an
// Infinite run has used up every word it can deal. Nor can a notebook from before it was kept say which came first,
// so there any word both missed and answered counts.
export function wordsBeatenLater(before, caught, rounds) {
  const words = new Set(Object.keys(caught).filter((w) => caught[w] > 0));
  for (const r of rounds) if (r && r.correct && r.word && before.misses[r.word] > 0) words.add(r.word);
  return words.size;
}

/* ---- About how a game went ---- */

/* What Three Times leaves out. It asks what one game did, held charm or not (noteRunFeat in app.js), so a
   charm that any game could be the last straw for is no feat of this one: with 500 right on the clock,
   every game after would count it again. A new charm belongs here if it is a running total, if it is read
   off a board rather than off the game just played, or if it has nothing to do with playing.
   Five of these can be a game's own doing too (a challenge defeated, a dark side, an album beaten or
   perfected, a guest admitted). They are read off the board, so the end that won one says so itself. */
export const NOT_A_RUN_FEAT = new Set([
  // Games finished, and the kinds, the days, and the difficulties they were
  "first-game-finished", "first-daily-finished", "finish-first-custom-run", "play-5-games", "play-15-games", "play-89-games",
  "play-all-three-game-types", "finish-run-in-5-game-types", "finish-run-in-every-game-type", "finish-3-game-types-one-day",
  "play-every-required-mode", "play-easy-3-times-in-row", "play-first-dice-pick", "play-13-dice-picks",
  "play-all-seven-weekdays", "play-on-13-different-days", "play-in-every-month", "daily-streak-7", "daily-streak-30",
  "perfect-13-every-mode", "win-every-difficulty",
  // Pages, lines, songs, and words added up over every game
  "answer-500-rounds-correct-lifetime", "play-1989-rounds-lifetime", "miss-1000-rounds-lifetime", "answer-50-correct-in-a-row-across-games",
  "recall-10-lyric-lines-word-perfect", "recall-50-lyric-lines-word-perfect", "recall-300-lyric-lines-word-perfect",
  "recall-1000-lyric-lines-word-perfect", "be-dealt-500-words", "answer-every-catalogue-song", "answer-every-song-on-one-album",
  "answer-every-vault-song", "answer-every-song-by-one-guest", "answer-13-words-missed-before", "miss-same-word-in-3-games",
  "answer-5-songs-titled-the-prompt-word", "answer-word-with-every-song-that-sings-it", "answer-20-words-with-every-song-that-sings-them",
  "answer-page-with-every-song-that-sings-it", "answer-word-with-other-song-after-same-song-5-times-running",
  // The boards
  "defeat-first-challenge", "defeat-13-challenges", "defeat-every-challenge", "beat-first-dark-side", "beat-5-dark-sides", "beat-every-dark-side",
  "beat-first-album-focus", "beat-all-12-album-focus", "perfect-album-focus", "perfect-all-12-album-focus", "admit-guest", "admit-every-guest",
  // Skills, Mastery, and what is worn off it
  "unlock-mastery", "reach-level-10-one-skill", "all-five-skills-level-8", "cap-every-skill", "reach-mastery-max-level",
  "wear-prestige-title", "wear-every-mastery-cosmetic-at-once", "wear-blank-start-button", "set-every-cosmetic-to-random",
  // Charms about charms
  "earn-3-achievements-one-run", "earn-13-achievements", "earn-40-achievements", "earn-80-achievements", "earn-160-achievements",
  "earn-charm-in-every-theme", "complete-one-charm-theme", "complete-three-charm-themes", "earn-75-secret-achievements", "earn-every-other-achievement",
  // Nothing to do with the game, though the page it ended on is a fine place to do them from
  "open-settings-menu", "tap-every-page-mark", "save-first-bracelet-keepsake", "keep-bonus-back-cover", "keep-5-custom-presets",
  "find-404-page", "search-word-she-never-sang", "throw-dice-13-times-without-playing", "tap-same-secret-charm-13-times",
  "visit-every-graveyard-plot", "flip-day-and-night-13-times", "read-whole-glossary", "find-every-polaroid-keepsake",
  // The typed jokes: three on one page are not three charms off a game
  ...TYPED_CURIOUS,
]);
export const RUN_FEATS_ASKED = 3;

// The Infinite pages that are a charm to reach, given as the page is turned to. The 13 below them asks for the
// pages to be right as well, so that one is read at the end of the run.
export const INFINITE_PAGE_CHARMS = {
  22: "reach-round-22-infinite", 50: "reach-round-50-infinite", 89: "reach-round-89-infinite",
};

// I Kept Calm, Perfect Storm, and Faster Than The Wind are about being good with a clock, so they ask for a
// game that was won as well. Thirteen wrong songs sent as fast as they could be typed had all three.
export const CLOCK_CHARM_SCORE = 7;

// It's Half Full, on the clocks where half is not simply playing. The Daily borrows Normal's id and gives
// Easy's fifteen seconds, so the kind of game is asked as well.
export function halfClockCounts(gameType, modeId) {
  return gameType === "classic" && ["medium", "hard", "ultra"].includes(modeId);
}

// No Closure: page 13 on the desk, and the notebook closed on it. A Daily is only set aside (it waits until
// midnight), and page 12's verdict is not page 13.
export function quitOnLastPage(gameType, page, answered) {
  return gameType === "classic" && page === TOTAL_ROUNDS && answered === TOTAL_ROUNDS - 1;
}

// You Learn My Secrets: how many of the words in the game have come up, right or wrong.
export const WORDS_DEALT_ASKED = 500;
export function wordsDealt(words, tally) {
  return words.filter((w) => tally.words[w] || tally.misses[w]).length;
}

// You Pass Me A Note: is the game that has just ended the one a friend's link asked for? `sent` is what the link asked for
// (readSent), and `game` is what ended: its kind, and which one of that kind. A friend's word and their thirteen words are both
// an ordinary Classic game, and an Infinite run is an Infinite run.
const SENT_WHICH = { challenge: "id", bonus: "id", ruthless: "lens", album: "album", guest: "guest" };
const SENT_AS = { word: "classic", same: "classic" };
export function isSentGame(sent, game) {
  if (!sent || (SENT_AS[sent.kind] || sent.kind) !== game.kind) return false;
  const which = SENT_WHICH[sent.kind];
  return !which || sent[which] === game.which;
}

/* The rows of a matched line that were really sung. The matcher hands back every row the words touch, so a line that runs a
   word into the next one brings that row with it, and it was not sung. A row of a word or two ("oh, oh") is in every part of
   every song, so it only speaks where there is nothing longer. */
const LONG_ROW = 3;
const rowKey = (row) => normalizeLyric(stripLyricBrackets(row)) || normalizeLyric(row);
function rowsSung(line, said) {
  const rows = String(line || "").split("\n").map(rowKey).filter(Boolean), typed = new Set(String(said || "").split(" "));
  const sung = rows.length < 2 ? rows : rows.filter((row) => {
    const words = row.split(" ");
    return words.filter((w) => typed.has(w)).length * 2 > words.length;
  });
  const long = sung.filter((row) => row.split(" ").length >= LONG_ROW);
  return long.length ? long : sung;
}
/* Which part of the song a sung line came from, for Bridges Burn and Take The Long Way: { bridge, chorus }. Asked by the words
   and not by the place, since the page takes a line wherever in the song it falls. So a line sung in two parts is in both: it
   counts as the bridge for the one, and as the chorus for the other, which asks for no line that is ever in a chorus. A song's
   old wording is read with it (_former), because the page still takes it. */
const partRows = (song, part) => new Set([...(song.sections || []), ...(song._former?.sections || [])]
  .filter((sec) => part.test(sec.label || "")).flatMap((sec) => (sec.lines || []).map(rowKey)));
export function sungPart(song, match) {
  const rows = rowsSung(match.line, match.said), from = (part) => {
    const lines = partRows(song, part);
    return rows.some((row) => lines.has(row));
  };
  // Pre-choruses and post-choruses are choruses here, and so is a refrain.
  return { bridge: from(/^bridge/i), chorus: from(/chorus|refrain/i) };
}
// Bridges Burn: how many different songs the bridges came from. `pages` holds a song's name for each page that sang one, and
// two pressings of a song share a name (roundSung in js/app.js).
export const bridgesSung = (pages) => new Set(pages.map((p) => p && p.bridge).filter(Boolean)).size;
// Take The Long Way: nothing sung on any page is in a chorus.
export const sangAroundTheChorus = (pages) => !pages.some((p) => p && p.chorus);

// Kept Me Like A Secret: a line of the long pressing that the short one never sings, not even as part of a longer line.
export function onlyInTheLongOne(match, short) {
  const sheets = [short.lyrics, stripLyricBrackets(short.lyrics)].map((text) => normalizeLyric(text));
  const inShort = (words) => sheets.some((sheet) => ` ${sheet} `.includes(` ${words} `));
  return !inShort(match.said || "") && rowsSung(match.line, match.said).some((row) => !inShort(row));
}

// Never Be The Same: this many pages right, and never the same song twice. `songs` is a run's credited titles, with nothing
// on a missed page. Two pressings of one song are two titles, as they are to Over And Over.
export function allDifferentSongs(songs, need) {
  const named = songs.filter(Boolean);
  return named.length >= need && new Set(named).size === named.length;
}

/* I Thought I Had It Right: watches the line for a right title that is written and then rubbed out. `was` is what the last
   change left behind, `key` is the line as a title key, `len` is how long the line is, and `right` says whether it names a
   song the page would take. Hands back { held, out, len }: the right title on the line now, and one that has been on it and
   gone. Writing on past a title is not rubbing it out ("me" on the way to "mean"), and a title only met while deleting a
   longer line was never written, so it has to have been reached by writing. One letter too many is a slip of the finger
   and not writing on: `past` keeps the title for the deleting of it. */
export const BLANK_LINE = { held: "", out: "", len: 0, past: "" };
export function watchLine(was, key, len, right) {
  let { held, out, past } = was;
  if (held && key !== held) {
    if (!key.startsWith(held)) out = held;
    past = key.startsWith(held) && key.length === held.length + 1 ? held : "";
    held = "";
  } else if (past && key !== past && key.length !== past.length + 1) past = "";
  if (!held && right && (len >= was.len || key === past)) held = key;
  return { held, out, len, past };
}

// The Other Half: two finished games of thirteen pages, one after the other, with thirteen right between them and at least one
// in each. `last` is the game before, off the history (c right out of n).
export function addsUpTo13(score, last) {
  return !!last && last.n === 13 && score >= 1 && last.c >= 1 && score + last.c === 13;
}

// Off In A Foreign Land: not one answer off the home album. With no home album yet there is nowhere to be away from.
export const awayFromHome = (albums, home) => !!home && !albums.includes(home);

// A Little Superstitious. The key is a day ("2027-08-13"), and noon keeps it on its own date in every timezone.
export const isFriday13 = (day) => day.slice(8, 10) === "13" && new Date(day + "T12:00:00").getDay() === 5;

// I Know Your Favorite Songs: is every song on somebody's list among the ones named? An empty list is one that has not landed.
export const everySongNamed = (titles, named) => titles.length > 0 && titles.every((t) => named[t]);

/* ---- About a challenge ---- */
// All Of You, All Of Me (Both Of Us): a single row of what was sung that holds every word on the page. `words` are the
// page's words as expressions. An answer of several rows needs one row with all of them, not one word in each.
export function oneRowHoldsAll(sung, words) {
  return String(sung || "").split("\n").some((row) => words.every((rx) => rx.test(row)));
}
// Three Summers (Name Three): every song on the page off one album. `onAlbum` says whether a song is a track on a studio
// album at all, so a page of Christmas songs is not it, and nor is a single filed beside the album.
export function allOffOneAlbum(songs, onAlbum) {
  return songs.length > 0 && songs.every((s) => s && onAlbum(s) && s.album === songs[0].album);
}
// 'Round And 'Round (Wrapped Like A Chain): the last title ends on the letter the first one starts with, by the two
// readings the chain is linked with. A title with no letter in it ("22") opens on nothing, so nothing can come back to it.
export function chainCloses(titles, opensOn, endsOn) {
  const letter = titles.length > 1 ? opensOn(titles[0]) : "";
  return !!letter && endsOn(titles[titles.length - 1]) === letter;
}
// I Knew It, I Knew You (One Of A Kind): found on `page`, and no page before it would have taken the song.
export function foundAtFirstFit(prompts, page, takesIt) {
  return page > 0 && !prompts.slice(0, page - 1).some((word) => word && takesIt(word));
}
