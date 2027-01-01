import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("styles.css"), bare = css.replace(/\/\*[\s\S]*?\*\//g, ""), app = read("js/app.js"), index = read("index.html");
const fn = (name) => { const at = app.indexOf(`function ${name}(`); return app.slice(at, app.indexOf("\n}", at) + 2); };

// Every rule in the stylesheet as [selector, the at-rules round it].
function rules(text) {
  const open = [], out = [];
  let buf = "";
  for (const c of text) {
    if (c === "{") { open.push(buf.trim()); buf = ""; }
    else if (c === "}") { const sel = open.pop(); if (!sel.startsWith("@")) out.push([sel, open.join(" ")]); buf = ""; }
    else if (c === ";") buf = "";
    else buf += c;
  }
  return out;
}

test("a control that outlives its own tap is not left looking hovered on a phone", () => {
  const stays = ["mode-tab", "mx-track-pin", "rl-sec", "fm-tick", "fm-o", "fm-tab", "hint-btn", "quit-btn", "bracelet-action",
    "ach-section-fold", "ach-fam-foldall", "ach-theme", "sb-hide", "set-tab", "set-length-opt", "tap-tile", "bg-tape", "zine-tile", "rec-rng"];
  const bad = rules(bare).filter(([sel, at]) => sel.includes(":hover") && !/hover: (hover|none)/.test(at)
    && stays.some((c) => new RegExp(`\\.${c}(?![\\w-])[^,]*:hover`).test(sel)));
  assert.deepEqual(bad.map(([sel]) => sel), []);
});

test("small controls carry an unseen margin for a finger, and keep their keyboard ring", () => {
  for (const c of ["mx-track-pin", "ach-section-fold", "sb-song-open", "empty-cta", "fm-tick", "pl-label", "ach-latest-nav"])
    assert.match(bare, new RegExp(`\\.${c} \\{[^}]*--hit: -`), c);
  // These two are placed by their own rules, so the shared position: relative must not reach them.
  const placed = bare.match(/:is\(\.mx-track-pin,[^{]*\{ position: relative; \}/)[0];
  assert.doesNotMatch(placed, /ach-latest-nav|pl-label/);
  assert.match(bare, /\.mx-track-pin:focus-visible \{/);
});

test("the front page's bobbing buttons animate nothing but transform on a phone", () => {
  for (const name of ["playBob", "chanceBob"]) {
    const coarse = bare.match(new RegExp(`@media \\(pointer: coarse\\) \\{\\s*@keyframes ${name} \\{([\\s\\S]*?)\\n {4}\\}`));
    assert.ok(coarse, name);
    assert.doesNotMatch(coarse[1], /box-shadow/);
  }
});

test("the snow's canvas is drawn at the window's size and outlives a folding toolbar", async () => {
  const canvas = { style: {}, width: 300, height: 150, getContext: () => ({ setTransform() {}, clearRect() {} }) };
  let resized = 0;
  Object.defineProperty(canvas, "width", { get: () => canvas._w ?? 300, set: (v) => { canvas._w = v; resized++; } });
  const win = { devicePixelRatio: 3, innerWidth: 390, innerHeight: 844, addEventListener() {}, matchMedia: () => ({ matches: true }) };
  const context = vm.createContext({ window: win, Math, setTimeout, clearTimeout, requestAnimationFrame: () => 1, cancelAnimationFrame() {} });
  vm.runInContext(read("js/snowfall.js").replace(/export /g, ""), context);
  context.el = canvas;
  const start = () => vm.runInContext("startSnowfall(el, () => true)", context);
  start();
  assert.deepEqual([canvas.width, canvas.height, canvas.style.height], [780, 1688, "844px"]);
  start();
  assert.equal(resized, 1, "a setting switched does not rebuild it");
  win.innerHeight = 900; start();
  win.innerHeight = 844; start();
  assert.equal(resized, 2, "taller once, then kept");
  assert.equal(canvas.style.height, "900px");
  win.innerWidth = 844; win.innerHeight = 390; start();
  assert.deepEqual([canvas.width, canvas.style.height], [1688, "390px"], "turned on its side it is measured again");
});

test("a phone neither fetches the desk's props nor waits for them", () => {
  assert.match(index, /wide \? \["cassette", "floss", "beads", "lyricday"\] : \[\]/);
  assert.match(fn("loadData"), /if \(DESK_WIDE\.matches\) await layDeskProps\(\);\s*else \{ DESK_WIDE\.addEventListener\("change", layDeskProps, \{ once: true \}\); loadDeskLyric\(\); \}/);
  assert.match(read("js/calendar.js"), /refresh = \(\) => \{ if \(wide\.matches\) render/);
});

test("every charm's height is read in one pass, after all of them are laid", () => {
  const at = app.indexOf("const holdLatestHeight");
  const body = app.slice(at, app.indexOf("\n    };", at));
  assert.ok(body.indexOf("latestCard.append(...twins)") < body.indexOf("offsetHeight"));
  assert.doesNotMatch(body, /for \(let/);
});

test("a focus on a page with no writing line measures nothing", () => {
  const screen = (on) => ({ classList: { contains: () => on }, toggleAttribute() {}, hasAttribute: () => false, style: { setProperty: () => { writes++; } } });
  let writes = 0, fits = 0;
  const context = vm.createContext({ Math, window: { innerHeight: 844 }, screens: { game: screen(false), bonusplay: screen(false) },
    document: { documentElement: { style: { setProperty: () => { writes++; } } } }, $: () => null,
    resizeSongInput: () => { fits++; }, fitAnswerDropdown() {}, wordListHead() {}, signsListHead() {}, refitCoachmark() {}, showTrackRow() {}, touchFirst: () => false });
  vm.runInContext(`let keyboardInset = "", hintShape = "", hintTier = 0;\n${fn("refreshAnswerViewport")}`, context);
  vm.runInContext("refreshAnswerViewport()", context);
  assert.deepEqual([writes, fits], [0, 0]);
  context.screens.game = screen(true);
  vm.runInContext("refreshAnswerViewport(); refreshAnswerViewport()", context);
  assert.deepEqual([writes, fits], [0, 2], "the round's page has no use for the keyboard's height");
  context.screens.bonusplay = screen(true);
  vm.runInContext("refreshAnswerViewport(); refreshAnswerViewport()", context);
  assert.equal(writes, 1, "written once for an inset that has not moved");
});

test("all three pages keep an iPhone from enlarging their type, and fit under its toolbar", () => {
  for (const path of ["styles.css", "search/search.css", "404.html"]) {
    assert.match(read(path), /-webkit-text-size-adjust: 100%/, path);
    assert.match(read(path), /min-height: 100svh/, path);
  }
});
