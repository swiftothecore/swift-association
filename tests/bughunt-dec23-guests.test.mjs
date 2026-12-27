import assert from 'node:assert/strict';
import test from 'node:test';

import { lift } from './helpers/lift.mjs';

// A press on one of Form 13's strips, then whatever the pointer did next. Returns the x of every
// point the strip was asked to mark.
function press(scrolls, pointerType, moves, end) {
  const heard = new Map();
  const env = {
    FM_TOUCH_SLOP: 8,
    document: { activeElement: null },
    window: {
      addEventListener: (type, fn) => heard.set(type, fn),
      removeEventListener: (type) => heard.delete(type),
    },
  };
  const { fmDrag } = lift('../../js/app.js', 'fmDrag', env);
  const marked = [];
  const at = (type, [x, y]) => ({ type, pointerType, button: 0, clientX: x, clientY: y, preventDefault() {} });
  fmDrag((ev) => marked.push(ev.clientX), { scrolls })(at('pointerdown', [100, 300]));
  for (const p of moves) heard.get('pointermove')?.(at('pointermove', p));
  heard.get(end.type)?.(at(end.type, end.at));
  assert.equal(heard.size, 0, 'the drag leaves no listeners behind');
  return marked;
}

test('a swipe up the page that starts on a tally leaves its count alone', () => {
  assert.deepEqual(press(true, 'touch', [[101, 280], [101, 230]], { type: 'pointercancel', at: [0, 0] }), []);
  // A form with nothing to scroll ends the same swipe in pointerup instead.
  assert.deepEqual(press(true, 'touch', [[101, 280], [101, 230]], { type: 'pointerup', at: [101, 230] }), []);
});

test('a finger still taps and drags a tally, and a mouse marks at the press', () => {
  assert.deepEqual(press(true, 'touch', [], { type: 'pointerup', at: [100, 300] }), [100]);
  assert.deepEqual(press(true, 'touch', [[104, 300], [130, 302], [160, 309]], { type: 'pointerup', at: [160, 309] }), [130, 160]);
  assert.deepEqual(press(true, 'mouse', [[101, 300]], { type: 'pointerup', at: [101, 300] }), [100, 101]);
  // The watch hand never scrolls the page (touch-action: none), so it follows from the press.
  assert.deepEqual(press(false, 'touch', [[100, 280]], { type: 'pointerup', at: [100, 280] }), [100, 100]);
});

test('the ledger counts the Songbook line off her songs while a guest catalogue is installed', () => {
  const hers = [{ title: 'Cruel Summer' }, { title: 'Paris' }, { title: 'Cardigan' }, { title: 'Demo', _unreleased: true }];
  const env = {
    taylorCorpus: { allSongs: hers },
    releasedSongs: () => [{ title: 'brutal' }, { title: 'deja vu' }],
    loadSongTally: () => ({ songs: { 'Cruel Summer': 3, Paris: 1 }, words: {}, misses: {} }),
    plural: (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`, nemesisWord: () => null,
    GUESTS: [{ id: 'beyonce' }], guestSongsFound: () => ({ songs: {} }),
  };
  const { dangerItems } = lift('../../js/app.js', 'dangerItems', env);
  const line = dangerItems().find((it) => it.key === 'tally');
  assert.equal(line.name, 'Songbook', 'named for the page it empties');
  assert.equal(line.cost, '2 of 3 songs');
  assert.ok(line.n, 'and the line can still be voided');
  assert.match(line.asks, /^All 2 songs you have found go, /, 'the slip that asks counts the same songs');
});

test('the "modes" key on a custom run lands on the Custom tab, however the run was dealt', () => {
  const pressed = {};
  const env = {
    $: (id) => ({ style: {}, addEventListener: (type, fn) => { pressed[id] = fn; } }),
    document: { querySelector: () => ({}) },
    customPreset: { id: 'p1', name: 'Dealt', mode: {} },
    customInfinite: () => false,
    customSessionLen: 13,
    currentMode: { rounds: 13 },
    roundResults: [],
    score: 0,
    devNoLog: true,
    pickedGameType: 'classic',   // the dice dealt it: the front page's own tab never moved
    gameType: 'custom',
    renderStartPickers: () => { env.gameType = env.pickedGameType; },
    setGameType: (g) => { env.gameType = env.pickedGameType = g; },
  };
  const { endCustom } = lift('../../js/app.js', 'endCustom', env);
  endCustom();
  pressed.backToCustom();
  assert.equal(env.gameType, 'custom');
});
