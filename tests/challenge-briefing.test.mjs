import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { ALBUM_COLORS, CB_ALBUM_COLORS } from "../js/config.js";
import { paperTextInk } from "../js/util.js";

const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)
  .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// The card lies on its own paper at night, so its inks are worked out against that and not against the page's.
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const cardPaper = (scope) => css.match(new RegExp(`${scope} \\.chall-curtain-card:not\\(\\.tour-card\\) \\{\\s*--paper: (#[0-9a-f]{6});`))[1];
const nightCard = cardPaper(':root\\[data-theme="dark"\\]');
const nightHighCard = cardPaper(':root\\[data-theme="dark"\\] body\\[data-contrast="high"\\]');

test("album briefing text stays readable on every paper and both palettes", () => {
  const stocks = ["#f5efe1", "#e8d9b8", "#f1e4c9", "#f6e4e4", "#dfe3e8", "#e2e8d8"];
  const themes = stocks.map((paper) => [paper, "#2b2722", 4.5]);
  themes.push([nightCard, "#ece5d6", 4.5], ["#ffffff", "#000000", 7], [nightHighCard, "#ffffff", 7]);
  for (const palette of [ALBUM_COLORS, CB_ALBUM_COLORS]) {
    for (const [album, color] of Object.entries(palette)) {
      for (const [paper, pen, minimum] of themes) {
        const ink = paperTextInk(color, paper, pen, minimum);
        assert.ok(contrast(ink, paper) >= minimum, `${album}: ${ink} on ${paper}`);
        if (contrast(color, paper) >= minimum) assert.equal(ink, color, "already readable colours stay intact");
      }
    }
  }
});

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
test("a dealt card's night inks are worked out against the paper the card takes at night", () => {
  const night = [...(app.match(/const dealUnder = [^]*?;\n/)[0] + app.match(/function dealCardHTML\([^]*?\n}/)[0]).matchAll(/paperTextInk\(\w+, "(#[0-9a-f]{6})", "#ece5d6"\)/g)];
  assert.deepEqual(night.map((m) => m[1]), [nightCard, nightCard]);
});

test("a changed target shows the old one beside the new one, and says the rest once", () => {
  const context = vm.createContext({
    BRIEF_GOAL: /\d+/,
    escapeHtml: (text) => text,
    briefWas: (text) => `<del>${text}</del>`, briefLoopSVG: () => "",
  });
  vm.runInContext(app.match(/function briefWinHTML\([^]*?\n}/)[0], context);
  const result = context.briefWinHTML("Clear 10 of 13 pages.", "Clear 9 of 13 pages.");
  assert.match(result, /<span class="brief-change"><del>9<\/del>/);
  assert.equal((result.match(/of\u00a013\u00a0pages/g) || []).length, 1);
  assert.match(result, /brief-goal-ink">10</);
  assert.match(context.briefWinHTML("Write 1500 characters.", "Write 1100 characters."), /<del>1100<\/del>/);
});

const begin = app.match(/function beginRoundClock\([^]*?\n}/)[0];
function queuedCards({ phone = false, wager = false } = {}) {
  const focused = [];
  const timers = [], clicks = [];
  const classes = new Set();
  let key;
  const button = { addEventListener: (_name, fn) => { button.click = fn; } };
  const overlay = {
    innerHTML: "brief",
    classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) },
    querySelector(selector) {
      if (selector === ".chall-curtain-card") return {};
      return this.innerHTML === "brief" ? button : null;
    },
    addEventListener: (_name, fn) => clicks.push(fn),
  };
  const context = vm.createContext({
    settingsPauseActive: false, settingsDeferredRoundClock: false, clearTimeout() {}, pageOneBeat: null, pageOneWaits: () => false, waitForKeyboard: () => false,
    phoneViewport: () => phone, wagerRuleActive: () => wager,
    focusRoundInput: () => focused.push(overlay.innerHTML),
    roundCurtainHTML: () => ["brief", "notice"],
    $: () => ({ parentNode: {}, classList: { contains: () => false } }),
    gameType: "challenge", currentChallenge: { rule: "switchup" },
    showTimerFull() {}, motionReduced: () => true, fitCurtain() {}, readCardAloud() {}, holdPageUnder() {}, givePageBack() {}, sayPrompt() {}, seatOnPhone() {}, shieldFreshCard() {}, settleSeaPage() {}, settleWhosePage() {},
    curtainKeyOff: null, curtainReadLength: () => 30,
    CURTAIN_NOTICE_MS: 900, CURTAIN_MS_PER_CHAR: 45, CURTAIN_MIN_MS: 1750, CURTAIN_MAX_MS: 4200,
    scheduleCurtainTimer: (fn, ms) => timers.push({ fn, ms }),
    document: {
      querySelector: () => overlay,
      addEventListener: (_name, fn) => { key = fn; },
      removeEventListener: () => { key = null; },
    },
  });
  vm.runInContext(begin + "\nbeginRoundClock();", context);
  const event = (repeat = false) => ({
    key: "Enter", repeat, stopped: false, target: {},
    stopPropagation() { this.stopped = true; }, preventDefault() {},
  });
  return { overlay, timers, classes, focused,
    clickStamp() {
      const e = event();
      button.click(e);
      // Bubble into the overlay's current listeners, including one installed by the swap.
      if (!e.stopped) clicks.slice().forEach((fn) => fn(e));
    },
    clickNotice() { clicks.slice().forEach((fn) => fn(event())); },
    enter(repeat = false) { key?.(event(repeat)); },
  };
}

