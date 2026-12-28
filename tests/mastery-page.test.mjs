// The Mastery page: the passport, the skill cards, the reward board and the ways in and out of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { lift } from "./helpers/lift.mjs";
import { passportHTML, stampCardsHTML, passportOpens } from "../js/passport.js";
import { REWARD_AREAS, rewardBoardHTML, rewardHTML, rewardKey } from "../js/rewardboard.js";
import { POSTAGE } from "../js/postagelist.js";
import { CHALLENGES, MASTERY_REWARDS, MASTERY_TITLES, MASTERY_MAX_LEVEL, SKILLS } from "../js/config.js";
import { STICKERS } from "../js/stickers.js";

const APP = "../../js/app.js";
const tips = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [i + 1, `Level ${i + 1} · thing ${i + 1}`]));
const PASS = { issued: true, total: 45, gate: 40, level: 5, inCur: 10, span: 100, frac: 0.1, complete: false, step: 350, dates: { 1: "14 AUG 26" }, tips };
const slots = (html) => [...html.matchAll(/<button type="button" class="mpp-slot (\w+)[^"]*" data-stamp-to="(\d+)" aria-label="([^"]*)"([^>]*)>/g)]
  .map(([, state, level, label, rest]) => ({ state, level: +level, label, rest }));
const board = (over = {}) => ({ issued: true, level: 5, frac: 0.4, dates: {}, has: () => false, phone: false, art: (id) => `data-art="${id}"`, RANDOM: "random",
  wear: { tape: "", paper: "", trinket: "", button: "", label: "" }, title: { worn: "", picked: false, name: "" }, albumColors: {}, superHard: false, superHardLevel: 6,
  brutal: ["one", "two", "three", "four"].map((id) => ({ id, name: id, beaten: false })), brutalView: "", stickerHints: false, stickerLevel: 9, stickersLeft: [], stickersFound: [],
  secretHints: false, secretLevel: 10, secrets: [], seed: 3, earned: 0, total: 49, button: "", snowButton: "", december: false, decemberSnow: true, arrow: "", ...over });
const all = { level: 13, has: () => true, superHard: true, stickerHints: true, secretHints: true };
const piece = (name, over) => rewardHTML(name, board(over));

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
    assert.match(html, new RegExp(`class="rw-obj rw-${area}"[^>]*>(?:(?!<section)[^])*?<h4 class="rw-nm" tabindex="-1">`), `level ${lv}`);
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
    $: () => ({ querySelector: (sel) => (sel === '.rw-title .ps-b[aria-pressed="true"]' ? { focus: () => focused.push(sel) } : null) }) };
  lift(APP, ["backToMasteryDoor", "focusMasteryAfterTurn"], env).backToMasteryDoor();
  assert.deepEqual(focused, ['.rw-title .ps-b[aria-pressed="true"]']);
});

/* ---------- The postage ---------- */

test("every stamp the board asks for has been drawn, at both widths, and none is drawn for nothing", () => {
  const asked = new Set();
  const brutal = CHALLENGES.filter((c) => c.tapes === 4 && c.mastery).map((c) => ({ id: c.id, name: c.name, beaten: false }));
  for (const phone of [false, true]) for (const wear of ["", "random"]) for (const c of brutal)
    rewardBoardHTML(board({ ...all, phone, brutal, brutalView: c.id, art: (id) => { asked.add(id); return ""; }, wear: { tape: "", paper: "", trinket: wear, button: wear, label: wear }, title: { worn: "mastermind", picked: !wear, name: "" } }));
  const files = readdirSync(new URL("../postage/", import.meta.url)).map((f) => f.replace(/\.svg$/, ""));
  assert.deepEqual([...asked].sort(), files.sort());
  assert.deepEqual(Object.keys(POSTAGE).sort(), files);
});

