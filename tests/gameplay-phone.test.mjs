import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift, liftSource } from "./helpers/lift.mjs";

// The page in play on a small screen, and the way from one page to the next on a phone.
const APP = "../../js/app.js";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const app = read("js/app.js"), html = read("index.html");

/* ---------- A page that turns by itself waits for a phone's keyboard ---------- */

const WAIT = ["waitForKeyboard", "keyboardUp", "keyboardCame", "tapForKeyboard", "startWaitingClock", "stopKeyboardWait", "forgetKeyboard", "seenHeight"];
function turned(over = {}) {
  const page = { starts: 0, listening: 0, timers: [], opened: 0 };
  const game = { style: {}, classList: { contains: () => !page.left }, addEventListener: () => { page.listening++; }, removeEventListener: () => { page.listening = 0; } };
  const input = { blur() {} };
  const env = { KEYBOARD_WAIT_MS: 2000, turnedItself: true, shutKeyboard: null, round: 2, roundLocked: false, roundClockPending: false, gameType: "classic",
    settings: {}, touchFirst: () => true, phoneViewport: () => true, pageClockTotal: () => 10, showTimerFull() {}, focusRoundInput: () => { page.opened++; },
    $: () => input, screens: { game }, window: { innerHeight: 664, visualViewport: { height: 664, scale: 1 } },
    setTimeout: (fn, ms) => page.timers.push({ fn, ms }), clearTimeout: (id) => { if (page.timers[id - 1]) page.timers[id - 1].off = true; },
    beginRoundClock() { env.turnedItself = false; if (!env.waitForKeyboard()) page.starts++; }, ...over };
  page.waited = lift(APP, WAIT, env).waitForKeyboard();
  page.late = () => page.timers.forEach((t) => { if (!t.off) { t.off = true; t.fn(); } });   // the two seconds are up
  return Object.assign(page, { env });
}

test("the clock of a page that turned by itself stands for two seconds at most, and starts once", () => {
  const still = turned();
  assert.deepEqual([still.waited, still.starts, still.env.roundClockPending, still.timers[0].ms], [true, 0, true, 2000]);
  still.late();
  assert.equal(still.starts, 1, "nothing was touched");
  still.env.keyboardCame(); still.late();
  assert.equal(still.starts, 1);
  for (const [why, act] of [
    ["a letter", (p) => p.env.keyboardCame()],
    ["a tap on the page", (p) => p.env.tapForKeyboard({ target: { closest: () => null } })],
    ["a button", (p) => p.env.tapForKeyboard({ target: { closest: () => ({}) } })],
  ]) { const p = turned(); act(p); p.late(); assert.equal(p.starts, 1, why); }
});

test("a tap on the page opens the keyboard, for as long as it is shut", () => {
  const p = turned();
  p.late();
  p.env.tapForKeyboard({ target: { closest: () => null } });
  assert.deepEqual([p.opened, p.starts, p.listening], [1, 1, 1], "after the two seconds as well");
  p.env.keyboardCame();
  assert.equal(p.listening, 0);
  // Relaxed has no clock to hold, and the tap works there all the same.
  const slow = turned({ pageClockTotal: () => 0 });
  assert.deepEqual([slow.waited, slow.timers.length, slow.listening], [false, 0, 1]);
  slow.env.tapForKeyboard({ target: { closest: () => null } });
  assert.deepEqual([slow.opened, slow.starts], [1, 0]);
});

test("the answer held back by the ring brings the page down once, to where it is", () => {
  const moves = [];
  let shown = null;
  const game = {}, fb = { querySelector: () => shown };
  const env = { pageUp: { page: game, from: 0, to: 200 }, roundLocked: true, circleRevealTimer: 1, screens: { game }, $: () => fb, touchFirst: () => true, motionReduced: () => true, pageRest: () => 63,
    seatBy: () => 125, verdictSpan: () => [], deskUnder() {}, forgetPageUp() {}, seatVerdict: () => moves.push("seated"), setTimeout() {},
    window: { scrollY: 200, scrollTo: ({ top }) => moves.push(top) } };
  lift(APP, ["letPageDown", "seatAnswer"], env);
  env.letPageDown();   // the keyboard goes, and the ring is still being drawn
  assert.deepEqual([moves, !!env.pageUp], [[], true]);
  shown = {};
  env.seatAnswer(fb);
  assert.deepEqual([moves, env.pageUp], [[188], null]);
});

