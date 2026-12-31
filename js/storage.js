// localStorage persistence: high scores, stats, achievements, difficulty.
// All functions are pure of app state; the active mode and the earned-
// achievements map are passed in explicitly rather than closed over.
import {
  HS_KEY, RECORDS_KEY, HISTORY_KEY, TAKES_KEY, LAST_BACKUP_KEY, STATS_KEY, ACH_KEY, DIFF_KEY,
  DAILY_KEY, DAILY_PROGRESS_KEY, DAILY_BOARD_KEY, DAILY_STREAK_KEY, DAILY_FRIEND_KEY, TYPES_KEY, TALLY_KEY, WORD_SONGS_KEY, WORD_RECENT_KEY, WORD_CAUGHT_KEY,
  DAILY_OWNER_KEY, DAILY_OWNER_TTL_MS,
  BREADTH_KEY, WEEKDAYS_KEY, DATES_KEY, EXPLORER_TOKENS, RANDOM_KEY, GOAL_KEY, ACH_FOLD_KEY,
  DAY_TYPES_KEY, DICE_KEY, SHELF_TYPES,
  SETTINGS_KEY, METRICS_KEY, FOUND_KEY, APP_PREFIX, DEFAULT_SETTINGS,
  CHALLENGES_KEY, BASE_WIN_KEY, CHALLENGE_TOKENS_KEY, MEAN_GRUDGE,
  ALBUM_FOCUS_KEY, ALBUM_FOCUS_TARGET, DIFF_RANK,
  ADAPTIVE_LEGACY_KEY, STATS_TAB_LEGACY_KEY,
  GUEST_KEY, GUEST_SONGS_KEY, GUEST_TARGET, LINEUP_KEY, LINEUP_DEAL_KEY,
  BONUS_KEY, RUTHLESS_KEY, TRACKS_KEY,
  CUSTOM_KEY, CUSTOM_DEFAULT_MODE, CUSTOM_STOCKS,
  KEEPSAKES_KEY, WOODS_KEY,
  STICKERS_KEY, STICKER_HOLO_KEY, ERA_STICKER,
  KEEPSAKES_SEEN_KEY, DESK_PRINT_KEY,
  MASTERY_KEY, SKILL_IDS, MASTERY_REWARDS, MASTERY_GATE,
  skillLevelFromXp, masteryLevelFromXp,
  MODES, MODE_ORDER, TOTAL_ROUNDS, ACHIEVEMENTS, ACH_ID_MIGRATIONS, RETIRED_ACH_IDS, TITLE_RENAMES,
  CHALLENGES,
} from "./config.js";

// The two halves of nearly every store below. A key that is missing, unreadable or not an object
// reads as an empty board, and a write the browser refuses (full, or blocked) is let go.
function readBoard(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o === "object") return o; }
  } catch (e) { /* ignore */ }
  return {};
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
}

const HISTORY_CAP = 1000;   // keep the most recent N runs; older ones drop off

const STREAK_THRESHOLD = 7; // score >= this counts toward a streak
const RECORDS_MIGRATED_KEY = RECORDS_KEY + ".migrated";
// Set when Records is voided: the run log is gone, so a board's played count can no longer be
// read against it to recover an old notebook's uncounted quits.
const LOG_VOIDED_KEY = RECORDS_KEY + ".logVoided";
export function runLogVoided() {
  try { return !!localStorage.getItem(LOG_VOIDED_KEY); } catch (e) { return false; }
}

/* ---------- Stats (separate per mode) ---------- */
// Medium keeps the legacy key for back-compat; other modes get a suffix.
export function statsKey(mode) { return mode === "medium" ? STATS_KEY : STATS_KEY + "." + mode; }

export function loadStats(mode) {
  try {
    const raw = localStorage.getItem(statsKey(mode));
    if (raw) {
      const s = JSON.parse(raw);
      if (s && typeof s.played === "number") return s;
    }
  } catch (e) { /* ignore */ }
  return { played: 0, best: 0, totalScore: 0, scoreCounts: Array(14).fill(0), lastPlayed: null, currentStreak: 0, maxStreak: 0, bestInRow: 0 };
}

export function saveStats(s, mode) {
  writeJSON(statsKey(mode), s);
}

// Total games across every mode, for the global "play N games" achievements.
export function totalPlayed() { return MODE_ORDER.reduce((n, m) => n + loadStats(m).played, 0); }

// bestRun = the game's longest correct-in-a-row (gameMaxStreak); we keep the
// lifetime max per mode for the "Best in a row" stat. FINISHED runs only: a run left part-way
// goes through noteUnfinished instead, so played, the average, the score spread and the
// games-played charms all count games that reached an end. A hinted run is NOT excluded: it
// sets bests like any other, and carries its hint count on the record.
// `best` is what the run may claim, which is nothing for an Infinite run that named no song.
export function updateStats(gameScore, mode, bestRun, best = gameScore) {
  const s = loadStats(mode);
  s.played += 1;
  s.totalScore += gameScore;
  s.scoreCounts[gameScore] = (s.scoreCounts[gameScore] || 0) + 1;
  s.lastPlayed = new Date().toISOString().slice(0, 10);
  s.best = Math.max(s.best, best);
  s.bestInRow = Math.max(s.bestInRow || 0, bestRun || 0);
  if (gameScore >= STREAK_THRESHOLD) {
    s.currentStreak += 1;
    s.maxStreak = Math.max(s.maxStreak, s.currentStreak);
  } else {
    s.currentStreak = 0;
  }
  saveStats(s, mode);
  return s;
}

// A run left part-way (quit, or a tab the browser killed). It is not a game: it never touches
// played, the average or the spread, and a quit's 2 used to drag a /13 average down as if it
// were a finished 2. It is only counted, with the furthest it got, for Infinite's DNF bibs.
// Notebooks from before this split still carry their old quits inside played; the Infinite
// tab recovers those as played minus the logged finishes, and nothing else can tell them apart.
export function noteUnfinished(score, mode) {
  const s = loadStats(mode);
  s.unfinished = (s.unfinished || 0) + 1;
  s.unfinishedFurthest = Math.max(s.unfinishedFurthest || 0, score || 0);
  saveStats(s, mode);
}

/* ---------- Achievements ---------- */
// The id a charm goes by now, for one written down before it was renamed (a pinned goal, a sealed Daily, an old backup).
// Some have been renamed twice.
export function currentAchId(id) {
  let now = id;
  for (let i = 0; i < 9 && Object.prototype.hasOwnProperty.call(ACH_ID_MIGRATIONS, now); i++) now = ACH_ID_MIGRATIONS[now];
  return now;
}
export function loadAchievements() {
  try {
    const raw = localStorage.getItem(ACH_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        let migrated = false;
        for (const [oldId, newId] of Object.entries(ACH_ID_MIGRATIONS)) {
          if (!Object.prototype.hasOwnProperty.call(o, oldId)) continue;
          if (!Object.prototype.hasOwnProperty.call(o, newId)) o[newId] = o[oldId];
          delete o[oldId];
          migrated = true;
        }
        // Cut charms, after the migrations so a row that lands on one is cleared too. Do not let
        // an old unlock inflate the charm count.
        for (const id of RETIRED_ACH_IDS) {
          if (!Object.prototype.hasOwnProperty.call(o, id)) continue;
          delete o[id];
          migrated = true;
        }
        if (migrated) saveAchievements(o);
        return o;
      }
    }
  } catch (e) { /* ignore */ }
  return {};
}
export function saveAchievements(earned) {
  writeJSON(ACH_KEY, earned);
}

/* ---------- Keepsakes (collectible polaroids) ---------- */
// Same shape as achievements: { [polaroidId]: isoDate }. The isoDate is the unlock time,
// which drives the develop clock (unlock+POLAROID_DEVELOP_MS = developed) at render time.
export function loadKeepsakes() {
  return readBoard(KEEPSAKES_KEY);
}
export function saveKeepsakes(earned) {
  writeJSON(KEEPSAKES_KEY, earned);
}
export function resetKeepsakes() {
  try { localStorage.removeItem(KEEPSAKES_KEY); localStorage.removeItem(WOODS_KEY); } catch (e) { /* ignore */ }
}

// The out of the woods polaroid's run: how many games in a row have been answered with Out Of
// The Woods at least once. A bare count, cleared with the keepsakes it serves.
export function loadWoodsRun() {
  try { const n = +localStorage.getItem(WOODS_KEY); return Number.isFinite(n) && n > 0 ? n : 0; }
  catch (e) { return 0; }
}
export function saveWoodsRun(n) {
  try { localStorage.setItem(WOODS_KEY, String(n)); } catch (e) { /* ignore */ }
}

/* ---------- Stickers (the die-cut vinyl set) ---------- */
// Same shape as the keepsakes store: { [stickerId]: isoDate }. Stickers have no develop
// clock, so the date is kept only as the earn record, for ordering and for the drawer.
//
// One of them is whichever era the player has picked, so with no era picked there is nothing to show: it reads as not
// earned, and the store keeps the day it was first put on. The cover asks for what is kept, so the place it was stuck
// is left empty for it and nothing earned after it moves up.
export function loadStickers() {
  const kept = loadStickersKept();
  if (!kept[ERA_STICKER] || loadSettings().favouriteAlbum) return kept;
  const { [ERA_STICKER]: resting, ...rest } = kept;
  return rest;
}
export function loadStickersKept() {
  return readBoard(STICKERS_KEY);
}
export function saveStickers(earned) {
  const resting = !earned[ERA_STICKER] && !loadSettings().favouriteAlbum && loadStickersKept()[ERA_STICKER];
  writeJSON(STICKERS_KEY, resting ? { ...earned, [ERA_STICKER]: resting } : earned);
}
// The date the full set was first completed, or null. The finish it unlocks outlives a set
// that later grows, so this is written once and only cleared alongside the stickers themselves.
export function loadStickerHolo() {
  try { return localStorage.getItem(STICKER_HOLO_KEY) || null; } catch (e) { return null; }
}
export function saveStickerHolo(iso) {
  try { localStorage.setItem(STICKER_HOLO_KEY, iso); } catch (e) { /* ignore */ }
}
export function resetStickers() {
  try { localStorage.removeItem(STICKERS_KEY); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(STICKER_HOLO_KEY); } catch (e) { /* ignore */ }
  const settings = loadSettings();
  settings.coverStickerSlots = null;
  saveSettings(settings);
}

