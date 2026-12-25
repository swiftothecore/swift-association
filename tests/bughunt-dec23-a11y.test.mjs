// Keyboard and screen reader bugs: a drawer whose Tab trap did not hold, focus dropped on a page
// that went on without it, and changes on the page that were never said.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const app = read("../js/app.js");

test("the keepsakes drawer holds the keyboard the way the other drawers do", () => {
  const calls = [];
  const modal = { classList: { add() {}, remove() {}, contains: () => true }, setAttribute() {}, querySelector: () => null, focus() {} };
  const env = {
    $: () => modal, containDialogBackground: (m) => calls.push(["contain", m]),
    releaseDialogBackground: (m) => calls.push(["release", m]), lastFocusedBeforeKeepsakes: null, deskOpenOnClose: false,
    document: { body: { classList: { add() {}, remove() {} } }, contains: () => false },
  };
  const fns = lift(APP, ["openKeepsakes", "closeKeepsakes"], env);
  fns.openKeepsakes();
  fns.closeKeepsakes();
  assert.deepEqual(calls, [["contain", modal], ["release", modal]]);
  // Its own trap took an SVG <use href> for the first control, so Tab stuck and Shift+Tab left.
  const at = app.indexOf('$("keepsakesModal").addEventListener("keydown"');
  assert.match(app.slice(at, at + 220), /trapDialogTab\(e, \$\("keepsakesModal"\)/);
});

test("the front page's picks say which one is in force", () => {
  let html = "";
  lift(APP, "renderVariantPicker", {
    $: () => ({ querySelectorAll: () => [] }), rebuildTabs: (_, __, h) => { html = h; },
    infiniteVariant: "sudden", VARIANT_LABELS: { "3lives": "3 lives", sudden: "Sudden death" },
  }).renderVariantPicker();
  assert.match(html, /data-variant="3lives" aria-pressed="false"/);
  assert.match(html, /data-variant="sudden" aria-pressed="true"/);
  for (const name of ["renderModePicker", "renderTypePicker"]) assert.match(liftSource(APP, name), /aria-pressed="\$\{/);
});

test("the countdown numeral is not read over the verdict it sits in", () => {
  const { countdownAdvance } = lift(APP, "countdownAdvance", { settings: { countdownSecs: 4 }, HOLD_DASHES: "", CTA_ARROW: "" });
  assert.match(countdownAdvance("next page", "cd", "skipBtn"), /<b id="cd" aria-live="off">4<\/b>/);
});

test("signing the notebook leaves the keyboard on the results page", () => {
  const press = (focusInside) => {
    let took = 0;
    const input = { value: "Tess" }, button = {};
    const line = { style: {}, querySelector: () => null, contains: () => focusInside };
    lift(APP, "promptSignOnce", {
      $: (id) => ({ namePrompt: line, nameInput: input, saveNameBtn: button })[id],
      document: { activeElement: input }, setTimeout: () => 0, eraAfterSign: false, settings: {},
      screens: { results: { focus: () => took++ } }, setPlayerName: (v) => v,
    }).promptSignOnce(() => {});
    button.onclick();
    return took;
  };
  assert.equal(press(true), 1);
  assert.equal(press(false), 0);
});

test("the install button hands the keyboard on before it goes", () => {
  const src = read("../js/offline.js");
  const at = src.indexOf("installPrompt = null;\n    //");
  const block = src.slice(at, src.indexOf("await prompt.prompt()", at));
  assert.ok(block.indexOf("#offlineCheck") > 0);
  assert.ok(block.indexOf("#offlineCheck") < block.indexOf("install.hidden = true"));
});

test("a bonus page says a rejected title and a held tie", () => {
  const { bonusWritingLine } = lift(APP, "bonusWritingLine", { escapeHtml: (s) => s });
  const html = bonusWritingLine({ placeholder: "", aria: "", hint: "" });
  assert.match(html, /id="bonusReject" class="bg-reject" aria-live="assertive"/);
  // The other voice is in the page itself: Then What has no writing line to carry it.
  assert.match(read("../index.html"), /<p id="bonusSr" class="sr-only" aria-live="polite"><\/p>/);
  const sr = { textContent: "" };
  lift(APP, "judgeName", {
    settingsPauseActive: false, bonusLocked: false, bonusEnterHeldFor: "", bonusDdIndex: 0, bonusDdSteered: false,
    bonusDdItems: [{ title: "The Albatross" }, { title: "The Alchemy" }],
    $: (id) => (id === "bonusSr" ? sr : { value: "the al" }), normalizeTitle: (s) => s, resolveTypedTitle: () => null,
    typedTitleSong: () => null, enterTieOf: (items) => items, renderBonusDropdown() {}, enterTieText: () => "which one?",
  }).judgeName();
  assert.equal(sr.textContent, "which one?");
});

test("a Then What pick is said as well as marked", () => {
  const pick = (chosen, endless = false) => {
    const sr = { textContent: "" };
    lift(APP, "judgeChain", {
      bonusLocked: false, bonusEndless: endless, chainBusy: false, chainStep: 0, chainPage: 0, chainNow: 0, chainRun: 0, chainTaken: [],
      bonusPuzzle: { picks: [{ cards: [{ text: "the true line", right: true }, { text: "a decoy" }] }] },
      CHAIN_PICKS: 4, CHAIN_PAY: [1, 1, 1, 1], censor: (s) => s, animInstant: () => false, asSentence: (t) => (/[.!?]["”]?$/.test(t) ? t : `${t}.`),
      performance: { now: () => 0 }, bonusClockDeadline: 0,
      $: (id) => (id === "bonusSr" ? sr : { querySelectorAll: () => [] }),
    }).judgeChain(chosen);
    return sr.textContent;
  };
  assert.equal(pick(0), "Right. Pick 2 of 4.");
  assert.equal(pick(1), "Not that one. The next line was the true line. Pick 2 of 4.");
  assert.equal(pick(1, true), "Not that one. The next line was the true line. That ends the run.");
});

test("a peeled Redacted strip reads out its word", () => {
  const sr = { textContent: "" };
  const strip = { dataset: {}, classList: { contains: () => false, add() {} }, removeAttribute() {},
    querySelector: (sel) => (sel === ".bg-tape-word" ? { textContent: "affair" } : null) };
  lift(APP, ["peelTape", "liftTape", "chargeWorth"], {
    bonusLocked: false, bonusEndless: false, redactPeeled: 0, redactWorth: 10, REDACT_MIN_POINTS: 1,
    $: (id) => (id === "bonusSr" ? sr : null),
  }).peelTape(strip);
  assert.equal(sr.textContent, "affair. Worth 9.");
});

test("a tap page takes the keyboard when nothing else has it", () => {
  const run = (grid, active) => {
    let took = 0;
    const body = {};
    lift(APP, "holdTapFocus", { tapGridActive: () => grid, document: { body, activeElement: active || body },
      $: () => ({ focus: () => took++ }) }).holdTapFocus();
    return took;
  };
  assert.equal(run(true), 1);
  assert.equal(run(false), 0);
  assert.equal(run(true, {}), 0);
  assert.match(liftSource(APP, "beginRoundClock"), /focusRoundInput\(input\);\n\s+holdTapFocus\(\);/);
  assert.match(read("../index.html"), /id="tapGrid"[^>]*tabindex="-1"/);
});

test("a card laid over the page is read out, without its own way on", () => {
  const node = (textContent, block, skipped) => ({ textContent,
    parentElement: { closest: (sel) => (sel === ".go" ? (skipped ? {} : null) : sel.startsWith("svg") ? null : block) } });
  const title = {}, body = {}, go = {};
  const nodes = [node("Stop 1", title), node("name a song from ", body), node("Midnights", body), node("LET'S GO", go, true)];
  const sr = { textContent: "" };
  let i = 0;
  lift(APP, "readCardAloud", {
    $: () => sr, NodeFilter: { SHOW_TEXT: 4 }, document: { createTreeWalker: () => ({ nextNode: () => nodes[i++] || null }) },
  }).readCardAloud({}, ".go");
  assert.equal(sr.textContent, "Stop 1. name a song from Midnights.");
  for (const name of ["beginRoundClock", "showPathFork", "showDevilFork", "showWagerStake", "riskOverlay"]) {
    assert.match(liftSource(APP, name), /readCardAloud\(/, name);
  }
});