test("one reduced-motion stamp click leaves the queued notice up to be read", () => {
  const cards = queuedCards();
  cards.clickStamp();
  assert.equal(cards.overlay.innerHTML, "notice");
  assert.equal(cards.classes.has("leaving"), false);
  assert.equal(cards.timers.length, 1);
  assert.ok(cards.timers[0].ms >= 1000, "the next notice gets its reading interval");
  cards.clickNotice();
  assert.equal(cards.classes.has("leaving"), true, "a separate click can still skip the notice");
});

test("Enter acknowledges the briefing without also spending the following notice", () => {
  const cards = queuedCards();
  cards.enter();
  assert.equal(cards.overlay.innerHTML, "notice");
  assert.equal(cards.classes.has("leaving"), false);
  cards.enter(true);
  assert.equal(cards.classes.has("leaving"), false);
});

test("on a phone the start button's own tap opens the keyboard, and nothing does before it", () => {
  const cards = queuedCards({ phone: true });
  assert.deepEqual(cards.focused, [], "the briefing is still being read");
  cards.clickStamp();
  assert.equal(cards.focused.length, 1, "iOS only allows it inside the tap");
  const desk = queuedCards();
  desk.clickStamp();
  assert.equal(desk.focused.length, 0, "a desktop line never lost the focus");
  const wager = queuedCards({ phone: true, wager: true });
  wager.clickStamp();
  assert.equal(wager.focused.length, 0, "the stake is asked before the answer line");
});

test("a briefing still up refuses the answer line on a phone only", () => {
  const src = app.match(/function briefingHoldsKeyboard\([^]*?\n}/)[0] + app.match(/function focusRoundInput\([^]*?\n}/)[0];
  const focuses = (phone, up) => {
    let n = 0;
    const context = vm.createContext({
      settingsPauseActive: false, settings: { openKeyboard: true }, phoneViewport: () => phone,
      document: { querySelector: () => (up ? {} : null) }, input: { focus: () => { n++; } },
    });
    vm.runInContext(src + "\nfocusRoundInput(input);", context);
    return n;
  };
  assert.equal(focuses(true, true), 0);
  assert.equal(focuses(true, false), 1);
  assert.equal(focuses(false, true), 1);
});
