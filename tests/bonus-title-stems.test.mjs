import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/bonus.js';
import { mulberry32 } from '../js/util.js';

const grouped = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'));
const all = grouped.flatMap((g) => g.songs.map((s) => ({
  ...s, album: g.album, lyrics: (s.sections || []).flatMap((x) => x.lines || []).join('\n'),
})));
const released = all.filter((s) => s.album !== 'Unreleased');

// The title is on show above both games, so an inflected form of a title word ("Karma's" under
// Karma) is the page reading itself back, the same as the bare word.
test('Sing It Back and Only Here never deal an inflected title word', () => {
  const ctx = B.buildWordFreq(released), wordIndex = B.buildWordIndex(released);
  const karma = all.find((s) => s.title === 'Karma');
  const rng = mulberry32(1);
  for (let n = 0; n < 200; n++) {
    const p = B.buildBlankPuzzle([karma], ctx, rng, 50, null);
    if (p) assert.doesNotMatch(p.answer, /karma/i);
    const q = B.buildOnlyHerePuzzle([karma], wordIndex, rng, 50, null, { tight: true });
    if (q) assert.ok(!q.hand.some((c) => /karma/i.test(c.word)));
  }
});
