import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { rewardBoardHTML } from "../js/rewardboard.js";
import { CHALLENGES, byShelf } from "../js/config.js";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
function source(name) {
  const found = app.match(new RegExp(`function ${name}\\([^]*?\\n}`));
  assert.ok(found, `missing ${name}`);
  return found[0];
}
const classes = (...on) => ({ classList: { contains: (c) => on.includes(c) } });
const CSSstub = { escape: (s) => String(s) };

/* ---------- The reward board ---------- */

function boardD(over = {}) {
  return {
    issued: true, level: 2, frac: 0, dates: {}, has: () => false, phone: false, art: (id) => `data-art="${id}"`,
    wear: { tape: "", paper: "", trinket: "", button: "", label: "" }, title: { worn: "", picked: false, name: "" },
    RANDOM: "random", albumColors: {}, superHard: false, superHardLevel: 6, brutal: [{ id: "one", name: "One", beaten: false }], brutalView: "",
    stickerHints: false, stickerLevel: 9, stickersLeft: [], stickersFound: [], secretHints: false, secretLevel: 10, secrets: [], seed: 0,
    earned: 0, total: 1, button: "", snowButton: "", decemberSnow: true, december: false, arrow: "",
    ...over,
  };
}

test("the plain paper stamp says it is pressed while it is the paper in use, sheet owed or earned", () => {
  const strip = (html) => html.match(/<button[^>]*data-reward-reset="paper"[^>]*>/)[0];
  assert.match(strip(rewardBoardHTML(boardD())), /aria-pressed="true"/);
  // Still true once the set is open, and false when another stock is worn.
  assert.match(strip(rewardBoardHTML(boardD({ has: () => true }))), /aria-pressed="true"/);
  const other = boardD({ has: () => true });
  other.wear.paper = "manila";
  assert.match(strip(rewardBoardHTML(other)), /aria-pressed="false"/);
});

test("the super-hard tape lists its tracks in shelf order, the order its first unbeaten one is found in", () => {
  const ctx = vm.createContext({
    MASTERY_REWARDS: [], MASTERY_REWARD_BY_ID: {}, CHALLENGES, byShelf,
    settings: {}, masteryStampDates: () => ({}), albumPalette: () => ({}), superHardTierOpen: () => true,
    challengeRecord: () => ({}), stickersLeft: () => [], STICKERS: [], postageArt: () => "", _masteryPhone: false, _brutalView: "", firstSuperHardChallenge: () => "", wornTitleValue: () => "", getPlayerName: () => "", dailySeed: () => 0, secretCharmsLeft: () => [],
    finishAttrs: () => "", ctaContentHTML: () => "", wornFinish: () => "", isDecember: () => false,
    todayKey: () => "2026-12-16", activeCtaLabel: () => "", activeButtonFinish: () => "",
    CTA_ARROW: "", COSMETIC_RANDOM: "random",
  });
  vm.runInContext(source("handedOver") + "function masteryStampFrac() { return 0; }" + source("rewardBoardData"), ctx);
  const D = vm.runInContext("rewardBoardData({ unlocked: {} }, 6, true)", ctx);
  const shelf = byShelf(CHALLENGES.filter((c) => c.tapes === 4 && c.mastery)).map((c) => c.name);
  assert.deepEqual(D.brutal.map((t) => t.name), shelf);
  assert.notDeepEqual(shelf, CHALLENGES.filter((c) => c.tapes === 4 && c.mastery).map((c) => c.name),
    "the fixture should still tell shelf order from authoring order");
});

/* ---------- Default difficulty ---------- */