/* ---------- Keepsakes: what has been looked at ---------- */
// One id set per shelf, so a polaroid and a sticker that happen to share an
// id can never mark each other seen. Anything earned and missing from here is what the drawer's badge counts.
export function loadKeepsakesSeen() {
  try {
    const raw = localStorage.getItem(KEEPSAKES_SEEN_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        return {
          polaroids: (o.polaroids && typeof o.polaroids === "object") ? o.polaroids : {},
          stickers: (o.stickers && typeof o.stickers === "object") ? o.stickers : {},
          roll: !!o.roll,   // the finished wall's stamp has been pressed (pressRoll)
        };
      }
    }
  } catch (e) { /* ignore */ }
  return { polaroids: {}, stickers: {} };
}
export function saveKeepsakesSeen(seen) {
  writeJSON(KEEPSAKES_SEEN_KEY, seen);
}
/* ---------- The print on the desk ---------- */
// The ball's own history, the print the player chose to keep out, and the date they set an
// album's birthday print aside, and nothing else: the day's print comes from the date and the set,
// so two notebooks can never drift apart over it.
export function loadDeskPrint() {
  try {
    const o = JSON.parse(localStorage.getItem(DESK_PRINT_KEY));
    if (o && typeof o === "object") return { eased: !!o.eased, opened: o.opened || null, ball: o.ball || null, kept: o.kept || null, skipDay: o.skipDay || null };
  } catch (e) { /* ignore */ }
  return { eased: false, opened: null, ball: null, kept: null, skipDay: null };
}
export function saveDeskPrint(state) {
  writeJSON(DESK_PRINT_KEY, state);
}
export function resetDeskPrint() {
  try { localStorage.removeItem(DESK_PRINT_KEY); } catch (e) { /* ignore */ }
}
export function resetKeepsakesSeen() {
  try { localStorage.removeItem(KEEPSAKES_SEEN_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Challenges mode (progress + tokens) ---------- */
// Per-challenge progress, keyed by challenge id:
//   { unlocked, defeated, attempts, best, darkDefeated, darkAttempts, darkBest,
//     clean, darkClean, closest, darkClosest, returnRuns, runs, pinned }
// `clean`/`darkClean` are set once a side is WON without missing a page, and never cleared.
// The jet seal reads whichever of them belongs to the card's top side (see perfectedChallenge).
// `closest`/`darkClosest` are how near a losing run came on a side not yet beaten, in the figure
// that side is judged on (recordChallengeClosest). Kept since 24 December 2026; older runs left none.
// The dark* fields track the challenge's dark side as a separate line of progress against the
// same id, so beating the base and beating the dark side stay independently recorded. Records
// written before dark sides existed simply lack them and default cleanly, no migration.
// `returnRuns` counts base runs played through to the end screen for challenge returns; it is
// deliberately NOT the same tally as `attempts`, which banks at run start. `runs` never
// freezes because it supports the separate At Least I'm Trying achievement.
export function loadChallengeState() {
  return readBoard(CHALLENGES_KEY);
}
export function saveChallengeState(o) {
  writeJSON(CHALLENGES_KEY, o);
}
// The rules whose win is judged on something other than the page score: Impostor on real words
// named, Lyric Lover on word-perfect lines, Deep Cut on answers from one album. Their bests used to
// be banked as the raw score (Impostor's padded with caught fakes), which cannot be converted
// back, so a best is only read once it carries the `judged` mark that markChallengeDefeated
// stamps on a best banked in the judged figure. An unmarked one reads as no best until the next
// win sets a real one. A mark rather than a one-off migration, so an old backup imported later
// cannot bring the wrong figure back.
export const JUDGED_BEST_RULES = new Set(["impostor", "verse", "album5"]);
const JUDGED_BEST_IDS = new Set(CHALLENGES.filter((c) => JUDGED_BEST_RULES.has(c.rule)).map((c) => c.id));

// One challenge's record, with defaults filled in.
export function challengeRecord(id, state = loadChallengeState()) {
  const e = state[id] || {};
  const stale = JUDGED_BEST_IDS.has(id);
  return {
    unlocked: !!e.unlocked, defeated: !!e.defeated, attempts: e.attempts || 0,
    best: stale && !e.judged ? 0 : e.best || 0,
    darkDefeated: !!e.darkDefeated, darkAttempts: e.darkAttempts || 0,
    darkBest: stale && !e.darkJudged ? 0 : e.darkBest || 0,
    judged: !!e.judged, darkJudged: !!e.darkJudged,
    clean: !!e.clean, darkClean: !!e.darkClean,
    closest: e.closest || 0, darkClosest: e.darkClosest || 0,
    // `earnest` was the completed-run counter under the retired persistence-ticket system.
    // Carry it forward so an already-earned seven-run return is never erased by the rename.
    returnRuns: e.returnRuns || e.earnest || 0, runs: e.runs || 0, pinned: !!e.pinned,
  };
}
// I Search For Your Dark Side: the challenge the last game won, for the game started straight after it to
// ask about. Taken as it is read, so whatever starts next uses it up. Kept here and not in memory, so
// a reload on the results page costs nothing, and a game started in another tab still comes in between.
export function saveBaseWin(id) {
  try { localStorage.setItem(BASE_WIN_KEY, id); } catch (e) { /* ignore */ }
}
export function takeBaseWin() {
  try {
    const id = localStorage.getItem(BASE_WIN_KEY);
    if (id !== null) localStorage.removeItem(BASE_WIN_KEY);
    return id || "";
  } catch (e) { return ""; }
}
// The challenge wallet, seeded with one starting token on first read (persisted on first save).
// Retired persistence tickets convert one-for-one on read. The next wallet write drops the old
// field, preserving the player's earned currency without keeping a second economy alive.
export function loadChallengeTokens() {
  try {
    const raw = localStorage.getItem(CHALLENGE_TOKENS_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o.balance === "number") {
        const { tickets = 0, ...wallet } = o;
        return { ...wallet, balance: o.balance + Math.max(0, tickets || 0) };
      }
    }
  } catch (e) { /* ignore */ }
  return { balance: 1 };
}
export function saveChallengeTokens(o) {
  writeJSON(CHALLENGE_TOKENS_KEY, o);
}

/* ---------- Album Focus board (sandboxed, like challenges) ----------
   { [album]: { best, bestDiff, beaten, beatenDiff, perfected, perfectedDiff, diffs } }
   beatenDiff / perfectedDiff = the HARDEST difficulty the album was beaten / perfected at,
   so the completed-album keepsake can scale with difficulty.

   `diffs` is the same best score split by the difficulty it was set at ({ [diff]: score }).
   The board's square and its stamps are about the album as a whole and go on reading `best`,
   but the detail panel has a difficulty picked out, and a record that ignores the tab you are
   looking at reads as though it belongs to it. A record written before this field existed is
   filled in from bestDiff on read, which is the one difficulty it can honestly be attributed
   to; nothing is written back, so an old board is never rewritten behind the player. */
export function loadAlbumFocus() {
  return readBoard(ALBUM_FOCUS_KEY);
}
export function saveAlbumFocus(o) {
  writeJSON(ALBUM_FOCUS_KEY, o);
}
// One album's record, with defaults filled in.
export function albumFocusRecord(album) { return albumFocusEntry(loadAlbumFocus()[album] || {}); }
function albumFocusEntry(e) {
  return {
    best: e.best || 0, bestDiff: e.bestDiff || null,
    beaten: !!e.beaten, beatenDiff: e.beatenDiff || null,
    perfected: !!e.perfected, perfectedDiff: e.perfectedDiff || null,
    diffs: perDiffBests(e),
  };
}
// The per-difficulty split, with the pre-`diffs` shape read as one entry under its bestDiff.
function perDiffBests(e) {
  if (e.diffs && typeof e.diffs === "object") return { ...e.diffs };
  return e.best > 0 && e.bestDiff ? { [e.bestDiff]: e.best } : {};
}
// Bank a score against the difficulty it was set at. Kept separate from the `best` bookkeeping
// above it because a tie there has to pick a winner between two difficulties, and here it
// never has to: each difficulty keeps its own line.
function bankDiffBest(e, score, diff) {
  if (!diff) return;
  const d = e.diffs && typeof e.diffs === "object" ? e.diffs : perDiffBests(e);
  // A run that scored nothing is kept as a 0, so the panel can tell it from a difficulty never played.
  if (!(diff in d) || score > d[diff]) d[diff] = score;
  e.diffs = d;
}
// Keep the harder of two difficulty ids (null-safe).
function harderDiff(a, b) {
  if (!a) return b; if (!b) return a;
  return (DIFF_RANK[b] || 0) > (DIFF_RANK[a] || 0) ? b : a;
}
// The best score ever, on an Album Focus or guest record. Ties keep the harder difficulty.
function bankBest(e, score, diff) {
  // Before the two lines below touch best/bestDiff: a record written before `diffs` existed
  // is backfilled from exactly those two fields, so banking after them would file the old
  // score under this run's difficulty and lose the one it was actually set at.
  bankDiffBest(e, score, diff);
  if (score > (e.best || 0)) { e.best = score; e.bestDiff = diff; }
  else if (score === (e.best || 0) && score > 0) { e.bestDiff = harderDiff(e.bestDiff, diff); }
}
// Fold a finished Album Focus run into the board. `score` is 0..TOTAL_ROUNDS, `diff` a MODES id.
// Returns the updated record. (Caller gates beaten/perfected on a hint-free run.)
export function recordAlbumFocusRun(album, score, diff, countBest = true) {
  const all = loadAlbumFocus();
  const e = all[album] || {};
  bankBest(e, score, diff);
  if (countBest) {
    if (score >= ALBUM_FOCUS_TARGET) { e.beaten = true; e.beatenDiff = harderDiff(e.beatenDiff, diff); }
    if (score >= TOTAL_ROUNDS) { e.perfected = true; e.perfectedDiff = harderDiff(e.perfectedDiff, diff); }
  }
  all[album] = e;
  saveAlbumFocus(all);
  return albumFocusEntry(e);   // the run just folded, even where the save was refused (see recordBonusRun)
}
export function resetAlbumFocus() {
  try { localStorage.removeItem(ALBUM_FOCUS_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Guest shelf board (sandboxed, like album focus) ----------
   { [guestId]: { best, bestDiff, admitted, admittedDiff, diffs } }
   One mark rather than Album Focus's two: a guest is ADMITTED at a perfect run, so there is
   no beaten/perfected pair to keep apart. admittedDiff = the HARDEST difficulty it was
   admitted at, so the pass's stamp can say how it was earned. */
export function loadGuests() {
  return readBoard(GUEST_KEY);
}
export function saveGuests(o) {
  writeJSON(GUEST_KEY, o);
}
// One guest's record, with defaults filled in.
export function guestRecord(id, board = loadGuests()) { return guestEntry(board[id] || {}); }
function guestEntry(e) {
  return {
    best: e.best || 0, bestDiff: e.bestDiff || null,
    admitted: !!e.admitted, admittedDiff: e.admittedDiff || null,
    diffs: perDiffBests(e),
    ...(typeof e.won === "boolean" ? { won: e.won } : {}),
  };
}
// Fold a finished guest run into the board. `score` is 0..TOTAL_ROUNDS, `diff` a MODES id.
// Returns the updated record. (Caller gates admission on a hint-free run.)
export function recordGuestRun(id, score, diff, countBest = true) {
  const all = loadGuests();
  const e = all[id] || {};
  bankBest(e, score, diff);
  e.won = score >= Math.ceil(TOTAL_ROUNDS / 2);   // how the last game went, for the Band-aid
  if (countBest && score >= GUEST_TARGET) { e.admitted = true; e.admittedDiff = harderDiff(e.admittedDiff, diff); }
  all[id] = e;
  saveGuests(all);
  return guestEntry(e);
}
/* ---------- The lineup's goal board ----------
   The mode's record, and it is a BOARD TICKED ACROSS MANY RUNS rather than a score. The lineup
   has no best-of: a run is thirteen pages under a hand you were dealt, so "your best lineup run"
   would mostly be a record of which cards turned up. What carries over is which of the
   twenty-four you have ever held and held onto, the way the sticker shelf carries over what you
   have noticed.

   THREE STATES PER CARD, and the middle one is the reason this is not just a checklist. A deal
   is five off a shuffled twenty-four, so a blank cell usually means the card has never come up,
   which is nothing to do with the player. Counting `held` separately lets the board say "never
   dealt to you" and "you had this one and lost it" differently, and the second is the only one
   of the two that is about you.

   `at` is the HARDEST difficulty a card was ever won at, the same promotion rule the guest
   shelf's admitted stamp uses. Losing a card never un-wins it: this board only ever fills in.

   Keyed by card id, and every reader must walk DECK rather than lineupdeck's `byId`, which also
   carries the three BENCH cards that nothing deals. */
export function loadLineupBoard() {
  return readBoard(LINEUP_KEY);
}
export function saveLineupBoard(o) {
  writeJSON(LINEUP_KEY, o);
}
// One card's record, with defaults filled in. `held` counts committed hands it was in, `won`
// how many of those it survived, so held > 0 && won === 0 is the struck state.
export function lineupCardRecord(id, board = loadLineupBoard()) {
  const e = board[id] || {};
  return { held: e.held || 0, won: e.won || 0, at: e.at || null };
}
/* A hand is folded into the board in two halves. `recordLineupStart` runs when the player deals
   in, and counts every card in the hand as held: committed to. `recordLineupRun` runs at the end
   and counts the ones that were won. Splitting them is what keeps "dealt and lost" honest. When
   both happened at the end, a run quit on the page a card died left no mark at all, so a player
   could walk away from every loss and keep a board of nothing but wins.

   `verdict` is the hand as judged, one { id, won } per card COMMITTED TO (never the whole deck,
   and never the cards that were dealt and dropped: a card you declined to keep is not a card
   you failed). Returns the ids won for the FIRST time ever, so the results screen can mark them;
   the caller is the only place that knows how to say so, and it has to be told before the board
   is written or the news is gone. */
export function recordLineupStart(ids) {
  const all = loadLineupBoard();
  for (const id of ids || []) {
    if (!id) continue;
    const e = all[id] || {};
    e.held = (e.held || 0) + 1;
    all[id] = e;
  }
  saveLineupBoard(all);
}
export function recordLineupRun(verdict, diff) {
  const all = loadLineupBoard();
  const firsts = [];
  for (const { id, won } of verdict || []) {
    if (!id || !won) continue;
    const e = all[id] || {};
    if (!(e.won || 0)) firsts.push(id);
    e.won = (e.won || 0) + 1;
    e.at = harderDiff(e.at, diff);
    // A board written before the split counted held at the end; never let won outrun it.
    e.held = Math.max(e.held || 0, e.won);
    all[id] = e;
  }
  saveLineupBoard(all);
  return firsts;
}

/* The five on the felt, kept per difficulty until they are played. The hand is DEALT, never
   picked, and a deal that vanished when you backed out of the felt could be rerolled with three
   clicks (back, the pass, "Deal me a hand"), which is picking with extra steps. So the five stay
   on the table: leaving and coming back finds them where you left them, and only dealing in
   clears them. Per difficulty because which cards may be dealt depends on it (No Hints only
   where there are hints), so a Normal five shown at Ultra could hold a card Ultra never deals. */
export function loadLineupDeal() {
  return readBoard(LINEUP_DEAL_KEY);
}
export function saveLineupDeal(diff, ids) {
  const all = loadLineupDeal();
  if (ids && ids.length) all[diff] = ids.slice(); else delete all[diff];
  writeJSON(LINEUP_DEAL_KEY, all);
}
export function resetLineupBoard() {
  try { localStorage.removeItem(LINEUP_KEY); } catch (e) { /* ignore */ }
}

export function resetGuests() {
  try { localStorage.removeItem(GUEST_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Purging the retired Adaptive mode ----------
   Adaptive was a third gameType (a fixed 13-round run whose word rarity floated on a visible
   level) and it is gone, along with the "Floating" stop on Custom's rarity picker that briefly
   carried the mechanic on. Nothing in the game reads or writes an Adaptive anything. This clears what a notebook that
   played it still has lying around, so no surface has to keep understanding a mode that no
   longer exists: its board, its history rows, its two retired charms, and its two ledger
   tokens. Runs once (the key is the flag) and is cheap enough not to matter if it runs again.

   Note that this cannot be a complete erasure and isn't trying to be. Adaptive folded into
   recordGameTally, recordGameMetrics and all five skill tracks, and those are aggregate
   counters with no per-run provenance: the lifetime accuracy, the catalogue coverage and
   the banked XP its runs contributed can't be told apart from every other run's. Unwinding
   them would mean wiping those systems wholesale, which costs the player far more than the
   stale contribution is worth.

   The two charm ids deliberately do NOT go through ACH_ID_MIGRATIONS: that map moves an old
   id onto a CURRENT one, and dev.js's audit fails a row whose target isn't a live charm.
   These have no successor, so they're deleted outright.

   No "already purged" flag on purpose: every step below writes only when it actually finds
   something, so the steady-state cost is a few reads and the pass stays correct if an older
   backup is ever restored over the top. A flag would be one more key naming a dead mode. */
export function purgeAdaptive() {
  try { localStorage.removeItem(ADAPTIVE_LEGACY_KEY); } catch (e) { /* ignore */ }

  // History rows. The renderer no longer knows the "adaptive" token, so these have to go
  // rather than sit there rendering as a blank mode.
  try {
    const hist = loadHistory();
    const kept = hist.filter((h) => h.m !== "adaptive" && h.t !== "adaptive");
    if (kept.length !== hist.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
  } catch (e) { /* ignore */ }

  // The two retired charms, cleared as if they had never been minted.
  try {
    const earned = loadAchievements();
    let hit = false;
    for (const id of ["reach-rarest-tier-adaptive", "finish-at-rarest-adaptive-without-slipping"]) {
      if (Object.prototype.hasOwnProperty.call(earned, id)) { delete earned[id]; hit = true; }
    }
    if (hit) saveAchievements(earned);
  } catch (e) { /* ignore */ }

  // Ledger tokens: the Down Different Roads breadth token and the randomiser's playedness token. Both
  // are keyed by a token string no live code emits any more, so they'd linger forever.
  for (const [key, token] of [[BREADTH_KEY, "adaptive"], [RANDOM_KEY, "adaptive"]]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const o = JSON.parse(raw);
      if (o && typeof o === "object" && token in o) {
        delete o[token];
        localStorage.setItem(key, JSON.stringify(o));
      }
    } catch (e) { /* ignore */ }
  }

  // A stored default of "adaptive" would leave the settings picker showing nothing selected.
  try {
    const s = loadSettings();
    if (s.defaultGameType === "adaptive") { s.defaultGameType = "last"; saveSettings(s); }
  } catch (e) { /* ignore */ }
}
// The Stats tab last looked at, kept for "Default stats tab", which went on 2026-12-27. Swept on every load
// for the reason above: a backup made before then brings it back.
export function purgeStatsTab() {
  try { localStorage.removeItem(STATS_TAB_LEGACY_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Bonus games board (sandboxed, like challenges/album focus/custom) ----------
   { [gameId]: {best, plays, last} }. These are side games with their own scoring shape, so
   they stay entirely out of the difficulty stats, records, history and the song tally; a
   Name That Song run is not a run of the association game and must not be ranked beside one. */
export function loadBonus() {
  const all = readBoard(BONUS_KEY);
  // Correct the Slip left the shelf on 2026-12-27, and its two boards go with it, here where a restored
  // backup passes too. They are off the disk for good once the board is next saved.
  delete all["correct-the-slip"];
  delete all["correct-the-slip#endless"];
  return whoOutOfTen(all);
}
/* Aaron or Jack paid three for a joint song until 2026-12-26 (five against two, until 2026-10-02), so a
   best kept before then is out of what its own deal could pay, 12 of 12 or 11 of 14, with that top beside
   it as `bestOf`. Every page pays one now, and such a best is read as pages instead. It is turned over here,
   where every reader passes, so a restored backup is covered too, and it is over for good once the board is
   next saved. A best already out of ten has no `bestOf` and is let through. */
function whoOutOfTen(all) {
  const e = all["aaron-or-jack"];
  if (e && (e.bestOf || e.best > 9)) {
    e.best = whoPagesRight(e);
    delete e.bestOf;
  }
  return all;
}
/* Ten for a sweep. For anything else, the most pages a run can have got right and still scored that: the
   fewest misses, joint songs or not, that come to the points it dropped. With no `bestOf` to work from, the
   one certain thing is that a page was missed. */
function whoPagesRight({ best, bestOf, sweep, swept }) {
  if (sweep || swept) return 10;
  const [one, both] = bestOf >= 20 ? [2, 5] : [1, 3];
  const joint = (bestOf - 10 * one) / (both - one);
  for (let missed = 0; missed <= 10; missed++)
    for (let j = 0; j <= Math.min(joint, missed); j++)
      if (j * both + (missed - j) * one === bestOf - best) return 10 - missed;
  return Math.min(9, best);
}
export function saveBonus(o) {
  writeJSON(BONUS_KEY, o);
}
// `sweep` is the best CLEAN-SWEEP TIME in seconds, for the games that carry one, and 0 means
// no sweep has ever been recorded. A zero is unambiguous here in a way it is not on the timed
// board: this number is only ever written alongside a ten-out-of-ten, so an unplayed game and
// a swept one can never both read 0.
export function bonusRecord(id, board = loadBonus()) { return bonusEntry(board[id] || {}); }
function bonusEntry(e) {
  return { best: e.best || 0, plays: e.plays || 0, last: e.last || 0,
           sweep: e.sweep || 0, swept: !!(e.swept || e.sweep) };
}
// Fold a finished bonus run into the board and return the updated record, plus whether the
// run set a new best (the end card calls that out). The record handed back is the one just
// folded, not a second read of the board: a browser that refuses the write (full, or blocked)
// would answer that read without this run in it, and the card would print "best 0 · played 0"
// under the score. recordRuthlessRun and recordTrackRun do the same.
// `max` is what a run of that game is out of TODAY. A game's scale can be retuned after a run
// has been banked (Redacted's page went from ten points to six), and a best from the old
// pressing would then sit above everything the game can still score: quoted as "best 74 / 60"
// and, worse, unbeatable, so no run could ever be a new best again. A stale best is therefore
// retired down to the new maximum here, once, on the next run.
// `lower` flips which way a best runs, for a game scored in seconds. It cannot be inferred
// from the numbers: a stored 0 is an unplayed game on a points board and a perfect run on a
// timed one, which is why the first run is taken as the best outright rather than compared
// against a zero that means nothing. `max` is meaningless for those and simply goes unused.
// `sweepSecs` is how long a CLEAN SWEEP took, and null on any run that wasn't one. It is a
// second, independent best sitting beside the first, and deliberately not the same mechanism as
// `lower`: that flag says the whole game is scored the other way up, whereas a sweep game is
// scored in points and keeps a low-wins time alongside them. A game can want one and not the
// other, and Ruthless and Spot the Slip are one of each.
export function recordBonusRun(id, score, max = Infinity, lower = false, sweepSecs = null, swept = false) {
  const all = loadBonus();
  const e = all[id] || {};
  // Written before either branch, so a sweep is banked on whichever way the game's own score
  // runs. Only ever improved, never overwritten by a slower sweep.
  const isSweepBest = sweepSecs != null && (!e.sweep || sweepSecs < e.sweep);
  if (isSweepBest) e.sweep = sweepSecs;
  // "This game has been swept at least once", which is NOT the same as `sweep` and cannot be
  // derived from it: `sweep` is a TIME, and only the three sweeps:true games keep one. The
  // other three top out below their own maximum by design, so on a points game no stored
  // number can ever say a run cleared ten pages. Every Single One reads this, and so do the
  // shelf's record lines and its label. Read back through bonusEntry, where a time counts as
  // one too: the times were kept for four days before this flag was.
  if (swept) e.swept = true;
  if (lower) {
    const isBest = !e.plays || e.best == null || score < e.best;
    if (isBest) e.best = score;
    e.plays = (e.plays || 0) + 1;
    e.last = score;
    all[id] = e;
    saveBonus(all);
    return { ...bonusEntry(e), isBest, isSweepBest };
  }
  if (e.best > max) e.best = max;
  /* THE FIRST RUN IS THE BEST RUN OUTRIGHT, exactly as the `lower` branch above takes it, and
     for the same reason turned the other way up: a game may score BELOW ZERO. Nashville's page
     charges for a wrong call, which is what makes passing worth something, so a first run of -2
     compared against `e.best || 0` asked whether -2 beats 0, answered no, and banked no best at all. A player whose every run went negative would have kept a board
     that said they had played and never scored. Comparing against `e.plays` rather than against
     a stand-in zero is the only version that is true for every direction a game can run in, and
     it also fixes a live one-liner on the games already here: a first run of exactly 0 used to
     leave `best` undefined beside a `plays` of 1. */
  // `e.best == null` beside a `plays` is a board banked under the old `e.best || 0` rule, which
  // left no best after a first run of 0 or of a negative score. `score > undefined` is always
  // false, so without this such a board could never bank a best again.
  const isBest = !e.plays || e.best == null || score > e.best;
  if (isBest) e.best = score;
  e.plays = (e.plays || 0) + 1;
  e.last = score;
  all[id] = e;
  saveBonus(all);
  return { ...bonusEntry(e), isBest, isSweepBest };
}
// Dev only: put a clean-sweep time on the board without playing ten perfect pages for it.
// Writes the sweep and nothing else, deliberately: going through recordBonusRun would bank a
// play and a score too, and a board seeded that way stops being a board you can read.
// Pass 0 to take a seeded sweep back off.
export function seedBonusSweep(id, secs) {
  const all = loadBonus();
  const e = all[id] || {};
  if (secs > 0) e.sweep = secs; else delete e.sweep;
  all[id] = e;
  saveBonus(all);
  return bonusRecord(id);
}
export function resetBonus() {
  try { localStorage.removeItem(BONUS_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Ruthless mode board: one best per lens ----------
   { [lensId]: { best, bestGaveUp, plays, last, date } }, where a best is a TIME IN SECONDS and
   LOW WINS. Six separate records rather than one, because the lenses are not a difficulty ladder
   through the same puzzle: the chorus resolves at a median of 22 words and the second verse at
   79, so a single combined record would only ever be somebody's chorus time.

   Two things this shares with the shelf's timed game and must keep sharing. There is no `max`
   and no clamp, since a time is not out of anything and there is no retune that could strand a
   stored best above a reachable ceiling. And the FIRST RUN TAKES THE BEST OUTRIGHT rather than
   being compared, because on a low-wins board a stored 0 cannot be told apart from an unplayed
   one, hence `!e.plays` and not `score < e.best`.

   `bestGaveUp` is how many of that run's ten pages were handed back. It is not a second record
   and must not become one: the give-up already charges its seconds into the time, so the time is
   the whole ranking. It is carried so the best LINE can say how the time was got, since "4:12,
   named all ten" and "4:12 with two given up" are the same record and a different run. */
export function loadRuthless() {
  return readBoard(RUTHLESS_KEY);
}
export function saveRuthless(o) {
  writeJSON(RUTHLESS_KEY, o);
}
export function ruthlessRecord(lensId) { return ruthlessEntry(loadRuthless()[lensId] || {}); }
/* A page costs at least a second and a run is ten of them, so a stored best under ten seconds, or one
   that isn't a number, never came from a run. Printed as it stood it read 0:00.00, and on a low-wins
   board nothing could ever beat it. It counts as no best, and the next run takes the record. */
const RUTHLESS_LEAST = 10;
function ruthlessEntry(e) {
  const best = Number(e.best), real = Number.isFinite(best) && best >= RUTHLESS_LEAST;
  return {
    best: real ? best : 0, bestGaveUp: (real && Number(e.bestGaveUp)) || 0,
    plays: (real && Number(e.plays)) || 0, last: e.last || 0, date: e.date || null,
  };
}
// Fold a finished run into the board and return the updated record plus whether it set a best.
export function recordRuthlessRun(lensId, seconds, gaveUp = 0, date = null) {
  const all = loadRuthless();
  const e = all[lensId] || {};
  const isBest = !ruthlessEntry(e).plays || seconds < e.best;
  const was = ruthlessEntry(e).best;   // the time a new best took the place of, for the card to say
  if (isBest) { e.best = seconds; e.bestGaveUp = gaveUp; e.date = date || null; }
  e.plays = (e.plays || 0) + 1;
  e.last = seconds;
  all[lensId] = e;
  saveRuthless(all);
  return { ...ruthlessEntry(e), isBest, was };
}
export function resetRuthless() {
  try { localStorage.removeItem(RUTHLESS_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Track by Track board: one best per album ----------
   { [album]: { best, plays, last, date } }, where a best is a TIME IN HUNDREDTHS and LOW WINS.

   TWELVE RECORDS AND NO COMBINED NUMBER, for the Ruthless board's reason said about albums
   instead of lenses: folklore is sixteen slots and the Anthology is thirty-one, so any single
   figure across the twelve is mostly a statement about how long a record is. The two obvious
   combined numbers are both worse than no number at all. A SUM runs the wrong way: low wins,
   but the total grows every time you record another album, so three albums in it reads better
   than twelve and it cannot be compared with anything until all twelve exist. An AVERAGE fixes
   the direction and breaks the incentive instead: it is dominated by WHICH albums you have
   recorded, so the optimal play becomes banking the four shortest records and never opening the
   Anthology, which is a number that pays you to avoid the game. The shelf tile shows the single
   fastest album WITH ITS NAME, because a bare time with no scope is not a record of anything.

   "All twelve" is worth having as a chase and it is a CHARM rather than a score, which is the
   shelf's own convention: a charm is a collection entry and never a ranking, so it can ask for
   the whole discography without printing a misleading figure on a tile. */
export function loadTracks() {
  return readBoard(TRACKS_KEY);
}
export function saveTracks(o) {
  writeJSON(TRACKS_KEY, o);
}
function trackEntry(e) {
  return { best: e.best || 0, plays: e.plays || 0, last: e.last || 0, date: e.date || null };
}
/* Fold a finished album into the board and say whether it set a best.

   THE FIRST RUN TAKES THE BEST OUTRIGHT (`!e.plays`, never `seconds < e.best`), which is the
   Ruthless board's rule and the same bug it was written for: on a low-wins board an unplayed
   album and a stored zero are the same number, so a comparison alone would leave every first
   run failing to bank. There is no clamp and no maximum either: a time is not out of anything.

   ONLY A FINISHED SHEET IS EVER BANKED. There is no partial credit, so the caller only reaches
   here having filled every blank; a run given up writes nothing at all, not even a play. That
   is what keeps the twelve times comparable with each other run to run.

   `was` is the time a new best took the place of, for the finished sheet to say. */
export function recordTrackRun(album, seconds, date = null) {
  const all = loadTracks();
  const e = all[album] || {};
  const isBest = !e.plays || seconds < e.best;
  const was = e.plays ? e.best : 0;
  if (isBest) { e.best = seconds; e.date = date || null; }
  e.plays = (e.plays || 0) + 1;
  e.last = seconds;
  all[album] = e;
  saveTracks(all);
  return { ...trackEntry(e), isBest, was };
}
export function resetTracks() {
  try { localStorage.removeItem(TRACKS_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Custom mode: the working copy and the filed modes ----------
   Key: swiftSongAssociation.custom → { v: 2, draft: {levers}, from: id|null, saved: [{id,name,mode}] }
   Two halves that never write to each other. `draft` is the one form being filled in: every
   edit lands there and only there, and Start plays it. `saved` are filed copies, a name and a
   lever set fixed at the moment of filing and never edited afterwards. Picking a filed copy
   copies its levers INTO the draft (`from` remembers which, so the form can say what it was
   copied from), and filing always appends a new copy. There is no overwrite path anywhere, so
   a mode you filed is exactly the mode you filed.
   Older notebooks kept { presets, activeId } and edited every preset in place. Each of those
   presets is kept as a filed copy with its id intact (the randomiser's ledger and a pinned goal
   key off it) and the active one becomes the draft. Purely saved configurations: nothing here
   feeds stats or records.
   Each filed copy also keeps `stock`, the index into CUSTOM_STOCKS of the paper it was filed on.
   It is chosen once, at filing (the colour least in use on the pad), so voiding a copy never
   recolours the others; a copy from before stock existed is given one, in pad order, on read.
   `hand` seeds the hand that fills in the form's bubbles and hearts (js/penfill.js): one per
   notebook, made the first time the store is read and kept from then on, so a player's marks
   always look like the same person's. */
export const CUSTOM_DRAFT_ID = "draft";
// The stock a newly filed copy gets: the one fewest copies are on, the earliest in pad order on a tie.
export function pickCustomStock(saved) {
  const n = CUSTOM_STOCKS.map((_, i) => saved.filter((p) => p.stock === i).length);
  return n.indexOf(Math.min(...n));
}
export function newCustomId() {
  return "cp" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
}
// The store as it stands when the browser won't keep it (storage blocked or full). The form is
// drawn from the store after every mark, so without this each one came straight back off.
let customUnkept = null;
export function loadCustom() {
  let o = null;
  try { const raw = customUnkept || localStorage.getItem(CUSTOM_KEY); if (raw) o = JSON.parse(raw); } catch (e) { /* ignore */ }
  const clean = (list) => {
    const out = list.filter((p) => p && typeof p.id === "string" && p.id && p.id !== CUSTOM_DRAFT_ID && p.mode && typeof p.mode === "object")
      .map((p) => ({ id: p.id, name: String(p.name || "Custom"), mode: { ...p.mode },
        stock: Number.isInteger(p.stock) && p.stock >= 0 && p.stock < CUSTOM_STOCKS.length ? p.stock : null }));
    out.forEach((p) => { if (p.stock === null) p.stock = pickCustomStock(out); });
    return out;
  };
  const hand = o && typeof o.hand === "string" && o.hand ? o.hand : null;
  // a notebook without a hand yet gets one now, written straight back so it never changes
  const withHand = (st) => {
    if (hand) return { ...st, hand };
    const made = { ...st, hand: Math.random().toString(36).slice(2, 10) };
    saveCustom(made);
    return made;
  };
  if (o && Array.isArray(o.presets) && !Array.isArray(o.saved)) {
    const saved = clean(o.presets);
    const active = saved.find((p) => p.id === o.activeId) || saved[0];
    return withHand({ v: 2, draft: { ...(active ? active.mode : CUSTOM_DEFAULT_MODE) }, from: active ? active.id : null, saved });
  }
  if (o && Array.isArray(o.saved) && o.draft && typeof o.draft === "object") {
    const saved = clean(o.saved);
    return withHand({ v: 2, draft: { ...o.draft }, from: saved.some((p) => p.id === o.from) ? o.from : null, saved });
  }
  return withHand({ v: 2, draft: { ...CUSTOM_DEFAULT_MODE }, from: null, saved: [] });
}
export function saveCustom(o) {
  const raw = JSON.stringify({ v: 2, draft: o.draft, from: o.from || null, saved: o.saved, hand: o.hand || undefined });
  try { localStorage.setItem(CUSTOM_KEY, raw); customUnkept = null; } catch (e) { customUnkept = raw; }
}
export function resetCustom() {
  customUnkept = null;
  try { localStorage.removeItem(CUSTOM_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Game types ever played (for "Hits Different") ---------- */
// Value: { classic?: true, infinite?: true, daily?: true }
export function loadTypesPlayed() {
  return readBoard(TYPES_KEY);
}
// Mark a game type as played; returns the updated record.
export function markTypePlayed(type) {
  const o = loadTypesPlayed();
  if (o[type]) return o;
  o[type] = true;
  writeJSON(TYPES_KEY, o);
  return o;
}

// How many of the seven shelf types have ever been finished. Reads the same record as
// loadTypesPlayed but counts only SHELF_TYPES, so a stray key (an old build's type, a
// bonus run if one ever slipped in) can never inflate the breadth rungs.
export function shelfTypesPlayed(o = loadTypesPlayed()) {
  return SHELF_TYPES.filter((t) => o[t]).length;
}

/* ---------- Game types played TODAY (for "A Busy Day Today") ----------
   Value: { d: "YYYY-MM-DD", types: { [type]: true } }. Kept one day deep: a record whose
   date isn't today is thrown away and started again rather than merged, which is what makes
   this a sitting rather than a lifetime. The date is passed in (never read off `new Date`
   here) so the dev date override moves it like every other dated surface. */
export function loadDayTypes(dateKey) {
  try {
    const raw = localStorage.getItem(DAY_TYPES_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object" && o.d === dateKey && o.types && typeof o.types === "object") return o.types;
    }
  } catch (e) { /* ignore */ }
  return {};
}
// Record one type against today; returns how many DISTINCT shelf types today now holds.
export function markDayTypePlayed(dateKey, type) {
  const types = loadDayTypes(dateKey);
  if (type && !types[type]) {
    types[type] = true;
    try { localStorage.setItem(DAY_TYPES_KEY, JSON.stringify({ d: dateKey, types })); } catch (e) { /* ignore */ }
  }
  return SHELF_TYPES.filter((t) => types[t]).length;
}

/* ---------- Runs the randomiser has dealt (for the two dice charms) ----------
   Value: { n }. A plain count, deliberately NOT derived from RANDOM_KEY: that ledger stores
   which tokens the dice has already shown you, so re-dealing something it has dealt before
   would not move it, and "13 runs the dice picked" would then be uncompletable for a player
   whose pool is small. */
export function loadDicePicks() {
  try {
    const raw = localStorage.getItem(DICE_KEY);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o === "object" && Number.isFinite(o.n)) return o.n; }
  } catch (e) { /* ignore */ }
  return 0;
}
// Count one dealt run; returns the new total.
export function markDicePick() {
  const n = loadDicePicks() + 1;
  try { localStorage.setItem(DICE_KEY, JSON.stringify({ n })); } catch (e) { /* ignore */ }
  return n;
}

/* ---------- Modes ever played (for "Down Different Roads") ---------- */
// Finer-grained than TYPES_KEY, which only knows classic/infinite/daily. A token is one
// way the game can be played: "classic:hard", "inf-sudden:ultra".
// EXPLORER_TOKENS lists the set Down Different Roads wants; anything else recorded here (lyricist,
// daily, and the custom an older notebook holds) is harmless breadth we simply don't ask for.
// Value: { [token]: true }
export function loadModesSeen() {
  return readBoard(BREADTH_KEY);
}
// Record one mode token as played; returns the updated record.
export function markModeSeen(token) {
  const o = loadModesSeen();
  if (!token || o[token]) return o;
  o[token] = true;
  writeJSON(BREADTH_KEY, o);
  return o;
}
// Has every Down Different Roads token been seen?
export function hasExploredEverything(seen = loadModesSeen()) {
  return EXPLORER_TOKENS.every((t) => seen[t]);
}

/* ---------- Weekdays ever played on (for "Seven") ---------- */
// Value: { [0-6]: true }, Sunday = 0, matching Date#getDay.
export function loadWeekdaysPlayed() {
  return readBoard(WEEKDAYS_KEY);
}
// Record today's weekday as played; returns the updated record.
export function markWeekdayPlayed(day = new Date().getDay()) {
  const o = loadWeekdaysPlayed();
  if (o[day]) return o;
  o[day] = true;
  writeJSON(WEEKDAYS_KEY, o);
  return o;
}
// All seven days ticked off?
export function hasPlayedEveryWeekday(seen = loadWeekdaysPlayed()) {
  for (let d = 0; d < 7; d++) if (!seen[d]) return false;
  return true;
}
/* ---------- The calendar ledger (days and months ever played on) ----------
   Value: { days: { [YYYY-MM-DD]: true }, months: { [1-12]: true } }. Months are keyed by
   month NUMBER, not year-month: "played in all twelve months" is a lifetime collection, so a
   player who starts in July can finish it the following June rather than being told to wait for
   a calendar year they can no longer complete. See DATES_KEY for why this isn't derived from
   the history log. */
export function loadDatesPlayed() {
  const d = { days: {}, months: {} };
  try {
    const raw = localStorage.getItem(DATES_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        return {
          days: (o.days && typeof o.days === "object") ? o.days : {},
          months: (o.months && typeof o.months === "object") ? o.months : {},
        };
      }
    }
  } catch (e) { /* ignore */ }
  return d;
}
// Record one ISO date (YYYY-MM-DD) as played; returns the updated ledger. Takes the date as a
// string rather than a Date so the caller's todayKey(), and with it the dev date override,
// is the single source of what "today" means.
export function markDatePlayed(iso) {
  const o = loadDatesPlayed();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || "")) return o;
  const month = String(+iso.slice(5, 7));
  if (o.days[iso] && o.months[month]) return o;
  o.days[iso] = true;
  o.months[month] = true;
  writeJSON(DATES_KEY, o);
  return o;
}
// How many distinct calendar days have ever been played on.
export function distinctDaysPlayed(led = loadDatesPlayed()) { return Object.keys(led.days).length; }
// Have all twelve month numbers been ticked off?
export function hasPlayedEveryMonth(led = loadDatesPlayed()) {
  for (let m = 1; m <= 12; m++) if (!led.months[String(m)]) return false;
  return true;
}
// Clear the breadth stores (dev tool; resetAchievements sweeps them too).
export function resetBreadth() {
  try {
    localStorage.removeItem(BREADTH_KEY);
    localStorage.removeItem(WEEKDAYS_KEY);
    localStorage.removeItem(DATES_KEY);
    // The shelf ladder and the dice are breadth too, and a reset that left them standing would
    // have breadth.reset() report a clean slate its own shelf readout disagreed with.
    localStorage.removeItem(TYPES_KEY);
    localStorage.removeItem(DAY_TYPES_KEY);
    localStorage.removeItem(DICE_KEY);
  } catch (e) { /* ignore */ }
}

/* ---------- The randomiser's "already shown you" ledger ----------
   Deliberately NOT derived from the boards at draw time. Three of them cannot answer the
   question at all: Album Focus and the guest shelf record a best and a mark but no play count,
   so a run that scored nothing is indistinguishable from one never played, and the ones that
   can answer it disagree about when a run counts, since a board is written at the END of a run.
   The randomiser's question is "have you been shown this", and a run you opened and walked out
   of has been shown to you, so this is marked at run START from every start path instead.

   Marked by every start path, not just the randomiser's own: a notebook where playing Midnights
   from the album shelf didn't count would keep dealing you Midnights. Value: { [token]: true }.
   Tokens are minted by app.js (randomToken) and never parsed back apart here. */
export function loadRandomSeen() {
  return readBoard(RANDOM_KEY);
}
// Record one token as shown; returns the updated record.
export function markRandomSeen(token) {
  const o = loadRandomSeen();
  if (!token || o[token]) return o;
  o[token] = true;
  writeJSON(RANDOM_KEY, o);
  return o;
}
// Has the ledger ever been written? Distinguishes a notebook that has genuinely seen nothing
// from one that simply predates this ledger. See seedRandomSeen.
export function randomSeeded() {
  try { return localStorage.getItem(RANDOM_KEY) !== null; } catch (e) { return false; }
}
// One-time backfill, run once at startup. The ledger arrives empty on a notebook that has been
// played for months, and an empty ledger reads as "nothing has been played", which would tell
// the randomiser to lean toward things this player has done a hundred times. So the play history
// the boards CAN attest to is folded in once, and from then on the ledger keeps itself.
// Writes even when `tokens` is empty, so the seeded flag is set and this never runs twice.
export function seedRandomSeen(tokens) {
  if (randomSeeded()) return loadRandomSeen();
  const o = {};
  for (const t of tokens || []) if (t) o[t] = true;
  writeJSON(RANDOM_KEY, o);
  return o;
}
export function resetRandomSeen() {
  try { localStorage.removeItem(RANDOM_KEY); } catch (e) { /* ignore */ }
}

/* ---------- The pinned goal (one charm, on the Charm Collection page) ---------- */
// { id, pinned: isoDate }. Only ever ONE, deliberately: a wall of goals is the charm grid
// again. The id is not validated here: a charm that has since been retagged or renamed is
// caught at render time, where the pool is known.
export function loadGoal() {
  try {
    const raw = localStorage.getItem(GOAL_KEY);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o === "object" && o.id) return { ...o, id: currentAchId(o.id) }; }
  } catch (e) { /* ignore */ }
  return null;
}
export function saveGoal(id) {
  const o = { id, pinned: new Date().toISOString() };
  writeJSON(GOAL_KEY, o);
  return o;
}
export function clearGoal() {
  try { localStorage.removeItem(GOAL_KEY); } catch (e) { /* ignore */ }
}

/* ---------- Folded sections on the Charm Collection ---------- */
// Only the folded ids are kept. Storing the closed set rather than the open one means a
// theme added to ACH_GROUPS later arrives open, and a cleared notebook reads as all open.
export function loadCharmFolds() {
  try {
    const raw = localStorage.getItem(ACH_FOLD_KEY);
    if (raw) { const a = JSON.parse(raw); if (Array.isArray(a)) return a.filter((id) => typeof id === "string"); }
  } catch (e) { /* ignore */ }
  return [];
}
export function setCharmFold(id, folded) {
  const next = loadCharmFolds().filter((x) => x !== id);
  if (folded) next.push(id);
  writeJSON(ACH_FOLD_KEY, next);
  return next;
}
export function saveCharmFolds(ids) {
  const next = (ids || []).filter((id) => typeof id === "string");
  writeJSON(ACH_FOLD_KEY, next);
  return next;
}

/* ---------- Lifetime per-song / per-word tally ---------- */
// One record across every game type & difficulty. Powers Favourite Song,
// Songs Discovered, Favourite Album, Nemesis Word, and later "I Knew Everything".
// Key: swiftSongAssociation.songTally
//   songs:  { [title]:  correctCount }:  times this song was a correct answer
//   albums: { [album]:  correctCount }:  times a correct answer came from this album
//   words:  { [word]:   correctCount }:  times this prompt word was answered correctly
//   misses: { [word]:   missCount }:     times this prompt word was missed (wrong/timeout)
export function loadSongTally() {
  try {
    const raw = localStorage.getItem(TALLY_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        const songs = o.songs || {};
        for (const [was, now] of Object.entries(TITLE_RENAMES)) {
          if (!songs[was]) continue;
          songs[now] = (songs[now] || 0) + songs[was];
          delete songs[was];
        }
        return { songs, albums: o.albums || {}, words: o.words || {}, misses: o.misses || {} };
      }
    }
  } catch (e) { /* ignore */ }
  return { songs: {}, albums: {}, words: {}, misses: {} };
}
export function saveSongTally(t) {
  writeJSON(TALLY_KEY, t);
}
// Fold one finished game into the lifetime tally. `rounds` is an array of
// { correct, title, album, word }: one entry per played round. A correct round
// credits its song + album + prompt word; a missed round blames its prompt word.
// Returns the updated tally.
export function recordGameTally(rounds) {
  const t = loadSongTally(), caught = loadCaughtWords(t);
  for (const r of rounds) {
    if (!r) continue;
    if (r.correct) {
      if (r.title) t.songs[r.title] = (t.songs[r.title] || 0) + 1;
      if (r.album) t.albums[r.album] = (t.albums[r.album] || 0) + 1;
      if (r.word) {
        t.words[r.word] = (t.words[r.word] || 0) + 1;
        if (t.misses[r.word]) caught[r.word] = t.misses[r.word];
      }
    } else if (r.word) {
      t.misses[r.word] = (t.misses[r.word] || 0) + 1;
    }
  }
  saveSongTally(t);
  // Written even with nothing in it: a record that is there says every catch since is in it.
  writeJSON(WORD_CAUGHT_KEY, caught);
  return t;
}

/* ---------- The nemesis ---------- */
// The word missed most that has not been answered since. Answering it catches it, and the next
// most missed word takes its place. Miss a caught word again and it is back at large, with every
// old miss still against it. It used to be the most missed word and nothing else, so a word
// answered five times over stayed on the clipping for good.
//
// The tally counts hits and misses apart and cannot say which came last, so this keeps the one
// thing it is missing: how many misses each word had when it was last answered. It has its own
// key for the reason loadWordSongs gives.
export function loadCaughtWords(tally = loadSongTally()) {
  try {
    const o = JSON.parse(localStorage.getItem(WORD_CAUGHT_KEY) || "null");
    if (o && typeof o === "object" && !Array.isArray(o)) return o;
  } catch (e) { /* ignore */ }
  // A notebook from before this was kept. Nothing says which came last, so any word it has ever
  // answered counts as caught, and the next miss of one puts it back at large.
  return Object.fromEntries(Object.entries(tally.misses).filter(([word]) => tally.words[word]));
}
// { key, count, again }, or null with nothing at large. `again` is a word caught once already.
export function nemesisWord(tally = loadSongTally()) {
  const caught = loadCaughtWords(tally);
  let worst = null;
  for (const [key, count] of Object.entries(tally.misses)) {
    if (count > (caught[key] || 0) && (!worst || count > worst.count)) worst = { key, count, again: !!caught[key] };
  }
  return worst;
}

// What a game answered that had beaten the player before it, asked before the game goes into the tally.
// `nemesis` is a grudge of MEAN_GRUDGE misses or more settled: the word on the Stats clipping. The word missed
// most of all counts too, caught or not: it was the nemesis until the nemesis learned to move on, and a player
// part-way to the charm was after that one. `missed` is any word that has ever won.
export function grudgesSettled(rounds, before = loadSongTally()) {
  const most = Object.entries(before.misses).reduce((worst, [key, count]) => !worst || count > worst.count ? { key, count } : worst, null);
  const grudges = [nemesisWord(before), most].filter((g) => g && g.count >= MEAN_GRUDGE);
  const right = rounds.filter((r) => r.correct && r.word);
  return { nemesis: right.some((r) => grudges.some((g) => g.key === r.word)), missed: right.some((r) => before.misses[r.word] >= 1) };
}
// The same for a game nobody is playing any more, put into the tally as a page opens or a day goes by, when
// there is nothing on screen to give a charm to. It is left as a flag for the game's next look (claimFound).
export function leaveGrudgesSettled(rounds) {
  const { nemesis, missed } = grudgesSettled(rounds);
  if (!nemesis && !missed) return;
  writeJSON(FOUND_KEY, { ...readBoard(FOUND_KEY), ...(nemesis && { nemesis }), ...(missed && { missed }) });
}

/* ---------- The songs named on the guest shelf ----------
   A record of its own, by guest, and nothing of hers ever reads it: a title can be on two artists'
   records ("Haunted", "Daylight"), so one means nothing here without the guest it was named on. Each guest
   keeps the shape hers has below, word by word, though the Songbook only asks which songs: the shelf's
   first runs were never written down, and a Words tab for guests should not have to start as empty.
   `old` marks a guest played back then, whose page has to say why it is missing songs. */
export function loadGuestSongs() {
  return readBoard(GUEST_SONGS_KEY);
}
// One guest's songs, { [title]: times named }, and whether some were named before they were kept.
export function guestSongsFound(id) {
  const kept = loadGuestSongs()[id] || {}, songs = {};
  for (const titles of Object.values(kept.words || {})) {
    for (const [title, n] of Object.entries(titles || {})) if (n > 0) songs[title] = (songs[title] || 0) + n;
  }
  return { songs, old: !!kept.old };
}
// Fold a guest run's pages in, finished or left. Written even when nothing was right: noteOldGuestRuns takes
// a shelf with no record at all for one played before there was one.
export function recordGuestSongs(id, rounds) {
  noteOldGuestRuns();
  const all = loadGuestSongs(), kept = all[id] || (all[id] = {}), words = kept.words || (kept.words = {});
  for (const r of rounds) {
    if (!r || !r.correct || !r.word || !r.title) continue;
    const titles = words[r.word] || (words[r.word] = {});
    titles[r.title] = (titles[r.title] || 0) + 1;
  }
  writeJSON(GUEST_SONGS_KEY, all);
}
// Every guest with a score and no record of songs was played before they were kept. Asked before the first
// thing is written, and never of a notebook that has the record: one emptied from Settings lost nothing it
// was not told about. `boards` is what a backup from before the record has just brought in.
export function noteOldGuestRuns(boards = null) {
  try { if (!boards && localStorage.getItem(GUEST_SONGS_KEY) !== null) return; } catch (e) { return; }
  const all = loadGuestSongs(), played = Object.entries(boards || loadGuests())
    .filter(([id, e]) => e && !all[id] && (e.best != null || e.diffs)).map(([id]) => id);
  if (!played.length) return;
  for (const id of played) all[id] = { old: true };
  writeJSON(GUEST_SONGS_KEY, all);
}

/* ---------- Which song answered which word ---------- */
// The tally above counts songs and words apart, so it cannot say that "gold" always gets the
// same answer. This does: { [word]: { [title]: correctCount } }, only ever growing from the day
// it shipped, since no earlier record holds the pairing.
// It has a key of its own rather than a field on the tally because loadSongTally returns a fixed
// shape: a tab still running older code would save the tally back without the field and wipe it.
export function loadWordSongs() {
  try {
    const o = JSON.parse(localStorage.getItem(WORD_SONGS_KEY) || "null");
    if (o && typeof o === "object" && !Array.isArray(o)) {
      for (const songs of Object.values(o)) {
        for (const [was, now] of Object.entries(TITLE_RENAMES)) {
          if (!songs || !songs[was]) continue;
          songs[now] = (songs[now] || 0) + songs[was];
          delete songs[was];
        }
      }
      return o;
    }
  } catch (e) { /* ignore */ }
  return {};
}
// Fold finished pages in, the same rows recordGameTally takes. A row may name its word as
// `answered` instead of `word`: an extra song off a page that took several, whose word the tally
// must not count a second time.
export function recordWordSongs(rounds) {
  const all = loadWordSongs(), recent = loadWordRecent();
  let wrote = false;
  for (const r of rounds) {
    const word = r && (r.word || r.answered);
    if (!word || !r.correct || !r.title) continue;
    const songs = all[word] || (all[word] = {});
    const last = recent[word] || (recent[word] = settledAnswers(songs));
    last.push(r.title);
    recent[word] = last.slice(-WORD_RECENT_CAP);
    songs[r.title] = (songs[r.title] || 0) + 1;
    wrote = true;
  }
  if (wrote) {
    writeJSON(WORD_SONGS_KEY, all);
    writeJSON(WORD_RECENT_KEY, recent);
  }
  return all;
}
// The counts above hold no order, and Change Of Heart is about order, so each word's last few
// answers are kept as well. Only a few: the charm is read after every finished run, and all it
// needs is one run of repeats and the song that ended it.
const WORD_RECENT_CAP = 10;
export function loadWordRecent() {
  try {
    const o = JSON.parse(localStorage.getItem(WORD_RECENT_KEY) || "null");
    if (o && typeof o === "object" && !Array.isArray(o)) {
      return Object.fromEntries(Object.entries(o).filter(([, list]) => Array.isArray(list))
        .map(([word, list]) => [word, list.map((t) => TITLE_RENAMES[t] || t)]));
    }
  } catch (e) { /* ignore */ }
  return {};
}
// A word answered before the order was kept. If it only ever had one song the order is known
// anyway; with more than one it isn't, and the list starts empty rather than guessing.
function settledAnswers(songs) {
  const titles = Object.keys(songs).filter((t) => songs[t] > 0);
  return titles.length === 1 ? Array(Math.min(songs[titles[0]], WORD_RECENT_CAP)).fill(titles[0]) : [];
}

/* ---------- Lifetime metrics (cross-game, cross-mode counters) ---------- */
// One record across every game type & difficulty, folded once per finished game.
// Backs the Stats page's stamps: fastest/avg answer, accuracy, lyric lines,
// daily totals. Kept separate from per-mode stats so it spans classic/infinite/daily.
//   fastestMs:   fastest single correct answer in a timed mode (null = none yet)
//   answerSumMs: total time spent on timed rounds (for the average)
//   answerN:     count of timed rounds counted (for the average)
//   lyricLines:  lifetime lyric lines recalled
//   versePerfect: lifetime word-perfect-or-better lines (the verse-bonus prestige metric)
//   wordPerfect: the same lines, less any the page said a word was out in. Only the word-perfect charms read it, and it
//                starts from versePerfect, so a notebook from before it was kept has lost nothing
//   wholeVerses:  lifetime whole-verse (WHOLE_VERSE_LINES-line) recalls
//   bestVerseBonus: most verse-bonus points earned in a single game
//   roundsTotal / roundsCorrect: lifetime rounds played / answered right (accuracy)
//   pagesLeft: how many of those pages were in games left before their end (recordUnfinishedPages)
//   dailyPlayed / dailyPerfect:  lifetime daily challenges finished / perfected
//   noTimeoutStreak: consecutive non-infinite games finished with zero timeouts
//   correctRunStreak: correct answers in a row ACROSS game boundaries (see bumpCorrectRunStreak)
//   marksTapped: { [markKind]: true } for each page-header mark poked, lifetime
export function loadMetrics() {
  const d = { fastestMs: null, answerSumMs: 0, answerN: 0, lyricLines: 0, versePerfect: 0, wordPerfect: 0, wholeVerses: 0, bestVerseBonus: 0, roundsTotal: 0, roundsCorrect: 0, dailyPlayed: 0, dailyPerfect: 0, noTimeoutStreak: 0, correctRunStreak: 0, marksTapped: {}, selfTitled: {} };
  try {
    const raw = localStorage.getItem(METRICS_KEY);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o === "object") return { ...d, ...o, wordPerfect: o.wordPerfect ?? o.versePerfect ?? 0 }; }
  } catch (e) { /* ignore */ }
  return d;
}
export function saveMetrics(m) {
  writeJSON(METRICS_KEY, m);
}
// Fold one finished game into the lifetime metrics. `g` carries the per-game totals
// gathered during play (see app.js submitAnswer / endGame). Returns the updated record.
export function recordGameMetrics(g) {
  const m = loadMetrics();
  m.roundsTotal += g.rounds || 0;
  m.roundsCorrect += g.correct || 0;
  m.lyricLines += g.lyricLines || 0;
  m.versePerfect += g.versePerfect || 0;
  m.wordPerfect += g.wordPerfect || 0;
  m.wholeVerses += g.wholeVerses || 0;
  if ((g.verseBonus || 0) > (m.bestVerseBonus || 0)) m.bestVerseBonus = g.verseBonus;
  m.answerSumMs += g.timeSumMs || 0;
  m.answerN += g.timedRounds || 0;
  if (g.fastestMs != null && (m.fastestMs == null || g.fastestMs < m.fastestMs)) m.fastestMs = g.fastestMs;
  if (g.isDaily) { m.dailyPlayed += 1; if (g.dailyPerfect) m.dailyPerfect += 1; }
  // Consecutive non-infinite games finished with zero timeouts (backs "Fearless (Taylor's
  // Version)"). Infinite games are ignored entirely; they neither extend nor break it.
  // A sandboxed run (a challenge) neither extends nor breaks it, the rule crossGameStreakCounts keeps.
  // Nor does a run with no clock (Relaxed, a clockless preset): it cannot time out, so it is no
  // evidence either way.
  if (!g.isInfinite && !g.streakInvisible && !g.untimed) m.noTimeoutStreak = (g.timeouts === 0) ? (m.noTimeoutStreak || 0) + 1 : 0;
  saveMetrics(m);
  return m;
}

// A game left before its end, by the counts that are about pages and not about games: what was played, what was
// right, and what was sung. It is still no finished game, so the average, the quickest, the best verse bonus, and
// the no-timeout streak do not hear of it. `pagesLeft` is its share, so what asks for a finished game still can.
export function recordUnfinishedPages(g) {
  const n = (v) => Number.isFinite(v) ? Math.max(0, v) : 0;
  const m = loadMetrics();
  m.roundsTotal += n(g.rounds);
  m.roundsCorrect += n(g.correct);
  m.lyricLines += n(g.lyricLines);
  m.versePerfect += n(g.versePerfect);
  m.wordPerfect += n(g.wordPerfect ?? g.versePerfect);   // one put down by the version before kept no count of its own
  m.wholeVerses += n(g.wholeVerses);
  m.pagesLeft = (m.pagesLeft || 0) + n(g.rounds);
  saveMetrics(m);
  return m;
}

// The correct-in-a-row streak that survives the end of a game. Written per ANSWER rather than
// per run, so it lives here instead of in recordGameMetrics. The same rule noTimeoutStreak
// follows applies: some game types are INVISIBLE to it: they neither extend it nor break it,
// and the caller decides which by simply not calling (see app.js's streakVisible). Returns the
// updated streak.
export function bumpCorrectRunStreak(correct) {
  const m = loadMetrics();
  m.correctRunStreak = correct ? (m.correctRunStreak || 0) + 1 : 0;
  saveMetrics(m);
  return m.correctRunStreak;
}

// The margin mark at the top of each inside page. Lifetime and set-shaped rather than a
// count, because the feat is having touched all ten of them, in any order and across any
// number of sittings: a tally would let ten pokes at one mark stand in for the collection.
export function tapPageMark(kind) {
  const m = loadMetrics();
  m.marksTapped = { ...(m.marksTapped || {}) };
  if (m.marksTapped[kind]) return m.marksTapped;
  m.marksTapped[kind] = true;
  saveMetrics(m);
  return m.marksTapped;
}
// The plots read in the graveyard and the words read in the glossary: two more sets, kept the same
// way for the same reason. `field` is "gravesRead" or "glossRead". Returns the set so far.
export function noteRead(field, key) {
  const m = loadMetrics();
  const read = { ...(m[field] || {}) };
  if (read[key]) return read;
  read[key] = true;
  saveMetrics({ ...m, [field]: read });
  return read;
}
export function pageMarksTapped() {
  return loadMetrics().marksTapped || {};
}

// Say The Quiet Part: the WORDS you have taken with the song of the same name, one slot each.
// Set-shaped for the same reason marksTapped is: answering "red" with "Red" on fifty separate
// evenings is one piece of knowledge, not fifty. Returns how many distinct words are held.
export function noteSelfTitledWord(word) {
  const m = loadMetrics();
  const key = String(word || "").toLowerCase();
  if (!key) return Object.keys(m.selfTitled || {}).length;
  m.selfTitled = { ...(m.selfTitled || {}) };
  if (!m.selfTitled[key]) { m.selfTitled[key] = true; saveMetrics(m); }
  return Object.keys(m.selfTitled).length;
}

/* ---------- Skills & Mastery progression ---------- */
// One record across every game type. `skills` holds cumulative XP per skill; levels are
// always DERIVED from XP (never stored), so the curve can be retuned without migration.
// `masteryXp` only accrues once the unlock gate is cleared. `unlocked` mirrors the
// achievements shape: { [rewardId]: isoDate }. Spread-merge defaults like loadMetrics, so
// players with no key (or a future new skill) get sensible values with no migration step.
/* The level-5 bracelet set shipped as "charm-heart", "charm-moon" and so on, and was renamed
   to "trinket-*" when the dangle stopped answering to the same word as an achievement charm.
   The ledger is keyed by reward id, so an un-migrated notebook would show all eight re-locked
   with the level already paid for. Rewrites in place on load and leaves everything else. Two of
   the set were later redrawn as different subjects (the daisy as the mirrorball, the bow as the
   champagne coupe), and the same rewrite carries those across. */
const TRINKET_REWARD_RENAMED = { "trinket-daisy": "trinket-mirrorball", "trinket-bow": "trinket-coupe" };
// The pens left levels 1-3 and the tape prints took their places, rung for rung, so a notebook
// that had stamped those levels keeps them, under the new ids and on the dates it earned them.
const PEN_REWARD_RENAMED = { "pen-fountain": "tape-dots", "pen-quill": "tape-gingham", "pen-glitter": "tape-music" };
function migrateRewardIds(unlocked) {
  const out = {};
  for (const [id, v] of Object.entries(unlocked)) {
    const t = id.startsWith("charm-") ? "trinket-" + id.slice(6) : id;
    const r = TRINKET_REWARD_RENAMED[t] || PEN_REWARD_RENAMED[t] || t;
    if (!out[r]) out[r] = v;
  }
  return out;
}

export function loadMastery() {
  const d = { skills: { resolve: 0, tempo: 0, lyricist: 0, endurance: 0, range: 0 }, masteryXp: 0, unlocked: {} };
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        return {
          skills: { ...d.skills, ...(o.skills || {}) },
          masteryXp: o.masteryXp || 0,
          // New finishes belong to the existing level-8 set, including on older notebooks. The
          // backfill goes under the stored ledger, not over it: laid on top, it replaced the date
          // each of the three was stamped with by `true` on every load, and the next save kept it.
          unlocked: {
            ...(masteryLevelFromXp(o.masteryXp || 0) >= 8 ? { "btn-gold": true, "btn-seasons": true, "btn-ivy": true } : {}),
            ...migrateRewardIds((o.unlocked && typeof o.unlocked === "object") ? o.unlocked : {}),
          },
        };
      }
    }
  } catch (e) { /* ignore */ }
  return d;
}
export function saveMastery(m) {
  writeJSON(MASTERY_KEY, m);
}
// Total of the five skills' levels (0..50). The Mastery unlock gate compares against this.
export function totalSkillLevels(m = loadMastery()) {
  return SKILL_IDS.reduce((n, id) => n + skillLevelFromXp(m.skills[id] || 0), 0);
}
export function isMasteryUnlocked(m = loadMastery()) {
  return totalSkillLevels(m) >= MASTERY_GATE;
}
// Fold a game's per-skill XP into the record. `delta` is { [skillId]: xp }. Adds to each
// skill; once the gate is cleared, Mastery XP accrues by the same total; any reward whose
// level is newly reached is granted (dated, like a charm). Returns what changed so the
// caller can surface level-up / mastery / unlock toasts.
export function recordSkillXp(delta) {
  const m = loadMastery();
  const before = {};
  for (const id of SKILL_IDS) before[id] = skillLevelFromXp(m.skills[id] || 0);
  const wasUnlocked = isMasteryUnlocked(m);
  const beforeMastery = masteryLevelFromXp(m.masteryXp);

  let sum = 0;
  for (const id of SKILL_IDS) {
    const add = Math.max(0, Math.round((delta && delta[id]) || 0));
    m.skills[id] = (m.skills[id] || 0) + add;
    sum += add;
  }

  const nowUnlocked = isMasteryUnlocked(m);
  if (nowUnlocked) m.masteryXp = (m.masteryXp || 0) + sum;   // only counts once you're past the gate

  const levelUps = [];
  for (const id of SKILL_IDS) {
    const to = skillLevelFromXp(m.skills[id]);
    if (to > before[id]) levelUps.push({ id, from: before[id], to });
  }
  const afterMastery = masteryLevelFromXp(m.masteryXp);
  const masteryUp = afterMastery > beforeMastery ? { from: beforeMastery, to: afterMastery } : null;

  const newUnlocks = [];
  for (const r of MASTERY_REWARDS) {
    if (r.level <= afterMastery && !m.unlocked[r.id]) {
      m.unlocked[r.id] = new Date().toISOString();
      newUnlocks.push(r.id);
    }
  }

  saveMastery(m);
  return { levelUps, masteryUp, masteryJustUnlocked: nowUnlocked && !wasUnlocked, newUnlocks, mastery: m };
}
export function resetMastery() {
  try { localStorage.removeItem(MASTERY_KEY); } catch (e) { /* ignore */ }
}

// The old fake-celebrity "Hall of Fame" (HS_KEY) is fully retired; no reader or
// writer remains. Any stale highscores.* keys from older versions are swept by
// resetRecords() and still round-trip through export/import (they're under APP_PREFIX).

/* ---------- Personal records (your own best runs, per mode) ---------- */
// Same mode-token scheme as stats/high-scores: medium = unsuffixed legacy-style key,
// every other mode (incl. infinite "inf-<variant>-<mode>" tokens) gets a suffix.
// Entry shape: { score, date } where date is a "YYYY-MM-DD" string (or null for the
// migrated "best so far" seed), plus optional `time`, `verse` and `hints`. For infinite,
// score holds rounds survived.
export function recordsKey(mode) { return mode === "medium" ? RECORDS_KEY : RECORDS_KEY + "." + mode; }
export function loadRecords(mode) {
  try {
    const raw = localStorage.getItem(recordsKey(mode));
    if (raw) { const a = JSON.parse(raw); if (Array.isArray(a)) return a; }
  } catch (e) { /* ignore */ }
  return [];
}
// One-time migration: seed each mode's records from the player's *pre-existing* best
// (their stats), so returning players keep their real achievement as a dateless "best
// so far" entry: no fake celebrity names. Run once at startup, BEFORE any game folds a
// new score into stats, so the seed reflects history rather than the run in progress.
// Idempotent: only seeds a mode that has a best but no records yet.
export function migrateRecordsFromStats() {
  try { if (localStorage.getItem(RECORDS_MIGRATED_KEY)) return; } catch (e) { return; }
  const tokens = MODE_ORDER.slice();
  for (const v of ["3lives", "sudden"]) for (const m of MODE_ORDER) tokens.push("inf-" + v + "-" + m);
  for (const mode of tokens) {
    if (loadRecords(mode).length) continue;   // already has records
    const best = loadStats(mode).best;
    if (best > 0) {
      saveRecords([{ score: best, date: null }], mode);
      // A failed write must leave the migration retryable on the next load.
      if (!loadRecords(mode).length) return;
    }
  }
  try { localStorage.setItem(RECORDS_MIGRATED_KEY, "1"); } catch (e) { /* retry next load */ }
}
export function saveRecords(list, mode) {
  writeJSON(recordsKey(mode), list);
}
// Ranking for a mode's records: higher score first, then, at an equal score, the
// FASTER completion time (a run with a recorded time outranks one without, so a real
// timed run supersedes the dateless migration seed), then, when score AND time are
// identical, the bigger verse bonus (a second-order prestige tie-break), then the FEWER
// hints, then earliest date first. `verse` and `hints` are optional/back-compat (a missing
// value counts as 0). Note where hints sit in that order: last but one, so they break a
// genuine dead heat and nothing else. A hinted run is not marked down a place for the help
// it took; a bigger number is a bigger number, it just loses the coin toss to a clean run
// that matched it exactly.
// Exported for the records page, which walks the history log with it to show how a record
// moved: a progression ranked by any other rule would disagree with the board it explains.
export function cmpRecords(a, b) {
  if (b.score !== a.score) return b.score - a.score;
  const at = a.time, bt = b.time;
  if (at != null && bt != null && at !== bt) return at - bt;   // faster wins
  if (at != null && bt == null) return -1;
  if (at == null && bt != null) return 1;
  const av = a.verse || 0, bv = b.verse || 0;
  if (av !== bv) return bv - av;                                // more verse bonus wins
  const ah = a.hints || 0, bh = b.hints || 0;
  if (ah !== bh) return ah - bh;                                // fewer hints wins
  const ad = a.date || "", bd = b.date || "";
  return ad < bd ? -1 : ad > bd ? 1 : 0;
}
// Insert a finished run; keep the top 5 per cmpRecords. `time` (completion seconds) is
// optional: only timed classic modes pass it; relaxed/infinite omit it (no speed tie-break).
// `verse` (verse-bonus points) is the second-order tie-break, only used at equal score+time.
// `hints` (how many rounds took a hint) is stored so every surface that shows the record can
// say how it was set; 0 is left off the entry entirely, so a clean run stores nothing extra.
// Returns { list, rank, isBest }; rank is the just-played run's 0-based index (-1 if off-board).
export function insertRecord(mode, score, date, time = null, verse = 0, hints = 0) {
  const entry = { score, date, __this: true };
  if (time != null) entry.time = time;
  if (verse) entry.verse = verse;
  if (hints) entry.hints = hints;
  const top = loadRecords(mode).concat([entry]).sort(cmpRecords).slice(0, 5);
  const rank = top.indexOf(entry);
  saveRecords(top.map((e) => {                                  // strip the transient __this
    const o = { score: e.score, date: e.date };
    if (e.time != null) o.time = e.time;
    if (e.verse) o.verse = e.verse;
    if (e.hints) o.hints = e.hints;
    return o;
  }), mode);
  return { list: top, rank, isBest: rank === 0 };
}

/* ---------- Run history (chronological log of every finished run) ---------- */
// One flat, newest-first array across all modes/game types. Entry:
//   { s, c, n, m, t, d }  → score (headline number), correct, rounds played,
//   mode token, game type, ISO datetime. Capped to the most recent HISTORY_CAP.
export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) { const a = JSON.parse(raw); if (Array.isArray(a)) return a; }
  } catch (e) { /* ignore */ }
  return [];
}
// Writes the whole log back. Only the dev panel's record eraser calls it; a finished run
// goes through appendHistory.
export function saveHistory(list) {
  writeJSON(HISTORY_KEY, list);
}
export function appendHistory(entry) {
  const list = loadHistory();
  const takes = loadTakes(list);
  list.unshift(entry);                       // newest first
  if (list.length > HISTORY_CAP) list.length = HISTORY_CAP;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    saveTakes({ n: takes.n + 1, since: takes.since || entry.d || null });
  } catch (e) { /* ignore */ }
  return list;
}

/* ---------- The take count (every run ever logged, numbered from one) ----------
   The newest row of the log is take `n`, the one under it `n - 1`, and so on down. A notebook
   from before the count existed is seeded from its own log, which is exact for any log that has
   never reached the cap. `since` is the first take's ISO time, kept here for the same reason:
   the oldest row of a capped log is not the first run. */
export function loadTakes(hist = loadHistory()) {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(TAKES_KEY) || "null"); } catch (e) { /* ignore */ }
  const n = Math.max(o && Number.isFinite(o.n) ? o.n : 0, hist.length);
  const oldest = hist.length ? hist[hist.length - 1].d : null;
  return { n, since: (o && o.since) || oldest || null };
}
export function saveTakes(t) {
  try { localStorage.setItem(TAKES_KEY, JSON.stringify({ n: Math.max(0, t.n | 0), since: t.since || null })); } catch (e) { /* ignore */ }
}

/* ---------- Notebook signature (set once, reused on every record) ---------- */
export function getPlayerName() { return (loadSettings().playerName || "").trim(); }
export function setPlayerName(name) {
  const s = loadSettings();
  s.playerName = (name || "").trim().slice(0, 20);
  saveSettings(s);
  return s.playerName;
}

/* ---------- Profile polaroid (a center-cropped photo data-URL) ---------- */
// Lives in settings, so it rides along in an export backup. A reset of the settings
// keeps it, with the name. "" means no photo.
export function getAvatar() { return loadSettings().avatar || ""; }
export function setAvatar(dataUrl) {
  const s = loadSettings();
  s.avatar = dataUrl || "";
  saveSettings(s);
  return s.avatar;
}

/* ---------- Difficulty ---------- */
export function loadMode() {
  try {
    const id = localStorage.getItem(DIFF_KEY);
    if (id && MODES[id]) return MODES[id];
  } catch (e) { /* ignore */ }
  return MODES.medium;
}

/* ---------- Daily challenge ---------- */
// Per-day played result. Key: swiftSongAssociation.daily.YYYY-MM-DD
// Value keeps the compact legacy fields plus an optional versioned `bracelet` snapshot and
// `revealed` flag. The richer payload lets the finished Daily redraw faithfully after reload.
export function loadDailyResult(dateStr) {
  try {
    const raw = localStorage.getItem(DAILY_KEY + "." + dateStr);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o.score === "number") return o; }
  } catch (e) { /* ignore */ }
  return null;
}
export function saveDailyResult(dateStr, data) {
  writeJSON(DAILY_KEY + "." + dateStr, data);
}
// Drop just one day's saved daily result (dev helper), lets a single day be
// replayed without nuking the streak the way resetDaily() does.
export function clearDailyResult(dateStr) {
  try { localStorage.removeItem(DAILY_KEY + "." + dateStr); } catch (e) { /* ignore */ }
}

// Per-day IN-PROGRESS daily run. Saved after each completed round so a refresh or
// exit mid-daily resumes where the player left off (closing the replay loophole)
// instead of silently restarting. Cleared the moment the run is completed.
// Key: swiftSongAssociation.dailyProgress.YYYY-MM-DD
// Only the current day's snapshot can ever be resumed. Sweep older snapshots whenever a
// daily is opened or saved so abandoned runs do not accumulate forever. A `settled` one is not
// abandoned: every page is answered and only its results are owed, so it waits for leftDailyDay.
// What an abandoned day found goes into the lifetime counts on its way out, as any run left part-way
// does (foldRunProgress in app.js, which leaves the Daily alone because it can be picked up again).
// This is the moment it no longer can. A day still claimed is left be, however old the claim: a
// laptop that slept past midnight wakes with a stale one and its run still open, and folding that
// here would count its pages again at its end. Quitting, closing or the next Daily frees the claim.
function pruneDailyProgress(keepDateStr) {
  const keepKey = keepDateStr ? DAILY_PROGRESS_KEY + "." + keepDateStr : null;
  for (const k of appKeys()) {
    if ((k === DAILY_PROGRESS_KEY || k.startsWith(DAILY_PROGRESS_KEY + ".")) && (!keepKey || k < keepKey) && !settledDaily(k)) {
      const day = k.slice(DAILY_PROGRESS_KEY.length + 1);
      if (day && readDailyOwner()?.date === day) continue;
      let left = null;
      try { left = JSON.parse(localStorage.getItem(k)); } catch (e) { /* nothing in it to keep */ }
      localStorage.removeItem(k);
      if (!day || loadDailyResult(day) || !left || !Array.isArray(left.roundResults) || !left.roundResults.length) continue;
      const at = (list, i) => (Array.isArray(list) && list[i]) || null;
      const pages = left.roundResults.map((correct, i) => ({ correct: !!correct,
        title: at(left.roundSongs, i), album: at(left.roundAlbums, i), word: at(left.roundWords, i) }));
      leaveGrudgesSettled(pages);   // before the tally has them
      recordWordSongs(pages);
      recordGameTally(pages);
      recordUnfinishedPages({ rounds: pages.length, correct: pages.filter((p) => p.correct).length,
        lyricLines: left.lyricLineAnswers, versePerfect: left.gameVersePerfect, wordPerfect: left.gameWordPerfect, wholeVerses: left.gameWholeVerses });
    }
  }
}
function settledDaily(key) {
  try { return JSON.parse(localStorage.getItem(key)).settled === true; } catch (e) { return false; }
}
// The oldest day whose Daily was answered to the last page and never got its results, or null. The
// record is dropped as the results are filed, so one still here belongs to a tab the browser killed.
export function leftDailyDay() {
  try {
    const key = appKeys().filter((k) => k.startsWith(DAILY_PROGRESS_KEY + ".") && settledDaily(k)).sort()[0];
    return key ? key.slice(DAILY_PROGRESS_KEY.length + 1) : null;
  } catch (e) { return null; }
}
export function loadDailyProgress(dateStr) {
  try {
    pruneDailyProgress(dateStr);
    const raw = localStorage.getItem(DAILY_PROGRESS_KEY + "." + dateStr);
    if (raw) { const o = JSON.parse(raw); if (o && Array.isArray(o.roundResults)) return o; }
  } catch (e) { /* ignore */ }
  return null;
}
export function saveDailyProgress(dateStr, data) {
  try {
    pruneDailyProgress(dateStr);
    localStorage.setItem(DAILY_PROGRESS_KEY + "." + dateStr, JSON.stringify(data));
  } catch (e) { /* ignore */ }
}
export function clearDailyProgress(dateStr) {
  try { localStorage.removeItem(DAILY_PROGRESS_KEY + "." + dateStr); } catch (e) { /* ignore */ }
}
export function dailyProgressCount() {
  try {
    return appKeys().filter((k) => k === DAILY_PROGRESS_KEY || k.startsWith(DAILY_PROGRESS_KEY + ".")).length;
  } catch (e) { return 0; }
}

// ---- Which tab holds today's daily run ----
// The daily is one play per day and dailyProgress is one record per day, so two tabs opening
// it side by side used to write over each other: a refresh in either resumed a run neither of
// them had played. One tab holds the day; the others are turned away at startDaily.
// Key: swiftSongAssociation.dailyOwner   Value: { date, owner, at }
// `at` is a heartbeat, renewed while the run is live, so a tab that goes away without
// releasing (a crash, a killed browser) frees the day by going stale instead of locking it
// out forever. `owner` is a per-PAGE-LOAD id, not a per-player one: a reload is a new holder,
// which is why the unload path releases rather than relying on the id surviving.
export function readDailyOwner() {
  try {
    const raw = localStorage.getItem(DAILY_OWNER_KEY);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o.owner === "string") return o; }
  } catch (e) { /* ignore */ }
  return null;
}
// Take (or renew) the day for `tabId`. Both are the same operation on purpose: renewing is
// just claiming something you already hold, and writing one function means a renewal can
// never use a weaker test than a first claim did.
//
// The write is verified by reading it straight back. localStorage settles each write whole
// and same-origin tabs share one store, so when two tabs claim in the same instant both read
// the same winner back and exactly one of them is it, which is the part a bare
// read-then-write cannot promise. Returns whether `tabId` holds the day afterwards.
export function claimDailyRun(dateStr, tabId, now = Date.now()) {
  try {
    const held = readDailyOwner();
    if (held && held.date === dateStr && held.owner !== tabId && now - held.at < DAILY_OWNER_TTL_MS) return false;
    localStorage.setItem(DAILY_OWNER_KEY, JSON.stringify({ date: dateStr, owner: tabId, at: now }));
    const back = readDailyOwner();
    return !!back && back.date === dateStr && back.owner === tabId;
  } catch (e) {
    // Storage refused (private mode, quota). A browser that cannot store the run cannot have
    // two tabs fighting over a stored run either, so play on rather than lock the day out.
    return true;
  }
}
// Hand the day back. Only ever removes OUR claim: a tab whose claim already went stale and
// was taken over must not delete the new holder's on its way out.
export function releaseDailyRun(tabId) {
  try {
    const held = readDailyOwner();
    if (held && held.owner === tabId) localStorage.removeItem(DAILY_OWNER_KEY);
  } catch (e) { /* ignore */ }
}
// Is a live claim on `dateStr` held by someone other than `tabId`? Read-only, for the dev
// panel and for anything that wants to describe the state without taking it.
export function dailyRunHeldByOther(dateStr, tabId, now = Date.now()) {
  const held = readDailyOwner();
  return !!held && held.date === dateStr && held.owner !== tabId && now - held.at < DAILY_OWNER_TTL_MS;
}

