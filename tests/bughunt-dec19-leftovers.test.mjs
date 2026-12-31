// The faults the December slices reported outside their own lines.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const has = (name) => { try { liftSource(APP, name); return true; } catch { return false; } };
const on = (active) => new Proxy({}, { get: (_, k) => ({ classList: { contains: () => k === active } }) });

/* ---------- Quitting a shelf run on its last verdict ---------- */

function quitBonus(over) {
  const went = [];
  const env = {
    $: () => ({ classList: { contains: () => true } }), settings: {}, BONUS_ROUNDS: 10,
    bonusGame: { id: "name-that-song" }, bonusTimed: (g) => !!(g && g.timed), bonusEnded: false, bonusLocked: true,
    bonusEndless: false, bonusDead: false, bonusRound: 10, bonusLog: Array(10).fill({}),
    trackUnderWay: () => false, giveUpTrackRun: () => went.push("given up"),
    leaveBonusGame: () => went.push("left"), nextBonusRound: () => went.push("back cover"), ...over,
  };
  lift(APP, ["armBonusQuit", "quitBonusGame", "bonusRunDecided", "bonusCanStop"].filter(has), env).armBonusQuit();
  return went;
}
test("quitting a shelf run with its last verdict up files the run instead of dropping it", () => {
  assert.deepEqual(quitBonus({}), ["back cover"]);
  assert.deepEqual(quitBonus({ bonusEndless: true, bonusDead: true, bonusRound: 4, bonusLog: [{}, {}, {}, {}] }), ["back cover"]);
});
test("quitting a shelf run that is still being played leaves it", () => {
  assert.deepEqual(quitBonus({ bonusLocked: false, bonusLog: Array(9).fill({}) }), ["left"]);
  assert.deepEqual(quitBonus({ bonusRound: 6, bonusLog: Array(6).fill({}) }), ["left"]);
  assert.deepEqual(quitBonus({ bonusEndless: true, bonusRound: 12 }), ["left"]);
  assert.deepEqual(quitBonus({ bonusGame: { id: "track-by-track", timed: true } }), ["left"], "an album put back before its clock started");
  assert.deepEqual(quitBonus({ bonusGame: { id: "track-by-track", timed: true }, trackUnderWay: () => true }), ["given up"]);
});

/* ---------- Mastery's doors ---------- */

test("a page Mastery opens does not back onto a Mastery that was opened from it", () => {
  for (const [open, dest] of [["openAchievements", "achievements"], ["openChallenges", "challenges"]]) {
    const env = { achievementsBackTarget: "start", challengesBackTarget: "start", masteryBackTarget: dest };
    lift(APP, ["backWithoutLoop", open], env)[open]("mastery");
    assert.equal(env[`${dest}BackTarget`], "start");
    env.masteryBackTarget = "start";
    env[open]("mastery");
    assert.equal(env[`${dest}BackTarget`], "mastery", "an ordinary visit still goes back to Mastery");
  }
});

/* ---------- Readouts left behind ---------- */

test("Lyric Lover's slips line counts a perfect line on the page that earned it", () => {
  const src = liftSource(APP, "submitAnswer");
  const start = src.indexOf("  if (lyricMatch) {\n    lyricLineAnswers++;");
  const block = src.slice(start, src.indexOf("\n  }\n", start) + 4);
  const env = { lyricMatch: { bonus: 1, tier: "perfect", coverage: 1, line: "a b" }, versePlus: true, gameVersePerfect: 5, gameWordPerfect: 5,
    lyricLineAnswers: 0, verseBonus: 0, gameLyricistXp: 0, LYRIC_LEN_REF: 8, LYRIC_TIER_XP: {}, verseKeepsake: [], lyricAnswerSongs: [],
    song: { title: "t", album: "a" }, currentWord: "a", round: 1, unlock() {}, earnPolaroid() {}, noteSungPage() {}, answerClockLeft: 5,
    gameType: "challenge", catalogueCharmsLive: () => true, TEN_MINUTE_SONG: "", sungWholeSong: () => false, answerPasted: false, shownSpan: (line) => ({ line, left: 0 }) };
  let shown = null;
  env.renderChallengeMargin = () => { shown = env.gameVersePerfect; };
  new Function("env", `with (env) {${block}}`)(env);
  assert.equal(shown, 6);
});

test("the last hint shuts a verse gauge that was already lit", () => {
  let read = null;
  const env = { roundClockPending: false, hintsAllowed: () => true, hintTier: 2, roundHintSong: { title: "t", lyrics: "l" },
    roundHinted: [true], round: 1, hintsUsed: 1, hintUrgeTimer: null, rejectAnswered() {}, dismissCoachmark() {}, renderPromptChrome() {}, playSound() {}, applyInputHints() {},
    hintLine: () => "a line", hintSaid: () => "", renderHintBtn() {}, requestAnimationFrame() {}, $: (id) => ({ value: id === "songInput" ? "half a line" : "", classList: { remove() {} } }),
    albumHintLadder: () => false, hintBudgetActive: () => false,
    renderVerseMeter: (t) => { read = { t, tier: env.hintTier }; } };
  lift(APP, "useHint", env).useHint();
  assert.deepEqual(read, { t: "half a line", tier: 3 });
});

test("a Stats calendar left open past midnight is drawn for the new day", () => {
  let forced = null;
  lift(APP, "refreshDateSurfaces", { todayKey: () => "2026-12-20", window: {}, refreshStatsLayout: (f) => { forced = f; } }).refreshDateSurfaces();
  assert.equal(forced, true);
});

test("switching the clock format over the results page reprints the postmark", () => {
  let printed = 0;
  lift(APP, "redrawUnderSettings", { SETTINGS_DRAWN_IN: new Set(["clock"]), screens: on("results"), applyAgainBtnLabel: () => { printed++; } })
    .redrawUnderSettings("clock");
  assert.equal(printed, 1);
});

test("a shelf game opened off a dark challenge's results is not called a dark side", () => {
  const line = (over) => {
    const el = { classList: { toggle() {} }, innerHTML: "" };
    const env = { $: () => el, currentMode: { seconds: 10, label: "Normal" }, screens: on("bonusplay"), gameType: "challenge", challengeDark: true,
      currentChallenge: { name: "Deep Cut" }, challengeTagline: () => "x", bonusGame: null, bonusTimed: () => false, bonusEndless: false,
      BONUS_ROUNDS: 10, bonusSeconds: () => 15, TOTAL_ROUNDS: 13, darkLabel: () => "dark side", plural: (n, w) => `${n} ${w}s`, escapeHtml: (s) => s, ...over };
    lift(APP, "updateTagline", env).updateTagline();
    return el.innerHTML;
  };
  assert.doesNotMatch(line({ bonusGame: { id: "name-that-song" } }), /dark side/);
  assert.match(line({ screens: on("results") }), /dark side/);
});

test("only a phone caps the run's name beside the rule marks", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const rules = [...css.matchAll(/\n( *)\.mode-label \{([^}]*)\}/g)];
  assert.doesNotMatch(rules[0][2], /max-width/, "the row has room for the whole name on a desktop");
  const phone = rules.find((m) => /max-width/.test(m[2]));
  assert.ok(phone, "a phone still has to cap it");
  assert.match(css.slice(css.lastIndexOf("\n@media", phone.index), phone.index), /^\n@media \(max-width: 560px\)/);
});
