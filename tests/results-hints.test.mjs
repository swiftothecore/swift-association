// What a finished run says about its hints: in the row under the score, in the list of pages, aloud, and in the
// saved picture. A page can take three hints, so the count is of pages, and only one press is "a hint".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as util from "../js/util.js";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const HINTED = [undefined, 3, false, 1];   // as a run leaves it: three on page two, a swapped word on page three

test("each press is kept on its page, and the page is counted once", () => {
  const env = { roundClockPending: false, hintsAllowed: () => true, hintTier: 0, roundHintSong: { title: "t", lyrics: "l" }, roundHinted: [], round: 2, hintsUsed: 0,
    hintBudgetLeft: 4, hintBudgetActive: () => true, albumHintLadder: () => false };
  const { useHint } = lift(APP, "useHint", env);
  useHint(); useHint(); useHint(); useHint();   // the fourth has nothing left to give
  assert.equal(env.roundHinted[1], 3);
  assert.equal(env.hintsUsed, 1);
  assert.equal(env.hintBudgetLeft, 1, "and only what was given is spent");
});

test("Album Focus skips a step, and its first press is still one hint", () => {
  const env = { roundClockPending: false, hintsAllowed: () => true, hintTier: 0, roundHintSong: { title: "t", lyrics: "l" }, roundHinted: [], round: 1, hintsUsed: 0,
    hintBudgetActive: () => false, albumHintLadder: () => true };
  lift(APP, "useHint", env).useHint();
  assert.deepEqual([env.hintTier, env.roundHinted[0]], [2, 1]);
});

const row = (roundHinted, gameType = "classic") => lift(APP, ["tallyTail", "pagesHinted"], { roundHinted, gameType, hintsUsed: 9, verseBonus: 0, fmtTime: String }).tallyTail(12).map((c) => `${c.v} ${c.l}`);
test("the row under the score counts pages, and is silent after a run with no hints", () => {
  assert.deepEqual(row([]), ["12 time taken"]);
  assert.deepEqual(row([false, false]), ["12 time taken"]);
  assert.deepEqual(row([undefined, 3]), ["12 time taken", "1 page hinted"]);
  assert.deepEqual(row(HINTED), ["12 time taken", "2 pages hinted"]);
});

test("Pocket Hints on Choose Your Path is counted as any other help is, and a swapped word's hint is not", () => {
  assert.deepEqual(row(HINTED, "challenge"), ["12 time taken", "2 pages hinted"]);
  assert.match(app, /roundHinted\[round\] = false;/, "a swap clears the page it leaves");
});

test("one press is a hint, and two on one page are hints", () => {
  const says = (roundHinted) => lift(APP, "withHints", { roundHinted }).withHints();
  assert.equal(says([undefined, 1]), "with a hint");
  assert.equal(says([true]), "with a hint", "as the dev tools leave it");
  assert.equal(says([undefined, 2]), "with hints");
  assert.equal(says([1, 1]), "with hints");
  assert.equal(app.match(/\$\{withHints\(\)\}/g).length, 2, "an album's page and a guest's");
});

function details(results, hinted, env = {}) {
  const els = {}, el = (id) => (els[id] ||= { hidden: false, textContent: "", innerHTML: "", addEventListener() {}, setAttribute() {}, classList: { toggle() {} }, querySelectorAll: () => [] });
  lift(APP, ["renderBraceletDetails", "missFits"], { ...util, $: el, document: { querySelector: () => null }, TOTAL_ROUNDS: 13, gameType: "classic", currentMode: {}, roundWords: results.map(() => "love"), roundSongs: results.map((ok) => ok && "Love Story"),
    roundTimes: results.map(() => 2), roundMultiNamed: [], roundImpostorAct: [], IMPOSTOR_ACTS: {}, recapPool: [], wroteOnMisses: () => results.map((ok) => (ok ? null : false)), clauseSpans: String, recapSong: String,
    braceletFilledCount: (r) => r.length, braceletFinish: () => "clear", braceletTrinketId: () => null, commonRuleActive: () => false, comboRuleActive: () => false, newSongRuleActive: () => false, sungOnlyRun: () => false,
    customInfinite: () => false, albumPalette: () => ({}), BRACELET_FINISH_COPY: {}, BRACELET_TRINKET_COPY: {}, beadPreviewSVG: () => "", verdictMark: () => "", ...env })
    .renderBraceletDetails(results, results.map(() => "Fearless"), { hinted });
  return { said: els.braceletSummary.textContent, rows: els.braceletRecap.innerHTML.split("<li ").slice(1).map((r) => (r.match(/bracelet-recap-meta[^>]*>([^]*?)<\/div>/) || [])[1] || "") };
}
test("each page says how many hints it took, a missed one too", () => {
  const { rows } = details([true, true, false, true], [undefined, 3, 1, true]);
  assert.doesNotMatch(rows[0], /hint/);
  assert.match(rows[1], /3\u00a0hints\u00a0used/);
  assert.match(rows[2], /\bhint\u00a0used/);
  assert.match(rows[3], /· hint\u00a0used/, "as the dev tools leave it");
});