// Lifetime daily totals derived from the per-day result keys (the authoritative
// record: saved on every daily completion). The `metrics` counters miss any
// dailies finished before that store existed; these keys don't, so the Stats
// daily figures (the raffle strip's "in all, n perfect") count from here instead.
//   played:   distinct days a daily was completed
//   perfect:  of those, days scored 13/13
export function dailyTotals() {
  let played = 0, perfect = 0;
  const prefix = DAILY_KEY + ".";
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      try {
        const o = JSON.parse(localStorage.getItem(k));
        if (o && typeof o.score === "number") {
          played += 1;
          if (o.score === TOTAL_ROUNDS) perfect += 1;
        }
      } catch (e) { /* skip malformed entry */ }
    }
  } catch (e) { /* ignore */ }
  return { played, perfect };
}

// Every date a daily was completed, as a { "YYYY-MM-DD": score } map. Drawn from
// the same per-day result keys as dailyTotals: the authoritative log. Backs the
// Stats daily calendar (which days get crossed off).
export function dailyPlayedDates() {
  const out = {};
  const prefix = DAILY_KEY + ".";
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const dateStr = k.slice(prefix.length);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
      try {
        const o = JSON.parse(localStorage.getItem(k));
        if (o && typeof o.score === "number") out[dateStr] = o.score;
      } catch (e) { /* skip malformed entry */ }
    }
  } catch (e) { /* ignore */ }
  return out;
}

