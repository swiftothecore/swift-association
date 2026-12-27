// What one run or screen leaves behind for the next: a shelf clock, a held start, a key, a
// history entry and a count taken off the wrong catalogue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const between = (from, to) => { const a = source.indexOf(from); return source.slice(a, source.indexOf(to, a)); };

test('a run started over a live shelf run stops the shelf run\'s clock and countdown', () => {
  const stopped = [];
  const env = {
    bonusGame: { id: 'then-what' }, bonusPuzzle: {}, bonusEndless: true, bonusEnded: false,
    stopBonusClock: () => stopped.push('clock'), stopBonusCountdown: () => stopped.push('countdown'),
    stopChainBeat: () => stopped.push('beat'), disarmBonusQuit: () => {},
    document: { querySelectorAll: () => [], body: { classList: { remove() {} } } },
  };
  lift(APP, ['resetRunState', 'dropBonusRun'], env).resetRunState();
  assert.deepEqual(stopped, ['clock', 'countdown', 'beat']);
  assert.equal(env.bonusGame, null);
  assert.equal(env.bonusEndless, false);
});

test('a zine waiting on its pictures is not dealt under a drawer opened meanwhile', async () => {
  let dealt = 0, open = false;
  const env = {
    signsLoaded: () => false, loadSigns: () => Promise.resolve(true), bonusStartHeld: false,
    activeScreenName: () => 'bonus', bonusPick: 'so-many-signs', bonusGame: null, settingsPauseActive: false,
    document: { body: { classList: { contains: () => open } } },
    disarmBonusQuit: () => { dealt++; throw new Error('dealt'); },
  };
  const { startBonusGame } = lift(APP, 'startBonusGame', env);
  startBonusGame({ id: 'so-many-signs' });
  open = true;
  await new Promise((r) => setImmediate(r));
  assert.equal(dealt, 0);
});

test('Enter is swallowed by the answer box while a curtain or Settings is over it', () => {
  const body = between('  input.addEventListener("keydown", (e) => {\n    // A textarea', '  // Back to the writing line');
  let handler = null, curtain = true;
  new Function('input', '$', 'curtainUp', 'submitAnswer', body)(
    { addEventListener: (_t, fn) => { handler = fn; } }, () => ({ classList: { contains: () => false } }), () => curtain,
    () => { throw new Error('submitted'); });
  let spent = 0;
  handler({ key: 'Enter', shiftKey: false, preventDefault: () => { spent++; }, stopPropagation() {} });
  assert.equal(spent, 1);
});

test('runs started from a panel do not stack up back presses that do nothing', () => {
  const stack = [{ path: '/', state: null }];
  let at = 0;
  const env = {
    routing: false, routeOwned: false, PANEL_ROUTES: { challenges: 'challenges' },
    location: { search: '', hash: '' }, currentRouteSlug: () => (stack[at].path === '/' ? null : stack[at].path.slice(1)),
    history: {
      get state() { return stack[at].state; },
      pushState: (state, _t, path) => { stack.splice(at + 1, Infinity, { path, state }); at++; },
      replaceState: (state, _t, path) => { stack[at] = { path, state }; },
    },
  };
  const { pushRoute, clearRoute } = lift(APP, ['pushRoute', 'clearRoute'], env);
  for (let i = 0; i < 3; i++) { pushRoute('challenges'); clearRoute(); }
  pushRoute('challenges');
  assert.deepEqual(stack.map((e) => e.path), ['/', '/challenges']);
});

test('a run can be given up from a stake panel that is holding the clock back', () => {
  let quits = 0, panel = null;
  const env = {
    roundClockPending: true, clockStands: false, clockHeldByNote: null, settings: { confirmLeave: false }, quitGame: () => { quits++; },
    $: (id) => (id === 'quitBtn' ? {} : panel),
  };
  const { armQuit } = lift(APP, 'armQuit', env);
  armQuit();
  assert.equal(quits, 0, 'not while the page is turning');
  panel = {};
  armQuit();
  assert.equal(quits, 1);
  // The other two pages that lie still with their clock held: page one's breath, and the how to play note.
  panel = null; env.clockStands = true;
  armQuit();
  assert.equal(quits, 2);
  env.clockStands = false; env.clockHeldByNote = () => {};
  armQuit();
  assert.equal(quits, 3);
});

test('back from Mastery returns to a finished back cover opened from the bookplate', () => {
  const on = (name) => Object.fromEntries(['start', 'game', 'bonusplay', 'results', 'mastery']
    .map((k) => [k, { classList: { contains: () => k === name } }]));
  const opened = [];
  const env = {
    screens: on('bonusplay'), bonusEnded: true, bpTitleBtn: () => ({ classList: { contains: () => false } }),
    liveRunScreen: () => null, settings: {}, notebookStillShut: () => false, backWithoutLoop: (_to, from) => from,
    disarmBookplateTitle() {}, closeSettings() {}, quitBonusGame: () => assert.fail('the card was thrown away'),
    openMastery: (from) => opened.push(from),
  };
  lift(APP, 'bookplateTitleToMastery', env).bookplateTitleToMastery();
  assert.deepEqual(opened, ['bonusplay']);
});
