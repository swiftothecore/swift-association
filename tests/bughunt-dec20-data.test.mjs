// Lyric lines as they are printed on the cards: no bracket opened inside a word, and no comma or
// semicolon run straight into the next word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'));
const files = ['songs.json', ...readdirSync(new URL('../data/guests/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => `guests/${f}`)];

function* linesOf(node) {
  if (Array.isArray(node)) for (const x of node) yield* linesOf(x);
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) {
    if (k === 'lines') for (const l of v) yield l; else yield* linesOf(v);
  }
}

test('no lyric line has a bracket inside a word or a mark glued to the next one', () => {
  let seen = 0;
  for (const file of files) for (const line of linesOf(read(file))) {
    seen++;
    assert.doesNotMatch(line, /[A-Za-z]\([a-z]|[a-z][;,][A-Za-z]/, `${file}: ${line}`);
  }
  assert.ok(seen > 10000);
});
