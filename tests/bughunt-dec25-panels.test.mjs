// The pages a player browses, on a phone: what a finger, a swipe back and an open sheet do to them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, ""), app = read("js/app.js");
const fn = (name) => { const at = app.indexOf(`function ${name}(`); return app.slice(at, app.indexOf("\n}", at) + 2); };

test("the page is held still behind an open sheet", () => {
  // The root clips its own x, which stops the body's overflow from reaching the window. The class is
  // app.js's own, since a :has() on the root restyles the whole notebook (bughunt-dec25-speed).
  assert.match(css, /html \{ overflow-x: clip/);
  assert.match(css, /@media \(hover: none\) and \(pointer: coarse\) \{ html\.sheet-open \{ overflow: hidden; \} \}/);
  assert.match(app, /classList\.toggle\("sheet-open", document\.body\.classList\.contains\("modal-open"\)\)/);
});

test("a sheet opens at its top, and Android's back closes it", () => {
  for (const [open, close] of [["openSettings", "closeSettings"], ["openKeepsakes", "closeKeepsakes"], ["openCustomModal", "closeCustomModal"], ["openFullSong", "closeFullSong"]]) {
    const body = fn(open), top = body.indexOf("openSheetAtTop(m)");
    assert.ok(top > body.indexOf('classList.add("open")'), `${open}: a sheet not yet shown has no scroll to set`);
    assert.ok(body.includes(`watchSheetBack(m, ${close})`), open);
    assert.ok(fn(close).includes("releaseDialogBackground(m)"), close);
  }
  const song = fn("openFullSong");
  assert.ok(song.indexOf("openSheetAtTop(m)") < song.indexOf("scrollIntoView"), "the line it was opened at still wins");
});

test("the back watch lasts as long as its sheet, on a touch screen only", () => {
  const made = [], modal = {};
  let touch = true, closed = 0;
  const env = { noHover: () => touch, sheetBackWatch: new WeakMap(),
    window: { CloseWatcher: class { constructor() { made.push(this); } destroy() { this.gone = true; } } } };
  lift(APP, ["watchSheetBack", "dropSheetBack"], env);
  env.watchSheetBack(modal, () => { closed++; env.dropSheetBack(modal); });
  made[0].onclose();
  assert.equal(closed, 1);
  assert.equal(made[0].gone, true);
  touch = false;
  env.watchSheetBack(modal, () => {});
  assert.equal(made.length, 1, "Escape is each sheet's own on a computer");
  touch = true; env.window = {};
  env.watchSheetBack(modal, () => {});   // iPhone has no such thing, and must not throw
});

test("a swipe back takes the tip down with the page it was on", () => {
  assert.match(fn("showScreen"), /hideTip\(\);/);
});

test("the same thing tapped again brings its tip back", () => {
  const on = {}, shown = [], target = { closest: (q) => (q === "[data-tip]" ? target : null), getClientRects: () => [1] };
  const env = { document: { addEventListener: (type, f) => { on[type] = f; } }, window: { addEventListener() {} }, noHover: () => true,
    TIP_STOP: "", _tipTarget: null, _tipTimer: null, clearTimeout() {},
    showTip: (t) => { shown.push(t); env._tipTarget = t; }, hideTip: () => { env._tipTarget = null; } };
  lift(APP, "setupTooltips", env).setupTooltips();
  const tap = () => { on.pointerdown(); on.click({ target }); return !!env._tipTarget; };
  assert.equal(tap(), true, "no mouseover came");
  assert.equal(tap(), false, "a tap on one that is up puts it down");
  assert.equal(tap(), true, "and the next raises it again");
});

test("an iPhone is told that what carries a tip or a glossary word can be tapped", () => {
  assert.match(css, /:is\(\.stick-cell, \.keep-cell, \.stp-idx p, \.stp-ps-st, \.rec-take i, \.rule-slot\)\[data-tip\] \{ cursor: pointer; \}/);
  assert.match(css, /\.screen \.gloss-term \{ cursor: pointer; \}/);
  for (const note of ["verse bonus", "dark side"]) assert.ok(fn("takeRowHTML").includes(`title="${note}"\${tapTip("${note}")}`), note);
});

test("back off the bonus shelf finds the place on the page its door was on", () => {
  assert.match(fn("openBonus"), /noteDoor\("bonus", from\)/);
  assert.match(app, /\$\("bonusBackBtn"\)\.addEventListener\("click", \(\) => backToPlace\(bonusBackTarget, doorScrollY\.bonus\)\)/);
});

test("a backup is held long enough for an iPhone to ask about saving it", () => {
  const wait = Number(fn("exportBackup").match(/revokeObjectURL\(url\), (\d+)\)/)[1]);
  assert.ok(wait >= 40000, String(wait));
});