test("Default difficulty applies at launch, and a pick made on the desk survives the trip home", () => {
  const MODES = { easy: { id: "easy" }, medium: { id: "medium" }, hard: { id: "hard" }, relaxed: { id: "relaxed" } };
  const stored = { id: "medium" };
  const ctx = vm.createContext({
    MODES, GAME_TYPES: ["classic"], typeOpen: (g) => g === "classic", pickedGameType: "classic", pickedVariant: "3lives", pickedMode: null,
    settings: { defaultDifficulty: "hard" }, bonusEnded: false, localStorage: { setItem: (_, id) => { stored.id = id; } },
    loadMode: () => MODES[stored.id], DIFF_KEY: "d", firstDeskOn: () => false,
    restoreCorpus() {}, applyFirstDesk() {}, renderTypePicker() {}, renderVariantPicker() {}, applyTypeLayout() {},
    renderModePicker() {}, refreshStartBoard() {}, renderDailyButtonState() {}, renderAnniversaryNote() {},
  });
  vm.runInContext(`var currentMode, gameType, infiniteVariant, challengeDark, customPreset;\n${source("setMode")}\n${source("renderStartPickers")}`, ctx);
  // Boot, as the launch block sets it.
  const boot = app.match(/currentMode = pickedMode = \(settings\.defaultDifficulty[^;]*;/);
  assert.ok(boot, "the launch block no longer seeds pickedMode from the setting");
  vm.runInContext(boot[0] + "\nrenderStartPickers();", ctx);
  assert.equal(vm.runInContext("currentMode.id", ctx), "hard");
  // The player taps Easy, plays (a Daily forces Normal), and comes back to the desk.
  vm.runInContext("setMode('easy'); currentMode = MODES.medium; renderStartPickers();", ctx);
  assert.equal(vm.runInContext("currentMode.id", ctx), "easy");
});

/* ---------- Settings panel ---------- */

test("putting a desk object away, or bringing it back, keeps keyboard focus on that object", () => {
  const ctx = vm.createContext({ CSS: CSSstub });
  vm.runInContext(source("settingsFocusSelector"), ctx);
  ctx.d = { deskThing: "mug" };   // the same on the picture of the desk and on the list of what is away
  assert.equal(vm.runInContext("settingsFocusSelector(d)", ctx), '[data-desk-thing="mug"]');
  ctx.d = { toggle: "sparkles" };
  assert.equal(vm.runInContext("settingsFocusSelector(d)", ctx), '[data-toggle="sparkles"]');
});

function dangerCtx(over = {}) {
  const calls = [];
  const rec = (name) => (...a) => { calls.push(name); };
  const ctx = vm.createContext({
    calls, settingsOverRun: () => false, DEFAULT_SETTINGS: { hideDailyScore: false, masteryTape: "", theme: "light" },
    settings: { hideDailyScore: false, masteryTape: "dots", theme: "dark" },
    screens: { records: classes(), songbook: classes(), achievements: classes(), mastery: classes(), inktray: classes(), albumfocus: classes(), albumdetail: classes(), results: classes() },
    resetRecords: rec("resetRecords"), resetStatsAll: rec("resetStatsAll"), resetTally: rec("resetTally"),
    resetDaily: rec("resetDaily"), saveSettings: rec("saveSettings"), applySettings: rec("applySettings"),
    renderRecordsPage: rec("renderRecordsPage"), renderSongbook: rec("renderSongbook"),
    refreshStartBoard: rec("refreshStartBoard"), updateCardLines() {}, updateBlurb() {}, renderSettingsBody: rec("renderSettingsBody"),
    renderDailyButtonState: rec("renderDailyButtonState"), releaseSealedDailyCharms: rec("releaseSealedDailyCharms"), playSound() {},
    renderMasteryPage: rec("renderMasteryPage"), renderInkTrayPage: rec("renderInkTrayPage"),
    renderAlbumFocusPage: rec("renderAlbumFocusPage"), refreshDateSurfaces: rec("refreshDateSurfaces"),
    revealDailyResult: (day) => calls.push("reveal:" + day), dailyResultIsSealed: () => false,
    dailyPlayedDates: () => ({}), loadDailyResult: () => null, saveDailyResult: rec("saveDailyResult"),
    todayKey: () => "2026-12-16", dailyRunDate: null,
    ...over,
  });
  vm.runInContext(`${source("markDailiesRevealed")}\n${source("releaseDailySeal")}\n${source("performDanger")}`, ctx);
  return ctx;
}

test("voiding the Daily redraws the front page's Daily ticket", () => {
  const ctx = dangerCtx();
  vm.runInContext("performDanger('daily')", ctx);
  assert.ok(ctx.calls.includes("resetDaily"));
  assert.ok(ctx.calls.includes("renderDailyButtonState"), "the ticket kept printing the voided result");
});

test("voiding Settings with the Daily seal on releases the seal the way its switch does", () => {
  const saved = { "2026-12-15": { score: 9, revealed: false, held: ["x"] } };
  const ctx = dangerCtx({
    settings: { hideDailyScore: true },
    dailyResultIsSealed: () => ctx.settings.hideDailyScore === true,
    dailyPlayedDates: () => ({ "2026-12-15": true }),
    loadDailyResult: (d) => saved[d],
    saveDailyResult: (d, v) => { saved[d] = v; },
  });
  vm.runInContext("performDanger('settings')", ctx);
  assert.equal(ctx.settings.hideDailyScore, false);
  assert.equal(saved["2026-12-15"].revealed, true, "a day shown by the reset could be re-sealed later");
  assert.ok(ctx.calls.includes("releaseSealedDailyCharms"), "held charms stayed held");
  assert.ok(ctx.calls.includes("reveal:2026-12-16"), "the sealed result on screen stayed sealed");
  assert.ok(ctx.calls.includes("renderDailyButtonState"));
});

test("voiding Settings redraws an open Mastery, ink tray or Album Focus page with the defaults", () => {
  for (const [screen, render] of [["mastery", "renderMasteryPage"], ["inktray", "renderInkTrayPage"], ["albumfocus", "renderAlbumFocusPage"]]) {
    const ctx = dangerCtx();
    ctx.screens[screen] = classes("active");
    vm.runInContext("performDanger('settings')", ctx);
    assert.ok(ctx.calls.includes(render), `${screen} kept showing the reset picks`);
  }
});

/* ---------- The keepsakes wall ---------- */

test("keeping a print on the desk from the keyboard leaves focus on that print", () => {
  const made = [];
  const cell = (id) => {
    const c = { dataset: { id, state: "earned" }, querySelector: () => null, focused: false };
    c.focus = () => { c.focused = true; ctx.document.activeElement = c; };
    return c;
  };
  const old = cell("p3");
  const body = {
    querySelector: (sel) => {
      if (sel === ".keep-wall") return {};
      const m = sel.match(/data-id="([^"]+)"/);
      return m ? made.find((c) => c.dataset.id === m[1]) : null;
    },
  };
  const ctx = vm.createContext({
    document: { activeElement: old }, CSS: CSSstub, setTimeout,
    deskNow: () => ({ id: "p1", kept: null, phase: "ready" }), loadDeskPrint: () => ({}), saveDeskPrint() {},
    todayKey: () => "2026-12-16", renderDeskPrint() {}, deskOpenOnClose: false, deskHangerSVG: () => "",
    hangKeepsakeWall() {}, landDeskFlights() {}, deskSwapMoves: () => false,
    renderKeepsakesPage: () => { ctx.document.activeElement = null; made.length = 0; made.push(cell("p1"), cell("p3")); },
  });
  vm.runInContext(source("deskWallTap"), ctx);
  ctx.old = old; ctx.body = body;
  vm.runInContext("deskWallTap(old, body)", ctx);
  assert.equal(ctx.document.activeElement, made[1], "focus fell out of the drawer with the old cell");
});

