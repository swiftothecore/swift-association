// What an ending sounds like: the page, the stamp that comes down on it, the book, and then what was won.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { lift } from './helpers/lift.mjs';
import { SOUND_BANK, SOUND_MB } from '../js/soundbank.js';

const APP = '../../js/app.js', read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const app = read('../js/app.js'), css = read('../styles.css');
const number = (name) => +app.match(new RegExp(`^const ${name} = (\\d+);`, 'm'))[1];
const words = (name) => app.match(new RegExp(`^const ${name} = "(.+)";`, 'm'))[1];
const TOUCH = number('STAMP_TOUCH_MS'), HIT = number('STAMP_HIT_MS'), RINGS = number('STAMP_RINGS_MS'),
  BOOK = number('FLOURISH_MS'), LEAD = number('UNLOCK_LEAD_MS'), TOAST = number('TOAST_CHIME_MS');

/* One ending, on a clock that starts at 0. `stamps` is what is on the page: [the selector list it answers to, its wait, more]. */
function ending({ stamps = [], turning = false, scale = 1, flourish = true, reward = null, off = [] }) {
  const heard = [], timers = [], micro = [];
  let now = 0;
  const els = stamps.map(([which, wait, more = {}]) => ({ which, wait, matches: (s) => s === '.is-down' && !!more.down,
    getClientRects: () => (more.hidden ? [] : [1]) }));
  const env = {
    STAMP_TOUCH_MS: TOUCH, STAMP_HIT_MS: HIT, STAMP_RINGS_MS: RINGS, FLOURISH_MS: BOOK, UNLOCK_LEAD_MS: LEAD, TOAST_CHIME_MS: TOAST, STAMP_LANDS_MS: 1050,
    BIG_STAMPS: 'big', SMALL_STAMPS: 'small', REWARD_RANK: ['sticker', 'polaroid', 'charm', 'mastery'],
    chimeFrom: -Infinity, toastLandAt: 0, bookShuts: null, flourishThisRun: false, unlockChimePending: null, stampLandsAt: 0,
    turningToEnding: turning, animScale: () => scale, motionReduced: () => false, activeScreenName: () => 'results',
    screens: { results: { querySelectorAll: (which) => els.filter((e) => e.which === which) } },
    getComputedStyle: (e) => ({ animationDelay: `${e.wait / 1000}s` }), queueMicrotask: (fn) => micro.push(fn),
    Date: { now: () => now }, performance: { now: () => now }, setTimeout: (fn, ms) => timers.push([now + ms, fn]),
    sfx: { warm() {}, hush: (n) => heard.push([now, `hush ${n}`]) },
    playSound: (n, { delay = 0 } = {}) => { if (!off.includes(n)) heard.push([now + delay, n]); },
  };
  const run = lift(APP, ['playRunFlourish', 'soundEnding', 'playUnlockChime'], env);
  if (flourish) run.playRunFlourish(); else run.soundEnding();
  if (reward) run.playUnlockChime(reward);
  micro.forEach((fn) => fn());
  while (timers.length) { timers.sort((a, b) => a[0] - b[0]); const [at, fn] = timers.shift(); now = Math.max(now, at); fn(); }
  return { heard: heard.sort((a, b) => a[0] - b[0]), order: heard.map((h) => h[1]), at: Object.fromEntries(heard.map(([t, n]) => [n, t])), toast: env.toastLandAt };
}

test('with no stamp the book shuts in the last turn’s place, as it always did', () => {
  const plain = ending({ reward: 'charm' });
  assert.deepEqual(plain.heard, [[0, 'close'], [BOOK + LEAD, 'charm']]);
  assert.equal(plain.toast, BOOK + LEAD - TOAST);
  assert.deepEqual(ending({ turning: true, reward: 'charm' }).heard, [[500, 'close'], [500 + BOOK + LEAD, 'charm']]);
});

test('a stamp goes before the book, and the book before the reward, with nothing on top of anything', () => {
  for (const [stamps, name] of [[[['small', 500]], 'stamp'], [[['big', 500]], 'bigstamp']]) {
    const e = ending({ stamps, turning: true, reward: 'charm' });
    assert.deepEqual(e.order, ['hush page', name, 'close', 'charm'], 'turnToEnding has already played the page');
    const thud = e.at[name] + HIT;
    assert.equal(thud, 500 + TOUCH, 'heard as the rubber meets the paper');
    assert.ok(e.at['hush page'] < thud, 'a long page turn is let go before the stamp is on it');
    assert.ok(e.at.close - thud >= 200, 'the thud has gone before the book starts to shut');
    assert.equal(e.at.charm - e.at.close, BOOK + LEAD, 'and the book has shut before the chime');
    assert.equal(e.toast, e.at.charm - TOAST, 'the first toast starts down just ahead of its chime');
  }
});

