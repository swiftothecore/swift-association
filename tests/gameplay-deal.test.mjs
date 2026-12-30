// The words you are dealt: the Daily's printed days, Relaxed's first games, page one, the rarity stamp, the song the hints describe, and
// the clock that waits for the first how to play note.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import * as config from '../js/config.js';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import { DAILY_DAYS } from '../js/dailydays.js';

const { MODES, TOTAL_ROUNDS, TAP_SKIP_WORDS, WELL_KNOWN } = config;
const APP = '../../js/app.js';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const app = read('js/app.js');
const yes = () => true, no = () => false;

/* ---------- The game's own word lists and its own draw, on the real catalogue ---------- */

const section = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, `js/app.js runs from "${a}" to "${b}"`); return app.slice(i, j); };
const fn = (name) => { const i = app.search(new RegExp(`^function ${name}\\(`, 'm')); assert.ok(i >= 0, name); return app.slice(i, app.indexOf('\n}\n', i) + 3); };
const game = vm.createContext({ ...util, ...match, ...config, DAILY_DAYS, wordRegexCore: match.wordRegex, effectiveStrict: no, effectiveNoTitle: yes, effectivePool: () => 'normal',
  bothRuleActive: no, oddOneRuleActive: no, seaRuleActive: no, surviveRuleActive: no, warpLevelNow: () => 0, perkCrowd: false, noveltySeen: null, currentChallenge: null, focusAlbum: null,
  bothWords: [], currentWord: '', allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
  lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [], currentMode: MODES.medium, gameType: 'daily', settings: {}, window: {} });
vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') + section('function wordRegex(', '// Marginalia warning:') + section('function snapshotCorpus()', '// Put Taylor')
  + section('function baseTitleOf(', '// The song a variant is') + section('function installCorpus(', '// These builders run synchronously') + fn('indexPlayableWords') + fn('songCount') + fn('validSongs') + fn('releasedSongs')
  + section('function anniversaryAlbumFor(', '// Dev-only: what an anniversary daily') + fn('previewDailyAlbum') + section('// The thirteen words printed for a day', '// Album Focus: a word whose')
  + `var usedWords = [], round = 0, dailyRunDate = "", dailyRng = null, dailyAlbumPool = null; const wordSpent = (w) => wordTaken(usedWords, w);
     // One Daily, page by page. \`from\` is what a run left part way has kept, and pickEra rolls the same dice after each word.
     function playDaily(day, from, until = TOTAL_ROUNDS) {
       dailyRunDate = day; usedWords = from ? from.words.slice() : []; round = usedWords.length;
       dailyRng = mulberry32(dailySeed(day)); if (from) dailyRng.seek(from.rng);
       dailyAlbumPool = anniversaryAlbumFor(day) ? anniversaryPool(day).pool : null;
       while (round < until) { round++; pickWord(); dailyRng(); }
       return { words: usedWords.slice(), rng: dailyRng.state() };
     }`, game);
