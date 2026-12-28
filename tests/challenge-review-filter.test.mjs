// The cards that narrow what counts: Wildcard, Title...?, Short n' Sweet, and Wrapped Like A Chain. What
// they may deal, what their list shows, and what they say when an answer is turned away. Two of these
// hold past the challenges: Album Focus strikes songs the same way, and every typed page answers Enter.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift, liftSource } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const plain = (html) => String(html).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// The real catalogue behind the real matcher, with whichever of app.js's functions a test asks for.
const world = (() => {
  const c = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, effectiveStrict: () => false, effectiveNoTitle: () => false,
    bothRuleActive: () => false, multiRuleActive: () => false, impostorRuleActive: () => false, isWildcardRound: () => false, promptWordLegible: () => true, effectiveDropdown: () => true,
    allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null,
    albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(), lyricApostrophes: new Map(), promptRxCache: new Map(),
    gameType: 'challenge', currentChallenge: null, focusAlbum: null, currentWord: '', currentSongs: [], chainLetter: '', warpWords: null,
    perkNoTitleOff: false, giveawaysHidden: true, scheduleVanish() {}, renderWordFx() {}, firstCard: () => 0, justTheWord: () => false, renderDropdown() {} });
  vm.runInContext(section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('function indexPlayableWords(', '/* ---------- Difficulty') +
    section('const TYPO_MIN_TITLE', '/* A page that takes several goes') +
    ['albumInWords', 'titleWordCount', 'maxTitleWordsNow', 'isAlbumAnswer', 'songCount', 'firstAlphaLetter', 'lastChainLetter', 'releasedSongs',
      'shortTitleRuleActive', 'roundAcceptsSong', 'titleHoldsWord', 'isOffLimitsPick', 'isGiveawayPick', 'begunPastWord', 'barredTag', 'devilSongRestriction',
      'devilAllowsSong', 'buildWildcardConstraints', 'usableWildcards', 'leavesASong', 'fuseWildcard', 'wildcardPairs', 'warpLevelNow', 'otherWordFits', 'backwards', 'canJumble', 'scrambleWord',
      'dropLetters', 'takesWarp', 'warpLabel', 'pickChainWord', 'updateDropdown'].map((name) => '\n' + liftSource(APP, name)).join(''), c);
  c.installCorpus(read('../data/songs.json'), read('../data/words.json'), { aliases: true });
  c.page = (word) => { c.currentWord = word; c.currentSongs = c.validSongs(word, false, c.effectiveNoTitle()); };
  return c;
})();
const on = (extra) => {
  Object.assign(world, { gameType: 'challenge', currentChallenge: null, focusAlbum: null, chainLetter: '', effectiveNoTitle: () => false,
    devilShortOnly: false, devilBannedAlbums: [], devilBannedInitials: [], ...extra });
};

/* ---------- Wildcard ---------- */

test('a Wildcard rule always leaves a song standing and always rules one out', () => {
  on({ currentChallenge: { rule: 'wildcard' } });
  for (const word of world.wordBuckets.normal) {
    world.page(word);
    const usable = world.usableWildcards(world.buildWildcardConstraints());
    assert.ok(usable.length, word);
    for (const rule of usable) {
      if (!rule.accepts) continue;
      const kept = world.currentSongs.filter(rule.accepts).length;
      assert.ok(kept > 0 && kept < world.currentSongs.length, `${word}: "${rule.label}" keeps ${kept} of ${world.currentSongs.length}`);
    }
    // Nor is the only way in ever a collaboration or a film song, while the word has a song on an album.
    const known = world.currentSongs.filter(world.isAlbumAnswer);
    if (known.length) for (const rule of [...usable, ...world.wildcardPairs(usable)])
      assert.ok(!rule.accepts || known.some(rule.accepts), `${word}: only an off-album song fits ${rule.id}`);
    for (const pair of world.wildcardPairs(usable)) {
      const [a, b] = pair.parts;
      assert.ok(!(a.display && b.display), `${word}: ${pair.id} hides the word twice`);
      if (pair.accepts) assert.ok(world.currentSongs.some(pair.accepts), `${word}: nothing fits ${pair.id}`);
      if (!a.accepts || !b.accepts) continue;
      const both = world.currentSongs.filter(pair.accepts).length;
      for (const half of [a, b])
        assert.ok(both < world.currentSongs.filter(half.accepts).length, `${word}: "${half.label}" already does all of ${pair.id}`);
    }
  }
});

