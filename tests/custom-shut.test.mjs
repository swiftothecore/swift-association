// Custom mode while it is off limits (CUSTOM_OPEN in config.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js', GAME_TYPES = ['classic', 'infinite', 'custom'];
const opens = (CUSTOM_OPEN, customLent = false) => lift(APP, 'typeOpen', { GAME_TYPES, CUSTOM_OPEN, customLent }).typeOpen;

test('the switch shuts Custom and nothing else, and the dev tools can still open it', () => {
  assert.deepEqual(GAME_TYPES.filter(opens(false)), ['classic', 'infinite']);
  assert.deepEqual(GAME_TYPES.filter(opens(true)), GAME_TYPES);
  assert.deepEqual(GAME_TYPES.filter(opens(false, true)), GAME_TYPES);
  assert.equal(opens(true)('last'), false);
});

test('a shut Custom tab stays in the row and cannot be pressed', () => {
  for (const open of [false, true]) {
    let html = '';
    lift(APP, 'renderTypePicker', { $: () => ({ querySelectorAll: () => [] }), GAME_TYPES, typeOpen: opens(open), gameType: 'classic',
      TYPE_GLYPHS: {}, GAMETYPE_LABELS: { custom: 'Custom' }, standTabs() {}, rebuildTabs: (row, key, h) => { html = h; } }).renderTypePicker();
    const tab = html.match(/<button[^>]*data-type="custom"[^>]*>/)[0];
    assert.equal(/ disabled/.test(tab), !open);
    assert.equal((html.match(/ disabled/g) || []).length, open ? 0 : 1);
  }
});

test('no Custom charm is pinned as a goal while the mode is shut', () => {
  const ACHIEVEMENTS = [{ id: 'mine', sitting: true }, { id: 'other', sitting: true }];
  const pool = (open) => lift(APP, 'goalPool', { ACHIEVEMENTS, earnedAchievements: {}, typeOpen: opens(open),
    achGroupOf: (id) => (id === 'mine' ? 'custom' : 'core') }).goalPool().map((a) => a.id);
  assert.deepEqual(pool(false), ['other']);
  assert.deepEqual(pool(true), ['mine', 'other']);
});
