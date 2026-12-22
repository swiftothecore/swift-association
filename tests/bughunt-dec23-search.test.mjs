import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { wordRegex, buildLyricTokenIndex, indexMatches, highlightWord } from '../js/match.js';

// The comparative was matched for these words and the superlative was not: a page for "happy"
// took "happier" and refused "happiest".
const SUPERLATIVES = [
  ['happy', 'happiest'], ['tiny', 'tiniest'], ['dirty', 'dirtiest'], ['pretty', 'prettiest'],
  ['brave', 'bravest'], ['close', 'closest'], ['late', 'latest'], ['wise', 'wisest'],
  ['sad', 'saddest'], ['big', 'biggest'], ['hot', 'hottest'], ['bad', 'baddest'],
];

test('a word\'s superlative counts wherever its comparative does', () => {
  const index = buildLyricTokenIndex(SUPERLATIVES.map(([, form]) => `the ${form} one`));
  SUPERLATIVES.forEach(([word, form], i) => {
    assert.ok(wordRegex(word, false).test(`the ${form} one`), `${word} -> ${form}`);
    assert.ok(!wordRegex(word, true).test(`the ${form} one`), `strict ${word} -> ${form}`);
    assert.deepEqual(indexMatches(index, word, false), [i], `index ${word}`);
    assert.equal(highlightWord(`the ${form} one`, word, false), `the <mark>${form}</mark> one`);
  });
});

const search = readFileSync(new URL('../search/search.js', import.meta.url), 'utf8');
// One inline listener out of the searcher's init(), run against stand-ins for what it names.
function listener(opening, context) {
  const start = search.indexOf(opening);
  assert.ok(start >= 0, opening);
  const body = search.slice(start + opening.length, search.indexOf('\n  });', start));
  return vm.runInNewContext(`(e) => {${body}\n}`, context);
}

test('a held Backspace stops at the chips instead of erasing every committed word', () => {
  const state = { terms: ['love', 'story'] };
  const keydown = listener('input.addEventListener("keydown", (e) => {', {
    state, input: { value: '' }, commitTerm: () => {}, removeTermAt: (i) => state.terms.splice(i, 1),
  });
  const press = (repeat) => keydown({ key: 'Backspace', repeat, preventDefault: () => {} });
  press(true); press(true);
  assert.deepEqual(state.terms, ['love', 'story']);
  press(false);
  assert.deepEqual(state.terms, ['love']);
});

test('unfolding the rest of the albums keeps the one the results are locked to', () => {
  const context = { pinnedAlbum: 'folklore', clearIsolate: () => {} };
  const click = listener('document.addEventListener("click", (e) => {', context);
  const on = (selector) => ({ target: { closest: (list) => (list.split(', ').includes(selector) ? {} : null) } });
  click(on('#moreAlbums'));
  assert.equal(context.pinnedAlbum, 'folklore');
  click(on('#counter'));
  assert.equal(context.pinnedAlbum, null);
});
