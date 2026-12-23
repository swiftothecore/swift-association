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
