// The phone site by ear: what a card covers, what a tap was the only way to learn, and what nothing said.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { POLAROIDS } from "../js/polaroidlist.js";
import { drawer, some, words } from "./helpers/drawer.mjs";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const app = read("js/app.js");

const child = (id, holds = false) => ({ id, inert: false, contains: () => holds });

test("a card over the page puts the page out of reach, but not the line being typed on", () => {
  const card = child("card"), word = child("word"), line = child("playArea", true), fb = child("feedback"), sr = child("srStatus");
  const kids = [word, line, fb, sr, card];
  const { holdPageUnder, givePageBack } = lift(APP, ["holdPageUnder", "givePageBack"], { $: () => ({ children: kids }), document: { activeElement: {} } });
  holdPageUnder(card);
  assert.deepEqual(kids.filter((k) => k.inert).map((k) => k.id), ["word"]);
  fb.inert = true;   // the forks' own
  givePageBack();
  assert.deepEqual(kids.filter((k) => k.inert).map((k) => k.id), ["feedback"]);
});

test("every card over the page holds it, and gives it back before the line is focused", () => {
  for (const name of ["showPathFork", "showDevilFork", "riskOverlay", "beginRoundClock"]) assert.match(liftSource(APP, name), /holdPageUnder\(ov\)/, name);
  for (const name of ["clearCurtain", "advanceRound"]) assert.match(liftSource(APP, name), /givePageBack\(\)/, name);
  const clock = liftSource(APP, "beginRoundClock");
  assert.ok(clock.indexOf("givePageBack()") < clock.indexOf('focusRoundInput($("songInput"), true)'));
  assert.ok(clock.indexOf("sayPrompt()") < clock.indexOf("if (!input.disabled) focusRoundInput(input);"));
});

test("the word is said as its card lifts", () => {
  const el = (textContent, shown = true) => ({ textContent, getClientRects: () => (shown ? [1] : []) });
  const sr = {};
  lift(APP, "sayPrompt", { $: (id) => (id === "srStatus" ? sr
    : { querySelectorAll: () => [el("write a song with"), el(" search\n"), el("", false)] }) }).sayPrompt();
  assert.equal(sr.textContent, "write a song with search");
});

test("the low clock's cue goes with the clock", () => {
  assert.match(liftSource(APP, "clearTimer"), /\$\("srTimer"\)[\s\S]*textContent = ""/);
});

test("every page's title is a heading", () => {
  const titles = read("index.html").match(/<span class="stats-title"[^>]*>/g);
  assert.ok(titles.length > 15);
  for (const t of titles.filter((t) => !t.includes("bonusPlayTitle"))) assert.match(t, /role="heading" aria-level="2"/);
});

test("what a tap's bubble says is there to be read as well", () => {
  assert.match(liftSource(APP, "tipSaid"), /class="sr-only"/);
  for (const name of ["takeRowHTML", "stickerShelfHTML"]) assert.match(liftSource(APP, name), /tipSaid\(/, name);
  // A print on the wall is a button, so it says only its name. What it was for is on its back, and nowhere on an empty peg.
  const d = drawer({ polaroids: some(POLAROIDS, 2) }, { window: { matchMedia: () => ({ matches: true }) } }).open();
  for (const p of POLAROIDS.slice(0, 2)) {
    const peg = d.peg(p.id);
    assert.ok(peg.getAttribute("aria-label").includes(p.name), p.name);
    peg.click();
    d.doc.document.querySelector('.held-print [data-held="turn"]').click();
    assert.ok(words(d.doc.document.querySelector(".held-card")).includes(p.how), p.name);
    d.back();
  }
  for (const p of POLAROIDS.slice(2)) assert.ok(!words(d.peg(p.id)).includes(p.how) && !words(d.peg(p.id)).includes(p.name), p.name);
});

test("a gap in the line is spoken until there is a word in it", () => {
  assert.equal(app.match(/id="bonusBlank"><\/span>\$\{GAP_SAID\}/g).length, 2);
  assert.match(read("styles.css"), /\.bg-blank:not\(:empty\) \+ \.bg-gap-said \{ display: none; \}/);
});

test("each strip of the custom form is named for its box", () => {
  assert.match(read("js/form13.js"), /role="group" aria-label="\$\{name\}"/);
  for (const [, name] of app.matchAll(/F13\.strip\("\w+", ("[^"]+"|\S+)/g)) assert.match(name, /^"[A-Z]/);
});

test("the searcher keeps the focus on the page when a tapped button goes", () => {
  const src = liftSource("../../search/search.js", "restFocus");
  const run = (active) => {
    let took = 0;
    const body = {};
    new Function("document", `${src}; restFocus();`)({ body, activeElement: active || body, querySelector: () => ({ focus: () => took++ }) });
    return took;
  };
  assert.equal(run(null), 1);
  assert.equal(run({}), 0);
  assert.equal(read("search/search.js").match(/onTouch\(\)\) (\{ input\.blur\(\); )?restFocus\(\)/g).length, 3);
});

test("the searcher's breakdown is not read out on every search", () => {
  assert.match(read("search/search.js"), /class="sx-concord-legend" aria-live="off"/);
});

test("a turned How to play or Graveyard card takes the focus its button lost", () => {
  for (const name of ["turnHowTo", "showPlot"]) assert.match(liftSource(APP, name), /holdTurnedCard\("/, name);
  for (const name of ["renderHowTo", "graveyardCardMarkup", "graveyardMapMarkup"]) assert.match(liftSource(APP, name), /tabindex="-1"/, name);
});

test("a page pinched larger is not taken for one with the keyboard up", () => {
  const inset = (viewport) => {
    let wrote = "";
    const screen = (on) => ({ classList: { contains: () => on }, toggleAttribute() {}, hasAttribute: () => false, style: { setProperty: (_, v) => { wrote = v; } } });
    lift(APP, "refreshAnswerViewport", { window: { innerHeight: 800, visualViewport: viewport }, keyboardInset: "", $: () => null,
      screens: { game: screen(false), bonusplay: screen(true) } }).refreshAnswerViewport();
    return wrote;
  };
  assert.equal(inset({ height: 400, offsetTop: 0, scale: 2 }), "0px");
  assert.equal(inset({ height: 500, offsetTop: 0, scale: 1 }), "300px");
});

test("the searcher's albums and songs are headings to move between", () => {
  const js = read("search/search.js");
  assert.match(js, /class="sx-album-era" role="heading" aria-level="2"/);
  assert.match(js, /class="sx-song-title" role="heading" aria-level="3"/);
});

test("a polaroid off the screen, and so not drawn, still has its name", () => {
  const at = app.indexOf('<span class="pol-photo pol-art"');
  assert.match(app.slice(at, at + 90), /role="img" aria-label="\$\{shows\}"/);
});

test("a page put out of reach comes back whichever way its card went", () => {
  assert.match(readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), /if \(!over && screens\.game\.hasAttribute\("data-covered"\)\) givePageBack\(\);/);
});