// The per-day daily fake board (DAILY_BOARD_KEY) is retired; daily now shows a
// personal result + streak + share. Stale dailyBoard.* keys are swept by resetDaily().

/* ---------- Daily streak (consecutive calendar days played) ---------- */
// Key: swiftSongAssociation.dailyStreak  Value: { current, best, lastPlayed }
export const yesterdayOf = (dateStr) => {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};
export function loadDailyStreak() {
  try {
    const raw = localStorage.getItem(DAILY_STREAK_KEY);
    if (raw) { const o = JSON.parse(raw); if (o && typeof o.current === "number") return o; }
  } catch (e) { /* ignore */ }
  return { current: 0, best: 0, lastPlayed: null };
}
export function saveDailyStreak(d) {
  writeJSON(DAILY_STREAK_KEY, d);
}
// Record a completed daily play on `dateStr`. Consecutive days extend the streak;
// a gap resets it to 1. Idempotent for the same day (the one-play gate already
// guarantees one call/day, but guard anyway). Returns the updated record.
// A day EARLIER than the last one played can finish after it: a change of time zone moves
// "today" back, and two tabs either side of midnight can finish in either order. That is not a
// gap, so it never resets anything. The run ending on lastPlayed is counted again off the saved
// days instead (the day just finished is already saved), and only ever grows: the late day may
// be the one that joins two runs into one.
export function bumpDailyStreak(dateStr) {
  const d = loadDailyStreak();
  if (d.lastPlayed === dateStr) return d;
  if (d.lastPlayed && dateStr < d.lastPlayed) {
    const played = dailyPlayedDates();
    let run = 0;
    for (let k = d.lastPlayed; played[k] != null; k = yesterdayOf(k)) run++;
    d.current = Math.max(d.current, run);
    d.best = Math.max(d.best, d.current);
    saveDailyStreak(d);
    return d;
  }
  d.current = d.lastPlayed === yesterdayOf(dateStr) ? d.current + 1 : 1;
  d.best = Math.max(d.best, d.current);
  d.lastPlayed = dateStr;
  saveDailyStreak(d);
  return d;
}
// The streak as it stands *today*: alive only if the last play was today or
// yesterday, otherwise the run is broken (current shown as 0, best preserved). A last play
// AHEAD of today is alive too: that is a zone moved west after playing, not a missed day.
export function effectiveDailyStreak(today) {
  const d = loadDailyStreak();
  if (!d.lastPlayed) return { current: 0, best: d.best, lastPlayed: null, playedToday: false };
  const alive = d.lastPlayed >= yesterdayOf(today);
  return { current: alive ? d.current : 0, best: d.best, lastPlayed: d.lastPlayed, playedToday: d.lastPlayed === today };
}