test('where the page does not turn the turn is still heard, so the stamp does not come down out of silence', () => {
  const e = ending({ stamps: [['small', 400]], reward: 'charm' });
  assert.deepEqual(e.order, ['page', 'hush page', 'stamp', 'close', 'charm']);
  assert.deepEqual([e.at.page, e.at.stamp + HIT], [0, 400 + TOUCH]);
});

test('two stamps at the same moment are heard as the heavier one', () => {
  const e = ending({ stamps: [['small', 500], ['big', 500]], turning: true });
  assert.deepEqual(e.order.filter((n) => /stamp/.test(n)), ['bigstamp']);
});

test('a stamp that is there from the start is heard at once, with no page turn before it', () => {
  const e = ending({ stamps: [['big', 0]], reward: 'charm' });
  assert.deepEqual(e.order, ['bigstamp', 'close', 'charm']);
  assert.ok(e.at.bigstamp + HIT < 100);
});

test('one that is already down, or not on the page, makes no sound and holds nothing up', () => {
  for (const more of [{ down: true }, { hidden: true }])
    assert.deepEqual(ending({ stamps: [['big', 500, more]], turning: true }).heard, [[500, 'close']]);
});

test('a Daily torn open is stamped with no book to shut, and its charms wait for the thud', () => {
  const e = ending({ stamps: [['small', 400]], flourish: false, reward: 'charm' });
  assert.deepEqual(e.order, ['stamp', 'charm']);
  assert.ok(e.at.charm >= e.at.stamp + HIT + RINGS);
  assert.match(app.slice(app.indexOf('function writeOpenedDaily('), app.indexOf('function showDailyResult(')), /renderDailyTally\(\);[^]*soundEnding\(\);/);
});

test('the sound is counted from when the press starts, however long the page took to draw', async () => {
  // Laid at 0 and drawn 300 ms later: the press starts then, and the page has only just heard so, at 312.
  const heard = [], timers = [];
  let now = 0, drawn;
  const press = { animationName: 'run-stamp-press', startTime: 300, ready: new Promise((ok) => { drawn = ok; }) };
  const el = { matches: () => false, getClientRects: () => [1], getAnimations: () => [{ animationName: undefined }, press] };
  const env = { STAMP_TOUCH_MS: TOUCH, STAMP_HIT_MS: HIT, STAMP_RINGS_MS: RINGS, FLOURISH_MS: BOOK, UNLOCK_LEAD_MS: LEAD, TOAST_CHIME_MS: TOAST,
    BIG_STAMPS: 'big', SMALL_STAMPS: 'small', chimeFrom: -Infinity, toastLandAt: 0, bookShuts: 0, activeScreenName: () => 'results',
    screens: { results: { querySelectorAll: (which) => (which === 'small' ? [el] : []) } }, getComputedStyle: () => ({ animationDelay: '0.4s' }),
    Date: { now: () => now }, performance: { now: () => now }, document: { timeline: { get currentTime() { return now; } } },
    setTimeout: (fn, ms) => timers.push([now + ms, fn]), sfx: { warm: (n) => heard.push(['warm', n]), hush() {} },
    playSound: (n, { delay = 0 } = {}) => heard.push([now + delay, n]) };
  lift(APP, ['soundEnding'], env).soundEnding();
  assert.deepEqual(heard, [[0, 'page'], ['warm', 'stamp']], 'the turn is heard at once, and nothing else is until there is something to see');
  assert.ok(env.toastLandAt > 400, 'and no prize lands in the meantime');
  now = 312; drawn(); await press.ready; await null;
  const at = Object.fromEntries(heard.map(([t, n]) => [n, t]));
  assert.equal(at.stamp + HIT, 300 + 400 + TOUCH);
  assert.equal(at.close, 300 + 400 + TOUCH + RINGS, 'the book keeps its distance from the stamp');
  assert.equal(env.chimeFrom, at.close + BOOK + LEAD);
  assert.equal(timers[0][0], 300 + 400 + TOUCH - 80);
});

test('a page left before it was ever drawn is not stamped behind the player', async () => {
  const heard = [], gone = Promise.reject(new Error('cancelled'));
  const el = { matches: () => false, getClientRects: () => [1], getAnimations: () => [{ animationName: 'verdict-press', ready: gone }] };
  lift(APP, ['soundEnding'], { STAMP_TOUCH_MS: TOUCH, STAMP_HIT_MS: HIT, STAMP_RINGS_MS: RINGS, FLOURISH_MS: BOOK, UNLOCK_LEAD_MS: LEAD, TOAST_CHIME_MS: TOAST,
    BIG_STAMPS: 'big', SMALL_STAMPS: 'small', chimeFrom: 0, toastLandAt: 0, bookShuts: 500, activeScreenName: () => 'results',
    screens: { results: { querySelectorAll: () => [el] } }, getComputedStyle: () => ({ animationDelay: '0.5s' }), sfx: { warm() {}, hush() {} },
    playSound: (n) => heard.push(n) }).soundEnding();
  await new Promise((ok) => setTimeout(ok));
  assert.deepEqual(heard, []);
});

