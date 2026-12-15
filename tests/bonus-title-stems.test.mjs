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

// Word Cloud bars the title's words in any form the eye reads as the same word.
test('Word Cloud keeps the title out in its other forms', () => {
  const wordIndex = B.buildWordIndex(released);
  const cases = { 'Never Grow Up': 'grown', 'Dancing With Our Hands Tied': 'dance', 'The Last Time': 'times', 'Change': 'changed' };
  for (const [title, word] of Object.entries(cases)) {
    const song = all.find((s) => s.title === title);
    assert.ok(!B.cloudWords(song, wordIndex).some((e) => e.key === word), `${title} shows ${word}`);
  }
});

// A gap is never answerable by copying another word on its own line.
test('Sing It Back never blanks a word the line shows in another form', () => {
  const ctx = B.buildWordFreq(released);
  const rng = mulberry32(7);
  for (let n = 0; n < 3000; n++) {
    const p = B.buildBlankPuzzle(released, ctx, rng, 50, null);
    if (!p) continue;
    const others = p.line.split(/\s+/).filter((w, i) => w && i !== p.at);
    assert.ok(!others.some((w) => B.judgeBlank(w, p, ctx.freq)), `${p.line} / ${p.answer}`);
  }
});
