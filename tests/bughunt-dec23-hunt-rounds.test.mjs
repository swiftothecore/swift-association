// The core run loop: what a page does when the player's hand leaves the answer line.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const source = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

// The document listener whose body holds `mark`, run against a stand-in for the page.
function listener(type, mark, env) {
  const head = `document.addEventListener("${type}", `;
  for (let at = source.indexOf(head); at >= 0; at = source.indexOf(head, at + 1)) {
    const end = source.indexOf("\n  });", at);
    const text = source.slice(at + head.length, end + 4);
    if (!text.includes(mark)) continue;
    // eslint-disable-next-line no-new-func
    return new Function(...Object.keys(env), `return (${text});`)(...Object.values(env));
  }
  throw new Error(`no ${type} listener holding ${mark}`);
}
// An element that answers matches() and closest() for its own simple selectors.
const el = (...own) => ({
  matches: (sel) => sel.split(",").some((s) => own.includes(s.trim())),
  closest(sel) { return this.matches(sel) ? this : null; },
});

test("a mouse press on the gear, the sound icon or the quit link leaves the keyboard on the page being played", () => {
  const press = (target, live = true) => {
    let kept = false;
    listener("mousedown", "#quitBtn", { liveRunScreen: () => (live ? {} : null) })({ target, preventDefault: () => { kept = true; } });
    return kept;
  };
  for (const own of [".settings-gear", "#quitBtn", "#bonusQuitBtn"]) assert.equal(press(el(own)), true, own);
  // Off a run the button takes the focus as any button does, and a press anywhere else is not touched.
  assert.equal(press(el(".settings-gear"), false), false);
  assert.equal(press(el(".word")), false);
});

test("with the focus on the paper, Enter hands in the title that is written and a space goes on with it", () => {
  const sent = [];
  const input = {
    value: "cruel summer", disabled: false, getClientRects: () => [{}], focus() { sent.push("focus"); },
    setSelectionRange() {}, dispatchEvent(e) { sent.push(e.key); },
  };
  let control = false, prevented = 0;
  const type = listener("keydown", "setSelectionRange", {
    settingsPauseActive: false, curtainUp: () => false, roundLocked: false, bonusLocked: false, bonusEnded: true,
    feedbackEnterBelongsToControl: (e) => control || !!e.repeat,
    document: { body: { classList: { contains: () => false } } },
    screens: { game: { classList: { contains: () => true } }, bonusplay: { classList: { contains: () => false } } },
    $: (id) => (id === "songInput" ? input : { classList: { contains: () => false } }),
    KeyboardEvent: class { constructor(_, o) { Object.assign(this, o); } },
  });
  const press = (o = {}) => {
    sent.length = 0;
    type({ key: "Enter", target: el("section"), preventDefault() { prevented++; }, ...o });
    return sent.join(" ");
  };
  assert.equal(press(), "focus Enter");
  assert.equal(prevented, 1);
  assert.equal(press({ key: " " }), "focus");
  assert.equal(press({ repeat: true }), "");        // a key still held from the last page
  control = true;
  assert.equal(press(), "");                        // a focused button's Enter is its own
  assert.equal(press({ key: " " }), "");
  control = false; input.value = "";
  assert.equal(press(), "");                        // nothing written, nothing to send
  assert.equal(press({ key: " " }), "");            // and a space scrolls the page, as it does anywhere
  assert.equal(press({ key: "c" }), "focus");       // and a letter still only brings the line back
});

test("coming back to a verdict on a phone leaves it scrolled where it was being read", () => {
  const asked = [];
  const game = {}, next = { focus: (opts) => asked.push(opts) };
  lift(APP, "liftRunPause", {
    roundLocked: true, screens: { game }, liveRunScreen: () => game,
    reclaimDailyOnReturn() {}, dropRunPause() {},
    $: (id) => (id === "settingsModal" ? { classList: { contains: () => false } } : id === "continueBtn" ? next : null),
  }).liftRunPause();
  assert.deepEqual(asked, [{ preventScroll: true }]);
});

// A phone that kills the tab on the last verdict runs nothing on the way out, so all that is left of
// the Daily is the settled record its last answer wrote.
test("a Daily answered to the last page keeps past midnight, and is filed when the notebook opens", async () => {
  const values = new Map();
  globalThis.localStorage = {
    get length() { return values.size; }, key: (i) => [...values.keys()][i] ?? null,
    getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: (k) => values.delete(k),
  };
  const store = await import("../js/storage.js");
  const pages = Array(13).fill(true);
  store.saveDailyProgress("2026-12-21", { round: 6, roundResults: pages.slice(0, 6) });
  store.saveDailyProgress("2026-12-22", { settled: true, round: 13, roundResults: pages });
  store.loadDailyProgress("2026-12-23");                       // the next morning's ticket is drawn
  assert.equal(store.loadDailyProgress("2026-12-21"), null);   // a part-played day is still swept
  assert.equal(store.leftDailyDay?.(), "2026-12-22");

  const filed = [];
  let held = false;
  const env = { ...store, TAB_ID: "me", dailyRunHeldByOther: () => held, startDaily: (day) => filed.push(day) };
  const open = () => lift(APP, "finishLeftDaily", env).finishLeftDaily();
  held = true;
  assert.equal(open(), false);       // another tab is still showing that verdict
  held = false;
  assert.equal(open(), true);
  assert.deepEqual(filed, ["2026-12-22"]);
  store.saveDailyResult("2026-12-22", { score: 13 });
  assert.equal(open(), false);       // filed already: the leftover record goes, and nothing is run twice
  assert.equal(store.leftDailyDay(), null);
});

test("a sealed Daily opens on its tag even where the browser refuses the clipboard", async () => {
  const press = async (sealed, copies) => {
    let click = null;
    const opened = [];
    const node = () => ({ dataset: {}, style: {}, append() {}, after() {}, classList: { add() {}, remove() {} },
      setAttribute() {}, addEventListener(type, fn) { if (type === "click") click = fn; } });
    lift(APP, ["renderShareButton", "hangTag"], {
      $: () => node(), removeTradeTag() {}, tagFace: () => "", shareScoreLine: () => "9/13", todayKey: () => "2026-12-23",
      document: { createElement: node, body: { dataset: { animSpeed: "instant" } } },
      copyToClipboard: async () => copies, buildShareString: () => "", SITE_URL: "", playSound() {},
      revealDailyResult: (day) => opened.push(day), setTimeout: () => 0, clearTimeout() {}, ResizeObserver: undefined,
    }).renderShareButton("2026-12-23", sealed);
    await click();
    return opened;
  };
  assert.deepEqual(await press(true, true), ["2026-12-23"]);
  assert.deepEqual(await press(true, false), ["2026-12-23"]);
  assert.deepEqual(await press(false, false), []);
});
