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
    const names = [open, 'placeWindowAfterTurn', 'backToPlace', ...(app.includes('\nfunction noteDoor(') ? ['noteDoor'] : [])];
    env.doorScrollY = {};
    lift(APP, names, env);
    env[open]('stats');
    assert.equal(window.scrollY, 0);
    const back = app.match(new RegExp(`\\$\\("${button}"\\)\\.addEventListener\\("click", \\(\\) => (.*)\\);\\n`))[1];
    new Function('env', `with (env) { ${back}; }`)(env);
    assert.equal(window.scrollY, 2400, open);
  }
});