/* ---------- The era card ---------- */

function eraCtx(over = {}) {
  const shown = [];
  const ctx = vm.createContext({
    shown, screens: { start: classes("active"), results: classes() }, settings: { favouriteAlbum: "" },
    coachmarkSeen: () => false, markCoachmark: (id) => shown.push("mark:" + id),
    showOnboardingOverlay: () => shown.push("overlay"), renderEra: () => shown.push("era"),
    firstRunEra: "", document: { querySelector: () => null }, performance: { now: () => 0 },
    eraWaits: false, eraCardDue: false, eraUpAt: 0, totalPlayed: () => 3, ERA_PROMPT_AFTER_GAMES: 3,
    animScale: () => 1, setTimeout: (fn) => { ctx.due = fn; },
    ...over,
  });
  vm.runInContext(["maybeAskEra", "askEraAtHome", "showAskEra"].map((n) => source(n)).join("\n"), ctx);
  return ctx;
}

test("the era card never comes up over the results, where a name may be being typed, and is asked on the front page", () => {
  const ctx = eraCtx();
  vm.runInContext("maybeAskEra()", ctx);
  assert.equal(ctx.due, undefined, "a finished run only leaves word for the front page");
  vm.runInContext("askEraAtHome()", ctx);
  // Off again before it lands, into a run and out to its results: not shown, and not spent.
  ctx.screens = { start: classes(), results: classes("active") };
  ctx.due();
  assert.deepEqual(ctx.shown, [], "the card took focus out of the name being typed");
  ctx.screens = { start: classes("active"), results: classes() };
  vm.runInContext("askEraAtHome()", ctx);
  ctx.due();
  assert.deepEqual(ctx.shown, ["mark:askEra", "overlay", "era"]);
  // Once shown it is not asked for again.
  ctx.due = undefined;
  vm.runInContext("askEraAtHome()", ctx);
  assert.equal(ctx.due, undefined);
  // The front page is what asks.
  assert.match(source("commitScreenPresentation"), /if \(name === "start"\) askEraAtHome\(\);/);
});

