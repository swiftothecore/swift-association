import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Playing the main game on a phone.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, ""), app = read("js/app.js");
const fn = (name) => { const at = app.indexOf(`function ${name}(`); assert.ok(at > 0, name); return app.slice(at, app.indexOf("\n}", at) + 2); };
// A phone on its side: 844 by 390, touched.
const side = (query) => query.split(",").some((q) => {
  const wide = q.match(/max-width: (\d+)px/), tall = q.match(/max-height: (\d+)px/);
  return (!wide || 844 <= +wide[1]) && (!tall || 390 <= +tall[1]);
});

test("a phone on its side is still a phone, for the keyboard and for the way off a verdict", () => {
  const context = vm.createContext({ window: { matchMedia: (q) => ({ matches: side(q) }) }, matchMedia: (q) => ({ matches: side(q) }), gameType: "classic" });
  vm.runInContext(`${fn("phoneViewport")}\n${fn("verdictMarkup")}`, context);
  assert.equal(vm.runInContext("phoneViewport()", context), true);
  assert.match(vm.runInContext(`verdictMarkup("HEAD", "CARDS", "NEXT")`, context), /^HEAD.*NEXT.*CARDS$/);
});

test("results, the front page after them, and a run open at the top", () => {
  const show = fn("showScreen"), top = show.match(/if \(!deferFocus && from !== name && ([\s\S]*?)\) window\.scrollTo\(\{ top: 0/);
  assert.ok(top);
  const goes = (from, name) => vm.runInNewContext(top[1], { from, name });
  for (const [from, name] of [["game", "results"], ["start", "results"], ["results", "start"], ["game", "start"], ["results", "game"]]) assert.ok(goes(from, name), `${from} to ${name}`);
  // Back from a panel is somebody else's place to keep.
  for (const [from, name] of [["achievements", "results"], ["stats", "start"]]) assert.ok(!goes(from, name), `${from} to ${name}`);
  // `from` is read before the old page is put away.
  assert.ok(show.indexOf("from = activeScreenName()") < show.indexOf('classList.remove("active")'));
  const next = fn("nextRound");
  assert.ok(next.indexOf("if (touchFirst()) window.scrollTo({ top: 0") < next.indexOf("advanceRound();"));
});

test("the name line does not take a phone's focus off the result", () => {
  assert.match(fn("promptSignOnce"), /if \(!touchFirst\(\)\) setTimeout\(\(\) => \$\("nameInput"\)\.focus\(\)/);
});

test("the page is drawn up for the suggestions only when the keyboard leaves them no room", () => {
  let drawn = 0;
  const at = { word: 242, line: 380 };
  const wrap = { getClientRects: () => [1], getBoundingClientRect: () => ({ top: at.word }), scrollIntoView: () => { drawn++; } };
  const context = vm.createContext({ window: { visualViewport: { offsetTop: 0, height: 360 }, innerHeight: 667 }, touchFirst: () => context.touch,
    touch: true, $: () => ({ parentElement: wrap }), input: { parentElement: { getBoundingClientRect: () => ({ bottom: at.line }) } } });
  vm.runInContext(fn("makeRoomForDropdown"), context);
  const go = () => { drawn = 0; vm.runInContext("makeRoomForDropdown(input)", context); return drawn; };
  assert.equal(go(), 1);
  context.window.visualViewport.height = 667;
  assert.equal(go(), 0, "room enough");
  context.window.visualViewport.height = 360; at.word = -40;
  assert.equal(go(), 0, "never back down under the keyboard");
  at.word = 242; context.touch = false;
  assert.equal(go(), 0, "not with a mouse");
});

test("an open list is fitted again as the page scrolls, and stays where the finger left it", () => {
  assert.match(app, /window\.addEventListener\("scroll", \(\) => \{\s*refitCoachmark\(\);\s*fitAnswerDropdown\(\$\("dropdown"\), \$\("songInput"\), false\);/);
  assert.match(fn("refreshAnswerViewport"), /const follow = e\?\.type !== "scroll";/);
  assert.match(fn("fitAnswerDropdown"), /const selected = follow && /);
});

test("carrying on from the pause card focuses the line inside the tap", () => {
  const resume = fn("resumeInterruptedRun");
  assert.ok(resume.indexOf("focusUnderPauseSheet(overlay, screen)") < resume.indexOf("setTimeout("));
  const calls = [];
  const line = { disabled: false, focus: () => calls.push("focus") };
  const game = { classList: { remove: (c) => calls.push(c) } };
  const context = vm.createContext({ screens: { game }, roundLocked: false, settings: {}, phoneViewport: () => true, briefingHoldsKeyboard: () => false,
    $: (id) => id === "settingsModal" ? { classList: { contains: () => false } } : line, releaseDialogBackground: () => calls.push("release"), game });
  vm.runInContext(fn("focusUnderPauseSheet"), context);
  // An inert or hidden line takes no focus, so the page is uncovered first.
  assert.equal(vm.runInContext("focusUnderPauseSheet({}, game)", context), true);
  assert.deepEqual(calls, ["release", "is-put-away", "focus"]);
  context.settings.openKeyboard = false;
  assert.equal(vm.runInContext("focusUnderPauseSheet({}, game)", context), false);
});

test("a phone's dated tape and rare pens keep off the writing", () => {
  assert.match(css, /@media \(max-width: 520px\) \{\s*\.bracelet-meta-left \{ position: relative; \}\s*\.day-tape \{ position: absolute;[^}]*bottom: 100%/);
  assert.match(css, /\[data-flip-id="screen-game"\]\) \.pen-glyph \{ top: calc\([^}]*bottom: auto;/);
});

test("a downloaded picture outlives an iPhone's question about it", () => {
  assert.ok(+read("js/braceletcard.js").match(/revokeObjectURL\(dl\), (\d+)\)/)[1] >= 40000);
});
