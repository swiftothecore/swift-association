import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import * as config from '../js/config.js';

const APP = '../../js/app.js';

// A held five with No Hints in it, and Settings' hints switched off: the card stops being
// dealable here, and the felt used to throw the whole five back and deal a new one.
test('a held card that stops being dealable is replaced alone, not with a fresh five', () => {
  const held = ['a', 'b', 'c', 'no-hints', 'e'];
  let saved = null;
  const env = {
    loadLineupDeal: () => ({ medium: held.slice() }),
    lineupDealable: () => ['a', 'b', 'c', 'e', 'f', 'g', 'h'],
    lineupHasPair: () => true,
    shuffle: (xs) => xs.slice(),
    saveLineupDeal: (diff, five) => { saved = [diff, five]; },
  };
  const { pendingLineupDeal } = lift(APP, ['pendingLineupDeal'], env);
  const got = pendingLineupDeal('medium');
  assert.ok(got, 'the table is kept, not dealt afresh');
  assert.deepEqual(got.slice(0, 4), ['a', 'b', 'c', 'e']);
  assert.equal(got.length, 5);
  assert.ok(!got.includes('no-hints'));
  assert.deepEqual(saved, ['medium', got], 'the patched five is what the table holds now');
  // A five that is still fair comes back untouched and is not rewritten.
  saved = null;
  env.lineupDealable = () => ['a', 'b', 'c', 'no-hints', 'e', 'f'];
  assert.deepEqual(pendingLineupDeal('medium'), held);
  assert.equal(saved, null);
});

test("a lineup suggestion's artist dot takes the night ink on the night desk", () => {
  const env = { songArtists: () => ['Billie Eilish'], escapeHtml: (s) => s, HOME_ARTIST: 'Taylor Swift',
    LINEUP_INKS: config.LINEUP_INKS, effectiveTheme: () => 'dark' };
  const { lineupWhoTag } = lift(APP, ['lineupWhoTag', 'lineupInk'], env);
  const [lead, second] = config.LINEUP_INKS['Billie Eilish'];
  assert.match(lineupWhoTag({}), new RegExp(second));
  env.effectiveTheme = () => 'light';
  assert.match(lineupWhoTag({}), new RegExp(lead));
});