test("an era picked in Settings on the way home is not asked for", () => {
  const ctx = eraCtx();
  vm.runInContext("maybeAskEra()", ctx);
  ctx.settings.favouriteAlbum = "Red";
  vm.runInContext("askEraAtHome()", ctx);
  assert.equal(ctx.due, undefined);
});

test("the era card does not open over the keepsakes drawer or Settings, and is not spent doing so", () => {
  const ctx = eraCtx({ document: { querySelector: (sel) => (/#keepsakesModal\.open/.test(sel) ? {} : null) } });
  vm.runInContext("maybeAskEra()\naskEraAtHome()", ctx);
  ctx.due();
  assert.deepEqual(ctx.shown, []);
  ctx.document.querySelector = () => null;
  vm.runInContext("askEraAtHome()", ctx);
  ctx.due();
  assert.deepEqual(ctx.shown, ["mark:askEra", "overlay", "era"], "the next way home asks");
});

/* ---------- The Album Focus ink card ---------- */

test("the Album Focus ink card's chip states the player's own ink, not the day's", () => {
  const ctx = vm.createContext({
    MAST_INK_BY_SLUG: { red: { name: "Red" } }, MAST_SHUFFLE: "shuffle", MAST_SHUFFLE_NAME: "Era ink",
    escapeHtml: (s) => String(s), eraCutFields: () => "<span class=\"era-cut\"></span>",
  });
  vm.runInContext(source("inkPotHTML"), ctx);
  assert.match(vm.runInContext("inkPotHTML('red')", ctx), /class="af-pot-chip" data-ink="red"/);
  assert.match(vm.runInContext("inkPotHTML('')", ctx), /class="af-pot-chip" data-ink="brand"/);
  assert.match(vm.runInContext("inkPotHTML('shuffle')", ctx), /data-ink="shuffle"[^>]*><span class="era-cut">/);
  // Era ink's knockout is keyed on the chip's own ink, not on whatever the body wears today.
  assert.doesNotMatch(css, /body\[data-ink="shuffle"\] \.af-pot-chip/);
  assert.match(css, /\.af-pot-chip\[data-ink="shuffle"\] \.ink-word \{ color: var\(--era-cut\); \}/);
});
