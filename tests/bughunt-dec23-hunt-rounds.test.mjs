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