test("the clock waits only where a keyboard is missing", () => {
  assert.equal(turned({ turnedItself: false }).waited, false, "a page turned by a tap");
  assert.equal(turned({ touchFirst: () => false }).waited, false, "a computer");
  assert.equal(turned({ settings: { openKeyboard: false } }).waited, false, "a player who opens it by hand");
  assert.equal(turned({ gameType: "challenge" }).waited, false, "a word that may be going already");
  assert.equal(turned({ pageClockTotal: () => 0 }).waited, false, "no clock");
  assert.equal(turned({ window: { innerHeight: 664, visualViewport: { height: 364, scale: 1 } } }).waited, false, "it is up already");
  // A bar of shortcuts is not a keyboard, and nor is a page pinched larger.
  assert.equal(turned({ window: { innerHeight: 664, visualViewport: { height: 600, scale: 1 } } }).waited, true);
  assert.equal(turned({ window: { innerHeight: 664, visualViewport: { height: 332, scale: 2 } } }).waited, true);
  // A keyboard that makes the window itself shorter.
  const p = turned();
  p.env.window = { innerHeight: 364, visualViewport: { height: 364, scale: 1 } };
  assert.equal(p.env.keyboardUp(p.env.shutKeyboard.tall), true);
});

test("a pause takes the wait over, and a page that has gone starts nothing", () => {
  assert.match(liftSource(APP, "pauseForSettings"), /if \(stopKeyboardWait\(\)\) settingsDeferredRoundClock = true;/);
  const paused = turned();
  assert.equal(paused.env.stopKeyboardWait(), true);
  paused.late();
  assert.equal(paused.starts, 0, "Settings starts it");
  assert.equal(paused.env.stopKeyboardWait(), false);
  const left = turned();
  left.left = true; left.late();
  const next = turned();
  next.env.round = 1; next.late();
  assert.deepEqual([left.starts, next.starts], [0, 0]);
});

/* ---------- Where the page lies ---------- */

test("a phone's page rests with the paper at the top, and a short one is given the desk for it", () => {
  const env = { REST_DESK: 8, touchFirst: () => true, phoneViewport: () => true, shownCoachmarkId: null, getComputedStyle: () => ({ paddingBottom: "64px" }), document: { body: {} },
    window: { scrollY: 40, innerHeight: 664 }, screens: { game: { style: {}, classList: { contains: () => true }, getBoundingClientRect: () => ({ top: 59, bottom: 440 }) } } };
  const { pageRest, deskUnder } = lift(APP, ["pageRest", "deskUnder"], env), page = env.screens.game;
  assert.equal(pageRest(), 91);
  deskUnder(page, 91);
  assert.equal(page.style.marginBottom, "211px", "91 + 664, less the page and the 64 under it");
  deskUnder(page, 0);
  assert.equal(page.style.marginBottom, "");
  env.shownCoachmarkId = "guideMatch";
  assert.equal(pageRest(), 0, "the first game's note lies over the name");
  env.shownCoachmarkId = null; env.touchFirst = () => false;
  assert.equal(pageRest(), 0);
});

test("a short window on a computer is scrolled by what is missing, and gives its desk back", () => {
  const input = { parentElement: { getBoundingClientRect: () => ({ bottom: 427 - win.scrollY }) } };
  const win = { scrollY: 0, innerHeight: 430, scrollTo: ({ top }) => { win.scrollY = top; } };
  const env = { DESK_ROOM: 134, pageUp: null, activePageTurn: null, window: win, motionReduced: () => true, effectiveDropdown: () => true, $: () => input, getComputedStyle: () => ({ paddingBottom: "20px" }),
    document: { activeElement: input, querySelector: () => ({ getClientRects: () => [1], getBoundingClientRect: () => ({ top: 220 - win.scrollY }) }) },
    screens: { game: { style: {}, classList: { contains: () => true }, getBoundingClientRect: () => ({ bottom: 500 - win.scrollY }) } } };
  const { seatShortWindow } = lift(APP, ["seatShortWindow", "forgetPageUp", "deskUnder"], env), page = env.screens.game;
  seatShortWindow();
  assert.deepEqual([win.scrollY, page.style.marginBottom], [131, "134px"], "the heading and two titles fit under the line");
  win.innerHeight = 200; seatShortWindow();
  assert.equal(win.scrollY, 212, "never past the line over the word");
  win.innerHeight = 800; seatShortWindow();
  assert.deepEqual([page.style.marginBottom, env.pageUp], ["", null]);
});

