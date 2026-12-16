import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import * as config from '../js/config.js';

const APP = '../../js/app.js';

// A custom run's end, with the run's own state handed in and every charm it unlocks collected.
function endCustomRun(draft, { enableHints = true, hintsUsed = 0 } = {}) {
  const env = { ...config, settings: { enableHints } };
  const { normalizeCustomMode } = lift(APP, ['normalizeCustomMode', 'customAtLeastUltra', 'runOfferedHints', 'endCustom'], env);
  const unlocked = [];
  Object.assign(env, {
    currentMode: normalizeCustomMode(draft),
    customPreset: { id: 'cp1', name: 'Mine', mode: draft },
    customInfinite: () => false,
    customSessionLen: 13, score: 13, hintsUsed, devNoLog: false,
    roundResults: Array(13).fill(true),
    unlock: (id) => unlocked.push(id),
  });
  env.endCustom();
  return unlocked;
}

const ultraByLine = { seconds: 5, pool: 'ultra', examples: 3, noTitle: true, rounds: 13,
  answer: 'lyric', dropdown: true, hintBudget: 3 };

test('a lyric-only preset never offers a hint, so a perfect run of it is not Finally Clean', () => {
  const got = endCustomRun({ ...ultraByLine, seconds: 12, pool: 'normal' });
  assert.equal(got.includes('perfect-13-no-hints-used'), false);
});

test('nor is a hinted preset played with hints switched off in Settings', () => {
  const got = endCustomRun({ ...ultraByLine, answer: 'either', seconds: 12, pool: 'normal' }, { enableHints: false });
  assert.equal(got.includes('perfect-13-no-hints-used'), false);
});

test('a hinted preset kept hint-free is still Finally Clean', () => {
  const got = endCustomRun({ ...ultraByLine, answer: 'either', seconds: 12, pool: 'normal', dropdown: false });
  assert.ok(got.includes('perfect-13-no-hints-used'));
  assert.equal(endCustomRun({ ...ultraByLine, answer: 'either', seconds: 12, pool: 'normal' }, { hintsUsed: 1 })
    .includes('perfect-13-no-hints-used'), false);
});

test('a lyric-only preset as hard as Ultra earns Aim At The Devil whatever its crossed-out boxes hold', () => {
  // A sung page shows no suggestions and no hint ladder, so the list and the three hints the form
  // still remembers under its Z make the run no easier than Ultra's.
  assert.ok(endCustomRun(ultraByLine).includes('perfect-custom-at-least-ultra'));
  const env = { ...config };
  const { normalizeCustomMode, customAtLeastUltra } = lift(APP, ['normalizeCustomMode', 'customAtLeastUltra'], env);
  assert.equal(customAtLeastUltra(normalizeCustomMode(ultraByLine)), true);
  // A titled preset still has to give both up.
  assert.equal(customAtLeastUltra(normalizeCustomMode({ ...ultraByLine, answer: 'either' })), false);
  assert.equal(customAtLeastUltra(normalizeCustomMode({ ...ultraByLine, answer: 'title', dropdown: false })), false);
  assert.equal(customAtLeastUltra(normalizeCustomMode({ ...ultraByLine, answer: 'title', dropdown: false, hintBudget: 0 })), true);
});
