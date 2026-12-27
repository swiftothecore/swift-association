import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { escapeHtml } from "../js/util.js";
import { masteryXpForLevel } from "../js/config.js";
import { loadMastery, saveMastery } from "../js/storage.js";
import { POLAROIDS } from "../js/polaroidlist.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const app = read("../js/app.js");
function source(name, text = app) {
  const found = text.match(new RegExp(`function ${name}\\([^]*?\\n}`));
  assert.ok(found, `missing ${name}`);
  return found[0];
}

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

/* ---------- URL-parameter strippers keep the routed entry's state ---------- */

for (const [name, param] of [["devActive", "dev=1"], ["introSuppressed", "intro=0"], ["maybeStartFromWordParam", "word=x"]]) {
  test(`${name} strips its parameter without wiping the { panel } state openBootRoute reads`, () => {
    const history = {
      state: { panel: "records" },
      replaceState(state, _t, url) { this.state = state; this.url = url; },
    };
    const ctx = vm.createContext({
      URLSearchParams, history, localStorage: new MemoryStorage(),
      location: { pathname: "/records", search: "?" + param, hash: "" },
      DEV_FLAG: "dev", NO_INTRO_FLAG: "nointro", restoreFirstImpressions() {}, introForced: false,
      startFromWord: () => false,
    });
    vm.runInContext(source(name), ctx);
    vm.runInContext(`${name}()`, ctx);
    assert.equal(history.url, "/records");
    assert.deepEqual(history.state, { panel: "records" });
  });
}

/* ---------- The dev panel's service worker check ---------- */

test("the service worker check judges the version the page loaded with, not the newest cache on disk", async () => {
  const dev = read("../js/dev.js");
  const body = dev.match(/const swReport = async \(\) => \{[^]*?\n  \};/);
  assert.ok(body, "missing swReport");
  // A new worker has activated: it deleted the old cache and claimed the page, so disk and
  // sw.js both say v200, while the modules on screen came out of v199 at boot.
  const ctx = vm.createContext({
    navigator: { serviceWorker: { controller: {} } },
    caches: { keys: async () => ["stta-v200"], open: async () => ({ keys: async () => [1, 2, 3] }) },
    fetch: async () => ({ text: async () => 'const CACHE = "stta-v200";' }),
    running: Promise.resolve("stta-v199"),
  });
  vm.runInContext(`${body[0]}\nglobalThis.swReport = swReport;`, ctx);
  const report = await ctx.swReport();
  assert.match(report, /STALE/);
  assert.doesNotMatch(report, /up to date/);
});

/* ---------- The pen egg on a page whose word can't be read ---------- */

test("the pen never comes out on a page whose word is hidden", () => {
  const pens = [];
  const ctx = vm.createContext({
    clearEggs() {}, setPen: (p) => pens.push(p), blueUsedThisRound: true, lyricEggLines: new Set(),
    whaleSeenThisGame: true, document: { querySelector: () => null },
    chance: (p) => p > 0.1,              // the pen's roll lands, the visitors' don't
    impostorRuleActive: () => false, promptWordLegible: () => false,
    pagePen: () => "quill", currentSongs: [], roundAcceptsSong: () => true, surfaceBottle() {},
  });
  vm.runInContext(source("runRoundEggs"), ctx);
  vm.runInContext("runRoundEggs()", ctx);
  assert.deepEqual(pens, [null]);
  ctx.promptWordLegible = () => true;
  pens.length = 0;
  vm.runInContext("runRoundEggs()", ctx);
  assert.deepEqual(pens, [null, "quill"], "a readable page still gets its pen");
});

/* ---------- Mastery's level-8 backfill keeps the stored dates ---------- */