// A day's bead (see recentDailyAlbums) takes the album the player got the most songs
// right from that day. Ties go to whichever album got there first in the run, so the
// answer is order-independent rather than depending on object key order. A day with
// nothing right has no album at all; a streak counts days PLAYED, not days scored,
// so that is a real state, not something to colour in with a lie.
function dominantDailyAlbum(roundResults, roundAlbums) {
  const count = new Map(), firstAt = new Map();
  for (let i = 0; i < roundResults.length; i++) {
    const a = roundAlbums[i];
    if (!roundResults[i] || !a) continue;
    count.set(a, (count.get(a) || 0) + 1);
    if (!firstAt.has(a)) firstAt.set(a, i);
  }
  let best = null;
  for (const [a, n] of count) {
    if (!best || n > best.n || (n === best.n && firstAt.get(a) < best.at)) best = { a, n, at: firstAt.get(a) };
  }
  return best ? best.a : null;
}
// The daily ticket's streak strand: up to `n` consecutive played days ending at `endDate`
// (inclusive), oldest to newest, each entry the day's dominant album (or null). Stops
// at the first missing day: a streak is consecutive by definition, so a gap ends the
// walk rather than being skipped over. No storage schema change: every input here is
// already on disk in the per-day result saveDailyResult writes.
export function recentDailyAlbums(endDate, n) {
  const out = [];
  let d = endDate;
  for (let i = 0; i < n; i++) {
    const r = loadDailyResult(d);
    if (!r) break;
    out.push(dominantDailyAlbum(r.roundResults || [], r.roundAlbums || []));
    d = yesterdayOf(d);
  }
  return out.reverse();
}

