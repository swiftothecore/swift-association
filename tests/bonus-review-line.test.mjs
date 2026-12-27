// The writing line on the bonus shelf, and what the round screen shares with it: the list through a slipped
// letter, the hint, the red-pen note, a late Enter, what a page says aloud, and where a phone puts it all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import * as bonus from '../js/bonus.js';
import { lift, liftSource } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const text = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = text('../js/app.js'), css = text('../styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const songsData = JSON.parse(text('../data/songs.json'));
const fn = (name) => liftSource(APP, name);
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const plain = (html) => String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const titles = (songs) => [...songs].map((s) => s.title);
const classes = () => { const on = new Set(); return { add: (c) => on.add(c), remove: (c) => on.delete(c), contains: (c) => on.has(c), toggle: (c, v) => (v ? on.add(c) : on.delete(c)) }; };

/* ---------- The list through a slipped letter ---------- */

// The real catalogue behind the real matcher and the real lists, the round screen's and the shelf's.
const world = (() => {
  const box = { value: '' }, no = () => false;
  const c = vm.createContext({ ...util, ...match, ...config, console, box, $: (id) => (id === 'songInput' ? box : { textContent: '' }),
    wordRegexCore: match.wordRegex, effectiveStrict: no, effectiveNoTitle: no, bothRuleActive: no, multiRuleActive: no, impostorRuleActive: no,
    isWildcardRound: no, wordConcealed: false, verseRuleActive: no, ruthlessBar: bonus.ruthlessBar, promptWordLegible: () => true, secondCutCounts: no, isTrackRun: no,
    allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null, bothWords: [], roundBonusSongs: [],
    albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(), lyricApostrophes: new Map(), promptRxCache: new Map(),
    gameType: 'classic', currentChallenge: null, focusAlbum: null, currentWord: '', currentSongs: [], chainLetter: '', warpWords: null, hintTier: 0,
    currentMode: config.MODES.easy, bonusGame: null, roundLyricOnly: false, devilDropOff: false, perkNoTitleOff: false, giveawaysHidden: true,
    ddSteered: false, namesNoSong: () => false, ddDeclined: false, enterHeldFor: '', activeIndex: 0, suggestionIndex: -1, dropdownItems: [], enterTieText: () => '', sameSong: (a, b) => a.title === b.title,
    newSongRuleActive: no, markSungLine: (m) => m, softRejectFlash() {}, scheduleVanish() {}, renderWordFx() {}, firstCard: () => 0, renderDropdown() {} });
  const from = app.indexOf('dropdownItems = effectiveDropdown() ? rankMatches('), to = app.indexOf('      } else {\n        const raw = $("songInput").value;', from);
  assert.ok(from > 0 && to > from, "submitAnswer's list branch moved");
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') + section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') + section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') + section('function indexPlayableWords(', '/* ---------- Difficulty') +
    section('const TYPO_MIN_TITLE', '/* A page that takes several goes') + section('function normLineSet(', 'const VERSE_METER =') +
    ['titleWordCount', 'maxTitleWordsNow', 'releasedSongs', 'shortTitleRuleActive', 'roundAcceptsSong', 'titleHoldsWord', 'isOffLimitsPick', 'isGiveawayPick', 'begunPastWord', 'roundTakesSong',
      'barredTag', 'firstAlphaLetter', 'lyricModeNow', 'titleOnlyNow', 'switchRuleActive', 'effectiveDropdown', 'bonusAllMatches', 'bonusSuggestPool', 'bonusSongs']
      .map((n) => `\n${fn(n)}`).join('') +
    // Enter over a list, as submitAnswer reads it.
    `\nfunction enter(typed) { let song = null; $("songInput").value = typed; enterHeldFor = ""; suggestionIndex = -1; activeIndex = 0;\n${app.slice(from, to)}      }\nreturn song; }`, c);
  c.installCorpus(songsData, JSON.parse(text('../data/words.json')), { aliases: true });
  c.page = (word) => { c.currentWord = word; c.currentSongs = c.validSongs(word, false, c.effectiveNoTitle()); c.resetWordCaches(); };
  return c;
})();
// Set inside, since some of these are the lifted code's own `let`s and not properties of the context.
const set = (state) => { for (const [name, value] of Object.entries(state)) { world.handed = value; vm.runInContext(`${name} = handed`, world); } };
const on = (word, extra = {}) => {
  set({ gameType: 'classic', currentChallenge: null, focusAlbum: null, chainLetter: '', currentMode: config.MODES.easy, hintTier: 0, bonusGame: null,
    roundLyricOnly: false, giveawaysHidden: true, typosForgiven: true, ddSteered: false, ddDeclined: false, effectiveNoTitle: () => false, ...extra });
  world.page(word);
};
const guess = (typed) => { const list = [...world.allMatches(typed)]; return world.isSlipList(list, world.typedTitleKey(typed)) ? list : null; };

test('from six letters, a title a slip away is offered once no title holds the letters', () => {
  on('night');
  assert.equal(guess('champa'), null, 'the ordinary list still has it');
  assert.ok(world.allMatches('champa').length);
  for (const typed of ['champange', 'champange pro', 'champagne probl3ms']) assert.deepEqual(titles(guess(typed)), ['champagne problems'], typed);
  assert.equal(world.allMatches('chmpa').length, 0, 'five letters');
  assert.deepEqual(titles(guess('chmpag')), ['champagne problems'], 'six');
  assert.equal(world.allMatches('champnage prolbems').length, 0, 'two slips');
  assert.equal(world.allMatches('poblems').length, 0, 'and it opens the title, never picks a word out of the middle');
  on('night', { typosForgiven: false });
  assert.equal(world.allMatches('champange pro').length, 0, 'where slips are not forgiven there is no guessing');
});

test('one song written and slipped anywhere is never answered with another', () => {
  on('night', { giveawaysHidden: false });
  let offered = 0;
  world.allSongs.forEach((song, i) => {
    if (song._norm.length < 9 || song._unreleased || i % 3) return;
    const at = 2 + (i % (song._norm.length - 4)), slipped = song._norm.slice(0, at) + song._norm[at + 1] + song._norm[at] + song._norm.slice(at + 2);
    const list = guess(slipped);
    if (!list) return;
    offered++;
    assert.equal(list[0]._norm, song._norm, slipped);
  });
  assert.ok(offered > 40, `only ${offered} were offered`);
});

test('what a page strikes or leaves out of its list, it strikes or leaves out of the guess', () => {
  const tags = (typed) => (guess(typed) || []).map((s) => [s.title, world.barredTag(s) || (world.isOffLimitsPick(s) ? 'in the title' : '')]);
  on('strong', { gameType: 'album', focusAlbum: 'Lover' });
  assert.deepEqual(tags('champange pro'), [['champagne problems', 'another album']]);
  assert.deepEqual(tags('cornelia stret'), [['Cornelia Street', '']]);
  on('right', { gameType: 'challenge', currentChallenge: { rule: 'shorttitle', maxTitleWords: 2 } });
  assert.deepEqual(tags('you belogn'), [['You Belong With Me', 'too long']]);
  // A title holding the page's word: Normal strikes it, and Easy keeps it off the list.
  on('street', { currentMode: config.MODES.medium, effectiveNoTitle: () => true });
  assert.deepEqual(tags('cornelia stret'), [['Cornelia Street', 'in the title']]);
  on('street');
  assert.equal(world.allMatches('street cornelai').length, 0);
  assert.deepEqual(tags('cornelia stret'), [['Cornelia Street', '']], 'until it is begun past the word');
});

test('Hard gives nothing away through a slip that its own list would hold back', () => {
  assert.ok(vm.runInContext('SLIP_LIST_MIN - 1 >= DROPDOWN_LATE_MIN', world), 'one slip in the least letters still leaves as many right as Hard asks for');
  on('night', { currentMode: config.MODES.hard, effectiveNoTitle: () => true });
  assert.equal(world.dropdownLate(), true);
  for (const typed of ['cham', 'chmpa', 'poblems', 'space bar']) assert.equal(world.allMatches(typed).length, 0, typed);
  assert.deepEqual(titles(guess('champange')), ['champagne problems']);
});

test('a mode with no list has no guess either', () => {
  for (const [id, extra] of [['ultra'], ['lyricist'], ['medium', { gameType: 'challenge', currentChallenge: { rule: 'switchup' }, roundLyricOnly: true }]]) {
    on('night', { currentMode: config.MODES[id], ...extra });
    assert.equal(world.effectiveDropdown(), false, id);
  }
  // Both doors to the list ask first: the keys as they are typed, and Enter.
  assert.match(app, /if \(effectiveDropdown\(\)\) \{\s*updateDropdown\(\);\s*\}/);
  assert.match(fn('submitAnswer'), /dropdownItems = effectiveDropdown\(\) \? rankMatches\(/);
});

test('a line being sung never has a guessed title over it', () => {
  on('the', { giveawaysHidden: false });
  const lines = [...new Set(world.allSongs.flatMap((s) => s.lyrics.split('\n')).filter((l) => l.trim().split(/\s+/).length >= 3).map((l) => l.trim().toLowerCase()))];
  lines.forEach((line, i) => {
    if (i % 97) return;
    for (let n = 6; n <= Math.min(line.length, 30); n += 3) assert.equal(guess(line.slice(0, n)), null, `song ${i}, ${n} letters in`);
  });
  // Words really sung that are also a slip away from a title: nothing is said of the title while a line would do.
  const near = lines.map((l) => l.slice(0, 14)).find((l) => { on('the', { giveawaysHidden: false, hintTier: 3 }); return guess(l); });
  assert.ok(near, 'the last hint shuts the line, so there a title is all that can be meant');
  on('the', { giveawaysHidden: false });
  assert.equal(guess(near), null);
  // Asked of every song there is and never of the page's own, so it says nothing about which of them fit.
  set({ currentSongs: [] });
  assert.equal(guess(near), null);
  on('the', { giveawaysHidden: false, gameType: 'challenge', currentChallenge: { rule: 'switchup' }, currentMode: config.MODES.medium });
  assert.ok(guess(near), 'or on a Switch-Up title page, which takes no line');
});

test('Enter takes a sung line before a guess, a title a slip away whole, and holds between two', () => {
  on('night');
  assert.equal(world.enter('champange pro').title, 'champagne problems', 'the one card there is');
  assert.equal(world.enter('champange problems').title, 'champagne problems');
  // A line the page would take, over a list of guesses that has not been touched.
  const real = world.matchLyricLine, song = { title: 'the song sung' };
  set({ matchLyricLine: () => ({ song }) });
  assert.equal(world.enter('champange pro'), null, 'left for the line to be judged');
  assert.equal(world.dropdownItems.length, 0);
  set({ ddSteered: true });
  assert.equal(world.enter('champange pro').title, 'champagne problems', 'a card the arrows chose is chosen');
  set({ ddSteered: false, hintTier: 3 });
  assert.equal(world.enter('champange pro').title, 'champagne problems', 'and the last hint shuts the line');
  set({ matchLyricLine: real });
  // Two titles as near as each other are asked about; one that is a slip away whole is not.
  on('night', { giveawaysHidden: false });
  const two = guess('forevr'), key = world.typedTitleKey('forevr');
  assert.ok(two.length > 1);
  assert.ok(world.enterTieOf(two, key), 'which one?');
  const whole = guess('invisble');
  assert.deepEqual(titles(whole).slice(0, 2), ['Invisible', 'invisible string']);
  assert.equal(world.enterTieOf(whole, 'invisble'), null);
});

test('a guess put away with Escape is not handed in after all, though a match still is', () => {
  on('night', { ddDeclined: true });
  assert.equal(world.enter('champange pro'), null);
  assert.equal(world.enter('champagne pro').title, 'champagne problems');
  set({ ddSteered: true });
  assert.equal(world.enter('champange pro'), null, 'nor the card the arrows had got to');
  // Until the line changes, or the page does.
  assert.match(fn('updateDropdown'), /ddSteered = ddDeclined = false;/);
  // An Enter held on one is let go of too, or the clock would hand it in, or find nothing to hand in and never stop.
  assert.match(fn('wireInput'), /if \(isSlipList\(dropdownItems, typedTitleKey\(input\.value\)\)\) \{ ddDeclined = true; enterHeldFor = ""; \}/);
  const escape = (near) => { const env = { bonusDdItems: [{}], isSlipList: () => near, typedTitleKey: (v) => v, bonusEnterHeldFor: 'superx', $: () => ({ value: 'superx' }), hideBonusDropdown() {} };
    lift(APP, 'bonusDropdownKey', env).bonusDropdownKey({ key: 'Escape', preventDefault() {} }); return env.bonusEnterHeldFor; };
  assert.deepEqual([escape(true), escape(false)], ['', 'superx']);
  const shelf = (near) => { const got = [], note = { classList: classes() }, song = { title: 'Superman' };
    const env = { settingsPauseActive: false, bonusLocked: false, bonusDdItems: [], bonusDdSteered: false, bonusRankMatches: () => [song], isSlipList: (items) => near && items.length > 0, typedTitleKey: (v) => v,
      resolveTypedTitle: () => null, typedTitleSong: () => null, enterTieOf: () => null, acronymSongs: () => [], bonusPuzzle: { song }, bonusTimed: () => false, otherCut: () => false, bonusGame: { id: 'name-that-song' },
      $: (id) => (id === 'bonusInput' ? { value: 'superx' } : note), settleBonusRound: (ok) => got.push(ok) };
    lift(APP, 'judgeName', env).judgeName(); return [got, note.innerHTML || '']; };
  assert.deepEqual(shelf(true), [[], 'not a song I know']);
  assert.deepEqual(shelf(false), [[true], '']);
});

test('a song already named and slipped is still the one Enter means', () => {
  on('fast');
  const man = guess('the mna');
  assert.deepEqual(titles(man), ['The Man', 'The Manuscript']);
  const first = (tried) => lift(APP, 'firstCard', { triedTag: (s) => (tried.includes(s.title) ? 'already named' : ''), typedTitleKey: world.typedTitleKey, isSlipList: world.isSlipList, slipMatchScore: world.slipMatchScore, songMatchScore: world.songMatchScore }).firstCard;
  assert.equal(first([])(man, 'the mna'), 0);
  assert.equal(first(['The Man'])(man, 'the mna'), 0, 'a longer title is a further guess, not as good a one');
  assert.equal(first(['Superman'])(guess('superx'), 'superx'), 1, 'and one just as near takes its place');
});

test('the shelf\'s list does the same, and its own silences stay silent', () => {
  on('');
  const list = (typed) => titles(world.bonusAllMatches(typed));
  const near = (typed) => world.isSlipList([...world.bonusAllMatches(typed)], world.typedTitleKey(typed));
  set({ bonusGame: { id: 'name-that-song' } });
  assert.deepEqual(list('champange pro'), ['champagne problems']);
  assert.ok(near('champange pro') && !near('champagne pro'));
  assert.deepEqual(list('chmpa'), []);
  // The Capitals offers the records that printed one, and guesses among no others.
  set({ bonusGame: { id: 'the-capitals' }, secretMessages: new Map([['a', { album: '1989' }], ['b', { album: 'Red' }]]) });
  assert.deepEqual(list('blank spcae'), ['Blank Space']);
  for (const typed of ['champagne pro', 'champange pro']) assert.deepEqual(list(typed), [], typed);
  // Nor is a title it leaves off, on its way to being written right, a slip for one it offers: "the lak" is
  // the lakes, and not The Last Time.
  assert.equal(world.bonusAllMatches('the lak').length, 0);
  set({ secretMessages: new Map() });
  assert.deepEqual(list('the lak'), ['the lakes']);
});

test('the list owns up to guessing, and the narrowest phone has room for what a held Enter asks', () => {
  const head = (opts, touch = false) => { let html = ''; const el = () => ({ classList: classes(), setAttribute() {}, append() {}, appendChild() {}, addEventListener() {}, set innerHTML(v) { if (v.includes('<svg')) html = v; }, get innerHTML() { return html; } });
    lift(APP, 'fillSuggestionCard', { document: { createElement: el }, touchFirst: () => touch }).fillSuggestionCard(el(), [], { total: 0, active: 0, idPrefix: 'x', ...opts }); return html; };
  assert.equal(plain(head({ near: true })), 'did you mean?');
  assert.equal(plain(head({})), 'suggestions');
  assert.equal(plain(head({ ask: true, near: true })), 'which one? keep typingor Enter again');
  assert.match(head({ ask: true }), /<span class="dd-count"><span class="dd-or">or <\/span>Enter again<\/span>/);
  // A phone's key is called what the hint under the line calls it.
  assert.equal(plain(head({ ask: true }, true)), 'which one? keep typingpress go again');
  assert.match(css, /@media \(max-width: 339px\) \{ \.dd-or \{ display: none; \} \}/);
  for (const name of ['renderDropdown', 'renderBonusDropdown']) assert.match(fn(name), /near: isSlipList\(/, name);
});

/* ---------- The clock, and what the page says of itself ---------- */

test('a page the clock took with a line half written lets the late Enter go by, held tie or not', () => {
  const bell = (value, heldFor = '') => { let judged = 0;
    const env = { bonusLocked: false, clockTookLineAt: -1, performance: { now: () => 4000 }, $: () => ({ value }), typedTitleKey: (v) => v, bonusEnterHeldFor: heldFor,
      bonusTimed: () => false, bonusGame: { id: 'name-that-song' }, slipFixing: false, isSlipGame: () => false, judgeName: () => { judged++; }, settleBonusRound() {} };
    lift(APP, 'bonusTimeout', env).bonusTimeout();
    return [env.clockTookLineAt, judged]; };
  assert.deepEqual(bell('lo'), [4000, 0]);
  assert.deepEqual(bell('the', 'the'), [4000, 1], 'a held tie is judged at the bell, and is still a line the clock took');
  assert.deepEqual(bell('  '), [-Infinity, 0]);
  // The verdict is told no more about it, or the tie the bell judged would clear the stamp.
  assert.doesNotMatch(fn('settleBonusRound'), /clockTookLineAt/);
});

test('three seconds are said once a page, and not on a page that opens with fewer', () => {
  const said = (left, ticks) => { const heard = []; let tick; let now = 0;
    const sr = { set textContent(v) { heard.push(v); } }, el = { classList: classes(), style: {} };
    const env = { performance: { now: () => now }, $: (id) => (id === 'bonusSr' ? sr : el), setInterval: (f) => { tick = f; return 1; }, bonusTimed: () => false, settingsPauseActive: false, bonusLocked: false,
      bonusRunStart: 1, chainStep: 0, bonusSeconds: () => 15, bonusGame: { id: 'x' }, bonusTimeout() {}, bonusClockDeadline: 0, bonusRaf: 0, CLOCK_TICK_MS: 50 };
    lift(APP, 'startBonusClock', env).startBonusClock({ kind: 'countdown', remaining: left, total: 15000 });
    for (const t of ticks) { now = t; tick(); }
    return heard.filter((v) => typeof v === 'string' && /seconds/.test(v)); };
  assert.deepEqual(said(15000, [9000, 12100, 12200, 14000]), ['3 seconds left.']);
  assert.deepEqual(said(2500, [100, 900]), []);
});

test('a bonus page is read out: its question, what a miss was hiding, and nothing late', () => {
  const run = (over = {}) => { const heard = { textContent: '' }; let later;
    const env = { isRuthlessRun: () => false, bonusRound: 1, bonusRunId: 7, bonusEndless: false, bonusLocked: false, bonusEnded: false, BONUS_ROUNDS: 10, BONUS_SAY_AFTER_MS: 120,
      setTimeout: (f) => { later = f; }, asSentence: (t) => (/[.!?]["”]?$/.test(t) ? t : `${t}.`), bonusQuestionSaid: () => 'Is it over now?',
      $: (id) => (id === 'bonusSr' ? heard : { querySelector: () => ({ textContent: 'name the song this line is from' }) }), ...over };
    lift(APP, ['sayBonusPage', 'sayNext'], env).sayBonusPage();
    return { env, heard, say: () => { later?.(); return heard.textContent; } }; };
  assert.equal(run().say(), 'Page 1 of 10. name the song this line is from. Is it over now?');
  assert.equal(run({ bonusRound: 4 }).say(), 'Page 4. Is it over now?', 'the instruction is said once a run');
  assert.equal(run({ bonusEndless: true }).say(), 'Page 1. name the song this line is from. Is it over now?', 'endless has no last page to count to');
  assert.equal(run({ isRuthlessRun: () => true }).say(), '', 'Ruthless writes its own');
  for (const gone of [{ bonusRound: 2 }, { bonusLocked: true }, { bonusEnded: true }, { bonusRunId: 8 }]) {
    const page = run(); Object.assign(page.env, gone);
    assert.equal(page.say(), '', JSON.stringify(gone));
  }
  assert.match(app, /const asSentence = \(text\) => \/\[\.!\?\]\["”\]\?\$\/\.test\(text\) \? text : text \+ "\.";/);

  const song = { title: 'Mean', album: 'Speak Now' };
  const hid = (id, puzzle) => lift(APP, 'bonusAnswerSaid', { bonusGame: { id }, bonusPuzzle: puzzle, censor: (t) => t, pressingName: (a) => a, albumInWords: (a) => (a === 'Taylor Swift' ? 'her debut album' : a) }).bonusAnswerSaid();
  for (const id of ['name-that-song', 'redacted', 'the-capitals', 'so-many-signs']) assert.equal(hid(id, { song }), 'It was Mean, from Speak Now.', id);
  assert.equal(hid('running-order', { song, track: 6, album: 'Speak Now' }), 'It was Mean, track 6 from Speak Now.');
  assert.equal(hid('running-order', { song: { title: 'Our Song' }, track: 11, album: 'Taylor Swift' }), 'It was Our Song, track 11 from her debut album.', 'never from her');
  assert.equal(hid('sing-it-back', { answer: 'mine' }), 'The word was mine.');
  assert.equal(hid('only-here', { optimal: [1], hand: [{}, { word: 'Teal', count: 1 }] }), 'The rarest was teal, in no other song.');
  assert.equal(hid('only-here', { optimal: [0], hand: [{ word: 'Cap', count: 3 }] }), 'The rarest was cap, in 3 songs.');
  // Every other game writes its answer in the verdict.
  for (const g of config.BONUS_GAMES.map((x) => x.id)) assert.equal(typeof hid(g, { song, answer: 'x', track: 1, optimal: [0], hand: [{ word: 'x', count: 1 }] }), 'string', g);
});

test('a page nobody is timing says "next page", not "skip"', () => {
  const lead = (words) => lift(APP, 'countdownAdvance', { HOLD_DASHES: '', CTA_ARROW: '' }).countdownAdvance(words, 'cd', 'go');
  assert.match(lead('the results'), /<span class="cd-skip-word" data-held="the results">skip<\/span>/);
  const word = { textContent: 'skip', dataset: { held: 'next page' } }, count = { innerHTML: '5' };
  const verdict = { querySelector: (sel) => (sel === '.cd-skip-word[data-held]' ? word : sel === '.countdown' ? count : null) };
  lift(APP, 'pauseAutoAdvanceForReading', { countdownId: null, stopBonusCountdown() {}, HELD_TEACUP: '', screens: { bonusplay: { classList: { contains: () => false } } }, $: () => verdict }).pauseAutoAdvanceForReading();
  assert.equal(word.textContent, 'next page');
  assert.match(count.innerHTML, /^take your time/);
});

test('a missed page names what was written, and only so much of it', () => {
  const say = (id, wrote, isTimeout = false) => lift(APP, 'bonusBannerText', { bonusGame: { id }, bonusWrote: wrote, bonusTimed: () => false, isFixRun: () => false, $: () => null, titleBegun: () => null })
    .bonusBannerText(false, isTimeout);
  for (const id of ['name-that-song', 'redacted', 'word-cloud', 'so-many-signs']) assert.equal(say(id, 'Getaway Car'), 'not Getaway Car', id);
  assert.equal(say('sing-it-back', '“banana”'), 'not “banana”');
  assert.equal(say('spot-the-slip', ''), 'not this one', 'a tap wrote nothing');
  assert.equal(say('name-that-song', '', true), 'the page ran out');
  const clip = vm.runInNewContext(`(${app.match(/const clipWritten = (.+?);\s*\/\//)[1]})`);
  assert.equal(clip('banana'), 'banana');
  assert.equal(clip('a line far too long to be the missing word'), 'a line far too long to be…');
  assert.match(fn('renderBonusRound'), /^function renderBonusRound\(\) \{\s*bonusWrote = "";/, 'a new page forgets the last one');
});

test('the question stops asking once it is answered, and keeps its room', () => {
  assert.match(fn('settleBonusRound'), /querySelectorAll\("\.bg-ask"\)\.forEach\(\(el\) => \{ el\.style\.visibility = "hidden"; \}\)/);
});

test('a phone puts the gear away for a live bonus page, and gives it back at the verdict', () => {
  assert.match(fn('nextBonusRound'), /classList\.toggle\("page-live", !isRuthlessRun\(\)\)/);
  // Quit ends an endless run on the page it is on, with no verdict between.
  for (const name of ['settleBonusRound', 'dropBonusRun', 'endBonusRun']) assert.match(fn(name), /classList\.remove\("page-live"\)/, name);
  const rule = css.indexOf('body.page-live .settings-gear { visibility: hidden; }');
  assert.ok(rule > 0);
  assert.match(css.slice(css.lastIndexOf('@media', rule), rule), /^@media \(max-width: 560px\), \(max-height: 560px\) and \(pointer: coarse\) \{\s*$/);
});

/* ---------- The hint and the note under the line ---------- */

test('the shelf\'s hint is the round screen\'s, on one count, and leaves once it is known', () => {
  const settings = { typingHintsSeen: {} };
  const env = { settings, devNoLog: false, saveSettings() {}, touchFirst: () => false, keycap: (k) => `[${k}]`, TYPE_HINT_FULL_PAGES: 8, TYPE_HINT_SHORT_PAGES: 30 };
  env.enterCap = vm.runInNewContext(`(${app.match(/const enterCap = (.+);/)[1]})`, { keycap: env.keycap, touchFirst: () => env.touchFirst() });
  const { bonusTypeHint } = lift(APP, ['bonusTypeHint', 'typeHintTier', 'typeHintSeen', 'bankTypeHints'], env);
  const make = (name) => vm.runInNewContext(`(${app.match(new RegExp(`const ${name} = (\\(\\) => \\(\\{[\\s\\S]*?\\}\\));`))[1]})`, { enterCap: env.enterCap });
  const top = make('topMatchHint'), word = make('oneWordHint');
  assert.equal(plain(bonusTypeHint(top())), 'Pick a suggestion, or press [Enter] for the top match.');
  assert.equal(settings.typingHintsSeen['top-match'], 1);
  settings.typingHintsSeen['top-match'] = 8;
  assert.equal(plain(bonusTypeHint(top())), '[Enter] for the top match');
  settings.typingHintsSeen['top-match'] = 30;
  assert.equal(bonusTypeHint(top()), '');
  env.touchFirst = () => true;
  assert.equal(plain(bonusTypeHint(word())), 'One word, then [go].', "a phone's key by the name on it");
  settings.typingHintsSeen['one-word'] = 8;
  assert.equal(bonusTypeHint(word()), '');
  assert.match(fn('typeHintSegments'), /segs\.push\(topMatchHint\(\)\);/);
  assert.match(app, /const TYPE_HINT_IDS = \[[^\]]*"top-match"[^\]]*"one-word"\]/);
  // Ruthless and Track by Track say a rule of theirs, which stays.
  const line = (hint) => lift(APP, 'bonusWritingLine', { escapeHtml: util.escapeHtml, bonusTypeHint: (s) => s.full }).bonusWritingLine({ placeholder: '', aria: '', hint });
  assert.match(line('a wrong guess costs nothing'), /<p class="bg-hint">a wrong guess costs nothing<\/p>$/);
  assert.match(line(() => ({ full: 'x' })), /<p class="bg-hint bg-hint--fades">x<\/p>$/);
});

test('the hint sits under the line, makes way for the list and the note, and leaves its room behind', () => {
  assert.match(css, /\.bg-write--sug \+ \.bg-hint \{ margin-bottom: 67px; \}/);
  assert.doesNotMatch(css, /\.bg-write--sug \{[^}]*margin-bottom/, 'the room for the list is under the hint, not over it');
  assert.match(css, /\.bg-write:has\(:is\(\.dropdown, \.bg-reject\)\.show\) \+ \.bg-hint \{ opacity: 0; \}/);
  assert.match(css, /\.bg-hint--fades \{[^}]*min-height: 1lh;/);
});

test('the red-pen note is the round screen\'s, and is taken down with motion or without', () => {
  const line = lift(APP, 'bonusWritingLine', { escapeHtml: util.escapeHtml }).bonusWritingLine({ placeholder: '', aria: '', hint: '' });
  assert.match(line, /<div class="reject-flash bg-note"><svg class="rf-arrow"[^>]*>.*?<\/svg><div id="bonusReject" class="bg-reject" aria-live="assertive"><\/div><\/div>/);
  assert.match(css, /\.bg-note:has\(> \.show\) \{ animation: reject-pop 1\.7s ease forwards; \}/);
  assert.match(css, /body\[data-reduce-motion="on"\] \.bg-note:has\(> \.show\) \{ animation: note-stays 1\.7s step-end;/);
  assert.match(css, /@keyframes note-stays/);
  // Its animation ending is what takes it down, and the list opening does it at once.
  const heard = {}, note = { classList: classes() }, list = { classList: classes() };
  const at = app.indexOf('$("bonusPlayBody").addEventListener("animationend"');
  vm.runInNewContext(app.slice(at, app.indexOf('$("bonusPlayBody").addEventListener("click"', at)),
    { $: (id) => ({ bonusPlayBody: { addEventListener: (type, f) => { heard[type] = f; } }, bonusReject: note, bonusDropdown: list })[id] });
  note.classList.add('show');
  heard.animationend({ target: { matches: () => false } }); assert.ok(note.classList.contains('show'), 'somebody else\'s animation');
  heard.animationend({ target: { matches: (sel) => sel === '.bg-note' } }); assert.ok(!note.classList.contains('show'));
  note.classList.add('show');
  heard.input(); assert.ok(note.classList.contains('show'), 'typing on without a list leaves it up');
  list.classList.add('show'); heard.input(); assert.ok(!note.classList.contains('show'));
});

/* ---------- A phone, both ways up ---------- */

test('a bonus question too tall for its list gives up its first lines, and only once the list is open', () => {
  const page = { y: 0, seen: 340 }, shown = (top, bottom = top) => ({ getClientRects: () => [1], getBoundingClientRect: () => ({ top: top - page.y, bottom: bottom - page.y }) });
  const input = { disabled: false, parentElement: shown(420, 470) }, asked = [];
  const els = { bonusInput: input, bonusDropdown: {}, bonusHud: shown(80), bonusTimer: shown(110), bonusPlayBody: { children: [{ ...shown(150), matches: () => false }] } };
  const env = { touchFirst: () => true, pageUp: null, pageHome: 0, pageMoved: false, activePageTurn: null, CARD_ROOM: 144, isTrackRun: () => false, isRuthlessRun: () => false, commonRuleActive: () => false, motionReduced: () => true,
    screens: { bonusplay: { classList: { contains: () => true }, style: {} }, game: {} }, $: (id) => els[id] || null, requestAnimationFrame: (f) => { asked.push(f); },
    document: { activeElement: input, documentElement: { clientHeight: 664 } },
    window: { get visualViewport() { return { offsetTop: 0, pageTop: page.y, height: page.seen, scale: 1 }; }, get scrollY() { return page.y; }, innerHeight: 664, scrollTo: ({ top }) => { page.y = top; } } };
  const { bringPageUp } = lift(APP, ['bringPageUp', 'letPageDown', 'forgetPageUp'], env);
  bringPageUp();
  assert.equal(page.y, 144, 'the line over the keyboard, and as much of the question as that leaves');
  env.isRuthlessRun = () => true; bringPageUp(true);
  assert.equal(page.y, 144, 'Ruthless keeps the song it is still writing');
  env.isRuthlessRun = () => false; bringPageUp(true);
  assert.equal(page.y, 470 + 144 - 340, 'two titles under the line');
  assert.equal(asked.length, 1);
  asked[0]();
  assert.deepEqual([page.y, asked.length], [274, 1]);
  // A smooth scroll still running can carry it past, so it is looked at once more, and never again for it.
  page.y = 235; asked.length = 0; env.window.scrollTo = ({ top }) => { page.y = top + (asked.length ? 0 : 39); };
  bringPageUp(true);
  assert.equal(page.y, 313);
  asked[0]();
  assert.deepEqual([page.y, asked.length], [274, 1]);
});

test('on a phone on its side the verdict is seated with the answer it goes with', () => {
  const at = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) });
  const heading = at(100, 130), way = at(260, 290), detail = at(296, 312);
  const span = ({ side = true, title = null, sel = {}, id = 'bonusFeedback', high = 390 } = {}) => {
    const fb = { ...at(240, 340), id, querySelector: (s) => (s === '.feedback-advance' ? way : sel[s] || null) };
    const got = lift(APP, 'verdictSpan', { matchMedia: () => ({ matches: side }), PHONE_ON_ITS_SIDE: '', window: { innerHeight: high }, $: () => ({ querySelector: () => title }) }).verdictSpan(fb);
    return got.map((el) => (el === fb ? 'verdict' : el === way ? 'way' : el === heading ? 'heading' : 'detail'));
  };
  assert.deepEqual(span({ title: heading }), ['heading', 'way'], 'the title is written over it');
  assert.deepEqual(span({ sel: { '.bg-detail': detail } }), ['verdict', 'detail']);
  assert.deepEqual(span({ title: heading, high: 200 }), ['verdict', 'way'], 'when it does not all fit, the way on comes first');
  assert.deepEqual(span({ title: heading, side: false }), ['verdict', 'way'], 'upright there is room without it');
  assert.deepEqual(span({ title: heading, id: 'feedback' }), ['verdict', 'way']);
  // Seated as it lands, and again as the keyboard goes.
  assert.match(fn('seatVerdict'), /seatOnPhone\(\.\.\.verdictSpan\(fb\)\)/);
  assert.match(fn('letPageDown'), /seatBy\(\.\.\.verdictSpan\(verdict\), window\.scrollY - home\)/);
});

/* ---------- A red page ---------- */

const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test('right is never written in the red a miss is, on any paper', () => {
  // Red, and the two guests whose own ink is as near the red pen.
  const rule = (selector) => { const at = css.indexOf(`${selector} `); assert.ok(at > 0, selector); return css.slice(at, css.indexOf('}', at)); };
  const token = (body, name) => body.match(new RegExp(`${name}:\\s*(#\\w{6})`))?.[1];
  const night = ':root[data-theme="dark"] ', high = '[data-contrast="high"]';
  const paper = (selector) => css.split(`\n  ${selector}`).slice(1).map((body) => token(body.split('}')[0], '--paper')).find(Boolean);
  const guests = ['guest-harry-styles', 'guest-sabrina-carpenter'], tinted = `body[data-paper]:not(${high}):is(${['red', ...guests].map((e) => `[data-era="${e}"]`).join(', ')})`;
  const sheets = [['day', 'body[data-era="red"]', [paper(':root {')]], ['night', `${night}body[data-era="red"]`, [paper(':root[data-theme="dark"] {')]],
    ['a coloured paper', tinted, [...css.matchAll(/body\[data-paper="\w+"\]\s*\{ --paper:(#\w{6})/g)].map((m) => m[1])],
    ['high contrast', `body${high}[data-era="red"]`, [paper(`body${high} {`)]], ['high contrast at night', `${night}body${high}[data-era="red"]`, [paper(`${night}body${high} {`)]]];
  assert.equal(new Set(sheets.filter((s) => s[0] !== 'a coloured paper').map((s) => s[2][0])).size, 4);
  assert.equal(sheets[2][2].length, 5);
  for (const [name, selector, papers] of sheets) {
    const right = token(rule(selector), '--right-ink');
    assert.ok(right, name);
    for (const sheet of papers) assert.ok(contrast(right, sheet) >= 4.5, `${name}: ${right} on ${sheet} is ${contrast(right, sheet).toFixed(2)}`);
    // The gold is Fearless's own on that paper, so there is one gold in the notebook.
    assert.equal(right, token(rule(selector === tinted ? `body[data-paper]:not(${high})[data-era="gold"]` : selector.replace('"red"', '"gold"')), '--ink-accent'), name);
    if (selector === tinted) continue;
    const bar = token(rule(selector), '--calm-bar');
    assert.ok(bar, `${name}: the clock`);
    // Red's clock is a wine: a red still, but well below the one the bar turns when it is low.
    const low = name === 'night' ? css.match(/\.bg-timer-fill\)\.low \{ background: (#\w{6})/)[1] : token(css.split(`\n  ${selector.replace(/body\[data-era="red"\]/, '').replace('[data-era="red"]', '').trim() || ':root'} {`).slice(1).find((body) => token(body.split('}')[0], '--red-pen')), '--red-pen');
    assert.ok(contrast(bar, low) >= 1.7, `${name}: ${bar} beside ${low} is ${contrast(bar, low).toFixed(2)}`);
    // The guests' are pencil, which is reputation's own ink.
    const pencil = token(rule(selector.replace('"red"', '"graphite"')), '--ink-accent');
    for (const guest of guests) {
      const own = rule(selector.replace('"red"', `"${guest}"`));
      assert.equal(token(own, '--right-ink'), right, `${name}: ${guest}`);
      // Sabrina's clock is coffee, and only High contrast turns it red.
      assert.equal(token(own, '--calm-bar'), guest === guests[1] && !selector.includes(high) ? undefined : pencil, `${name}: ${guest}'s clock`);
    }
  }
  assert.equal(css.match(/--right-ink:/g).length, 13, 'and no other era sets it');
  for (const selector of ['.vmark-good', '.vw-say.good .vw-verb', '.countdown b', '.cd-held'])
    assert.match(css.slice(css.indexOf(`\n  ${selector} {`)).split('}')[0], /var\(--right-ink, var\(--ink-accent\)\)/, selector);
  for (const selector of ['.timer-fill', '.bg-timer-fill']) assert.match(css.slice(css.indexOf(`  ${selector} {`)).split('}')[0], /background: var\(--calm-bar, var\(--bead\)\)/, selector);
  assert.match(css, /\[data-song-era="page"\] \.bg-timer-fill:not\(\.low\) \{ background: var\(--calm-bar, var\(--era-pen\)\); \}/);
});

/* ---------- Name That Song ---------- */

test('Name That Song never asks for a line another song sings inside a longer one', () => {
  const songs = songsData.filter((g) => g.album !== 'Unreleased').flatMap((g) => g.songs.map((s) => ({ ...s, album: g.album })));
  const all = songsData.flatMap((g) => g.songs.map((s) => ({ ...s, album: g.album })));
  const family = (title) => title.replace(/\s*\([^()]*\)\s*$/, '');
  const index = bonus.buildLineIndex(all), rng = util.mulberry32(20261226);
  const sung = songs.map((s) => ({ s, lines: (s.sections || []).flatMap((x) => x.lines || []).map((l) => ` ${util.normalizeLyric(l)} `) }));
  for (let i = 0; i < 400; i++) {
    const page = bonus.buildNamePuzzle(songs, index, rng);
    assert.ok(page, 'every page is dealt');
    const key = ` ${util.normalizeLyric(page.line)} `;
    const others = sung.filter(({ s, lines }) => family(s.title) !== family(page.song.title) && lines.some((l) => l.includes(key)));
    assert.deepEqual(others.map(({ s }) => s.title), [], page.song.title);
  }
});
