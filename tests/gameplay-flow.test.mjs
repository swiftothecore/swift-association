// How a run moves: the waits before a page's clock, the way off a verdict and how long it counts, the pass,
// the second press of an Enter, and how long a refusal stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { SETTINGS_KEY } from '../js/config.js';

const APP = '../../js/app.js';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const app = read('js/app.js'), css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const on = (yes) => ({ classList: { contains: () => yes } });
// A function written on one line, which lift cannot find the end of.
const short = (name, env) => { env[name] = new Function('env', `with (env) { return (${app.match(new RegExp(`^function ${name}\\(.*\\}$`, 'm'))[0]}); }`)(env); return env[name]; };
// A clock the test turns by hand.
const hand = () => { const due = []; return { due, setTimeout: (fn, ms) => due.push({ fn, ms }), clearTimeout: (id) => { if (id) due[id - 1] = null; },
  ring() { const list = due.filter(Boolean); due.fill(null); list.forEach((d) => d.fn()); } }; };

/* ---------- Before the clock ---------- */

test('page one stands for as long as it takes to fade in, and no other page does', () => {
  const env = { round: 1, gameType: 'classic', pageClockTotal: () => 10, motionReduced: () => false, animInstant: () => false, dailyPinnedClock: () => null };
  const waits = (over) => lift(APP, 'pageOneWaits', { ...env, ...over }).pageOneWaits();
  for (const gameType of ['classic', 'infinite', 'daily', 'album', 'guest', 'custom']) assert.equal(waits({ gameType }), true, gameType);
  for (const over of [{ round: 2 }, { gameType: 'challenge' }, { pageClockTotal: () => 0 }, { motionReduced: () => true }, { animInstant: () => true },
    { gameType: 'daily', dailyPinnedClock: () => ({ remaining: 4, total: 10 }) }]) assert.equal(waits(over), false, Object.keys(over).join());
});

test('Settings opened in page one\'s breath keeps the clock standing, and leaving in it starts nothing', () => {
  const clock = hand(); let started = 0;
  const env = { ...clock, settingsPauseActive: false, settingsDeferredRoundClock: false, clockStands: false, roundClockPending: false, pageOneBeat: null, PAGE_ONE_BEAT_MS: 450,
    pageOneWaits: () => true, screens: { game: on(true) }, waitForKeyboard: () => { started++; return true; } };
  const { beginRoundClock } = lift(APP, 'beginRoundClock', env);
  beginRoundClock();
  assert.deepEqual([env.clockStands, env.roundClockPending, clock.due.at(-1).ms, started], [true, true, 450, 0]);
  env.settingsPauseActive = true; clock.ring();
  assert.deepEqual([env.clockStands, env.settingsDeferredRoundClock, started], [false, true, 0]);
  env.settingsPauseActive = false; beginRoundClock();   // as resumeFromSettings does
  assert.equal(started, 0); clock.ring(); assert.equal(started, 1);
  beginRoundClock(); env.screens.game = on(false); clock.ring();
  assert.equal(started, 1);
});

test('a how to play note already on its way out does not take hold of the clock', () => {
  const hold = (leaving, value = '') => { const env = { shownCoachmarkId: 'guideType', noteShutOut: false, noteHoldsClock: () => true, clockHeldByNote: null, coachmarkFit: leaving ? null : {}, showTimerFull() {}, $: () => ({ value }) };
    return lift(APP, 'holdClockForNote', env).holdClockForNote(() => {}); };
  assert.equal(hold(false), true);
  assert.equal(hold(true), false, 'nothing would ever have let go of it');
  assert.equal(hold(false, 'lo'), false);
});

test('a page whose clock is about to start is covered when a phone is put away', () => {
  const env = { screens: { game: {} }, pausedClockState: null, pausedVanishRemaining: null, countdownId: null, settingsDeferredRoundClock: false, curtainTimers: [], clockStands: true };
  env.liveRunScreen = () => env.screens.game;
  const { runPauseHasStakes } = lift(APP, 'runPauseHasStakes', env);
  assert.equal(runPauseHasStakes(), true);
  env.clockStands = false; assert.equal(runPauseHasStakes(), false);
});

/* ---------- The count ---------- */

test('a title counts three, anything with more to read counts two longer, and a longer choice is kept', () => {
  const secs = (countdownSecs, brief) => short('verdictSecs', { settings: { countdownSecs }, VERDICT_LONGER: +app.match(/const VERDICT_LONGER = (\d+);/)[1] })(brief);
  assert.deepEqual([secs(3, true), secs(3), secs(8, true), secs(8)], [3, 5, 8, 10]);
  assert.match(app, /verdictSecs\(plainRun\(\) && !lyricMatch && !aside && !isGameOver\(\)\)/);
});

