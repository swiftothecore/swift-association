// The December 25 phone sweep of the side games: what a page shows without a scroll, stray second
// taps, and the writing lines a keyboard or a narrow screen moved.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const fn = (name) => { const at = app.indexOf(`function ${name}(`); assert.ok(at >= 0, name); return app.slice(at, app.indexOf("\n}", at) + 2); };
const box = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) });

function seat({ from, to, touch = true }) {
  let by = 0;
  const context = vm.createContext({ Math, from, to, touchFirst: () => touch,
    window: { innerHeight: 553, scrollBy: (o) => { by = o.top; } } });
  vm.runInContext(`${fn("seatBy")}\n${fn("seatOnPhone")}\nseatOnPhone(from, to);`, context);
  return by;
}

test("a phone page is moved only as far as its answers need, and never past its question", () => {
  assert.equal(seat({ from: box(209, 237), to: box(327, 436) }), 0, "it fits, so nothing moves");
  assert.equal(seat({ from: box(209, 237), to: box(532, 661) }), 122, "the cards are brought up off the fold");
  assert.equal(seat({ from: box(325, 378), to: box(440, 953) }), 315, "a grid taller than the screen stops at the word");
  assert.equal(seat({ from: box(-185, -101), to: box(-29, 227) }), -195, "a word left off the top comes back");
  assert.equal(seat({ from: box(-185, -101), to: box(-29, 227), touch: false }), 0, "a desk is left alone");
});

test("every side game page, verdict, and offer is seated as it lands", () => {
  assert.match(fn("nextBonusRound"), /bonusLocked = false;\s*seatBonusPage\(\);/);
  assert.match(fn("judgeChain"), /renderChainCards\(\);\s*seatBonusPage\(true\);/);
  assert.match(fn("settleBonusRound"), /seatVerdict\(fb\);/);
  assert.match(fn("beginRoundClock"), /holdTapFocus\(\);\s*seatChallengePage\(\);/);
  assert.match(fn("showWagerStake"), /seatOnPhone\(panel\);/);
  for (const name of ["riskOverlay", "showDevilFork", "showPathFork"]) {
    assert.match(fn(name), /shieldFreshCard\(ov\);/, name);
    assert.match(fn(name), /seatOnPhone\(ov\.querySelector\("\.chall-path-panel"\)\);/, name);
  }
});

test("the second tap of a double tap does not answer the page it uncovered", () => {
  let taps;
  const context = vm.createContext({ performance: { now: () => 1000 }, touchFirst: () => true });
  vm.runInContext(`const TAP_SETTLE_MS = 300;\n${fn("tapTooSoon")}\n${fn("shieldFreshCard")}`, context);
  context.card = { addEventListener: (type, f, capture) => { assert.ok(type === "click" && capture); taps = f; } };
  vm.runInContext("shieldFreshCard(card)", context);
  const stopped = (detail, at) => { let hit = false; taps({ detail, timeStamp: at, preventDefault() {}, stopPropagation() { hit = true; } }); return hit; };
  assert.equal(stopped(2, 1120), true);
  assert.equal(stopped(1, 1400), false, "a tap that came after a look is an answer");
  assert.equal(stopped(0, 1001), false, "a key press is always meant");
});

test("a briefing is centred on the first screen of a page that runs past it", () => {
  const fit = (pageTall, touch) => {
    const card = { offsetHeight: 430 };
    const ov = { style: {}, clientHeight: pageTall, isConnected: true, querySelector: () => card, querySelectorAll: () => [],
      getBoundingClientRect: () => ({ top: 57 }) };
    const context = vm.createContext({ Math, ov, CURTAIN_MARGIN: 40, curtainFit: null, ResizeObserver: undefined, settleCurtainCard() {},
      $: () => ({ style: {}, offsetHeight: pageTall }), document: { fonts: { status: "loaded" } }, touchFirst: () => touch,
      window: { innerHeight: 553, scrollY: 0 } });
    vm.runInContext(`${fn("fitCurtain")}\nfitCurtain(ov);`, context);
    return ov.style.paddingBottom;
  };
  assert.equal(fit(970, true), "460px");
  assert.equal(fit(510, true), "", "a page no taller than its card is left as it was");
  assert.equal(fit(970, false), "", "and so is a desk");
});

test("a finished run's page opens at its top on a phone", () => {
  assert.match(fn("showScreen"), /name === "results" && \["start", "game", "bonusplay"\]\.includes\(from\)[\s\S]*?window\.scrollTo\(\{ top: 0/);
  assert.match(fn("endBonusRun"), /touchFirst\(\)\) window\.scrollTo\(\{ top: 0/);
  assert.match(fn("openTrackPicker"), /window\.scrollTo\(\{ top: 0/);
});

test("the Ruthless word count keeps to one line on the narrowest phone", () => {
  assert.match(css, /@media \(max-width: 339px\) \{ \[data-bonus-game="ruthless"\] \.bg-worth \{ letter-spacing: 0\.4px; \} \}/);
});

test("the slip that names a Custom copy is shown whole", () => {
  assert.match(app, /querySelector\("\.fm-slip"\)\?\.scrollIntoView\(\{ block: "nearest" \}\)/);
});
