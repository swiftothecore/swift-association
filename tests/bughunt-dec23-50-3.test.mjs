import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/bonus.js';
import { mulberry32 } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const songs = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'))
  .flatMap((a) => a.songs.map((s) => ({ ...s, album: a.album,
    lyrics: s.sections.flatMap((x) => x.lines || []).join('\n') })));
const ctx = B.buildWordFreq(songs);

test('Sing It Back never blanks a word the song sings another way under different ad-libs', () => {
  const nice = songs.find((s) => s.title === "This Is Why We Can't Have Nice Things");
  let dealt = 0;
  for (let seed = 0; seed < 400; seed++) {
    const p = B.buildBlankPuzzle([nice], ctx, mulberry32(seed), 5);
    if (!p) continue;
    dealt++;
    assert.ok(!(p.answer === 'honey' && /^This is why/.test(p.line)),
      `"${p.line}" is also sung ending on "darlin'"`);
  }
  assert.ok(dealt > 50, 'the song still deals');
});