test("a missed page names what would have fit, and then its hints in brackets", () => {
  const { rows } = details([false, false], [2, 0], { validSongs: () => [{ title: "Love Story" }], oneVersionEach: (x) => x, isAlbumAnswer: () => false, wordProximity: () => 0, dailySeed: () => 0, effectiveStrict: () => true, effectiveNoTitle: () => false });
  assert.match(rows[0], /Love Story<\/b> fits \(2\u00a0hints\u00a0used\)$/);
  assert.match(rows[1], /Love Story<\/b> fits$/);
});

test("a run whose only hinted page was missed still says so aloud", () => {
  assert.match(details([true, false], [undefined, 1]).said, /· 1 hinted\.$/);
  assert.doesNotMatch(details([true, false], []).said, /hinted/);
});

test("the pages an endless Custom run is told by are named, as Infinite's are", () => {
  assert.match(details([true, false], [], { gameType: "custom", customInfinite: () => true }).said, /1 named/);
  assert.match(details([true, false], [], { gameType: "custom" }).said, /1 correct/);
});

const card = (env) => {
  const meta = lift(APP, ["buildCardMeta", "pagesHinted"], { window: {}, document: { body: { dataset: {} }, documentElement: { dataset: {} } }, $: () => ({ innerHTML: "" }), todayKey: () => "2026-12-28", fmtClock: () => "1:00 PM", fmtTime: String, tallyTime: () => 12,
    TOTAL_ROUNDS: 13, GAMETYPE_LABELS: { classic: "Classic" }, gameType: "classic", currentMode: { label: "Relaxed" }, roundResults: Array(13).fill(true), roundHinted: [], hintsUsed: 9, verseBonus: 0,
    runOfferedHints: () => false, perkHints: false, settings: {}, customPreset: null, ...env }).buildCardMeta();
  return { head: meta.headline.map((x) => `${x.v} ${x.l}`), stats: meta.stats.map((x) => `${x.v} ${x.l}`).filter((x) => /hint|named/.test(x)) };
};
test("the picture counts what the page counts, in the same words", () => {
  assert.deepEqual(card({ roundHinted: HINTED }).stats, ["2 pages hinted"]);
  assert.deepEqual(card({ roundHinted: [2] }).stats, ["1 page hinted"]);
});

test("the picture has a 0 only for a run that offered hints", () => {
  assert.deepEqual(card({}).stats, []);
  assert.deepEqual(card({ runOfferedHints: () => true }).stats, ["0 hints used"]);
  assert.deepEqual(card({ gameType: "daily", dailyShareTime: 12, runOfferedHints: () => true }).stats, []);
  assert.deepEqual(card({ gameType: "ruthless", ruthlessCard: { secs: 50, named: 7, pages: 10 }, roundHinted: HINTED, runOfferedHints: () => true }).stats, [], "the last main run's hints are not its own");
});

test("an endless Custom run leads with its pages, on the page and in the picture", () => {
  const { head, stats } = card({ gameType: "custom", customInfinite: () => true, roundResults: [true, true, false] });
  assert.equal(head[0], "3 pages reached");
  assert.deepEqual(stats, ["2/3 songs named"], "whoever is sent the picture was not there for the first number");
  assert.equal(card({ gameType: "custom", customInfinite: () => true, roundResults: [false] }).head[0], "1 page reached");

  const end = (roundResults, score, endless = true) => { let told; lift(APP, "endCustom", { gameType: "custom", customInfinite: () => endless, customSessionLen: roundResults.length, roundResults, score, devNoLog: true, TOTAL_ROUNDS: 13,
    currentMode: { lives: 1 }, customPreset: null, tallyTail: () => [], setFinalTally: (n, cells, unit) => { told = [n, unit.of ? `/ ${unit.of}` : unit, ...cells.filter(Boolean).map((c) => `${c.v} ${c.l}`)]; } }).endCustom(); return told; };
  assert.deepEqual(end([true, true, false], 2), [3, "pages reached", "2 named"]);
  assert.deepEqual(end([false], 0), [1, "page reached", "0 named"]);
  assert.deepEqual(end([true, true, false], 2, false), [2, "/ 3"], "a run with an end is out of its pages");
});

test("a new best leaves the hints to the row under it", () => {
  const banner = app.match(/showNewBestBanner\([^\n]*/g).join("\n");
  assert.doesNotMatch(banner, /hintCountLabel|hintsUsed/);
});