test('the rule about the word says what has been done to it', () => {
  const el = { innerHTML: '' }, wrap = { dataset: {} };
  world.$ = () => el;
  vm.runInContext(liftSource(APP, 'renderWordFx'), world);
  const draw = world.renderWordFx;
  world.renderWordFx = () => {};
  const seen = {};
  world.currentChallenge = { rule: 'wildcard' };
  for (const word of world.playableWords.filter((w) => world.takesWarp(w, 1))) {
    draw(wrap, word, 1);
    const shown = util.escapeHtml(plain(el.innerHTML)), back = [...word].reverse().join('');
    const label = world.warpLabel(word);
    seen[label] = (seen[label] || 0) + 1;
    if (label === 'the word is backwards') assert.equal(shown, util.escapeHtml(back));
    else {
      assert.equal(label, 'the word is jumbled');
      assert.notEqual(shown, util.escapeHtml(word));
      assert.equal(shown.length, util.escapeHtml(word).length, word);
    }
  }
  assert.ok(seen['the word is backwards'] > 100 && seen['the word is jumbled'] > 400, JSON.stringify(seen));
});

/* ---------- Wrapped Like A Chain ---------- */

test('the page after a miss has two songs on the letter while there is one to deal', () => {
  Object.assign(world, { effectivePool: () => 'easy', wordSpent: () => false, usedWords: [] });
  // Counted off the twelve albums: a page is never left to a collaboration or a film song while another word would do.
  const held = (word, letter) => world.songCount(world.validSongs(word, false, false).filter((s) => world.isAlbumAnswer(s) && world.firstAlphaLetter(s.title) === letter));
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const most = Math.max(...world.wordBuckets.easy.map((w) => held(w, letter)));
    for (const results of [[], [true], [true, false]]) {
      on({ chainLetter: letter, roundResults: results, currentChallenge: { rule: 'chain' } });
      for (let i = 0; i < 6; i++) {
        const word = world.pickChainWord();
        if (!most) {
          const any = world.wordBuckets.easy.some((w) => world.validSongs(w, false, false).some((s) => world.firstAlphaLetter(s.title) === letter));
          assert.equal(!!word, any, letter);
          break;
        }
        const n = held(word, letter);
        assert.ok(n >= 1, `${letter}: ${word} can't carry the chain on`);
        if (results.at(-1) === false) assert.ok(n >= Math.min(2, most), `${letter} after a miss: only ${n} for ${word}`);
      }
    }
  }
});

test('the list never leaves out the only right answers', () => {
  on({ currentChallenge: { rule: 'chain' }, chainLetter: 'E' });
  world.page('game');
  world.currentSongs = world.currentSongs.filter((s) => world.firstAlphaLetter(s.title) === 'E');
  assert.deepEqual(world.currentSongs.map((s) => s.title), ['End Game'], 'the fixture holds');
  assert.deepEqual([...world.allMatches('end')].map((s) => s.title), ['End Game']);
  // With another way to answer, the title that gives the page away is still left out.
  world.currentSongs = [...world.currentSongs, world.allSongs.find((s) => s.title === 'Enchanted')];
  assert.ok(![...world.allMatches('end')].some((s) => s.title === 'End Game'));
  // The same on one record, where only one song may hold the word.
  on({ gameType: 'album', focusAlbum: 'folklore' });
  world.page('tears');
  world.currentSongs = world.currentSongs.filter((s) => s.album === 'folklore');
  assert.deepEqual(world.currentSongs.map((s) => s.title), ['my tears ricochet'], 'the fixture holds');
  assert.equal(world.allMatches('my tears')[0].title, 'my tears ricochet');
});

test('the chain says it is finished on the last verdict, and drops the target once it is passed', () => {
  const el = { innerHTML: '' };
  const env = { gameType: 'challenge', currentChallenge: { rule: 'chain', target: 6 }, ensureChallBanner: () => el,
    escapeHtml: util.escapeHtml, chainLetter: 'R', score: 6, runOver: () => false };
  const { renderChainBanner } = lift(APP, 'renderChainBanner', env);
  const said = () => { renderChainBanner(); return plain(el.innerHTML); };
  assert.match(said(), /^chain6\/6next title starts with/);
  env.score = 9;
  assert.match(said(), /^chain9next title starts with/);
  env.runOver = () => true;
  assert.equal(said(), "chain9that's the whole chain");
});

