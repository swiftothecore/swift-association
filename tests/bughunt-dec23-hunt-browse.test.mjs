import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const search = readFileSync(new URL('../search/search.js', import.meta.url), 'utf8');
const between = (text, from, to) => {
  const start = text.indexOf(from), end = text.indexOf(to, start);
  assert.ok(start >= 0 && end > start, `${from} ... ${to}`);
  return text.slice(start, end);
};

test('the first-game note is kept for pages where every song with the word counts', () => {
  for (const [gameType, shown] of [['classic', 1], ['daily', 1], ['infinite', 1], ['album', 0], ['challenge', 0]]) {
    let notes = 0;
    const { maybeGuideType } = lift(APP, ['firstGameGuideEligible', 'maybeGuideType'], {
      settings: { firstRunDone: true }, totalPlayed: () => 0, gameType, round: 1,
      coachmarkSeen: () => false, holdPageLines: () => {}, showGuideBeat: () => { notes++; return true; },
    });
    maybeGuideType();
    assert.equal(notes, shown, gameType);
  }
});