/* ---------- Today, in the daily's time zone ----------
   "YYYY-MM-DD" for now in the zone Settings picked for the daily ("auto" is the device's own),
   the same day app.js's todayKey() reads. The desk calendar and the cassette are dated surfaces
   that app.js's day-rollover watcher turns on the daily's beat, so they have to read the day in
   the same zone it watches, or a player who has picked a zone sees the pad on a different day
   from the daily and the margin, and left standing a day stale once its own midnight passes. */
export function settingsTodayKey() {
  const tz = loadSettings().timezone;
  try {
    if (tz && tz !== "auto") return new Date().toLocaleDateString("en-CA", { timeZone: tz });
  } catch (e) { /* invalid stored zone, so fall through to the device's own */ }
  return new Date().toLocaleDateString("en-CA");
}

// The day a desk object is dressed for: the dev panel's date override (window.__devDate,
// "YYYY-MM-DD", session-only), so scrubbing the date turns every one of them together, and
// otherwise the daily's own.
export function deskDayKey() {
  const dev = typeof window !== "undefined" && window.__devDate;
  if (dev && /^\d{4}-\d{2}-\d{2}$/.test(dev)) return dev;
  return settingsTodayKey();
}

/* ---------- Settings ---------- */
// DEFAULT_SETTINGS is merged under the stored object, so a newly-added default
// key fills in for existing players without a migration step.
// The settings as they stand when the browser won't keep them (storage blocked or full), as
// customUnkept is for the form: the name and the photo are read back from here, not off `settings`.
let settingsUnkept = null;
const PICTURE = /^data:image\/[\w.+-]+;base64,[\w+/=]+$/;
export function loadSettings() {
  try {
    const raw = settingsUnkept || localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      if (o && typeof o === "object") {
        // The single Pride button became a set of flags, and the rainbow is the one that was
        // being worn under the old id. Migrating here rather than tolerating "pride" at every
        // point of use keeps one spelling of a flag finish in the codebase.
        if (o.masteryButton === "pride") o.masteryButton = "pride-rainbow";
        // Snowfall grew into the Seasons finish and is now its winter, so a notebook wearing
        // it keeps winter pinned. "seasons" (the calendar-following button) is no longer a
        // finish, so it falls back to the default, "".
        if (o.masteryButton === "snow") o.masteryButton = "winter";
        if (o.masteryButton === "seasons") o.masteryButton = "";
        // The bracelet dangle used to be called a charm, which collided with the achievement
        // charms on the same results screen. It is a trinket now; the ids it holds (heart,
        // moon, "random") never changed, only the setting it lives in.
        if (o.masteryCharm !== undefined) {
          if (o.masteryTrinket === undefined) o.masteryTrinket = o.masteryCharm;
          delete o.masteryCharm;
        }
        // The daisy and the bow were redrawn as the mirrorball and the champagne coupe.
        if (o.masteryTrinket === "daisy") o.masteryTrinket = "mirrorball";
        if (o.masteryTrinket === "bow") o.masteryTrinket = "coupe";
        // High contrast was a switch that never asked the system. On stays on, and off was only ever
        // its starting place, so it goes to auto.
        if (typeof o.highContrast === "boolean") o.highContrast = o.highContrast ? "on" : "auto";
        // The count after a right answer went from 5 seconds to 3. Every notebook had the 5 written down
        // whether it was chosen or not, so it is moved once; a 5 picked since then is kept.
        if (!o.countdownMoved && o.countdownSecs === 5) o.countdownSecs = 3;
        o.countdownMoved = true;
        // The writing pens left Mastery (the pen on the line follows the page's songs now).
        delete o.masteryPen;
        // Stats always opens on All, and the difficulty is picked there (purgeStatsTab has the other half).
        delete o.defaultStatsTab;
        // The photo goes into a style as it stands, so it is a picture in plain base64, as applyAvatar
        // writes it, or it is nothing.
        if (o.avatar && !(typeof o.avatar === "string" && PICTURE.test(o.avatar))) o.avatar = "";
        return { ...DEFAULT_SETTINGS, ...o };
      }
    }
  } catch (e) { /* ignore */ }
  return { ...DEFAULT_SETTINGS };
}
export function saveSettings(s) {
  const raw = JSON.stringify(s);
  try { localStorage.setItem(SETTINGS_KEY, raw); settingsUnkept = null; } catch (e) { settingsUnkept = raw; }
}

