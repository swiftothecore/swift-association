import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift, liftSource } from './helpers/lift.mjs';
import { wordRegex, highlightWord } from '../js/match.js';
import { escapeHtml, versionFamilies } from '../js/util.js';
import { songWave } from '../js/songwave.js';

const APP = '../../js/app.js';
const catalogue = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'))
  .flatMap(({ album, songs }) => songs.map((s) => ({
    ...s, album, _unreleased: album === 'Unreleased',
    lyrics: s.sections.flatMap((sec) => sec.lines).join('\n'),
  })));
const families = versionFamilies(catalogue);
for (const s of catalogue) s._family = families.get(s);
const song = (title) => {
  const hit = catalogue.find((s) => s.title === title);
  assert.ok(hit, `${title} is in the catalogue`);
  return hit;
};
const has = (name) => { try { liftSource(APP, name); return true; } catch { return false; } };

/* ---------- The verdict on a right answer ---------- */

function rightVerdict(word, title) {
  const feedback = { innerHTML: '', querySelector: () => null };
  const button = { addEventListener() {} };
  let offered = null;
  const env = {
    $: (id) => (id === 'feedback' ? feedback : button),
    gameType: 'classic', currentChallenge: null, currentWord: word, round: 1,
    settings: { autoAdvance: false, showExamples: true }, currentMode: { examples: 3 },
    currentSongs: catalogue.filter((s) => !s._unreleased && wordRegex(word, false).test(s.lyrics)),
    roundNamed: [], bothWords: [], roundInk: [],
    bothRuleActive: () => false, inkRuleActive: () => false, waveVerdictActive: () => true,
    wordRegex: (w) => wordRegex(w, false), escapeHtml, censor: (t) => t,
    countWord: (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six'][n] || String(n),
    verdictWord: () => word, verdictMark: () => '',
    pageWave: (s) => songWave(s, wordRegex(word, false), 'lit'),
    shuffle: (list) => list,
    moreSongsBlock: (pool) => { offered = pool; return ''; },
    verdictMarkup: (head) => head,
  };
  const names = ['showCorrectFeedback', 'oneVersionEach'];
  lift(APP, names, env).showCorrectFeedback(song(title), null);
  return { text: feedback.innerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ''), offered };
}

test('the verdict counts how often a song sings the word, not how many lines do', () => {
  // Three lines of Shake It Off hold "fake", and it is sung twenty-one times across them.
  assert.match(rightVerdict('fake', 'Shake It Off').text, /sings fake, 21 times/);
  // One line, sung six times: this read as a plain "sings now", as though it were once.
  assert.match(rightVerdict('now', "I Look in People's Windows").text, /sings now, six times/);
});

test('"more songs" on a right answer lists songs, not pressings of the one just named', () => {
  const { offered } = rightVerdict('well', 'All Too Well');
  const fams = offered.map((s) => s._family);
  assert.ok(offered.length > 0, 'the page has other answers');
  assert.ok(!fams.includes(song('All Too Well')._family), 'another pressing of the answer is not another song');
  assert.equal(new Set(fams).size, fams.length, 'no song is listed twice');
});

/* ---------- False friends ---------- */

test('a page never takes a different word that only looks like a form of its own', () => {
  for (const [word, line] of [
    ['cab', "Floors of a cabin creakin' under my step"],       // evermore
    ['hero', "He jokes that it's heroin, but this time with an \"E\""],   // The Alchemy
    ['store', "And the story's getting old"],
    ['store', 'the stories we told'],
    ['angel', 'Or the Angeles Crest in the snow or the rain?'],
    ['live', 'Liver or the whole bar'],
    ['suit', 'VVS cufflinks, six-star pent suites'],
  ]) {
    assert.equal(wordRegex(word, false).test(line), false, `${word} must not take: ${line}`);
    assert.doesNotMatch(highlightWord(line, word, false), /<mark>/);
  }
  // The words' own forms still count.
  for (const [word, form] of [['cab', 'cabs'], ['hero', 'heroes'], ['store', 'stores'], ['store', 'storing'],
    ['angel', "angel's"], ['live', 'lived'], ['live', "livin'"], ['suit', 'suits']]) {
    assert.equal(wordRegex(word, false).test(form), true, `${word} still takes ${form}`);
  }
});

/* ---------- Unreleased songs and a challenge's rule ---------- */