test('the results write the chain out, with a hook wherever one title led to the next', () => {
  const env = { escapeHtml: util.escapeHtml, censor: (t) => t, chainHook: () => '<svg></svg>' };
  const { strungChainHTML } = lift(APP, ['strungChainHTML', 'firstAlphaLetter', 'lastChainLetter'], env);
  const html = strungChainHTML(['Fearless', "...Ready For It?", 'The 1', '22', 'Mine', 'End Game']);
  assert.equal((html.match(/<svg>/g) || []).length, 2, 'T to T, and E to E');
  assert.equal((html.match(/strung-gap/g) || []).length, 3, 'S to R is no link, and 22 has no letter to pass on');
  assert.match(html, /I<b>t<\/b>\?/);
  assert.match(html, /<b>T<\/b>he/);
  assert.equal(strungChainHTML(['Fearless']), '', 'one song is not a chain');
});

/* ---------- Songs the page turns away stay on the list, struck ---------- */

test('a song the page turns away is listed last, with the reason, and never counted', () => {
  const list = (typed) => [...world.allMatches(typed)].map((s) => [s.title, world.barredTag(s)]);
  on({ currentChallenge: { rule: 'shorttitle' } });
  world.page('summer');
  let rows = list('you');
  assert.ok(rows.some(([t, why]) => t === 'You Belong With Me' && why === 'too long'));
  const firstStruck = rows.findIndex(([, why]) => why);
  assert.ok(firstStruck > 0 && rows.slice(firstStruck).every(([, why]) => why), 'every usable song comes first');
  world.$ = () => ({ value: 'you' });
  world.updateDropdown();
  assert.equal(world.dropdownTotal, firstStruck, 'and the count on the card is of those');

  on({ currentChallenge: { rule: 'devil' }, devilBannedAlbums: ['folklore'], devilBannedInitials: ['T', 'S'] });
  world.page('pull');
  assert.deepEqual(list('augu'), [['august', 'off-limits']]);
  assert.deepEqual(list('shake it'), [['Shake It Off', 'no T or S']]);

  // Album Focus: another record's song read as a spelling mistake, with no row at all.
  on({ gameType: 'album', focusAlbum: 'Lover' });
  world.page('pull');
  assert.deepEqual(list('augu'), [['august', 'another album']]);
  rows = list('the');
  assert.equal(rows[0][1], '');
  assert.ok(rows.findIndex(([, why]) => why) >= rows.filter(([, why]) => !why).length);

  on({ gameType: 'classic' });
  world.page('pull');
  assert.ok(list('the').every(([, why]) => why === ''), 'an ordinary page has nothing against any song');
  // Normal and its like bar the titles that hold the word, and list them the same way.
  on({ gameType: 'classic', effectiveNoTitle: () => true });
  world.page('back');
  rows = list('we');
  assert.deepEqual(rows[0], ['We Were Happy', '']);
  assert.deepEqual(rows.filter(([, why]) => why), [['We Are Never Ever Getting Back Together', 'in the title']]);
  assert.equal(rows.at(-1)[1], 'in the title');
});

/* ---------- Enter always answers ---------- */

function typed(line, { mode = {}, rule = null, hintTier = 0, word = 'trouble', lyric = false } = {}) {
  const input = { value: line, classList: { contains: () => false, add() {}, remove() {}, toggle() {} }, style: {} };
  const out = [];
  const env = { settingsPauseActive: false, roundLocked: false, roundClockPending: false, round: 1, hintTier, enterHeldFor: '',
    gameType: rule ? 'challenge' : 'classic', currentChallenge: rule ? { maxTitleWords: 1, ...rule } : null, currentMode: { dropdown: true, ...mode },
    roundLyricOnly: lyric, currentWord: word, currentSongs: [], currentLyricSongs: [], roundBonusSongs: [], allSongs: [], focusAlbum: null,
    normalizeTitle: util.normalizeTitle, $: () => input, rejectFlashTimer: null, performance,
    newSongRuleActive: () => false, impostorRuleActive: () => false, tapKnowledgeActive: () => false, commonRuleActive: () => false,
    rankMatches: () => [], resolveTypedTitle: () => null, pageTwin: (s) => s, matchLyricLine: () => null, markSungLine: (m) => m, offLimitsLyricSong: () => null,
    acronymSongs: () => [], guestsNamed: () => [], typedTitleSong: () => null, titleIndex: new Map(), nearlyATitle: () => false, shortOfALine: () => false, bothWords: [],
    bothRuleActive: () => false, promptWordLegible: () => true, nudgeLyricNeedsWord() {}, sungPhraseLongEnough: () => false, noteWrongSubmission() {},
    softRejectFlash: (html, keep) => out.push([plain(html), keep]) };
  lift(APP, ['submitAnswer', 'rejectNoMatch', 'justTheWord', 'lyricRequiredWords', 'lyricModeNow', 'effectiveDropdown', 'titleOnlyNow', 'switchRuleActive', 'asksForTitleWord',
    'shortTitleRuleActive'], env);
  env.submitAnswer(null, false);
  return out;
}

