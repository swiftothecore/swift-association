// What a page takes for an answer, and what its list and its notes say on the way: the line read once at zero,
// either version of a song, titles without their "The", titles nearly right, and the page's own word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift, liftSource } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../js/app.js');
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const plain = (html) => String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const titles = (songs) => [...songs].map((s) => s.title);

// The real catalogue behind the real matcher, the real list, and the bell.
const world = (() => {
  const box = { value: '' }, no = () => false, said = [];
  const c = vm.createContext({ ...util, ...match, ...config, console, box, said, $: () => box,
    wordRegexCore: match.wordRegex, effectiveStrict: no, bothRuleActive: no, multiRuleActive: no, impostorRuleActive: no, newSongRuleActive: no,
    commonRuleActive: no, tapGridActive: no, isWildcardRound: no, verseRuleActive: no, promptWordLegible: () => true, triedTag: () => '', renderDropdown() {},
    allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null, bothWords: [], roundBonusSongs: [],
    albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(), lyricApostrophes: new Map(), promptRxCache: new Map(),
    gameType: 'classic', currentChallenge: null, focusAlbum: null, currentWord: '', currentSongs: [], chainLetter: '', warpWords: null, hintTier: 0,
    currentMode: config.MODES.medium, bonusGame: null, roundLyricOnly: false, huntPassed: false, perkNoTitleOff: false, giveawaysHidden: true,
    ddSteered: false, guestsNamed: () => [], ddDeclined: false, enterHeldFor: '', activeIndex: 0, dropdownItems: [], dropdownTotal: 0, markSungLine: (m) => m,
    softRejectFlash: (html) => said.push(html), countWord: (n) => ['', '', '', '', 'four'][n] });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') + section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') + section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') + section('function indexPlayableWords(', '/* ---------- Difficulty') +
    section('const sameSong =', '// Whether a named song sings') + section('const TYPO_MIN_TITLE', '// On one of a Double Trouble') +
    section('function normLineSet(', 'const VERSE_METER =') + section('const MOST_OF_A_TITLE', 'function submitAnswer(') +
    ['releasedSongs', 'effectiveNoTitle', 'roundAcceptsSong', 'titleHoldsWord', 'isOffLimitsPick', 'isGiveawayPick', 'begunPastWord', 'barredTag', 'lyricModeNow',
      'titleOnlyNow', 'switchRuleActive', 'asksForTitleWord', 'shortTitleRuleActive', 'effectiveDropdown', 'firstCard', 'updateDropdown', 'justTheWord', 'lineWouldSend',
      'shortOfALine', 'rejectNoMatch'].map((n) => `\n${liftSource(APP, n)}`).join(''), c);
  c.installCorpus(JSON.parse(read('../data/songs.json')), JSON.parse(read('../data/words.json')), { aliases: true });
  return c;
})();
const set = (state) => { for (const [name, value] of Object.entries(state)) { world.handed = value; vm.runInContext(`${name} = handed`, world); } };
const on = (mode, word, extra = {}) => {
  set({ currentMode: config.MODES[mode], gameType: 'classic', currentChallenge: null, hintTier: 0, huntPassed: false, multiRuleActive: () => false, comboRuleActive: () => false, inkRuleActive: () => false,
    newSongRuleActive: () => false, promptWordLegible: () => true, ddSteered: false, ...extra, currentWord: word });
  world.currentSongs = world.validSongs(word, false, world.effectiveNoTitle());
  world.resetWordCaches();
};
const bell = (typed) => { world.box.value = typed; const got = world.answerAtTheBell(); return got && got.song.title; };
const list = (typed) => titles(world.allMatches(typed));
const note = (typed) => { world.box.value = typed; world.said.length = 0; world.rejectNoMatch(); return plain(world.said[0]); };
const song = (title) => world.allSongs.find((s) => s.title === title);

/* ---------- The bell ---------- */

test('a right answer left on the line at zero counts, and nothing less does', () => {
  on('medium', 'perfume');
  assert.equal(bell('illicit affairs'), 'illicit affairs');
  assert.equal(bell('Illicit afairs'), 'illicit affairs', 'read as Enter reads it');
  for (const typed of ['', '   ', 'illicit', 'illicit affai', 'cruel summer', 'zebra']) assert.equal(bell(typed), null, typed || 'an empty line');
  // Never where the page would have taken no such thing, or was not run out on.
  on('medium', 'perfume', { huntPassed: true });
  assert.equal(bell('illicit affairs'), null, 'a page passed');
  on('medium', 'perfume', { multiRuleActive: () => true });
  assert.equal(bell('illicit affairs'), null, 'a page that takes several songs');
  // Two cards say what running out costs, and it has to be true: "Hit zero and it's over", "the page banks nothing".
  for (const rule of ['comboRuleActive', 'inkRuleActive']) {
    on('medium', 'perfume', { [rule]: () => true });
    assert.equal(bell('illicit affairs'), null, rule);
  }
  on('lyricist', 'perfume');
  assert.equal(bell('illicit affairs'), null, 'a title where only a line counts');
  // Its own word is not an answer, though The Man is one.
  on('easy', 'man');
  assert.equal(bell('man'), null);
  assert.equal(bell('the man'), 'The Man');
});

test('a sung line counts at zero wherever Enter would take one', () => {
  const line = song('Blank Space').lyrics.split('\n').find((l) => /\bwrite\b/i.test(l) && l.split(' ').length > 4);
  on('lyricist', 'write');
  assert.equal(bell(line), 'Blank Space');
  assert.equal(bell('write'), null);
  on('relaxed', 'write', { hintTier: 3 });
  assert.equal(bell(line), null, 'the last hint has printed it');
});

test('Ultra takes most of a title at zero, only when it opens one song', () => {
  on('ultra', 'perfume');
  assert.equal(bell('illicit affai'), 'illicit affairs');
  assert.equal(bell('illicit aff'), null, 'ten letters of fourteen');
  // Whatever song is being written, no other is ever handed in for it.
  for (const s of world.allSongs) for (let n = 5; n < s._norm.length; n++) {
    const got = world.mostOfATitle(s._norm.slice(0, n));
    assert.ok(!got || got._family === s._family, `${s._norm.slice(0, n)} is not ${got && got.title}`);
  }
  on('hard', 'perfume');
  assert.equal(world.mostOfATitle('illicit affai'), null, 'and no other difficulty does');
});

test('what was never sent earns nothing for being sent, or for beating the clock', () => {
  const submit = liftSource(APP, 'submitAnswer');
  for (const test of ['remaining < 1 && !atTheBell', 'remaining < 1 && !atTheBell && !clockSent', 'remaining < 0.01 && !atTheBell', 'if (!isTimeout && !bell) {']) assert.ok(submit.includes(test), test);
  assert.match(submit, /unlock\("time-out-with-right-answer-typed"\);   \/\/ The Words I Held Back/);
});

/* ---------- Which song was named ---------- */

test('naming either version of a song is naming the one the page wants', () => {
  const twin = (title) => world.pageTwin(song(title)).title;
  on('ultra', 'soldier');
  assert.equal(twin('All Too Well'), 'All Too Well (10 Minute Version)');
  assert.equal(twin('Lover'), 'Lover', 'another song is still wrong');
  const both = world.allSongs.filter((s) => s._family !== s);
  for (const word of ['scarf', 'soldier', 'karma', 'blood']) {
    on('easy', word);
    const fits = new Set(world.currentSongs.map((s) => s._family));
    for (const s of world.allSongs) assert.equal(world.roundTakesSong(world.pageTwin(s)), fits.has(s._family), `${s.title} for ${word}`);
  }
  assert.ok(both.length > 4, 'the fixture holds');
  on('medium', 'soldier', { newSongRuleActive: () => true });
  assert.equal(twin('All Too Well'), 'All Too Well', 'One Of A Kind hunts one exact title');
});

test('a title answers without its The or A, unless that names another song', () => {
  on('ultra', 'bombs');
  const bare = world.allSongs.filter((s) => /^(the|a|an) /.test(s._norm));
  assert.ok(bare.length >= 30);
  for (const s of bare) assert.equal(world.resolveTypedTitle(s._norm.replace(/^\w+ /, '')), s, s.title);
  // Nothing that was a title of its own has changed hands.
  for (const s of world.allSongs) assert.equal(world.resolveTypedTitle(s.title)._norm, s._norm, s.title);
  on('hard', 'bombs');
  assert.deepEqual(list('great'), ['The Great War']);
});

test('two slips are forgiven in a long title, and a missing word is not', () => {
  on('ultra', 'zebra');
  for (const [typed, title] of [['champaign problems', 'champagne problems'], ['labrynth', 'Labyrinth'], ['hey steven', 'Hey Stephen'], ['look what u made me do', 'Look What You Made Me Do']])
    assert.equal(world.resolveTypedTitle(typed)?.title, title, typed);
  for (const typed of ['the last american dynasty', 'we are never getting back together', 'champagne']) assert.equal(world.resolveTypedTitle(typed), null, typed);
  assert.equal(world.nearlyATitle('the last american dynasty'), true, 'though the note says it is close');
  assert.equal(world.nearlyATitle('dear john i see it all and nothing is clear'), false, 'a line that opens on a title is a line');
});

test('the quick reading of two slips is the plain one', () => {
  const names = world.allSongs.map((s) => s._norm).filter((n) => n.length > 8), abc = 'abcdefghij klmnoprstuvwy';
  let seed = 7;
  const any = (n) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  for (let r = 0; r < 4000; r++) {
    const name = names[any(names.length)];
    let t = name.slice(0, any(2) ? name.length : 7 + any(name.length - 6));
    for (let k = any(4); k--;) { const i = any(t.length); t = [t.slice(0, i) + t.slice(i + 1), t.slice(0, i) + abc[any(24)] + t.slice(i), t.slice(0, i) + (t[i + 1] || '') + t[i] + t.slice(i + 2)][any(3)]; }
    const near = (end) => util.typoDistance(name.slice(0, end), t) <= 2;
    const want = near(name.length) ? 'whole' : t.length >= 8 && [-2, -1, 0, 1, 2].some((d) => t.length + d < name.length && near(t.length + d)) ? 'opens' : '';
    assert.equal(world.twoSlipsIn(name, t), want, `${name} | ${t}`);
  }
});

/* ---------- The list ---------- */

test('a title with a word missing stays on the list as a guess, never as a match', () => {
  on('medium', 'zebra');
  for (const typed of ['we are never getting', 'we are never getting back together']) {
    assert.deepEqual(list(typed), ['We Are Never Ever Getting Back Together'], typed);
    assert.equal(world.isSlipList([...world.allMatches(typed)], typed), true);
  }
  assert.deepEqual(list('of my heart'), ['Half of My Heart', 'King Of My Heart'], 'where it could be two it is both');
});

test('Easy lists a title holding the word once it is begun past the word, and never for the word', () => {
  on('easy', 'gold');
  for (const typed of ['gold', 'gold r']) assert.ok(!list(typed).includes('gold rush'), typed);
  assert.deepEqual(list('gold ru'), ['gold rush']);
  on('easy', 'boy');
  assert.deepEqual(list('london'), ['London Boy', 'So Long, London']);
  for (const word of ['midnight', 'beautiful', 'dancing', 'august', 'enchanted', 'daylight', 'love', 'man', 'story', 'white']) {
    on('easy', word);
    for (let n = 1; n <= word.length; n++) for (const s of world.allMatches(word.slice(0, n))) assert.ok(!world.isGiveawayPick(s), `${s.title} for ${word.slice(0, n)}`);
  }
});

test('letters that only meet across a space have to begin a word', () => {
  on('medium', 'real');
  assert.deepEqual(list('heal'), []);
  assert.deepEqual(list('goldrush'), ['gold rush']);
  assert.ok(list('alltoo').includes('All Too Well'));
});

test('nothing is lit that Enter would not hand in', () => {
  const lit = (typed) => { world.box.value = typed; world.updateDropdown(); return vm.runInContext('[dropdownItems.length, dropdownTotal, activeIndex]', world); };
  on('medium', 'love');
  assert.deepEqual([...lit('lov')], [6, 0, -1], 'every row is struck');
  on('medium', 'back');
  assert.equal(lit('we')[2], 0);
  assert.equal(world.allMatches('we')[0].title, 'We Were Happy');
  on('medium', 'cat');
  assert.deepEqual([...lit('cat')], [1, 1, -1], 'Delicate holds the letters, and is not what was meant');
});

test('a list of nothing but struck titles is headed as that, and an empty or a counted one is not', () => {
  const head = (songs, opts) => { let html = ''; const el = () => ({ classList: { add() {}, contains() {} }, setAttribute() {}, append() {}, appendChild() {}, addEventListener() {}, set innerHTML(v) { if (v.includes('<svg')) html = v; } });
    lift(APP, 'fillSuggestionCard', { document: { createElement: el }, touchFirst: () => false }).fillSuggestionCard(el(), songs, { active: 0, idPrefix: 'x', ...opts }); return plain(html); };
  assert.equal(head([{}, {}], { total: 0, near: true }), 'none of these count');
  assert.equal(head([{}, {}], { total: 2, near: true }), 'did you mean?');
  assert.equal(head([{}, {}], { total: 9 }), 'suggestions2 of 9');
});

/* ---------- The notes ---------- */

test('the page\'s own word is told apart from an answer, by every page that asks', () => {
  on('medium', 'cat');
  assert.equal(note('cat'), "that's just the word. name a song that sings it");
  on('medium', 'man', { gameType: 'challenge', currentChallenge: { rule: 'titleHas' } });
  assert.equal(note('man'), "that's just the word. try the title, or its initials");
  const just = (typed) => { world.box.value = typed; return world.justTheWord(); };
  on('easy', 'style');
  assert.equal(just('style'), false, 'a whole title is an answer');
  on('medium', 'cat', { promptWordLegible: () => false });
  assert.equal(just('cat'), false, 'and a word that cannot be read is not given away');
});

test('a line too short to count is asked for more, whether or not she sings it', () => {
  on('lyricist', 'write');
  for (const typed of ['write your name', 'write', 'zebra write it']) assert.equal(note(typed), 'a little more. it takes four words of the line', typed);
  assert.equal(note('spoons'), 'no match yet. check the words, or sing more');
  on('medium', 'write');
  assert.equal(note('write'), "that's just the word. name a song that sings it");
  assert.equal(note('purple write'), 'no match yet. write the whole title, or the line');
  assert.equal(note('zebra write it'), 'a little more. it takes four words of the line');
});

test('the gauge says enough only when Enter would take the line', () => {
  const line = song('Blank Space').lyrics.split('\n').find((l) => /\bwrite\b/i.test(l)).split(' ');
  on('lyricist', 'write');
  for (let n = 1; n <= line.length; n++) { const typed = line.slice(-n).join(' '); assert.equal(world.lineWouldSend(typed), !!world.matchLyricLine(typed), `${n} words`); }
  on('lyricist', 'write', { verseRuleActive: () => true });
  assert.equal(world.lineWouldSend(line.join(' ')), false, 'only a whole line counts there');
  set({ verseRuleActive: () => false });
  on('medium', 'zebra');
  assert.equal(world.lineWouldSend('all too well'), false, 'a title goes in as a title');
});

test('a miss on could, would, or should says which negative the song sings', () => {
  for (const [word, form] of [['could', "couldn't"], ['would', "wouldn't"], ['should', "shouldn't"]]) {
    const rx = match.wordRegex(word, false), s = world.allSongs.find((x) => new RegExp(`\\b${form}\\b`, 'i').test(x.lyrics) && !rx.test(x.lyrics));
    const env = { currentWord: word, playableWords: world.playableWords, compoundDict: null, compoundDictFrom: null, siblingForm: match.siblingForm, compoundForm: match.compoundForm, NEAR_WORDS: config.NEAR_WORDS };
    assert.equal(lift(APP, 'nearForm', env).nearForm(s, rx), form, s.title);
  }
});