// Hands `title` in on a page of a rule-bending challenge and says what became of it.
function submitOn(rule, title, word, extra = {}) {
  const named = song(title);
  const seen = [];
  const env = {
    settingsPauseActive: false, roundLocked: false, roundClockPending: false, gameType: 'challenge',
    currentChallenge: { rule }, currentWord: word, round: 1, enterHeldFor: '',
    currentSongs: [], roundBonusSongs: [],
    currentLyricSongs: catalogue.filter((s) => !s._unreleased && wordRegex(word, false).test(s.lyrics)),
    $: () => ({ value: '', classList: { contains: () => false }, style: {} }),
    normalizeTitle: (t) => String(t).toLowerCase(),
    wordRegex: (w) => wordRegex(w, false),
    impostorRuleActive: () => false, tapKnowledgeActive: () => false, commonRuleActive: () => false,
    bothRuleActive: () => false, isOffLimitsPick: () => false, multiMissCost: () => 0,
    roundTakesSong: () => false, pageTwin: (s) => s, noteWrongSubmission() {},
    firstAlphaLetter: (t) => (t.toUpperCase().match(/[A-Z]/) || [''])[0],
    rejectTour: () => seen.push('rule'), rejectChain: () => seen.push('rule'),
    rejectDevil: () => seen.push('rule'), rejectWildcard: () => seen.push('rule'),
    // The first thing the scoring tail does: reaching it means the page was burned.
    clockRemaining: () => { seen.push('burned'); throw new Error('burned'); },
    performance: { now: () => 0 }, roundStart: 0,
    ...extra,
  };
  const names = has('fitsPageWord') ? ['submitAnswer', 'fitsPageWord'] : ['submitAnswer'];
  try { lift(APP, names, env).submitAnswer(named, false); } catch (e) { if (e.message !== 'burned') throw e; }
  return seen[0];
}

test('an unreleased song that sings the word but breaks the rule bounces instead of burning the page', () => {
  const word = 'eyes';
  assert.ok(song("I'd Lie")._unreleased && /\beyes\b/i.test(song("I'd Lie").lyrics), 'the fixture holds');
  const rules = [
    ['setlist', { tourSetlist: ['Red'] }],
    ['chain', { chainLetter: 'S' }],
    ['devil', { devilAllowsSong: () => false }],
    ['wildcard', { roundWildcard: { label: 'vowels', accepts: () => false } }],
  ];
  for (const [rule, extra] of rules) {
    assert.equal(submitOn(rule, "I'd Lie", word, extra), 'rule', `${rule}: unreleased`);
    // A song that never sings the word is still simply wrong, released or not. A curse is about the
    // song and not the word, and the list has it struck, so that one is turned back either way.
    assert.equal(submitOn(rule, 'Need', 'umbrella', extra), rule === 'devil' ? 'rule' : 'burned', `${rule}: never sings it`);
  }
  // Released songs behave as they always did.
  assert.equal(submitOn('setlist', 'Tim McGraw', word, { tourSetlist: ['Red'] }), 'rule');
});

/* ---------- She Must Bolt ---------- */

function quitOnPageOne(firstKeyLeft, box = '') {
  const unlocked = [];
  const env = {
    screens: { game: { classList: { contains: () => true } } }, runDecided: () => false,
    gameType: 'classic', dailySurrendered: false, round: 1, roundResults: [], runCarry: null,
    roundFirstKeyLeft: firstKeyLeft, devNoLog: true,
    $: () => ({ value: box, style: {} }), unlock: (id) => unlocked.push(id), infiniteCanStop: () => false,
  };
  lift(APP, 'quitGame', env).quitGame();
  return unlocked.includes('quit-round-1-before-typing');
}

test('quitting page one after typing is not quitting before typing anything', () => {
  // A soft reject (or a backspace) leaves the box empty; the keystroke stamp remembers.
  assert.equal(quitOnPageOne([6.2]), false);
  assert.equal(quitOnPageOne([-1]), false, 'Relaxed stamps -1, having no clock');
  assert.equal(quitOnPageOne([]), true);
  assert.equal(quitOnPageOne([null]), true, 'a swapped word clears the stamp to null');
});

/* ---------- The margin countdown ---------- */

test('switching Timer tension off mid-countdown takes the margin numeral down', () => {
  const classes = new Set();
  const tally = { dataset: {}, textContent: '', offsetWidth: 0,
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } };
  const yielded = [];
  const env = { settings: { timerTension: true }, $: () => tally, yieldStreakMark: (on) => yielded.push(on) };
  const { updateTally } = lift(APP, 'updateTally', env);
  updateTally(2.6);
  assert.equal(tally.textContent, '3');
  env.settings.timerTension = false;      // Settings opened and closed inside the last three seconds
  updateTally(1.8);
  assert.equal(tally.textContent, '');
  assert.equal(classes.has('show'), false);
  assert.equal(yielded.at(-1), false, 'the streak mark comes back');
  // And nothing is scrawled while it stays off.
  updateTally(0.9);
  assert.equal(tally.textContent, '');
});