/* ---------- Data management (export / import / reset) ---------- */
// Every key this app writes lives under APP_PREFIX; these helpers operate on that
// namespace only, so a backup never drags in unrelated localStorage.
function appKeys() {
  const keys = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(APP_PREFIX)) keys.push(k);
    }
  } catch (e) { /* storage blocked: nothing is kept, so there is nothing to list */ }
  return keys;
}
// Remove a key family: the exact key plus any "<base>.<suffix>" variants
// (e.g. highscores + highscores.hard + highscores.inf-3lives-easy).
function removeByPrefix(base) {
  for (const k of appKeys()) if (k === base || k.startsWith(base + ".")) localStorage.removeItem(k);
}

// Whether this browser keeps what it is given, asked with a write of its own. Blocked site data and a
// full disk both answer no. (A private window answers yes, and forgets it all when it is shut.)
export function canKeep() {
  const key = APP_PREFIX + "probe";
  try { localStorage.setItem(key, "1"); localStorage.removeItem(key); return true; }
  catch (e) { return false; }
}

// The last export: its day, and the take count then, which unlike the log's length never stops at the
// cap. Null until there has been one. It goes into the file with everything else, so a notebook
// restored from a backup says when that backup was made.
export function loadLastBackup() {
  const o = readBoard(LAST_BACKUP_KEY);
  return /^\d{4}-\d{2}-\d{2}$/.test(o.day) ? { day: o.day, takes: Number(o.takes) || 0 } : null;
}
export function saveLastBackup(day) {
  writeJSON(LAST_BACKUP_KEY, { day, takes: loadTakes().n });
}

