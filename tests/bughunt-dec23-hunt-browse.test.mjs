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

test('a page turned in the game leaves the searcher narrowed to the album it was on', () => {
  let stored = { typingHintsSeen: { 'top-match': 3 } }, searches = 0, fire = null;
  const context = vm.createContext({
    SETTINGS_KEY: 'settings', localStorage: { getItem: () => JSON.stringify(stored) },
    window: { addEventListener: (type, fn) => { if (type === 'storage') fire = fn; } },
    runSearch: () => { searches++; }, applyPrefs() {}, readHash() {},
  });
  vm.runInContext('let lastSearch = {}, notebookSettings = readNotebookSettings();\n' +
    between(search, 'function readNotebookSettings()', 'function albumColor(') +
    between(search, 'function init() {', '  applyPrefs();') + '}\ninit();', context);
  stored = { typingHintsSeen: { 'top-match': 4 } };
  fire({ key: 'settings' });
  assert.equal(searches, 0, 'a typing hint counted in the game drew the results again');
  stored = { ...stored, censorExplicit: true };
  fire({ key: 'settings' });
  assert.equal(searches, 1);
  stored = { ...stored, colorBlindAlbums: true };
  fire({ key: 'settings' });
  assert.equal(searches, 2);
});

test('a page opened from part-way down another goes back to where it was pressed', () => {
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  for (const [open, button] of [['openHowTo', 'howToBackBtn'], ['openGlossary', 'glossaryBackBtn'],
    ['openCredits', 'creditsBackBtn'], ['openMastery', 'masteryBackBtn'], ['openRecords', 'recordsBackBtn']]) {
    const window = { scrollY: 2400, scrollTo: ({ top }) => { window.scrollY = top; } };
    // Every page turned to opens at its heading (focusScreen).
    const turn = () => { window.scrollY = 0; };
    const env = { window, flipAwayToScreen: turn, backToScreen: turn, activePageTurn: null,
      activeScreenName: () => 'stats', screens: { glossary: { querySelector: () => null } } };
    const names = [open, 'placeWindowAfterTurn', 'backToPlace', 'backWithoutLoop', 'closeRecords', ...(app.includes('\nfunction noteDoor(') ? ['noteDoor'] : [])];
    env.doorScrollY = {};
    env.steppedBackOver = () => false;
    lift(APP, names, env);
    env[open]('stats');
    assert.equal(window.scrollY, 0);
    const back = app.match(new RegExp(`\\$\\("${button}"\\)\\.addEventListener\\("click", \\(\\) => (.*)\\);\\n`))[1];
    new Function('env', `with (env) { ${back}; }`)(env);
    assert.equal(window.scrollY, 2400, open);
  }
});

// The searcher's own search, over a catalogue of these lines (one song each), as its page runs it.
async function searcher(lines) {
  const [util, match, config] = await Promise.all(['util', 'match', 'config'].map((m) => import(`../js/${m}.js`)));
  const context = vm.createContext({ ...util, ...match, ...config, notebookSettings: {}, displayText: (x) => x, console,
    fetch: async (url) => ({ ok: true, json: async () => (/songs/.test(url)
      ? [{ album: '1989', songs: lines.map((line, i) => ({ title: `song ${i}`, sections: [{ label: 'Verse', lines: [line] }] })) }] : []) }) });
  vm.runInContext(between(search, 'let SONGS = [];', '/* ---------- persistence') + 'let lastSearch = null;\n' +
    between(search, 'async function loadData()', '// The terms to search:'), context);
  await context.loadData();
  // Which of the lines a search finds, and how the last of them is marked.
  return (term, mode) => vm.runInContext(`(() => { const found = [];
    for (const song of SONGS) for (const hit of searchSong(song, [${JSON.stringify(term)}], ${JSON.stringify(mode)})) found.push(hit.html);
    return found; })()`, context);
}

test('a remembered line is found without its commas, and a word with a full stop after it', async () => {
  const find = await searcher(['It’s a love story, baby, just say, "Yes"', 'Oh, my God, who is she?', 'when she’s in L.A.', 'oh, oh, oh']);
  for (const mode of ['stem', 'exact']) {
    assert.deepEqual([...find('baby just say yes', mode)], ['It’s a love story, <mark>baby, just say, &quot;Yes</mark>&quot;'], mode);
    assert.equal(find('oh my god who is she', mode).length, 1, mode);
    assert.equal(find('story. ', mode).length, 1, mode);
    assert.equal(find('"love story"', mode).length, 1, mode);
    assert.equal(find('L.A', mode).length, 1, mode);
    assert.equal(find('l a', mode).length, 1, mode);
    assert.equal(find('?!', mode).length, 0, mode);
    assert.equal(find('just yes', mode).length, 0, mode);
  }
});

test('a contraction typed without its apostrophe is found, and a word sung as it stands is only itself', async () => {
  const find = await searcher(['I don’t know', 'It’s me, hi', 'well, she lost its shine', 'we’ll be alright', 'I’m the problem']);
  for (const mode of ['stem', 'exact']) {
    assert.deepEqual([...find('dont', mode)], ['I <mark>don’t</mark> know'], mode);
    assert.deepEqual([...find('its me hi', mode)], ['<mark>It’s me, hi</mark>'], mode);
    assert.equal(find('im the problem', mode).length, 1, mode);
    assert.equal(find('well', mode).length, 1, mode);
    assert.equal(find('its', mode).length, 1, mode);
    assert.equal(find('were', mode).length, 0, mode);
  }
});