test('an old saved five goes to three once, and every other length stays', async () => {
  const kept = new Map(), was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), key: () => null, length: 0 } });
  try {
    const { loadSettings, saveSettings } = await import('../js/storage.js');
    assert.equal(loadSettings().countdownSecs, 3, 'a new notebook');
    for (const [saved, now] of [[5, 3], [3, 3], [4, 4], [8, 8]]) { kept.set(SETTINGS_KEY, JSON.stringify({ countdownSecs: saved })); assert.equal(loadSettings().countdownSecs, now, String(saved)); }
    kept.set(SETTINGS_KEY, JSON.stringify({ countdownSecs: 5 }));
    saveSettings({ ...loadSettings(), countdownSecs: 5 });   // picked again since
    assert.equal(loadSettings().countdownSecs, 5);
    kept.set(SETTINGS_KEY, JSON.stringify({ theme: 'dark' }));
    assert.equal(loadSettings().countdownSecs, 3, 'one that never saved a length');
  } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; }
});

test('the count stands still in a hidden tab, and never starts under a note that is only shown once', () => {
  let tick = null, turned = 0, held = 0, note = null; const cd = {}, doc = { hidden: false };
  const env = { countdownId: null, settingsPauseActive: false, document: doc, nextRound: () => { turned++; }, turnedItself: false, setInterval: (fn) => { tick = fn; return 7; }, clearInterval() {},
    pauseAutoAdvanceForReading: () => { held++; }, $: (id) => (id === 'cd' ? cd : { querySelector: () => (id === 'feedback' ? note : null) }) };
  const { runCountdown } = lift(APP, 'runCountdown', env);
  runCountdown(3); tick(); assert.equal(cd.textContent, 2);
  doc.hidden = true; for (let i = 0; i < 20; i++) tick();
  assert.deepEqual([cd.textContent, turned], [2, 0]);
  doc.hidden = false; tick(); tick(); assert.equal(turned, 1);
  note = {}; tick = null; runCountdown(3);
  assert.deepEqual([held, tick, env.countdownId], [1, null, null]);
});

/* ---------- The way on ---------- */

test('a plain run has its way on under the verdict on a computer, as a key that says when Enter turns the page', () => {
  const env = { gameType: 'classic', screens: { game: on(true) }, matchMedia: () => ({ matches: false }), touchFirst: () => false, settings: { enterOnMiss: true }, RETURN_MARK: '[return]', CTA_ARROW: '[arrow]' };
  const f = lift(APP, ['plainRun', 'verdictMarkup', 'turnSlip'], env);
  const key = /class="turn-key".*\[return\]/, arrow = /class="turn-key".*\[arrow\]/;
  for (const gameType of ['classic', 'infinite', 'daily']) { env.gameType = gameType; assert.match(f.verdictMarkup('HEAD', 'CARDS', 'NEXT'), /^HEAD.*is-high.*NEXT.*CARDS$/, gameType);
    assert.match(f.turnSlip('continueBtn'), key); assert.match(f.turnSlip('footNextBtn'), key); }
  env.settings.enterOnMiss = false; assert.match(f.turnSlip('continueBtn'), arrow);
  env.settings.enterOnMiss = true; env.touchFirst = () => true; assert.match(f.turnSlip('continueBtn'), arrow);
  env.touchFirst = () => false;
  for (const gameType of ['challenge', 'album', 'guest', 'lineup', 'custom']) { env.gameType = gameType;
    assert.match(f.verdictMarkup('HEAD', 'CARDS', 'NEXT'), /^HEADCARDS.*NEXT/, gameType); assert.match(f.turnSlip('continueBtn'), /class="turn-slip"/); assert.doesNotMatch(f.turnSlip('continueBtn'), /\[return\]/); }
  env.gameType = 'classic'; env.screens.game = on(false);   // the shelf leaves gameType on whatever was played last
  assert.equal(f.plainRun(), false);
});

test('an Enter meant for the answer does not turn a miss, and turns it once it has been seen', () => {
  let now = 0; const env = { performance: { now: () => now }, LATE_ENTER_MS: 700, missShownAt: -Infinity, roundResults: [false], roundVerseTier: [], riskSaved: [], riskSkull: [] };
  const { playVerdict } = lift(APP, 'playVerdict', env), missUnread = short('missUnread', env);
  const after = (correct, ms) => { env.missShownAt = -Infinity; playVerdict(correct); now += ms; const x = missUnread(); now += 5000; return x; };
  assert.deepEqual([after(false, 50), after(false, 690), after(false, 710), after(true, 50)], [true, true, false, false]);
});

