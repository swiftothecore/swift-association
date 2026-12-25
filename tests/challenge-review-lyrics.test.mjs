// The cards won on what is written (Lyric Lover, Long Story Long, Switch-Up), and the marking of a sung
// line that every mode shares: how many words it is out by, what the page says of it, and which words the
// red pen puts in.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const { CHALLENGE_BY_ID, TOTAL_ROUNDS } = config;
const side = (id, dark = false) => ({ ...CHALLENGE_BY_ID[id], ...(dark ? CHALLENGE_BY_ID[id].hard : null) });

/* A page with a word on it, from the matcher to the verdict's words. */
function game(albums, words) {
  const c = vm.createContext({ ...util, ...match, ...config, console, wordRegexCore: match.wordRegex, effectiveStrict: () => false,
    bothRuleActive: () => false, bothWords: [], currentWord: '', indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(),
    lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [], gameType: 'classic', currentChallenge: null,
    NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 }, Node: { TEXT_NODE: 3 } });
  vm.runInContext([section('const MIN_LYRIC_WORDS =', 'let currentMode ='), section('function wordRegex(', '// Marginalia warning:'),
    section('function snapshotCorpus()', '// Put Taylor'), section('function baseTitleOf(', '// The song a variant is'),
    section('function installCorpus(', '// These builders run synchronously'), section('function normLineSet(', 'const VERSE_METER ='),
    section('const COUNT_WORDS =', '\n\n'), section('const LYRIC_BANNERS =', 'const FIRST_THOUGHT_SECONDS')].join('\n'), c);
  // Only which words are marked matters here, and not the spans they are wrapped in.
  c.wrapLineWords = (list) => { c.red = Array.from(list, (w) => w.w); };
  c.installCorpus(albums, words);
  return {
    c,
    page(word, lover = false) {
      c.currentWord = word;
      c.currentSongs = c.allSongs.filter((s) => match.wordRegex(word, false).test(s.lyrics));
      c.gameType = lover ? 'challenge' : 'classic';
      c.currentChallenge = lover ? side('lyric-lover') : null;
      c.resetWordCaches();
    },
    sing(text) {
      const found = c.matchLyricLine(text), m = c.markSungLine(found);
      if (!m) return null;
      const nodes = m.line.split('\n').flatMap((data, i) => [...(i ? [{ nodeName: 'BR', nodeType: 1 }] : []), { nodeName: '#text', nodeType: 3, data }]);
      c.document = { createTreeWalker: () => ({ nextNode: () => nodes.shift() || null }) };
      c.red = [];
      if (m.out) c.penInMissedWords({}, m);
      return { ...m, found, says: c.lyricBanner(m), note: c.wholeLineNote(m).replace(/<[^>]+>/g, ''), red: c.red };
    },
  };
}
const song = (title, lyrics) => ({ title, lyrics });
const lines = [
  "Paper lanterns drifting over the quiet harbour (Harbour)",
  "Nobody told me the tide could turn this slowly",
  "(Slowly, slowly)",
  "I counted twenty-two boats and a **** of a lot of gulls",
  "Salt on the window",
  "Every candle we lit went out before the morning bell",
  "Every candle we lit went out until the morning bell",
];
const desk = game([{ album: 'test', songs: [song('Harbour Lights', lines.join('\n')), song('Elsewhere', "She would rather hear nothing of that\nYou're asleep and I would be")] }], ['harbour', 'tide', 'boat', 'window', 'candle', 'asleep']);
const on = (word, lover) => { desk.page(word, lover); return desk; };

/* ---------- The marking ---------- */