test("no two things on the board share an id", () => {
  for (const phone of [false, true]) {
    const ids = [...rewardBoardHTML(board({ ...all, phone, title: { worn: "curator", picked: true, name: "Ann" } })).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
  }
});

test("one stamp a sheet is in use, and an owed one says when it opens and can't be pressed", () => {
  const sheet = piece("paper", { level: 3 });
  assert.equal((sheet.match(/aria-pressed="true"/g) || []).length, 1);
  assert.equal((sheet.match(/, opens at Mastery 4"/g) || []).length, 5);
  assert.doesNotMatch(sheet, /data-reward="/);
  for (const name of ["tape", "paper", "trinket", "title", "button", "words"])
    assert.equal((piece(name, { ...all, title: { worn: "curator", picked: true, name: "" } }).match(/aria-pressed="true"/g) || []).length, 1, name);
});

test("only the next reward due has its postmark inked round in red", () => {
  const traces = (over) => REWARD_AREAS.filter((name) => piece(name, over).includes('class="mpp-trace"'));
  assert.deepEqual(traces({ level: 5 }), ["hard"]);
  assert.deepEqual(traces({ level: 6 }), ["title"]);
  assert.deepEqual(traces({ level: 0, issued: false }), []);
});

test("a title with no name to go under asks for one, and one with a name wears it", () => {
  const worn = { ...all, title: { worn: "curator", picked: true, name: "" } };
  assert.match(piece("title", worn), /data-title-sign/);
  const signed = piece("title", { ...worn, title: { ...worn.title, name: "A <b>" } });
  assert.doesNotMatch(signed, /data-title-sign|<b>/);
  assert.match(signed, /A &lt;b&gt;/);
  assert.doesNotMatch(piece("title"), /data-title-sign/, "nothing to sign for before the first title");
});

test("a brutal track puts its own stamp on the card, and the button plays that one", () => {
  const brutal = [{ id: "one", name: "One", beaten: true }, { id: "two", name: "Two", beaten: false }];
  assert.match(piece("hard", { superHard: true, brutal, brutalView: "two" }), /data-open-brutal="two">take on Two/);
  assert.match(piece("hard", { superHard: true, brutal, brutalView: "one" }), /data-open-brutal="one">play One again/);
  assert.doesNotMatch(piece("hard", { brutal }), /data-open-brutal|data-brutal-view/);
});

test("the sticker page counts the clues it has no room for, and says when there are none left", () => {
  const page = (n, over) => piece("stick", { stickerHints: true, level: 9, stickersLeft: STICKERS.slice(0, n), stickersFound: STICKERS.slice(n), ...over });
  assert.match(page(6), /data-open-sticker-shelf>2 more in the drawer/);
  assert.match(page(6, { phone: true }), /data-open-sticker-shelf>4 more in the drawer/);
  assert.match(page(4), /data-open-sticker-shelf>open the drawer/);
  assert.match(page(0), /every sticker found/);
  assert.doesNotMatch(page(0), /data-open-sticker-shelf|cv-sil/);
});

test("the secret letter gives nothing away until it is earned, and never a charm's name", () => {
  const secrets = Array.from({ length: 9 }, (_, i) => ({ id: `s${i}`, name: `Zebra${i}`, desc: `Whistle at gate ${i}` }));
  for (const phone of [false, true]) {
    assert.doesNotMatch(piece("hint", { phone, secrets }), /Zebra|Whistle|whistle|gate|data-open-secret/);
    const open = piece("hint", { phone, secrets, secretHints: true, level: 10, title: { worn: "", picked: false, name: "Ann" } });
    assert.doesNotMatch(open, /Zebra/);
    assert.match(open, />whistle</);
    assert.match(open, /Dear Ann,/);
    assert.match(open, /data-open-secret-charms/);
  }
  const none = piece("hint", { secretHints: true, level: 10 });
  assert.match(none, /Dear you,/);
  assert.doesNotMatch(none, /data-open-secret-charms/);
});

test("a press only draws the rewards it changed", () => {
  const moved = (over) => REWARD_AREAS.filter((name) => rewardKey(name, board(all)) !== rewardKey(name, board({ ...all, ...over })));
  const wear = board().wear;
  assert.deepEqual(moved({}), []);
  assert.deepEqual(moved({ wear: { ...wear, tape: "dots" } }), ["tape"]);
  assert.deepEqual(moved({ wear: { ...wear, button: "ivy" }, button: "<b>ivy</b>" }), ["button", "words"]);
  assert.deepEqual(moved({ brutalView: "two" }), ["hard"]);
  assert.deepEqual(moved({ phone: true }), REWARD_AREAS);
});

test("the stamps are kept by the service worker, not fetched with the page", async () => {
  const sw = (await import("node:fs")).readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  assert.doesNotMatch(sw.match(/const ASSETS = \[([^]*?)\n\];/)[1].replace(/\/\/.*/g, ""), /postage\//);
  assert.match(sw, /key !== POSTAGE_CACHE/);
  assert.ok(existsSync(new URL("../postage/tape-plain.svg", import.meta.url)));
});

// Old and new side by side for even a moment made the browser scroll to make up for the extra one, and
// every other press threw the page up by a whole reward.
test("picking a stamp leaves the page where it was", async () => {
  const app = await readFile(new URL("../js/app.js", import.meta.url), "utf8");
  const start = app.indexOf("function renderMasteryPage()"), draw = app.slice(start, app.indexOf("\n}\n", start));
  assert.match(draw, /el\.replaceWith\(next\)/);
  assert.doesNotMatch(draw, /insertAdjacentHTML/);
  assert.match(draw, /held\.parentElement\.getBoundingClientRect\(\)\.top - heldAt/);
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /#masteryBody \{ overflow-anchor: none; \}/);
});