/* ---------- The pass ---------- */

test('a plain page with no clock can be passed, but not by the tap that turned the last one', () => {
  let total = 0; const sent = [];
  const env = { gameType: 'classic', screens: { game: on(true) }, pageClockTotal: () => total, newSongRuleActive: () => false, roundLocked: false, roundClockPending: false, settingsPauseActive: false,
    curtainUp: () => false, performance: { now: () => 5000 }, roundStart: 2000, LATE_ENTER_MS: 700, huntPassed: false };
  env.submitAnswer = (...a) => sent.push([...a, env.huntPassed]);
  short('clocklessPass', env);
  const { passPage } = lift(APP, ['passPage', 'plainRun'], env);
  passPage(); assert.deepEqual(sent, [[null, true, true]]);
  env.roundStart = 4600; passPage(); env.roundStart = 2000;
  total = 10; passPage(); total = 0;
  env.gameType = 'album'; passPage();
  assert.equal(sent.length, 1);
});

test('a passed page is written up as passed, not as one the clock took', () => {
  const env = { roundResults: [true, false, false, false], roundTyped: [true, null, false, true], roundRejects: [[], [{ title: 'Mine' }], [], [{ title: 'Style' }]] };
  assert.deepEqual(lift(APP, 'wroteOnMisses', env).wroteOnMisses(), [null, false, '', 'Style']);
  assert.match(app, /roundTyped\[round - 1\] = huntPassed \? null : !isTimeout;/);
  assert.match(app, /wrote\[i\] === false \? "you passed"/);
});

/* ---------- What the page says ---------- */

test('only the thirteenth page of Classic and the Daily is called the last', () => {
  const last = (gameType, round) => { const env = { gameType, round, TOTAL_ROUNDS: 13, screens: { game: on(true) } }; lift(APP, 'plainRun', env); return short('lastPageKnown', env)(); };
  assert.deepEqual([last('classic', 13), last('daily', 13), last('classic', 12), last('infinite', 13), last('challenge', 13), last('album', 13)], [true, true, false, false, false, false]);
});

test('"finally." says how many times the word had won', () => {
  const said = (count) => lift(APP, 'revengeNote', { runNemesisNoted: false, runNemesis: { key: 'rain', count }, foldsCatalogue: () => true, roundWords: ['rain'], round: 1, countWord: (n) => ({ 4: 'four' })[n] || String(n) })
    .revengeNote().replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ');
  assert.equal(said(2), 'finally. it had beaten you twice.');
  assert.equal(said(4), 'finally. it had beaten you four times.');
});

test('a refusal stays four seconds, or until the player writes again, and never under 1.7', () => {
  const clock = hand(); let now = 0; const classes = new Set(['show']);
  const num = (name) => +app.match(new RegExp(`${name} = (\\d+)`))[1];
  const [stays, least, goes] = ['REJECT_STAYS_MS', 'REJECT_LEAST_MS', 'REJECT_GOES_MS'].map(num);
  assert.deepEqual([stays, least], [4000, 1700]);
  assert.match(css, new RegExp(`\\.reject-flash\\.show\\.is-going \\{ animation: reject-out ${goes / 1000}s ease both; \\}`), 'the fade and the timer that ends it');
  const el = { classList: { contains: (c) => classes.has(c), add: (c) => classes.add(c), remove: (...c) => c.forEach((x) => classes.delete(x)) } };
  const env = { ...clock, performance: { now: () => now }, $: () => el, rejectShownAt: 0, rejectFlashTimer: null, REJECT_LEAST_MS: least, REJECT_GOES_MS: goes };
  const { rejectAnswered } = lift(APP, ['rejectAnswered', 'endRejectFlash'], env);
  now = 300; rejectAnswered(); assert.equal(now + clock.due.at(-1).ms + goes, 1700, 'written again at once');
  now = 2500; rejectAnswered(); assert.equal(clock.due.at(-1).ms, 0, 'written again later');
  clock.ring(); assert.deepEqual([...classes], ['show', 'is-going']);
  const before = clock.due.length; rejectAnswered(); assert.equal(clock.due.length, before, 'already going');
  clock.ring(); assert.equal(classes.size, 0);
});