test('outside Lyric Lover a line sung right is word-perfect, however it is typed', () => {
  const right = {
    tide: ['Nobody told me the tide could turn this slowly', 'nobody told me the tide could turn this slowly', 'nobody told me the tied could turn this slowyl',
      'nobody told me the tide could turn this slowly i counted', 'nobody told me the tide could turn this slowly i counted twenty two boats and a hell of a lot of',
      'nobody told me the tide could turn this slowly slowly slowly i counted'],
    harbour: ['paper lanterns drifting over the quiet harbour', 'paper lanterns drifting over the quiet harbour harbour nobody told'],
    boat: ['i counted 22 boats and a hell of a lot of gulls', 'i counted twentytwo boats and a damn of a lot of gulls', 'i counted twenty two boats and a **** of alot of gulls'],
    // A short line, and the next all but finished.
    window: ['salt on the window every candle we lit went out before the morning'],
    // Spelled as it is said, or clipped where she does not clip it.
    asleep: ['your asleep and i would be'],
    candle: ['every candle we lit went out til the morning bell'],
  };
  for (const [word, typed] of Object.entries(right)) for (const text of typed) {
    const m = on(word).sing(text);
    assert.equal(m?.says, 'word-perfect', text);
    assert.deepEqual([m.out, m.red.length, m.note], [0, 0, ''], text);
  }
});

test('and one with a word wrong, missing, or put in is told so, with the word in red', () => {
  const wrong = {
    tide: [['nobody told me the tide would turn this slowly', 'one word out', ['could']],
      ['nobody told me so the tide could turn this slowly', 'one word out', []],
      ['nobody told me the tide would turn her slowly', 'two words out', ['could', 'this']],
      ['nobody told me the tide could turn this slowly i saw twenty two boats and a hell of a lot of gulls', 'one word out', ['counted']],
      ['paper lanterns drifting over that quiet harbour nobody told me the tide could turn this slowly', 'one word out', ['the']]],
    candle: [['every candle we lit went out before the morning', 'one word out', ['bell']], ['candle we lit went out before the morning bell', 'one word out', ['every']]],
    // A word out in each line is two, though either line alone is only one from being right.
    harbour: [['lanterns drifting over the quiet harbour nobody told me that tide could turn this slowly', 'two words out', ['paper', 'the']]],
  };
  for (const [word, typed] of Object.entries(wrong)) for (const [text, says, red] of typed) {
    const m = on(word).sing(text);
    assert.equal(m?.found.tier, 'perfect', `the grade has no quarrel with it: ${text}`);
    assert.deepEqual([m.says, m.red], [says, red], text);
  }
});

test('the marking never moves what a line is worth, except on Lyric Lover', () => {
  for (const text of ['nobody told me the tide would turn her slowly', 'the tide could turn this', 'nobody told me the tide could turn this slowly']) {
    const m = on('tide').sing(text);
    for (const key of Object.keys(m.found)) assert.deepEqual(m[key], m.found[key], `${key}: ${text}`);
    assert.equal(m.whole, undefined);
  }
});

