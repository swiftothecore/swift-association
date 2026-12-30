// The one line that points at the picture keys after a big, rare run (offerNudge in js/app.js): which run gets which line, and how often.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), APP = "../../js/app.js";
const DAY = 864e5, NOW = Date.parse("2026-12-29T15:30:00Z");
const RULES = app.slice(app.indexOf("const NUDGE_KEY ="), app.indexOf("// { at: { id: when it was said }"));

// A finished run, and the line it gets ("" for none). `kept` is what the notebook holds, and what is written goes back into it.
function ended(run = {}, kept = {}) {
  const env = { APP_PREFIX: "p.", STUDIO_ALBUMS: Array(12), CHALLENGES: Array(33), GUESTS: Array(9), TOTAL_ROUNDS: 13, countWord: (n) => ({ 12: "twelve", 9: "nine" })[n],
    gameType: "classic", newlyUnlocked: [], quiltDone: null, guestsDone: false, roundResults: Array(92), dailyRunDate: "2026-12-29", todayKey: () => "2026-12-29", streak: 0, history: 40,
    loadDailyStreak: () => ({ current: env.streak }), loadHistory: () => Array(env.history), dailyResultIsSealed: () => env.sealed, devNoLog: false, archivedDailyDate: null, sealed: false, nudgeUp: false, up: "",
    localStorage: { getItem: () => kept.json ?? null, setItem: (_, v) => { kept.json = v; } }, writeNudge: (said) => { env.up = said.join(" "); }, Date: class extends Date { constructor(t = NOW) { super(t); } static now() { return NOW; } }, ...run };
  Object.assign(env, new Function("env", `with (env) { ${RULES} return { NUDGE_KEY, NUDGE_APART, NUDGE_TRIES, NUDGES, setDone }; }`)(env));
  const f = lift(APP, ["readNudges", "writeNudges", "offerNudge", "nudgeTaken"], env);
  f.offerNudge();
  return { said: env.up, kept, set: env.setDone(), take: f.nudgeTaken };
}
const daily = (streak, over) => ({ gameType: "daily", streak, ...over }), first13 = { newlyUnlocked: ["perfect-13"] };
const gold = { quilt: [{ perfect: true }] }, sewn = { quilt: [{ perfect: true }, { perfect: false }] };

test("each run gets its own line, and an ordinary one gets none", () => {
  for (const [run, said, set = ""] of [
    [{}, ""], [first13, "Your first 13 out of 13. Show somebody."],
    [{ gameType: "album", quiltDone: sewn }, "All twelve sewn in. Show somebody the quilt.", "quilt"], [{ gameType: "album", quiltDone: gold }, "All twelve in gold. Show somebody the quilt.", "quilt"],
    [{ gameType: "challenge", newlyUnlocked: ["defeat-every-challenge"] }, "All 33 beaten. Show somebody the seals.", "seals"], [{ gameType: "guest", guestsDone: true }, "All nine let you in. Show somebody the list.", "guests"],
    [{ newlyUnlocked: ["answer-every-catalogue-song"] }, "Every song she’s released. Show somebody.", "songs"],
    [{ gameType: "infinite", newlyUnlocked: ["reach-round-89-infinite"] }, "You got to page 92. Somebody should see this."],
    [daily(30), "30 days in a row. That’s worth showing."], [daily(100), "100 days in a row. That’s worth showing."], [daily(31), ""], [daily(29), ""],
    // A set finished some other day belongs to the run that finished it.
    [{ quiltDone: gold }, ""], [{ guestsDone: true }, ""],
  ]) { const got = ended(run); assert.deepEqual([got.said, got.set], [said, set]); }
});

test("where two fall on one run the rarer is said, and the picture is of what it says", () => {
  const both = ended({ gameType: "album", quiltDone: sewn, newlyUnlocked: ["answer-every-catalogue-song"] });
  assert.deepEqual([both.said.slice(0, 10), both.set], ["Every song", "songs"]);
  const later = ended(daily(30, first13), both.kept);
  assert.equal(later.said, "", "and the other is dropped");
  assert.equal(ended(daily(30, first13)).said, "30 days in a row. That’s worth showing.");
});

test("never on a first run, a sealed Daily, a day reopened later, or a dev run", () => {
  assert.equal(ended({ ...first13, history: 1 }).said, "");
  for (const why of [{ sealed: true }, { archivedDailyDate: "2026-12-29" }, { devNoLog: true }, { dailyRunDate: "2026-12-28" }]) {
    const got = ended(daily(30, why));
    assert.deepEqual([got.said, got.kept.json], ["", undefined], JSON.stringify(why));
  }
});

test("each is said once ever, never two within a fortnight, and after three nobody used there are no more", () => {
  const ago = (days) => new Date(NOW - days * DAY).toISOString(), book = (at, used = 0) => ({ json: JSON.stringify({ at, used }) });
  assert.equal(ended(first13, book({ thirteen: ago(400) })).said, "");
  assert.equal(ended(first13, book({ quilt: ago(13) })).said, "");
  assert.notEqual(ended(first13, book({ quilt: ago(15) })).said, "");
  const three = { quilt: ago(90), seals: ago(60), "days-30": ago(30) };
  assert.equal(ended(first13, book(three)).said, "");
  assert.notEqual(ended(first13, book(three, 1)).said, "", "one was used, so they go on");
  const { kept, take } = ended(first13);
  take(); take();
  assert.equal(JSON.parse(kept.json).used, 1, "one line is used once, however many pictures are taken under it");
  assert.equal(ended(first13, kept).said, "");
});

test("a stored entry that is not one is read as none", () => {
  for (const json of ["null", "7", "{", '{"at":null}', '{"at":"x","used":"y"}']) assert.notEqual(ended(first13, { json }).said, "", json);
});

test("every ending that can have one asks last", () => {
  const end = app.slice(app.indexOf("function endGame() {"), app.indexOf("// The line under the score, asking for a name"));
  for (const path of ["endChallenge();", "endAlbumFocus();", "endGuest();", "renderShareButton(dateStr, dailyResultIsSealed());\n   "]) assert.ok(end.includes(path + " offerNudge();"), path);
  assert.match(end, /offerNudge\(\);\n\}\s*$/);
});