const songsFile = JSON.parse(read('data/songs.json')), wordsFile = JSON.parse(read('data/words.json'));
game.installCorpus(songsFile, wordsFile);
const day = (key, ...more) => [...game.playDaily(key, ...more).words];
const addDays = (key, n) => new Date(Date.parse(key + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

const list = DAILY_DAYS.trim().split('\n').map((l) => ({ key: l.slice(0, 10), words: l.slice(11).split(', ') }));
const [first, last] = [list[0].key, list.at(-1).key];
const counted = new Map(), count = (w) => { if (!counted.has(w)) counted.set(w, game.songCount(game.validSongs(w, false, true))); return counted.get(w); };

/* ---------- The printed list ---------- */

test('at least 60 printed Dailies are left', () => {
  const today = new Date(), key = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  assert.ok(last >= addDays(key, 60), `the Daily's printed words end on ${last}. Print more: the top of js/dailydays.js says how`);
});

test('the list is in order, has thirteen words a day, and skips no day but an album\'s birthday', () => {
  assert.equal(first, '2027-01-01', 'days are only ever added at the end');
  const byDay = new Map(list.map((d) => [d.key, d.words]));
  assert.equal(byDay.size, list.length);
  assert.deepEqual(list.map((d) => d.key), [...byDay.keys()].sort());
  for (const { key, words } of list) assert.equal(words.length, TOTAL_ROUNDS, key);
  for (let k = first; k <= last; k = addDays(k, 1)) assert.equal(byDay.has(k), !game.anniversaryAlbumFor(k), k);
});

test('every printed word is still in the game and has songs, with word variants on or off', () => {
  const playable = new Set(game.playableWords), bad = [];
  for (const w of new Set(list.flatMap((d) => d.words)))
    if (!playable.has(w)) bad.push(`${w} is not in the game`);
    else for (const strict of [false, true]) if (!game.validSongs(w, strict, true).length) bad.push(`${w} has no song (${strict ? 'exact' : 'any form'})`);
  assert.deepEqual(bad, [], 'a printed word that goes leaves its whole day to the old deal, which is not what everybody else is playing');
});

test('no word comes back within 30 days, in any form', () => {
  const all = [...new Set(list.flatMap((d) => d.words))], page = all.join('\n'), forms = new Map(all.map((w) => [w, new Set([w, ...all.filter((x) => util.wordTaken([w], x))])]));
  // Every word asked of the whole list at once: a line it matches on is another form of it.
  for (const w of all) for (const hit of page.matchAll(new RegExp(match.wordRegex(w, false), 'giu'))) {
    const other = all[page.slice(0, hit.index).split('\n').length - 1]; forms.get(w).add(other); forms.get(other).add(w);
  }
  const seen = new Map(), bad = [];
  for (const { key, words } of list) for (const w of words) {
    for (const f of forms.get(w)) if (seen.has(f) && addDays(seen.get(f), 30) > key) bad.push(`${key} ${w} was ${f} on ${seen.get(f)}`);
    seen.set(w, key);
  }
  assert.deepEqual(bad, []);
});

test('every printed day is the same mix, opens on a common word, and never ends on the rarest', () => {
  const openers = new Set(game.wordBuckets.opener), bad = [];
  for (const { key, words } of list) {
    const n = words.map(count), hard = n.map((v) => v < 8);
    const mix = [n.filter((v) => v >= 25).length, n.filter((v) => v >= 8 && v < 25).length, hard.filter(Boolean).length].join();
    if (mix !== '3,4,6') bad.push(`${key} is mixed ${mix}`);
    if (n[0] < 25 || !openers.has(words[0]) || TAP_SKIP_WORDS.has(words[0].toLowerCase())) bad.push(`${key} opens on ${words[0]}`);
    if (hard.some((h, i) => i > 1 && h && hard[i - 1] && hard[i - 2])) bad.push(`${key} has three hard pages in a row`);
    if (n[12] <= 2) bad.push(`${key} ends on ${words[12]}`);
  }
  assert.deepEqual(bad, []);
});

/* ---------- The Daily that reads it ---------- */

test('a printed day deals its thirteen words, and a page picked up again has the word it had', () => {
  for (const d of [list[0], list[40], list.at(-1)]) {
    assert.deepEqual(day(d.key), d.words);
    assert.deepEqual(day(d.key, game.playDaily(d.key, null, 5)), d.words, 'left on page 5');
  }
});

test('an album\'s birthday deals from the album, whatever the list says', () => {
  let key = first; while (!game.anniversaryAlbumFor(key)) key = addDays(key, 1);
  const album = game.anniversaryAlbumFor(key), own = new Set(game.albumWordMap[album]), words = day(key);
  assert.equal(new Set(words).size, TOTAL_ROUNDS);
  for (const w of words) assert.ok(own.has(w), `${w} on ${album}`);
  // Two players, one in the middle of it: the same words.
  assert.deepEqual(day(key, game.playDaily(key, null, 6)), words);
});

test('a day off either end of the list is dealt by date, as it always was', () => {
  for (const key of ['2026-12-31', addDays(last, 5)]) {
    assert.equal(game.anniversaryAlbumFor(key), null);
    const words = day(key);
    assert.equal(new Set(words).size, TOTAL_ROUNDS, key);
    assert.ok(words.every((w) => game.wordBuckets.normal.includes(w) || game.wordBuckets.normalTail.includes(w)));
    assert.deepEqual(day(key), words, 'the same for everybody');
    assert.deepEqual(day(key, game.playDaily(key, null, 7)), words, 'and for a run picked up on page 8');
    // The first word is drawn from every opener. Page one's plain words are kept off Classic and Infinite only, or a day already played would move.
    const rng = util.mulberry32(util.dailySeed(key)), openers = game.wordBuckets.normal.filter((w) => game.wordBuckets.opener.includes(w));
    assert.equal(words[0], openers[Math.floor(rng() * openers.length)]);
  }
});

test('a printed day begun on an older copy of the game goes on as it began, with no word twice', () => {
  const { key, words } = list[9], old = { words: [words[7], words[11], 'love'], rng: 12345 };
  const run = day(key, old);
  assert.deepEqual(run.slice(0, 3), old.words);
  assert.equal(new Set(run).size, TOTAL_ROUNDS);
});

test('a word added to the game, or one taken out, moves nobody\'s printed day', () => {
  const d = list[20];
  try {
    game.installCorpus(songsFile, ['aardvark', ...wordsFile, 'rumor', 'compass']);
    assert.deepEqual(day(d.key), d.words);
    // Taken out all the same, the day still has thirteen words to play.
    game.installCorpus(songsFile, wordsFile.filter((w) => w !== d.words[3]));
    assert.equal(new Set(day(d.key)).size, TOTAL_ROUNDS);
  } finally { game.installCorpus(songsFile, wordsFile); }
});

test('a Daily already finished opens its result and deals nothing', () => {
  const shown = [], env = { loadDailyResult: (k) => ({ score: 9, day: k }), showDailyResult: (...a) => shown.push(a), claimDailyRun: () => assert.fail('it was dealt again') };
  lift(APP, 'startDaily', env).startDaily('2026-12-30');
  assert.deepEqual(shown, [[{ score: 9, day: '2026-12-30' }, '2026-12-30']]);
});

test('the list is asked for with the rest of the game, and is there offline', () => {
  assert.ok(read('index.html').includes('import "./js/dailydays.js";'));
  assert.ok(read('sw.js').includes('"js/dailydays.js"'));
});

/* ---------- Relaxed's first games, and page one ---------- */

test('Relaxed deals Easy\'s words for three finished Classic games, and says so', () => {
  let played = 0;
  const env = { GENTLE_GAMES: +app.match(/const GENTLE_GAMES = (\d+)/)[1], totalPlayed: () => played, currentChallenge: null, gameType: 'classic', currentMode: MODES.relaxed, settings: {},
    POOL_WORDS: { easy: 'common words', normal: 'normal words' }, CUSTOM_DEFAULT_MODE: { pool: 'normal' }, modeRuleTerms: () => ({ clock: false }) };
  const f = lift(APP, ['poolOf', 'effectivePool', 'modeTermList'], env);
  const says = (kind) => f.modeTermList(MODES.relaxed, kind).find((t) => t.mark[0] === 'words').text;
  for (played of [0, 2]) assert.deepEqual([f.effectivePool(), says('classic')], ['easy', 'common words']);
  // Infinite, an album's pages, a guest's, and every other difficulty keep their own words from the start.
  assert.equal(says(undefined), 'normal words');
  for (env.gameType of ['infinite', 'album', 'guest']) assert.equal(f.effectivePool(), 'normal', env.gameType);
  env.gameType = 'classic';
  for (const m of ['easy', 'medium', 'hard', 'ultra', 'lyricist']) { env.currentMode = MODES[m]; assert.equal(f.effectivePool(), MODES[m].pool); }
  played = 3; env.currentMode = MODES.relaxed;
  assert.deepEqual([f.effectivePool(), says('classic')], ['normal', 'normal words']);
});

test('page one of Classic and Infinite opens on a common word with something to say', () => {
  const opens = (mode, kind) => game.openerWords(mode, kind, []);
  const titles = new Set(songsFile.flatMap((a) => a.songs.map((s) => s.title.toLowerCase())).flatMap((t) => t.match(/[a-z']+/g) || []));
  for (const kind of ['classic', 'infinite']) {
    for (const mode of ['relaxed', 'easy', 'lyricist']) {
      const words = opens(mode, kind);
      assert.ok(words.size > 150, `${mode} still has plenty to open on`);
      for (const w of 'another around away because enough maybe much those through while'.split(' ')) { assert.ok(!words.has(w), `${mode} opens on ${w}`); assert.ok(!titles.has(w), `${w} is in a title`); }
      assert.ok(words.has('too'), 'All Too Well answers it where a title may');
    }
    const normal = opens('medium', kind);
    assert.ok(normal.size > 150 && ![...normal].some((w) => TAP_SKIP_WORDS.has(w.toLowerCase())));
    for (const mode of ['hard', 'ultra']) assert.equal(opens(mode, kind), null, 'they promise hard words from the start');
  }
  // The fewest songs a common first word has, as Lyricist counts them.
  assert.ok(Math.min(...[...opens('lyricist', 'classic')].map((w) => game.songCount(game.validSongs(w, false, false)))) >= 12);
  assert.ok(opens('easy', 'guest').has('around'), 'a guest\'s titles were not read for this');
});

/* ---------- The rarity stamp ---------- */

const stamp = (songs, { mode = 'medium', gameType = 'classic', all = songs, bothWords = [] } = {}) => {
  const el = { dataset: {}, classes: new Set(), classList: { add: (c) => el.classes.add(c), remove: (...c) => c.forEach((x) => el.classes.delete(x)) },
    set innerHTML(h) { this.textContent = h.replace(/<[^>]+>/g, ''); }, textContent: '' }, wrap = { dataset: {}, style: { setProperty() {} }, toggleAttribute() {} };
  const list = Array(songs).fill({}), whole = Array(all).fill({});
  const env = { $: (id) => (id === 'rarityStamp' ? el : { parentNode: wrap }), currentMode: MODES[mode], gameType, currentChallenge: gameType === 'challenge' ? { rule: 'x' } : null, currentWord: 'sky', currentSongs: list, bothWords,
    STAMP_WHOLE: new Set(), validSongs: () => whole, songCount: (l) => l.length, plural: (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, rareFindMax: 5, wordConcealed: false,
    impostorRuleActive: no, commonRuleActive: no, tapGridActive: no, newSongRuleActive: no, oneSongRuleActive: no };
  lift(APP, ['renderRarityStamp', 'rarityTier', 'stampSongs'], env).renderRarityStamp();
  return [el.classes.has('show') ? el.textContent : '', el.classes.has('show') ? el.dataset.tip : '', wrap.dataset.rarity];
};

test('Hard and Ultra press the stamp only on a word that is rare for them', () => {
  const press = (mode, more) => [1, 2, 3, 4, 5, 6].map((n) => stamp(n, { mode, ...more })[0]);
  assert.deepEqual(press('medium'), ['one of one', 'scarce', 'rare find', 'rare find', 'rare find', '']);
  assert.deepEqual(press('hard'), ['one of one', 'scarce', 'rare find', '', '', '']);
  assert.deepEqual(press('ultra'), ['one of one', '', '', '', '', '']);
  // A challenge played on Ultra keeps its stamps, and the swipe behind the word still says rare.
  assert.deepEqual(press('ultra', { gameType: 'challenge' }), press('medium'));
  assert.equal(stamp(3, { mode: 'ultra' })[2], 'rare');
});

test('the stamp says how many songs fit, and of what', () => {
  assert.equal(stamp(3)[1], 'only 3 songs fit this page');
  assert.equal(stamp(1)[1], 'only 1 song fits this page');
  // One album's page takes fewer songs than the stamp counts.
  assert.deepEqual(stamp(1, { gameType: 'album', all: 4 }).slice(0, 2), ['rare find', 'only 4 songs fit this word']);
  assert.deepEqual(stamp(2, { gameType: 'challenge', bothWords: ['a', 'b'] }).slice(0, 2), ['only 2 fit', 'only 2 songs fit this page']);
  const entry = config.GLOSSARY.find((g) => g.slug === 'rarity-stamp');
  assert.match(entry.defn, /RARE FIND is five songs or fewer, SCARCE is two, and ONE OF ONE is one/);
});

/* ---------- The song the hints describe ---------- */

test('every well-known song is in the game', () => {
  const titles = new Set(songsFile.flatMap((a) => a.songs.map((s) => s.title)));
  assert.deepEqual([...WELL_KNOWN].filter((t) => !titles.has(t)), [], 'spelled as data/songs.json spells them');
});

test('the hints lean to a song the player has named, then a well-known one, then an album\'s, and only in Classic and Infinite', () => {
  const mk = (title, album = 'Red') => { const s = { title, album, lyrics: 'sky' }; s._family = s; return s; };
  const loose = mk('I\'d Lie', 'Other'), deep = mk('Treacherous'), hit = mk('Style', '1989'), met = mk('Stay Stay Stay');
  const env = { currentMode: MODES.relaxed, gameType: 'classic', currentWord: 'sky', WELL_KNOWN, loadSongTally: () => ({ songs: { 'Stay Stay Stay': 2 } }), isAlbumAnswer: (s) => s.album !== 'Other',
    escapeRegExp: util.escapeRegExp, oneVersionEach: (l) => l.filter((s) => s._family === s), Math: Object.assign(Object.create(Math), { random: () => 0 }) };
  const f = lift(APP, ['pickHintSong', 'likeliestKnown'], env);
  const picks = (...songs) => { env.currentSongs = songs; return f.pickHintSong().title; };
  assert.equal(picks(loose, deep, hit, met), 'Stay Stay Stay');
  assert.equal(picks(loose, deep, hit), 'Style');
  assert.equal(picks(loose, deep), 'Treacherous');
  assert.equal(picks(loose), 'I\'d Lie', 'the only right song is still the one described');
  // Named in another pressing is named.
  env.loadSongTally = () => ({ songs: { 'Treacherous (Demo)': 1 } });
  assert.equal(picks(hit, deep, { title: 'Treacherous (Demo)', album: 'Other', lyrics: 'sky', _family: deep }), 'Treacherous');
  for (env.gameType of ['album', 'guest', 'challenge', 'custom']) assert.equal(picks(loose, deep, hit, met), 'I\'d Lie', env.gameType);
  env.gameType = 'infinite'; env.currentMode = { id: 'medium' };
  assert.equal(picks(loose, hit), 'I\'d Lie', 'the ladder is Relaxed\'s alone');
});

/* ---------- The first how to play note ---------- */

const noteUp = (over = {}) => {
  const env = { shownCoachmarkId: 'guideType', coachmarkFit: {}, noteShutOut: false, round: 1, roundLocked: false, timerId: null, roundClockPending: false, clockHeldByNote: null, settingsPauseActive: false, settingsDeferredRoundClock: false,
    box: { value: '' }, el: { hidden: false, classList: { add() {}, remove() {} } }, coachmarkDismissTimer: null, coachmarkFadeTimer: null, started: 0, full: 0, pageClockTotal: () => 15, dailyPinnedClock: () => null,
    showTimerFull: () => { env.full++; }, motionReduced: no, animInstant: no, setTimeout: () => 1, clearTimeout() {}, releasePageLines() {}, ...over };
  env.$ = (id) => (id === 'coachmark' ? env.el : env.box);
  const f = lift(APP, ['noteHoldsClock', 'holdClockForNote', 'releaseNoteClock', 'dismissCoachmark'], env);
  return { env, f, hold: () => f.holdClockForNote(() => { env.started++; env.roundClockPending = false; }) };
};

test('the clock stands full while the note is up, and starts once, however the note goes', () => {
  for (const go of ['dismissCoachmark', 'releaseNoteClock']) {   // "got it" and every other way out of it, and the first letter
    const { env, f, hold } = noteUp();
    assert.equal(hold(), true);
    assert.deepEqual([env.started, env.full, env.roundClockPending], [0, 1, true]);
    f[go](); f[go](); f.dismissCoachmark();
    assert.equal(env.started, 1, go);
  }
});

test("a phone's keyboard can push the note off the page, and the clock still waits for a letter", () => {
  const { env, f, hold } = noteUp();
  hold();
  f.dismissCoachmark({ noRoom: true });
  assert.equal(env.started, 0);
  f.releaseNoteClock();
  assert.equal(env.started, 1);
  assert.match(app, /aim\) > cost \+ 1\) dismissCoachmark\(\{ noRoom: true \}\)/);
});

test('a note a keyboard left no room for is asked for again once the page is still, and the clock waits either way', () => {
  for (const fits of [true, false]) {
    const { env, f, hold } = noteUp({ shownCoachmarkId: '', coachmarkFit: null, noteShutOut: true, asked: [] });
    env.layTypeNote = (goUp) => { env.asked.push(goUp); if (fits) Object.assign(env, { shownCoachmarkId: 'guideType', coachmarkFit: {}, noteShutOut: false }); };
    assert.equal(hold(), true);
    assert.deepEqual([env.asked, env.started], [[true], 0]);
    f.releaseNoteClock();
    assert.equal(env.started, 1);
  }
  assert.equal(noteUp({ shownCoachmarkId: '', coachmarkFit: null, noteShutOut: true, box: { value: 'l' } }).hold(), false, 'already writing');
});

test('on a short phone the page goes up by the room the note lacks, and never past the words over the word', () => {
  const up = (label, over = {}) => { let by = 0; const box = (r) => ({ getBoundingClientRect: () => r });
    lift(APP, ['makeRoomForNote'], { coachmarkFit: { cost: 9, anchor: box({ bottom: 470 }) }, touchFirst: yes, phoneViewport: yes, pageUp: null, COACH_GAP: 10, COACH_PAD: 8, REST_DESK: 8, coachView: () => ({ bottom: 553 }), $: () => box({ height: 150 }),
      document: { querySelector: () => box({ top: label }) }, window: { scrollY: 0, scrollBy: (o) => { by = o.top; } }, deskUnder() {}, positionCoachmark: () => 0, ...over }).makeRoomForNote(); return by; };
  assert.equal(up(300), 85);
  assert.equal(up(60), 52);
  assert.equal(up(300, { pageUp: {} }), 0, 'the keyboard has the page');
  assert.equal(up(300, { touchFirst: no }), 0);
});

test('the note holds no clock it has no business holding', () => {
  const held = (over) => noteUp(over).hold();
  assert.equal(held({ shownCoachmarkId: '' }), false, 'no note was wanted');
  assert.equal(held({ shownCoachmarkId: 'guideMatch' }), false);
  assert.equal(held({ coachmarkFit: null }), false, 'already on its way out, so nothing would start it again');
  assert.equal(held({ box: { value: 'l' } }), false, 'already writing');
  assert.equal(held({ round: 2 }), false);
  assert.equal(held({ pageClockTotal: () => 0 }), false, 'Relaxed');
  assert.equal(held({ dailyPinnedClock: () => ({ remaining: 6, total: 15 }) }), false, 'a Daily page left mid-clock');
});

test('a note put away under Settings starts the clock when Settings closes', () => {
  const { env, f, hold } = noteUp();
  hold(); env.settingsPauseActive = true; f.dismissCoachmark();
  assert.deepEqual([env.started, env.settingsDeferredRoundClock], [0, true]);
});

test('the notebook can be closed while the clock waits for the note', () => {
  const armed = (over) => { let left = 0; const btn = { classList: { contains: no, add() { left++; }, remove() {} }, dataset: {} };
    lift(APP, ['armQuit'], { $: (id) => (id === 'quitBtn' ? btn : id === 'wagerStake' ? null : {}), settings: {}, runDecided: no, infiniteCanStop: no, quitAsk: () => ({ ask: 'give up?', tail: '' }), setTimeout() {}, ...over }).armQuit(); return left; };
  assert.equal(armed({ roundClockPending: true, clockStands: false, clockHeldByNote: null }), 0, 'not while the sheet turns');
  assert.equal(armed({ roundClockPending: true, clockHeldByNote: () => {} }), 1);
});

test('the note never promises a song the page would turn away, and says when the clock starts', () => {
  const says = (over) => { const body = app.slice(app.indexOf('    body: () => {\n      if (gameType === "challenge")'), app.indexOf('    got: "got it",')).replace(/^\s*body: /, '').replace(/,\s*$/, '');
    const env = { gameType: 'classic', focusAlbum: '', escapeHtml: String, albumInWords: (a) => a, challengeNote: () => '', lyricModeNow: no, effectiveNoTitle: no, dropdownLate: no, effectiveDropdown: no, titleOnlyNow: no, ...over };
    return new Function(...Object.keys(env), `return (${body})();`)(...Object.values(env)).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' '); };
  const barred = /Every song that sings the word counts, unless the word is in its title\.$/;
  for (const page of [{ effectiveDropdown: yes }, { dropdownLate: yes }, { titleOnlyNow: yes }, {}]) assert.match(says({ ...page, effectiveNoTitle: yes }), barred);
  for (const page of [{ effectiveDropdown: yes }, { dropdownLate: yes }, { titleOnlyNow: yes }]) assert.match(says(page), /Every song that uses the word counts\.$/);
  assert.doesNotMatch(says({ lyricModeNow: yes, effectiveNoTitle: yes }), /counts, unless/);
  assert.match(says({ effectiveDropdown: yes, effectiveNoTitle: yes, gameType: 'album', focusAlbum: 'Red' }), /Every song on Red that sings the word counts, unless/, 'and on an album it is that album it means');
  assert.doesNotMatch(says({ gameType: 'challenge', effectiveDropdown: yes }), /counts/, 'nor on a challenge, whose card has just said which do');
});