// A plain { key: rawString } snapshot of every app key, for a JSON backup.
export function exportData() {
  const out = {};
  // The daily-run claim is this machine's tab bookkeeping, not the notebook. Restoring one
  // into another browser would hand a tab id that does not exist there the run for two
  // minutes, so it stays out of the backup entirely.
  for (const k of appKeys()) if (k !== DAILY_OWNER_KEY) out[k] = localStorage.getItem(k);
  return out;
}
// What a snapshot holds, in games finished and charms earned: a backup file, or exportData() for the
// notebook here, so both sides of a restore are counted the same way. A charm an old file keeps under a
// name it has since lost is counted under its new one, and a cut one is not counted.
export function notebookFigures(data) {
  const read = (k) => { try { const o = JSON.parse(data[k]); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } };
  const games = Object.keys(data).filter((k) => k === STATS_KEY || k.startsWith(STATS_KEY + "."))
    .reduce((n, k) => n + (Number(read(k).played) || 0), 0)
    // a Daily keeps no stats board, only its day
    + Object.keys(data).filter((k) => k.startsWith(DAILY_KEY + ".") && typeof read(k).score === "number").length;
  const earned = new Set(Object.keys(read(ACH_KEY)).map(currentAchId));
  return { games, charms: ACHIEVEMENTS.filter((a) => earned.has(a.id)).length };
}
/* A backup can come from anybody, and the pages print a good deal of what they read back: a score, a date,
   a count of plays. Words are escaped where they are printed, but a number is trusted to be one, and in a
   file made by hand it can be a line of markup. So markup is taken apart here, at the one door everything
   comes in by: a < that could open a tag, and an = that could give a tag an attribute, turn into the wide
   signs that look like them and do nothing. "I <3 you" and the song "u + me = ˂3" are left as they are,
   and so is every entry with nothing in it to change, to the byte. */
function plainText(s) {
  if (PICTURE.test(s)) return s;
  const safe = s.replace(/<(?![\s\d])/g, "＜");
  return /["'`]|(?:^|[^a-z])on[a-z]+\s*=/i.test(safe) ? safe.replace(/=/g, "＝") : safe;
}
function plainEntry(raw) {
  if (!/[<=]|\\u003[cd]/i.test(raw)) return raw;
  let held, changed = false;
  try { held = JSON.parse(raw); } catch (e) { return plainText(raw); }   // a bare word, as a few entries are
  const text = (s) => { const safe = plainText(s); if (safe !== s) changed = true; return safe; };
  const walk = (v) => typeof v === "string" ? text(v)
    : Array.isArray(v) ? v.map(walk)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [text(k), walk(x)]))
    : v;
  const plain = walk(held);
  return changed ? JSON.stringify(plain) : raw;
}
// Restore from such a snapshot. Only keys in the app namespace are written.
// Returns the number of keys restored. A storage failure rolls back the keys already
// written and is reported to the caller, so a partial backup never looks like a success.
export function importData(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return 0;
  const entries = Object.entries(obj).filter(([k, v]) =>
    k.startsWith(APP_PREFIX) && k !== DAILY_OWNER_KEY && typeof v === "string")
    .map(([k, v]) => [plainText(k), plainEntry(v)]);
  const before = new Map(entries.map(([k]) => [k, localStorage.getItem(k)]));
  // The two void stamps say "the run log before this moment is not this board's". A backup made
  // before a void carries no stamp, and restoring it is the undo: left standing, the stamp hid
  // every restored row from Stats (and Infinite read the restored finishes as DNFs). A stamp the
  // backup does carry is written like any other key. Only a backup that brings its own run log
  // can lift one: the stamp is a statement about the rows in the log. So is the take count, which
  // numbered a restored log off the one it replaced when the backup was older than the count.
  const has = (k) => Object.prototype.hasOwnProperty.call(obj, k);
  const stale = typeof obj[HISTORY_KEY] === "string"
    ? [STATS_VOIDED_KEY, LOG_VOIDED_KEY, TAKES_KEY].filter((k) => !Object.prototype.hasOwnProperty.call(obj, k) && localStorage.getItem(k) !== null)
    : [];
  // The one-time backfills (each mode's best into Records, the boards into the randomiser's ledger)
  // have always run by now, on this notebook's boards. A backup from before either store existed
  // brings boards that still need them, so their marks go too and the reload runs them again. Not
  // the Records one over a Records void still standing here, which it would undo.
  if (entries.some(([k]) => k === STATS_KEY || k.startsWith(STATS_KEY + "."))) {
    const voided = runLogVoided() && !stale.includes(LOG_VOIDED_KEY);
    for (const k of voided ? [RANDOM_KEY] : [RECORDS_MIGRATED_KEY, RANDOM_KEY]) {
      if (!has(k) && localStorage.getItem(k) !== null) stale.push(k);
    }
  }
  // The caught words are read against the tally's misses, so a tally from before they were kept is
  // read as any older notebook's is, and not against the catches of the one it replaces.
  if (has(TALLY_KEY) && !has(WORD_CAUGHT_KEY) && localStorage.getItem(WORD_CAUGHT_KEY) !== null) stale.push(WORD_CAUGHT_KEY);
  const staleBefore = new Map(stale.map((k) => [k, localStorage.getItem(k)]));
  const written = [];
  try {
    for (const [k, v] of entries) {
      if (v === before.get(k)) continue;
      localStorage.setItem(k, v);
      written.push(k);
    }
    for (const k of stale) localStorage.removeItem(k);
  } catch (e) {
    // Remove imported values first to recover the space the original values occupied.
    // Untouched keys, including the write that failed, keep their original contents.
    for (const k of written) localStorage.removeItem(k);
    for (const k of written) if (before.get(k) !== null) localStorage.setItem(k, before.get(k));
    for (const [k, v] of staleBefore) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    throw e;
  }
  if (Object.prototype.hasOwnProperty.call(obj, DAILY_STREAK_KEY)) rejoinDailyStreak();
  if (typeof obj[HISTORY_KEY] === "string") markBoardsOffLog(obj);
  if (has(GUEST_KEY) && !has(GUEST_SONGS_KEY)) noteOldGuestRuns(loadGuests());
  return entries.length;
}
// An Infinite board the backup has no copy of stays, while the log that held its runs is replaced.
// Its played count can't be read against that log to recover old quits any more: every run it
// finished would come back as one left part-way (infiniteTabHTML).
function markBoardsOffLog(backup) {
  const prefix = STATS_KEY + ".inf-";
  for (const k of appKeys()) {
    if (!k.startsWith(prefix) || typeof backup[k] === "string") continue;
    const mode = k.slice(STATS_KEY.length + 1), s = loadStats(mode);
    if (s.played && !s.offLog) saveStats({ ...s, offLog: true }, mode);
  }
}
// A restore lays the backup's days in beside the ones played here since it was made, but its streak
// over the one that counted them. Left ending on the backup's last day, the next Daily read the
// days between as missed and started again at one. Carried on through the days that are saved.
function rejoinDailyStreak() {
  const d = loadDailyStreak(), played = dailyPlayedDates();
  const latest = Object.keys(played).sort().pop();
  if (!latest || (d.lastPlayed && latest <= d.lastPlayed)) return;
  let run = 0, day = latest;
  for (; played[day] != null && day !== d.lastPlayed; day = yesterdayOf(day)) run++;
  d.current = day === d.lastPlayed ? d.current + run : run;
  d.best = Math.max(d.best || 0, d.current);
  d.lastPlayed = latest;
  saveDailyStreak(d);
}

// Per-category resets (the danger zone). Each clears one family of keys.
// Sweeps the records, the run history, and the dormant legacy fake-celebrity board.
export function resetRecords() {
  removeByPrefix(RECORDS_KEY);
  // Resetting records leaves stats intact. Keep the legacy migration retired, otherwise
  // the next load silently recreates every erased best from those untouched stats.
  try { localStorage.setItem(RECORDS_MIGRATED_KEY, "1"); } catch (e) { /* ignore */ }
  try { localStorage.setItem(LOG_VOIDED_KEY, "1"); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(HISTORY_KEY); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(TAKES_KEY); } catch (e) { /* ignore */ }   // the takes start again at one with the log
  removeByPrefix(HS_KEY);
}
// When Stats was last voided. The run log is Records' and survives the void, so the Stats page
// reads only the rows written since (statsHistory in app.js). A sibling of the boards' keys, not
// one of them, so the next void's removeByPrefix leaves it for this to overwrite.
const STATS_VOIDED_KEY = STATS_KEY + "-voidedAt";
export function statsVoidedAt() {
  try { return localStorage.getItem(STATS_VOIDED_KEY) || ""; } catch (e) { return ""; }
}
export function resetStatsAll() {
  // Some fields of the metrics object are not stats at all but the running set behind a
  // charm (the page marks poked, the self-titled words, the plots and the glossary words read), and
  // resetAchievements is the void that owns them. Wiping them here took a player's progress toward
  // those charms back to nothing for voiding their scores.
  const m = loadMetrics();
  removeByPrefix(STATS_KEY);
  try { localStorage.removeItem(METRICS_KEY); } catch (e) { /* ignore */ }
  if (m.gravesRead || m.glossRead || Object.keys(m.marksTapped || {}).length || Object.keys(m.selfTitled || {}).length) {
    saveMetrics({ ...loadMetrics(), marksTapped: m.marksTapped || {}, selfTitled: m.selfTitled || {},
      ...(m.gravesRead && { gravesRead: m.gravesRead }), ...(m.glossRead && { glossRead: m.glossRead }) });
  }
  try { localStorage.setItem(STATS_VOIDED_KEY, new Date().toISOString()); } catch (e) { /* ignore */ }
}
// Clears the charms AND every ledger that only exists to feed one: otherwise a reset leaves
// the breadth charms instantly re-earnable off records the player is being told were wiped.
export function resetAchievements() {
  try {
    localStorage.removeItem(ACH_KEY);
    localStorage.removeItem(TYPES_KEY);
    localStorage.removeItem(BREADTH_KEY);
    localStorage.removeItem(WEEKDAYS_KEY);
    localStorage.removeItem(DATES_KEY);
    localStorage.removeItem(DAY_TYPES_KEY);
    localStorage.removeItem(DICE_KEY);
  } catch (e) { /* ignore */ }
  try { localStorage.removeItem(WORD_RECENT_KEY); } catch (e) { /* ignore */ }   // Change Of Heart's
  try { localStorage.removeItem(FOUND_KEY); } catch (e) { /* ignore */ }
  // More ledgers that exist only for a charm, kept in the metrics object: the page marks
  // poked, the self-titled words, the plots and glossary words read, and the two cross-run streaks. Left standing,
  // each charm re-awards itself on the next load or the next answer.
  const m = loadMetrics();
  if (Object.keys(m.marksTapped || {}).length || Object.keys(m.selfTitled || {}).length ||
      m.gravesRead || m.glossRead || m.correctRunStreak || m.noTimeoutStreak) {
    delete m.gravesRead;
    delete m.glossRead;
    m.marksTapped = {};
    m.selfTitled = {};
    m.correctRunStreak = 0;
    m.noTimeoutStreak = 0;
    saveMetrics(m);
  }
}
export function resetTally() {
  try { localStorage.removeItem(TALLY_KEY); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(WORD_SONGS_KEY); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(WORD_RECENT_KEY); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(WORD_CAUGHT_KEY); } catch (e) { /* ignore */ }
  // Emptied, not removed: with no record at all the next run would take every guest played for one from before
  // the songs were kept, and say so on the page.
  try { if (localStorage.getItem(GUEST_SONGS_KEY) !== null) writeJSON(GUEST_SONGS_KEY, {}); } catch (e) { /* ignore */ }
}
export function resetDaily() {
  try { localStorage.removeItem(DAILY_STREAK_KEY); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(DAILY_FRIEND_KEY); } catch (e) { /* ignore */ }
  removeByPrefix(DAILY_KEY);
  removeByPrefix(DAILY_PROGRESS_KEY);
  removeByPrefix(DAILY_BOARD_KEY);
  try { localStorage.removeItem(DAILY_OWNER_KEY); } catch (e) { /* ignore */ }
}
// Runs a void and hands back the way to undo it: every entry it changed goes back as it was, and the
// marks it left (when Stats was voided, that the run log was) come off again.
export function undoable(wipe) {
  const read = () => new Map(appKeys().map((k) => [k, localStorage.getItem(k)]));
  const before = read(), unkept = settingsUnkept;
  wipe();
  const after = read(), resetUnkept = settingsUnkept !== unkept;   // settings the browser would not keep are held in memory
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter((k) => before.get(k) !== after.get(k));
  return () => {
    if (resetUnkept) settingsUnkept = unkept;
    for (const k of changed) if (!before.has(k)) localStorage.removeItem(k);
    for (const k of changed) if (before.has(k)) localStorage.setItem(k, before.get(k));
  };
}
// Wipe everything (settings included). Caller should reload afterward.
export function clearAllData() { for (const k of appKeys()) localStorage.removeItem(k); }