test('two stamps on one page come down together, so the one sound is both of theirs', () => {
  const waits = Object.fromEntries(Object.values(PRESSES).map((name) => [name, css.match(new RegExp(`animation: ${name} [^;]*var\\(--press-wait, ([\\d.]+)s\\)`))[1]]));
  // A bonus card takes only its own, and no other.
  assert.equal(new Set(['run-stamp-press', 'verdict-press', 'pass-press'].map((n) => waits[n])).size, 1, JSON.stringify(waits));
});

test('a Daily looked at again has its stamp down already', () => {
  assert.match(app.slice(app.indexOf('function showDailyResult(')).slice(0, 2400), /renderDailyTally\(\);\n.*run-stamp"\)\?\.classList\.add\("is-down"\)/);
});

/* ---------- the picture ---------- */

// Where an animation's `scale` first comes down to its resting size, as a part of its whole length.
function touches(name) {
  const body = css.slice(css.indexOf(`@keyframes ${name} {`)).split(/\n\s*}\n/)[0];
  const [from, to] = [...body.matchAll(/(\d+)%\s*{[^}]*scale\(([\d.]+)\)/g)].map((m) => [+m[1] / 100, +m[2]]);
  const want = (from[1] - 1) / (from[1] - to[1]);   // how far through the way down it is at its own size
  const b = (p1, p2, t) => 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3;   // cubic-bezier(.2,1.3,.4,1)
  let t = 0; while (b(1.3, 1, t) < want) t += 0.001;
  return b(0.2, 0.4, t) * to[0];
}
const PRESSES = { '.run-stamp': 'run-stamp-press', '.bg-stamp': 'bg-stamp-press', '.chall-verdict.is-win .chall-verdict-stamp': 'verdict-press', '.run-end-pass.is-new .guest-admit': 'pass-press' };

test('every stamp that comes down is on one of the two lists, and meets the paper when the sound says', () => {
  assert.deepEqual(`${words('SMALL_STAMPS')}, ${words('BIG_STAMPS')}`.split(', ').sort(), Object.keys(PRESSES).sort());
  for (const [sel, name] of Object.entries(PRESSES)) {
    const rule = css.match(new RegExp(`animation: ${name} ([\\d.]+)s cubic-bezier\\(\\.2,1\\.3,\\.4,1\\) var\\(--press-wait`));
    assert.ok(rule, `${sel} waits for the page by --press-wait`);
    const ms = touches(name) * rule[1] * 1000;
    assert.ok(Math.abs(ms - TOUCH) <= 12, `${name} touches ${ms.toFixed(0)} ms in`);
  }
});

test('every one of them lands once: shown again, it is already down', () => {
  const heard = app.match(/\[([^\]]+)\]\.includes\(e\.animationName\)\) e\.target\.classList\.add\("is-down"\)/)[1];
  const still = [...css.matchAll(/([^{}]*){ animation: none; }/g)].map((m) => m[1]).join(' ');
  for (const [sel, name] of Object.entries(PRESSES)) {
    if (name === 'pass-press') continue;   // a guest's pass is new once: it stops being .is-new as the stamp lands
    assert.ok(heard.includes(`"${name}"`), name); assert.ok(still.includes(`${sel}.is-down`), sel);
  }
  assert.match(app, /"pass-press"\) e\.target\.closest\("\.run-end-pass"\)\.classList\.remove\("is-new"\)/);
});

test('with motion off, and at Instant, every one of them is there from the start', () => {
  const still = [...css.matchAll(/([^{}]*){ animation: none; }/g)].map((m) => m[1]);
  for (const sel of Object.keys(PRESSES)) for (const how of ['[data-reduce-motion="on"]', '[data-anim-speed="instant"]'])
    assert.ok(still.some((s) => s.includes(how) && s.includes(sel)), `${sel} under ${how}`);
});

/* ---------- the files ---------- */

test('both stamps have plenty of takes, and fit in the wait that is left for them', () => {
  for (const name of ['stamp', 'bigstamp']) {
    const { at } = SOUND_BANK[name];
    assert.ok(at.length >= 6, name);
    assert.ok(Math.max(...at.map((a) => a[1])) * 1000 <= HIT + 400, 'short');
  }
  assert.match(app, /stamp: "soundPaper", bigstamp: "soundPaper"/);
});

test('the bank describes the files that are there, and what Settings says they weigh is true', () => {
  const dir = new URL('../sounds/', import.meta.url), files = readdirSync(dir).filter((f) => f.endsWith('.mp3'));
  assert.deepEqual(files.map((f) => f.slice(0, -4)).sort(), Object.keys(SOUND_BANK).sort());
  for (const f of files) assert.equal(createHash('sha1').update(readFileSync(new URL(f, dir))).digest('hex').slice(0, 8), SOUND_BANK[f.slice(0, -4)].v, f);
  assert.equal(+(files.reduce((a, f) => a + statSync(new URL(f, dir)).size, 0) / 1e6).toFixed(1), SOUND_MB);
});