test("the row for a phone on its side is for that alone", () => {
  const slim = (over = {}) => {
    let on; const line = {};
    const { height = 140, scale = 1, wide = 740, was = false, ...rest } = over;
    lift(APP, ["refreshAnswerViewport", "seenHeight"], { touchFirst: () => true, gameType: "classic", $: () => line, document: { activeElement: line },
      window: { innerWidth: wide, innerHeight: 340, visualViewport: { height, scale, offsetTop: 0 } }, keyboardInset: "",
      screens: { bonusplay: { classList: { contains: () => false } }, game: { classList: { contains: () => true }, hasAttribute: () => was, toggleAttribute: (_, v) => { on = v; } } }, ...rest }).refreshAnswerViewport();
    return on;
  };
  assert.equal(slim(), true);
  assert.equal(slim({ height: 240 }), false, "room enough");
  assert.equal(slim({ height: 170, scale: 2 }), false, "a page pinched larger");
  assert.equal(slim({ wide: 320 }), false, "an upright phone");
  assert.equal(slim({ gameType: "challenge" }), false);
  assert.equal(slim({ document: { activeElement: null } }), false, "the keyboard is not for this line");
  assert.equal(slim({ document: { activeElement: null }, was: true }), true, "a button was pressed on it");
  assert.equal(slim({ height: 340, was: true }), false, "and the keyboard has gone");
});

/* ---------- The list, the hints, and the warning ---------- */

test("a list over the word says the word, and has its own name back when it is not", () => {
  const head = (name) => { const el = { dataset: {}, text: name, querySelector: () => (/dd-word/.test(el.text) ? {} : null) };
    Object.defineProperty(el, "textContent", { get: () => el.text, set: (v) => { el.text = v; } }); Object.defineProperty(el, "innerHTML", { set: (v) => { el.text = v; } }); return el; };
  const said = (gameType, name = "suggestions") => {
    const el = head(name), at = { top: 60, height: 60, bottom: 120 };
    const parts = { dropdown: { classList: { contains: () => true }, querySelector: () => el, getBoundingClientRect: () => ({ top: 30, bottom: 118 }) },
      wordDisplay: { textContent: "gold", getBoundingClientRect: () => at }, timerLabel: { textContent: "6.2" } };
    const { wordListHead } = lift(APP, "wordListHead", { gameType, timerId: 1, window: {}, escapeHtml: (t) => t, $: (id) => parts[id] });
    wordListHead(); const over = el.text;
    at.top = 200; at.bottom = 260; wordListHead();
    return [over, el.text];
  };
  assert.deepEqual(said("classic", "did you mean?"), ['<b class="dd-word">gold</b><i id="ddClock">6.2</i>', "did you mean?"]);
  assert.deepEqual(said("challenge"), ["suggestions", "suggestions"], "which may be hiding it");
});

test("the way on is laid again at the foot of an answer only while the first is off the top", () => {
  const foot = { hidden: true, inert: false, classList: { toggle: (_, v) => { foot.away = v; } } }, env = { countdownId: null, document: { querySelector: (q) => (/foot/.test(q) ? foot : way) } };
  let bottom = 300; const way = { getBoundingClientRect: () => ({ bottom }) };
  const { showFootSlip } = lift(APP, "showFootSlip", env), now = () => { showFootSlip(); return [foot.hidden, foot.inert]; };
  assert.deepEqual(now(), [true, true]);
  bottom = -4; env.countdownId = 5;
  assert.deepEqual(now(), [true, true], "a running count says where the page is going");
  env.countdownId = null;
  assert.deepEqual(now(), [false, false]);
  bottom = 300;
  assert.deepEqual([...now(), foot.away], [false, true, true], "it keeps its room, out of reach");
});

test("the title that may not be used is named straight under the line, before the instructions", () => {
  const order = ['class="input-area"', 'id="excludedNote"', 'id="gameHint"', 'id="hintBox"'].map((id) => html.indexOf(id));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(html.split('id="excludedNote"').length, 2);
});

test("the first run's notes keep off the hint button, and stay on the trinket", () => {
  assert.match(app, /There are three, and none of them is the answer\.'[^]{0,400}?avoid: \["#hintBtn", /);
  const aim = app.match(/aim: (\(\) => \[\.\.\.document\.querySelectorAll\("\.bracelet-wrap \.trinket-dangle"\)\]\.pop\(\)),/);
  assert.ok(aim, "the last on the strand, which nothing takes the mark off");
});
