import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

import * as match from '../js/match.js';
import * as util from '../js/util.js';

const { normalizeLyric } = util;

test('a sung line keys the same with its accents typed or left off', () => {
  assert.equal(normalizeLyric("Do you get déjà vu when she's with you?"), normalizeLyric("do you get deja vu when shes with you"));
  assert.equal(normalizeLyric('in a café'), 'in a cafe');
  assert.equal(normalizeLyric('Señorita', { keepApostrophes: true }), 'senorita');
});

const source = fs.readFileSync(new URL('../search/search.js', import.meta.url), 'utf8');
const slice = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
function searcher() {
  const context = vm.createContext({ displayText: (text) => text, ...util, ...match, state: { section: 'any', pos: 'any' },
    FUZZY_MIN: 0.78, FUZZY_FOUR_MIN: 0.75, FUZZY_SWAP_MIN_LENGTH: 4, SONGS: [] });
  vm.runInContext(slice('function sectionName(', '// The terms to search:'), context);
  return (line, terms, mode) => context.searchSong({ sections: [{ label: 'Chorus', lines: [line] }] }, terms, mode).map((h) => h.html);
}

test('a word typed without its accent finds the accented word, and marks it as printed', () => {
  const find = searcher();
  for (const mode of ['stem', 'exact', 'fuzzy', 'contains']) {
    for (const typed of ['cafe', 'café', 'cafe\u0301']) {
      assert.deepEqual([...find('in a café, again', [typed], mode)], ['in a <mark>café</mark>, again'], `${mode} ${typed}`);
    }
  }
  assert.deepEqual([...find('like it\'s Patrón', ['patron'], 'stem')], ['like it\'s <mark>Patrón</mark>']);
});

test('two search terms that share a word are marked together, whichever was typed first', () => {
  const find = searcher();
  for (const mode of ['stem', 'exact', 'fuzzy', 'contains']) {
    for (const terms of [['love', 'love story'], ['love story', 'love'], ['a love', 'love story']]) {
      const whole = terms.includes('a love') ? "It's <mark>a love story</mark>, baby" : "It's a <mark>love story</mark>, baby";
      assert.deepEqual([...find("It's a love story, baby", terms, mode)], [whole], `${mode} ${terms}`);
    }
  }
});

test('choosing a layout on a shared link leaves the remembered match mode alone, and the reverse', () => {
  let stored = JSON.stringify({ mode: 'exact', view: 'flat' });
  const state = { mode: 'fuzzy', grouped: true };   // as the link set them
  const context = vm.createContext({ SEARCH_KEY: 'search', state,
    localStorage: { getItem: () => stored, setItem: (key, value) => { stored = value; } } });
  vm.runInContext(slice('function loadStore(', 'function getRecent('), context);
  context.savePrefs('view');
  assert.deepEqual(JSON.parse(stored), { mode: 'exact', view: 'grouped' });
  stored = JSON.stringify({ mode: 'exact', view: 'flat' });
  context.savePrefs('mode');
  assert.deepEqual(JSON.parse(stored), { mode: 'fuzzy', view: 'flat' });
  assert.match(source, /state\.mode = b\.dataset\.mode; savePrefs\("mode"\)/);
  assert.match(source, /state\.grouped = .*; savePrefs\("view"\)/);
});

test('the rarity read is printed for a word the game could deal, never for a phrase', () => {
  const rule = /const plainWord = ([\s\S]*?);\n/.exec(source)[1];
  const plain = (term) => vm.runInNewContext(rule, { terms: [term], playWord: term.toLowerCase(),
    PROMPT_WORDS: new Set(['new york', 'love']), state: { mode: 'stem', section: 'any', pos: 'any' } });
  assert.equal(plain('love'), true);
  assert.equal(plain('she'), true);
  assert.equal(plain('New York'), true);
  assert.equal(plain('love story'), false);
});

test('a quoted lyric closes with the mark it opened with, and its words are parted by plain spaces', () => {
  const guests = new URL('../data/guests/', import.meta.url);
  for (const file of [new URL('../data/songs.json', import.meta.url), ...fs.readdirSync(guests).filter((f) => f.endsWith('.json')).map((f) => new URL(f, guests))]) {
    const text = fs.readFileSync(file, 'utf8');
    JSON.parse(text);
    assert.equal(text.match(/[“”\u2000-\u200a\u00a0]/gu), null, file.pathname);
  }
});

test('three misprinted guest words are spelled as the rest of their songs spell them', () => {
  const sung = (guest, title) => JSON.parse(fs.readFileSync(new URL(`../data/guests/${guest}.json`, import.meta.url), 'utf8'))
    .albums.flatMap((a) => a.songs).filter((s) => s.title === title).flatMap((s) => s.sections.flatMap((x) => x.lines)).join('\n');
  const freeze = sung('hannah-montana', "Ice Cream Freeze (Let's Chill)");
  assert.equal(freeze.match(/\bnow cone/gi), null);
  assert.equal(match.wordRegex('now', true).test('Do the snow cone slide'), false);
  assert.equal(fs.readFileSync(new URL('../data/guests/beyonce.json', import.meta.url), 'utf8').includes('Malcom'), false);
  assert.equal(fs.readFileSync(new URL('../data/guests/wicked.json', import.meta.url), 'utf8').includes('recieve'), false);
});

test('the 404 sheet can grow past a short screen instead of hanging off its top', () => {
  const css = fs.readFileSync(new URL('../404.html', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /body\s*\{\s*height:/);
  assert.match(css, /min-height: 100vh/);
});