test('Lyric Lover forgives one word and not two, and says which it was', () => {
  assert.match(side('lyric-lover').desc, /One word wrong or missing is forgiven, two aren't\./, 'the card says the same');
  const marks = [['nobody told me the tide could turn this slowly', 'word-perfect', true, '', []],
    ['nobody told me the tied could trun this slowly', 'word-perfect', true, '', []],
    ['nobody told me the tide could turn slowly', 'one word out', true, 'close enough, the line counts', ['this']],
    ['nobody told me the tide would turn her slowly', 'two words out', false, "the page is cleared, but the line doesn't count", ['could', 'this']],
    ['the tide could turn', 'part of the line', false, 'the page is cleared, but only a whole line counts', ['nobody', 'told', 'me', 'this', 'slowly']]];
  for (const [text, says, whole, note, red] of marks) {
    const m = on('tide', true).sing(text);
    assert.deepEqual([m?.says, m?.whole, m?.note, m?.red], [says, whole, note, red], text);
    assert.equal(m.tier === 'perfect', whole, `a line that counts is graded as one: ${text}`);
  }
  const short = game([{ album: 'test', songs: [song('Small', 'Quiet harbour\nAnd the rest of it goes on from there')] }], ['harbour']);
  short.page('harbour', true);
  assert.equal(short.sing('quiet harbour')?.note, 'the page is cleared, but that line is too short to count');
});

test("Lyric Lover's gauge never lights the whole line for one the verdict won't count", () => {
  const { c } = on('tide', true);
  assert.equal(c.meterTier('nobody told me the tide could turn this slowly'), 'perfect');
  for (const text of ['nobody told me the tide would turn this slowly', 'nobody told me the tide would turn her slowly', 'the tide could turn', 'nobody told me the tide could turn thsi slowly']) {
    const lit = c.meterTier(text), m = c.markSungLine(c.matchLyricLine(text));
    assert.ok(lit !== 'perfect' && lit !== 'verse' || m.whole, text);
  }
});

/* The slips a phone makes, and the lines that are only like the one that was sung. */
const desk2 = game([{ album: 'test', songs: [
  song('Kettle Weather', ["We were sitting in the garden until 2 AM", "Everything I planted there was gone by the morning", "Home by 4AM and the kettle is on", "The train at 8:05 was never on time",
    "Leave your lantern at the garden gate for me", "You leave a lantern by the garden gate"].join('\n')),
  song('Echoes', ["Carry the paper boat home (Paper boat home)", "Somebody was f***ing singing under the paper moon"].join('\n')),
  song('Low Tide', "Never before and never since\nNever before and ever since the flood came in"),
  song('High Tide', "It was never before and since then nothing grew"),
] }], ['garden', 'gone', 'kettle', 'train', 'boat', 'moon', 'before']);
const at2 = (word, lover, text) => { desk2.page(word, lover); return desk2.sing(text); };

test('a space missed or put in, and a time of day however it is written, cost a line nothing', () => {
  const right = { garden: ['we were sittingin the garden until 2 am', 'we were sitting in the garden until 2am', 'we were sitting in thegarden until two am'],
    gone: ['every thing i planted there was gone by the morning'], kettle: ['home by 4 am and the kettle is on', 'home by four am and the kettle is on'], train: ['the train at 805 was never on time', 'the train at 8 05 was never on time'] };
  for (const [word, typed] of Object.entries(right)) for (const text of typed) for (const lover of [false, true]) {
    const m = at2(word, lover, text);
    assert.deepEqual([m?.out, m?.red, m?.whole ?? true], [0, [], true], text);
  }
  assert.equal(at2('garden', false, 'we were sittingin the garden until 2am').tier, 'perfect', 'nor the grade');
  assert.deepEqual(at2('garden', true, 'we were sittingin a garden until 2am').red, ['the'], 'and what is wrong is still found');
});

test('a line is marked against the nearest one she sings, and that is the one on the card', () => {
  // One word left out, and what is left is nearer by its letters to a line like it, or to another song's.
  const m = at2('before', true, 'never before and since');
  assert.deepEqual([m.whole, m.out, m.line, m.song.title, m.red], [true, 1, 'Never before and never since', 'Low Tide', ['never']]);
  for (const lover of [false, true]) {
    const near = at2('garden', lover, 'you leave a lantern at the garden gate');
    assert.deepEqual([near.out, near.line, near.red], [1, 'You leave a lantern by the garden gate', ['by']]);
  }
  // Only a line that counts takes its place: a piece of a line stays a piece of that line.
  const piece = at2('garden', true, 'in the garden until 2am');
  assert.deepEqual([piece.whole, piece.line], [false, 'We were sitting in the garden until 2 AM']);
});

test("the red pen never marks a word that was written, whether it is said over in the ad-lib or starred out", () => {
  assert.deepEqual(at2('boat', false, 'carry a paper boat home').red, ['the']);
  assert.deepEqual(at2('moon', false, 'somebody is fucking singing under the paper moon').red, ['was']);
  desk2.page('moon', false);
  // The censored card ends in the g that the typed word has had taken off it.
  assert.equal(desk2.c.sameSungWord('fuckin', 'f***g'), true);
  assert.equal(desk2.c.sameSungWord('walkin', 'f***g'), false);
});

test("the gauge says the whole line when Enter would, and keeps saying it as the player sings on", () => {
  const { c } = on('tide'), full = 'nobody told me the tide could turn this slowly';
  assert.equal(c.meterTier(full), 'perfect');
  assert.equal(c.meterTier('nobody told me the tide could turn this'), 'good', 'a word short');
  for (let k = 1; k <= 12; k++) assert.equal(c.meterTier(full + ' i counted twe'.slice(0, k)), 'perfect', `${k} letters on`);
});

test('nothing on the results says word for word of a line that was a word out', () => {
  const env = { sungPages: [], NON_ALBUM_TRACKS: new Set(), UNRELEASED_ALBUM: '', STORY_LATE_SECONDS: 3, STORY_LATE_CLOCK: 10, roundClockTotal: 20, lyricModeNow: () => true };
  const { noteSungPage } = lift(APP, ['noteSungPage'], env);
  for (const over of [{ out: 0 }, { out: 1 }, { out: 0, fuzzy: true }]) noteSungPage({ tier: 'perfect', ...over }, song('Harbour Lights'), null);
  assert.deepEqual(env.sungPages.map((p) => p.exact), [true, false, false]);
  const caption = (outs) => {
    const el = { style: {}, classList: { remove() {} }, querySelector: () => null };
    const slip = { $: () => el, dailyResultIsSealed: () => false, vaBestIndex: () => 0, vaBeadTint: () => null, escapeHtml: util.escapeHtml, censor: String, lyricLineHTML: String, highlightWord: String,
      verseKeepsake: outs.map((out) => ({ line: 'x', word: 'x', tier: 'perfect', out })) };
    lift(APP, ['renderVerseAnthology'], slip).renderVerseAnthology();
    return el.innerHTML.match(/va-caption">([^<]+)/)[1];
  };
  assert.equal(caption([0, 0]), '2 lines you knew by heart');
  assert.equal(caption([0, 1]), '2 lines you sang');
  assert.equal(caption([1]), '1 line you sang');
});

/* Her own lines, in the ways people write them. */
test('every sort of real line sung right is word-perfect, and is not once a word is wrong', () => {
  const words = read('../data/words.json'), real = game(read('../data/songs.json'), words);
  let sung = 0, spoiled = 0;
  for (let i = 0; i < words.length; i += 9) {
    const word = words[i], own = match.wordRegex(word, false);
    real.page(word);
    const from = real.c.currentSongs[i % real.c.currentSongs.length], rows = from.lyrics.split('\n').filter(Boolean);
    const at = rows.findIndex((l) => own.test(util.stripLyricBrackets(l)));
    if (at < 0) continue;
    const lead = util.stripLyricBrackets(rows[at]).trim().split(/\s+/), next = (rows[at + 1] || '').split(/\s+/);
    for (const typed of [rows[at], lead.join(' '), lead.join(' ').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ''), [...lead, ...next.slice(0, 2)].join(' '), [...lead, ...next].join(' ')]) {
      const m = real.sing(typed);
      if (m?.tier !== 'perfect') continue;
      sung++;
      assert.deepEqual([m.out, m.red], [0, []], `${word}: ${from.title}`);
    }
    // One word of it swapped for one no line of hers has, away from the page's own word.
    const swap = lead.findIndex((t, k) => k > 0 && !own.test(t));
    if (swap < 0) continue;
    const m = real.sing(lead.map((t, k) => (k === swap ? 'marmalade' : t)).join(' '));
    if (m?.tier !== 'perfect') continue;
    spoiled++;
    assert.ok(m.out > 0 && /out$/.test(m.says), `${word}: ${from.title}`);
  }
  assert.ok(sung > 250 && spoiled > 25, `${sung} sung right, ${spoiled} with a word wrong`);
});

test('the wording she has since changed is right as well', () => {
  const albums = read('../data/songs.json'), changed = albums.flatMap((a) => a.songs).find((s) => s.formerly);
  const real = game(albums, read('../data/words.json'));
  const old = changed.formerly[0].was.join(' ').split(/\s+/), word = old.find((w) => /^[a-z]{5,}$/.test(w));
  real.page(word);
  real.c.currentSongs = real.c.allSongs.filter((s) => s.title === changed.title);
  assert.deepEqual([real.sing(old.join(' '))?.says], ['word-perfect']);
});

/* ---------- Long Story Long ---------- */

test('Long Story Long asks for the same thing on its briefing, over the word, and on its results', () => {
  for (const dark of [false, true]) {
    const card = side('lyric-ink', dark), share = Math.ceil(card.ink / TOTAL_ROUNDS);
    assert.equal(card.win, `Write ${card.ink} characters in ${TOTAL_ROUNDS} pages. That's about ${share} a page.`);
    const env = { currentChallenge: card, sessionRounds: () => TOTAL_ROUNDS, roundResults: [] };
    const { inkPaceText } = lift(APP, ['inkPaceText'], env);
    assert.equal(inkPaceText(card.ink), `needs ${share} a page`, 'page one asks for the share on the briefing');
    env.roundResults = Array(TOTAL_ROUNDS - 1).fill('correct');
    assert.equal(inkPaceText(68), 'needs 68 this page');
    env.roundResults.push('wrong');
    assert.equal(inkPaceText(68), '68 short');

    const results = (gameInk) => vm.runInNewContext(`${section('const inkLine =', '// Impostor: the one bad call')}; inkLine`,
      { c: card, gameInk, won: gameInk >= card.ink, challengeTotal: TOTAL_ROUNDS, inkTarget: () => card.ink }).replace(/<[^>]+>/g, '');
    assert.equal(results(card.ink), `${Math.floor(card.ink / TOTAL_ROUNDS)} a page`);
    const [, got, needed] = results(card.ink - 1).match(/^(\d+) a page · needed (\d+)$/).map(Number);
    assert.ok(got < needed, 'a run one character short never reads as a better average than the one it needed');
  }
});

/* ---------- Switch-Up ---------- */

test('Switch-Up opens on a title, asks for six more of each, and never four of a kind together', () => {
  const c = vm.createContext({ TOTAL_ROUNDS, shuffle: util.shuffle });
  vm.runInContext(section('const SWITCH_ROW =', '// Lenient (default)'), c);
  const hands = new Set();
  for (let run = 0; run < 400; run++) {
    const hand = Array.from({ length: TOTAL_ROUNDS }, (_, i) => c.switchPageWantsLine(i + 1));
    assert.equal(hand[0], false);
    assert.equal(hand.filter(Boolean).length, 6);
    assert.doesNotMatch(hand.map(Number).join(''), /0000|1111/);
    hands.add(hand.join());
  }
  assert.ok(hands.size > 200, 'and a new hand every run');
});

test("the dark side switches five pages, never the first, and always both ways", () => {
  const dark = side('switch-up', true);
  const c = vm.createContext({ TOTAL_ROUNDS, shuffle: util.shuffle, currentChallenge: dark, Set, Math });
  vm.runInContext(section('const SWITCH_ROW =', '// Lenient (default)'), c);
  const splits = new Set();
  for (let run = 0; run < 400; run++) {
    const pages = Array.from({ length: TOTAL_ROUNDS }, (_, i) => ({ line: c.switchPageWantsLine(i + 1), flips: c.switchPageFlips(i + 1) }));
    assert.equal(pages[0].flips, false);
    const flips = pages.filter((p) => p.flips);
    assert.equal(flips.length, 5);
    splits.add(flips.filter((p) => p.line).length);
  }
  assert.deepEqual([...splits].sort(), [2, 3]);
  c.currentChallenge = side('switch-up');
  assert.equal(Array.from({ length: TOTAL_ROUNDS }, (_, i) => c.switchPageFlips(i + 1)).some(Boolean), false, 'and the ordinary side none');
  assert.ok(dark.flipFrom < dark.flipTo && dark.flipTo <= dark.seconds / 2, 'with more than half the clock left to answer in');
  assert.deepEqual([dark.target, dark.seconds], [9, 12], 'on the same goal and clock');
});

test('a page switches once, wipes the line, and lets go of an Enter already on its way', () => {
  let now = 10000;
  const said = [];
  const c = vm.createContext({ TOTAL_ROUNDS, shuffle: util.shuffle, currentChallenge: side('switch-up', true), performance: { now: () => now },
    switchRuleActive: () => true, roundLocked: false, switchFlipped: false, switchFlippedAt: -Infinity, switchFlipAt: 4, roundLyricOnly: false,
    enterHeldFor: 'love', ddSteered: true, suggestionIndex: 2, softRejectFlash: (html) => said.push(html),
    renderPromptChrome() {}, renderRuleTerms() {}, applyInputHints() {}, resizeSongInput() {} });
  vm.runInContext(section('const SWITCH_ROW =', '// Lenient (default)'), c);
  assert.equal(c.switchSettleLeft() > 0, false);
  c.flipSwitchPage();
  assert.deepEqual([c.roundLyricOnly, c.switchFlipAt, c.enterHeldFor, c.suggestionIndex], [true, 0, '', -1]);
  assert.match(said[0], /sing a line/);
  assert.equal(c.switchSettleLeft() > 0, true);
  now += 800;
  assert.equal(c.switchSettleLeft() > 0, false);
  c.flipSwitchPage();
  assert.equal(c.roundLyricOnly, true, 'never back again');
});

test('a page that wants a title says so to somebody writing a line, and never to somebody writing a title', () => {
  const real = game(read('../data/songs.json'), read('../data/words.json')), { c } = real;
  const lost = (text) => { const np = c.normalizeSungPhrase(text); return np.split(' ').length >= 4 && !c.nearTitle(np); };
  real.page('crowd');
  for (const { title } of c.allSongs) {
    const whole = util.normalizeTitle(title);
    for (let k = 1; k <= whole.length; k++) assert.equal(lost(whole.slice(0, k)), false, whole.slice(0, k));
  }
  for (const t of ["all too well taylor's version", 'we are never getting back together']) assert.equal(lost(t), false, t);
  assert.equal(lost('i put the kettle on and nobody came'), true, 'said of any sentence, so it confirms no line');
});

test('the help under the line says what the page is won on', () => {
  const help = (id, { lyric = false, phone = false } = {}) => {
    const input = {}, env = { gameType: 'challenge', currentChallenge: side(id), currentMode: {}, roundLyricOnly: lyric, hintTier: 0, settings: {},
      commonRuleActive: () => false, phoneViewport: () => phone, dropdownLate: () => false, effectiveDropdown: () => true, insuranceRuleActive: () => false, keycap: String };
    lift(APP, ['typeHintSegments', 'lyricModeNow', 'titleOnlyNow', 'switchRuleActive', 'verseRuleActive', 'inkRuleActive', 'asksForTitleWord'], env);
    const [first] = env.typeHintSegments(input);
    return [input.placeholder, first.full];
  };
  assert.deepEqual(help('lyric-lover'), ['sing me the line…', 'Sing the line the word is in. Only a whole line counts.']);
  assert.deepEqual(help('switch-up', { lyric: true }), ['sing me the line…', 'Sing the line the word is in. Four words of it will do.']);
  assert.equal(help('switch-up')[0], 'type the title…');
  assert.match(help('lyric-ink')[1], /A title only banks its own length\.$/);
  assert.match(help('lyric-ink', { phone: true })[1], /tap the mic on your keyboard and say it\.$/);
});
