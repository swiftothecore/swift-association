// The Mastery page: the passport, the skill cards, the reward board and the ways in and out of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { passportHTML, stampCardsHTML, passportGhost, passportTagInk, passportOpens } from "../js/passport.js";
import { rewardBoardHTML, titleFileHTML } from "../js/rewardboard.js";
import { MASTERY_REWARDS, MASTERY_TITLES, MASTERY_TILE_MARKS, MASTERY_MAX_LEVEL, SKILLS } from "../js/config.js";
import { STICKERS } from "../js/stickers.js";

const APP = "../../js/app.js";
const tips = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [i + 1, `Level ${i + 1} · thing ${i + 1}`]));
const PASS = { issued: true, total: 45, gate: 40, level: 5, inCur: 10, span: 100, frac: 0.1, complete: false, step: 350, dates: { 1: "14 AUG 26" }, tips };
const slots = (html) => [...html.matchAll(/<button type="button" class="mpp-slot (\w+)[^"]*" data-stamp-to="(\d+)" aria-label="([^"]*)"([^>]*)>/g)]
  .map(([, state, level, label, rest]) => ({ state, level: +level, label, rest }));
const board = (over = {}) => ({ issued: true, level: 5, frac: 0.4, dates: {}, has: () => false, RANDOM: "random",
  wear: { tape: "", paper: "", trinket: "", button: "", label: "" }, albumColors: {}, superHard: false, superHardLevel: 6,
  brutal: ["one", "two", "three", "four"].map((id) => ({ id, name: id, beaten: false })), stickerHints: false, stickerLevel: 9, stickersLeft: [], stickerTotal: 27,
  secretHints: false, secretLevel: 10, secretsLeft: true, earned: 0, total: 49, miniButton: () => "", nowButton: () => "", arrow: "", ...over });
const file = (over = {}) => titleFileHTML({ view: 0, worn: "", picked: false, signed: true, has: () => false, level: 0, frac: 0, issued: false, dates: {}, ...over });

test("a stamp says out loud whether it has been earned", () => {
  const all = slots(passportHTML(PASS));
  assert.equal(all.length, 13);
  assert.equal(all[0].label, "Level 1, thing 1, stamped 14 Aug 26");
  assert.equal(all[1].label, "Level 2, thing 2, stamped", "earned, on a notebook that never kept the day");
  assert.equal(all[12].label, "Level 13, thing 13, not stamped yet");
});

test("a stamp carries a tooltip only where something can hover", () => {
  assert.ok(slots(passportHTML({ ...PASS, hover: true })).every((s) => s.rest.includes("data-tip=")));
  assert.ok(slots(passportHTML(PASS)).every((s) => !s.rest.includes("data-tip=")));
});

test("every stamp leads to a reward that is on the board", () => {
  const areas = {};
  const env = { MASTERY_STAMP_REWARD: { 1: "tape", 2: "tape", 3: "tape", 4: "paper", 5: "trinket", 6: "hard", 8: "button", 9: "stick", 10: "hint", 12: "words" } };
  const { masteryStampReward } = lift(APP, "masteryStampReward", env);
  const html = rewardBoardHTML(board());
  for (let lv = 1; lv <= MASTERY_MAX_LEVEL; lv++) {
    const area = masteryStampReward(lv);
    areas[area] = true;
    assert.match(html, new RegExp(`class="rw-obj rw-${area}"[^]*?<h4 class="rw-nm" tabindex="-1">`), `level ${lv}`);
  }
  assert.equal(Object.keys(areas).length, 9, "and every object is reached by one");
});

test("an unissued passport counts down to the gate", () => {
  const head = (total) => passportHTML({ ...PASS, issued: false, level: 0, total }).match(/aria-level="3">(.*?)<\/div>/)[1].replace(/<[^>]*>/g, "");
  assert.equal(head(16), "Not yet issued, 24 skill levels to go");
  assert.equal(head(39), "Not yet issued, 1 skill level to go");
});

test("an empty ink bar holds no ink", () => {
  const bar = (total) => passportHTML({ ...PASS, issued: false, level: 0, total }).match(/<div class="mpp-bar">(.*?)<\/div>/)[1];
  assert.equal(bar(0), "");
  assert.match(bar(1), /width:2\.5%/);
});

test("the finished passport says how long the climb took, when it can tell", () => {
  const foot = (climb, dates = { 13: "20 DEC 26" }) => passportHTML({ ...PASS, level: 13, complete: true, dates, climb }).match(/mpp-foot">(.*?)<\/div>/)[1].replace(/<[^>]*>/g, "");
  assert.equal(foot(204), "Issued in full · 20 DEC 26 · 204 days after the first stamp");
  assert.equal(foot(1), "Issued in full · 20 DEC 26 · 1 day after the first stamp");
  assert.equal(foot(0), "Issued in full · 20 DEC 26");
  assert.equal(foot(0, {}), "Every stamp carries the day you earned it.");
  const days = (unlocked) => lift(APP, ["masteryStampDays", "masteryClimbDays"], { MASTERY_REWARDS, MASTERY_MAX_LEVEL,
    localDayKeyOf: (iso) => iso.slice(0, 10), keyDiff: (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5) }).masteryClimbDays({ unlocked });
  const first = MASTERY_REWARDS.find((r) => r.level === 1).id, last = MASTERY_REWARDS.filter((r) => r.level === 13)[0].id;
  assert.equal(days({ [first]: "2026-05-30T10:00:00Z", [last]: "2026-12-20T10:00:00Z" }), 204);
  assert.equal(days({ [last]: "2026-12-20T10:00:00Z" }), 0, "a first stamp with no date");
  assert.equal(days({ [first]: "2026-12-21T10:00:00Z", [last]: "2026-12-20T10:00:00Z" }), 0, "a backfilled first stamp, dated after the last");
});

test("the skill cards count levels, never stamps, and say how to earn more", () => {
  const html = stampCardsHTML({ total: 16, gate: 40, max: 50, maxLevel: 10,
    skills: SKILLS.map((s) => ({ ...s, lvl: 3, frac: 0.5, maxed: false, toNext: 120, ink: "red", inkDay: "red" })) });
  assert.doesNotMatch(html, /stamp a level|SKILL STAMPS/);
  assert.match(html, /120 ink to go/);
  for (const s of SKILLS) assert.ok(s.pays && html.includes(`data-tip="${s.pays}"`), s.id);
});

test("the count in hand is every reward a player is handed, and full only at the last stamp", () => {
  const { handedOver } = lift(APP, "handedOver");
  const all = MASTERY_REWARDS.filter(handedOver);
  assert.ok(MASTERY_TITLES.every((t) => all.includes(t)));
  assert.ok(!all.some((r) => r.id === "btn-gold"), "the gold marker is on everyone's button from the start");
  assert.ok(all.filter((r) => r.level <= 12).length < all.length);
});

test("a title is not called engraved until there is a name for it to be engraved under", () => {
  const worn = { issued: true, level: 7, has: (id) => MASTERY_TITLES[0].id === id, worn: MASTERY_TITLES[0].payload.title };
  const unsigned = file({ ...worn, signed: false }), signed = file(worn);
  assert.match(unsigned, /waiting for your signature/);
  assert.match(unsigned, /data-title-sign>sign your records</);
  assert.match(signed, /engraved on your records/);
  assert.doesNotMatch(signed, /data-title-sign|engraved on your signature/);
});

test("a new player is told the passport comes before any title", () => {
  assert.match(file(), /the passport comes first/);
  assert.match(file({ issued: true, level: 5 }), /2 levels to go/);
});

test("the second rank's tab wears the half of the level 9 stamp that opens titles", () => {
  assert.equal(passportTagInk(9), MASTERY_TILE_MARKS.title);
  assert.equal((passportGhost(9).match(/<circle /g) || []).length, 1);
  assert.doesNotMatch(passportGhost(9), /<ellipse /);
});

test("only the next reward due is inked round in red", () => {
  const traces = (over) => [...rewardBoardHTML(board(over)).matchAll(/rw-(\w+)" style="--o[^]*?(?=<section|$)/g)]
    .filter(([html]) => html.includes('class="mpp-trace"')).map(([, area]) => area);
  assert.deepEqual(traces({ level: 5 }), ["hard"]);
  assert.deepEqual(traces({ level: 1 }), ["tape"]);
  assert.deepEqual(traces({ level: 0, issued: false }), []);
  assert.match(file({ issued: true, level: 6, frac: 0.5 }), /tier0[^]*?class="mpp-trace"[^]*?tier1/);
});

test("each brutal track opens its own challenge, once the tape is open", () => {
  const open = rewardBoardHTML(board({ level: 6, superHard: true }));
  assert.deepEqual([...open.matchAll(/data-open-brutal="(\w+)"/g)].map((m) => m[1]), ["one", "two", "three", "four"]);
  assert.match(open, /take one on/);
  assert.doesNotMatch(rewardBoardHTML(board()), /data-open-brutal/);
  const beaten = board({ level: 6, superHard: true });
  beaten.brutal.forEach((c) => { c.beaten = true; });
  assert.match(rewardBoardHTML(beaten), /play one again/);
});

test("the sticker sheet's door counts the shapes it has no room for", () => {
  const door = (n) => rewardBoardHTML(board({ level: 9, stickerHints: true, stickersLeft: STICKERS.slice(0, n) })).match(/data-open-sticker-shelf><span class="cta-run">([^<]*)/)[1];
  assert.equal(door(6), "2 more in the drawer");
  assert.equal(door(4), "open the drawer");
});

test("the results card names everything level 9 brings", () => {
  assert.equal(passportOpens(9), "Sticker hints + titles");
  assert.equal(passportOpens(4), "Paper stock");
});

test("coming back to Mastery hands the keyboard to the door it left by, once", () => {
  const focused = [];
  const door = { attributes: [{ name: "type", value: "button" }, { name: "data-open-brutal", value: "one" }, { name: "data-ink-edge", value: "" }] };
  const env = { CSS: { escape: (s) => s }, activePageTurn: null, masteryDoor: null, screens: { mastery: { classList: { contains: () => true } } },
    $: () => ({ querySelector: (sel) => ({ focus: () => focused.push(sel) }) }) };
  const { leaveMasteryBy, backToMasteryDoor } = lift(APP, ["leaveMasteryBy", "backToMasteryDoor", "focusMasteryAfterTurn"], env);
  let opened = 0;
  leaveMasteryBy(door, () => { opened++; });
  assert.equal(opened, 1);
  backToMasteryDoor();
  backToMasteryDoor();
  assert.deepEqual(focused, ['[data-open-brutal="one"]']);
});

test("Records opened off an unsigned title never backs onto a Mastery that was opened from it", () => {
  const env = { recordsBackTarget: "start", masteryBackTarget: "records", noteDoor() {}, routeTo() {}, renderRecordsPage() {}, flipAwayToScreen() {} };
  const { openRecords } = lift(APP, ["backWithoutLoop", "openRecords"], env);
  openRecords("mastery");
  assert.equal(env.recordsBackTarget, "start");
  env.masteryBackTarget = "start";
  openRecords("mastery");
  assert.equal(env.recordsBackTarget, "mastery");
});

test("coming back signed, with the sign button gone, still lands in the titles", () => {
  const focused = [];
  const env = { activePageTurn: null, masteryDoor: "[data-title-sign]", screens: { mastery: { classList: { contains: () => true } } },
    $: () => ({ querySelector: (sel) => (sel === ".tf-hold.here" ? { focus: () => focused.push(sel) } : null) }) };
  lift(APP, ["backToMasteryDoor", "focusMasteryAfterTurn"], env).backToMasteryDoor();
  assert.deepEqual(focused, [".tf-hold.here"]);
});