test('Enter on a line the page does not know says so, and leaves the line to be finished', () => {
  const said = (...args) => { const out = typed(...args); assert.equal(out.length, 1); assert.equal(out[0][1], true, 'the line is kept'); return out[0][0]; };
  const list = 'no match yet. write the whole title, or the line';
  const none = 'no match yet. try the title, its initials, or the line';
  assert.equal(said('champagne pr'), list, 'a page with a list: Normal, Easy, Album Focus');
  assert.equal(said('champagne pr', { mode: { dropdown: 'late' } }), list, 'Hard');
  assert.equal(said('champagne pr', { mode: { dropdown: false } }), none, 'Ultra');
  assert.equal(said('champagne pr', { mode: { titleOnly: true } }), 'no match yet. write the whole title', 'a title-only Custom mode');
  assert.equal(said('champagne pr', { mode: { dropdown: false, titleOnly: true } }), 'no match yet. try the title, or its initials');
  assert.equal(said('champagne pr', { hintTier: 3 }), 'no match yet. write the whole title', 'the last hint takes the line away');
  assert.equal(said('champagne pr', { mode: { lyricOnly: true } }), 'no match yet. check the words, or sing more', 'Lyricist');
  assert.equal(said('champagne pr', { rule: { rule: 'switchup' }, lyric: true }), 'no match yet. check the words, or sing more');
  assert.equal(said('champagne pr', { rule: { rule: 'titleHas' }, mode: { dropdown: false } }), 'no match yet. try the title, or its initials');
  assert.equal(said('trouble', { rule: { rule: 'titleHas' }, mode: { dropdown: false } }), "that's just the word. try the title, or its initials");
  assert.equal(said('champagne pr', { rule: { rule: 'shorttitle' }, mode: { dropdown: false } }), list, 'one-word titles have no initials');
  assert.equal(said('trouble'), "that's just the word. name a song that sings it", 'whichever word it is, so it is no clue');
  // Whatever else was typed, the same note: it can never be a clue.
  for (const line of ['zebra', 'i knew you were tro', 'troubled', 'a'])
    assert.equal(said(line), list, line);
  assert.deepEqual(typed('   '), [], 'an empty line is a slip of the hand');
});

test('the box asks each card only for what it takes', () => {
  const page = (rule, extra = {}) => {
    const input = {};
    const env = { gameType: 'challenge', currentChallenge: rule, currentMode: { dropdown: false }, hintTier: 0, settings: {}, keycap: (k) => k, enterCap: () => 'Enter',
      dropdownLate: () => false, commonRuleActive: () => false, bothRuleActive: () => false, newSongRuleActive: () => false, ...extra };
    lift(APP, ['typeHintSegments', 'verseRuleActive', 'inkRuleActive', 'lyricModeNow', 'effectiveDropdown', 'titleOnlyNow', 'switchRuleActive',
      'asksForTitleWord', 'shortTitleRuleActive'], env);
    const segs = env.typeHintSegments(input);
    return { box: input.placeholder, ids: segs.map((s) => s.id), full: segs.map((s) => plain(s.full)).join(' ') };
  };
  const title = page({ rule: 'titleHas' });
  assert.equal(title.box, 'the title, or its initials');
  assert.ok(!title.ids.includes('verse-bonus'), 'nine lines in ten would be turned away');
  const short = page({ rule: 'shorttitle', maxTitleWords: 1 });
  assert.equal(short.box, 'a one-word title… or the line');
  assert.match(short.full, /Type the one-word title, then Enter\./);
  assert.doesNotMatch(short.full + short.box, /initials/);
  const both = page({ rule: 'bothwords' }, { bothRuleActive: () => true, bothWords: ['storm', 'diamond'] });
  assert.match(both.full, /a line with any of the words/);
});