test("loading Mastery keeps the dates btn-gold, btn-seasons and btn-ivy were stamped with", () => {
  globalThis.localStorage = new MemoryStorage();
  const stamped = "2026-10-01T09:00:00.000Z";
  saveMastery({ skills: {}, masteryXp: masteryXpForLevel(9),
    unlocked: { "btn-gold": stamped, "btn-seasons": stamped, "btn-ivy": stamped } });
  const m = loadMastery();
  assert.equal(m.unlocked["btn-gold"], stamped);
  assert.equal(m.unlocked["btn-seasons"], stamped);
  assert.equal(m.unlocked["btn-ivy"], stamped);
  // An older notebook past level 8 that never had them still gets them.
  saveMastery({ skills: {}, masteryXp: masteryXpForLevel(9), unlocked: {} });
  assert.ok(loadMastery().unlocked["btn-ivy"]);
});

/* ---------- Blood moonlit says the window it is earned in ---------- */

test("blood moonlit's description names the five o'clock cut-off the trigger enforces", () => {
  assert.match(app, /won && challengeDark && activeClock\(\)\.hour < 5\) earnPolaroid\("blood-moon"\)/);
  const how = POLAROIDS.find((p) => p.id === "blood-moon").how;
  assert.match(how, /5am|five/);
});

/* ---------- The searcher link counts songs, not pressings ---------- */

test("the searcher link counts a second pressing of a listed song as no extra song", () => {
  const karma = { title: "Karma", album: "Midnights" };
  const remix = { title: "Karma (Remix)", album: "Midnights", _family: karma };
  const other = { title: "Mastermind", album: "Midnights" };
  const otherAcoustic = { title: "Mastermind (Acoustic)", album: "Midnights" };
  otherAcoustic._family = other;
  const ctx = vm.createContext({
    moreSongsAllowed: () => true, MORE_EXAMPLES_BATCH: 3, MORE_CHEV: "", CTA_ARROW: "",
    nextLyricRevealId: () => "id", moreSongRow: () => "<li></li>", activeCorpus: "taylor",
    titleProofActive: () => false, effectiveStrict: () => false, escapeHtml, URLSearchParams,
    gameType: "classic", currentSongs: [karma], currentLyricSongs: [karma],
    songsContainingWord: () => [karma, remix, other, otherAcoustic],
  });
  for (const name of ["moreSongsBlock", "moreSongsLabel", "songExclusionReason", "oneVersionEach", "printedWord"])
    vm.runInContext(source(name), ctx);
  const html = ctx.moreSongsBlock([karma], [], "mastermind");
  assert.match(html, /1 more song with “mastermind” \(word in the title\)/);
});

/* ---------- Correct the Slip keeps the line's punctuation round the struck word ---------- */

test("striking the impostor keeps the punctuation its token carried", () => {
  const hit = { classList: { add() {} }, innerHTML: "" };
  const body = {
    querySelectorAll: () => [], insertAdjacentHTML() {},
    querySelector: (sel) => (sel.startsWith(".bg-word") ? hit : null),
  };
  const ctx = vm.createContext({
    stopBonusClock() {}, startBonusClock() {}, focusRoundInput() {}, bonusWritingLine: () => "",
    holdRows() {}, fitRows() {}, verdictStrike: () => "", paintBonusScore() {}, oneWordHint() {},
    performance: { now: () => 0 }, bonusPageStart: 0, slipFoundMs: 0, slipFixing: false, escapeHtml, GAP_SAID: "",
    $: (id) => (id === "bonusPlayBody" ? body : { addEventListener() {} }),
    bonusPuzzle: { fakeWord: "heart", tokens: [{ text: "my" }, { text: "(heart," }] },
  });
  vm.runInContext(source("strikeSlip") + source("beginSlipFix"), ctx);
  vm.runInContext("beginSlipFix(1)", ctx);
  assert.match(hit.innerHTML, /^\(<s class="bg-struck">heart<\/s>/);
  assert.match(hit.innerHTML, /<\/span>,$/);
});

/* ---------- match.js is text ---------- */

test("match.js holds no raw NUL byte, so grep and file read it as source", () => {
  const bytes = readFileSync(new URL("../js/match.js", import.meta.url));
  assert.equal(bytes.includes(0), false);
});
