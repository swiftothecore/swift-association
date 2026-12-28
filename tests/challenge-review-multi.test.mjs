// The cards with several answers or several words to a page (Both Of Us, Name Three, Double Trouble)
// and the cards about time (Home Invasion, It's A Clock!, Revolving Door, Shrinking Timer,
// Thirty-One): the rules, the numbers and the words on the page that could quietly come undone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import { CHALLENGES, CHALLENGE_BY_ID, CHALLENGE_SHELF } from '../js/config.js';
import { highlightWord, wordRegex } from '../js/match.js';
import { escapeHtml, normalizeTitle } from '../js/util.js';

const APP = '../../js/app.js';
const text = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<\/(p|div)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const face = (id, dark) => (dark ? { ...CHALLENGE_BY_ID[id], ...CHALLENGE_BY_ID[id].hard, dark: true } : CHALLENGE_BY_ID[id]);
const words = { 0: 'no', 1: 'one', 2: 'two', 3: 'three', 4: 'four' };
const countWord = (n) => words[n] || String(n);
const rx = (w, strict = false) => wordRegex(w, strict);

/* ---------- the numbers ---------- */

test('Shrinking Timer is down to its last clock by page nine and holds it, on both sides', () => {
  const env = { ACCEL_FROM: 16, ACCEL_TO: 5, ACCEL_PAGES: 9 };
  const { accelSeconds } = lift(APP, 'accelSeconds', env);
  const run = (c) => { env.currentChallenge = c; return Array.from({ length: 13 }, (_, i) => accelSeconds(i + 1)); };
  assert.deepEqual(run(face('shrinking-timer')), [16, 15, 13, 12, 11, 9, 8, 6, 5, 5, 5, 5, 5]);
  assert.deepEqual(run(face('shrinking-timer', true)), [12, 11, 10, 9, 8, 7, 6, 5, 4, 4, 4, 4, 4]);
  // Nine pages win it, so a run that wins has to answer at least one on the shortest clock.
  assert.equal(face('shrinking-timer').target, env.ACCEL_PAGES);
});

test("Home Invasion's thefts empty its clock exactly, and the last page is one a player can answer", () => {
  const { seconds, penalty, desc } = face('home-invasion');
  assert.equal(seconds % penalty, 0);
  assert.equal(seconds / penalty, 4);
  assert.match(desc, /the fourth one ends the run/);
  assert.ok(seconds - 3 * penalty >= 3);
});

test('the shelf reads a tape at a time, with Insurance easy and Press Your Luck tricky', () => {
  const tapes = CHALLENGE_SHELF.map((id) => CHALLENGE_BY_ID[id].tapes);
  assert.deepEqual(tapes, tapes.slice().sort((a, b) => a - b));
  assert.equal(CHALLENGE_SHELF.length, CHALLENGES.length);
  const last = (n) => CHALLENGE_SHELF[tapes.lastIndexOf(n)];
  assert.equal(last(1), 'insurance');
  assert.equal(last(2), 'press-your-luck');
});

/* ---------- what a page deals ---------- */

test('Thirty-One opens on three common words, and nothing else opens differently for it', () => {
  const env = {
    OPENER_MODES: new Set(['relaxed', 'easy', 'medium']), OPENER_KINDS: new Set(['classic', 'infinite', 'daily', 'guest']),
    SURVIVE_OPENERS: 3, TAP_SKIP_WORDS: new Set(['away']), wordBuckets: { opener: ['love', 'night'] }, surviveRuleActive: () => true,
  };
  const { openerWords } = lift(APP, 'openerWords', env);
  const pages = (kind) => [0, 1, 2, 3].map((n) => !!openerWords('medium', kind, Array(n).fill('x')));
  assert.deepEqual(pages('challenge'), [true, true, true, false]);
  // The Daily's thirteen are worked out from the date alone, whatever run is on the page.
  assert.deepEqual(pages('daily'), [true, false, false, false]);
  env.surviveRuleActive = () => false;
  assert.deepEqual(pages('challenge'), [false, false, false, false]);
  assert.deepEqual(pages('classic'), [true, false, false, false]);
});

test('Both Of Us keeps its floor of songs, and its dark side never deals a word half the catalogue sings', () => {
  // Every song sings "now"; the other words are shared out so that each pair has a known room.
  const songs = Array.from({ length: 80 }, (_, i) => ({
    title: `S${i}`, _family: i,
    lyrics: ['now', 'gate', i < 3 && 'storm', i < 6 && 'paper', i < 2 && 'violet'].filter(Boolean).join(' '),
  }));
  const holding = (w) => songs.filter((s) => rx(w).test(s.lyrics));
  const env = {
    currentWord: 'gate', bothWords: ['gate'], usedWords: [], playableWords: ['now', 'storm', 'paper', 'violet'],
    BOTH_PARTNER_TRIES: 400, BOTH_MIN_SONGS: 1, gameType: 'challenge',
    shuffle: (l) => l.slice(), wordSpent: () => false, effectiveStrict: () => false, effectiveNoTitle: () => false,
    wordRegex: rx, isAlbumAnswer: () => true, songCount: (l) => l.length, validSongs: holding,
  };
  const { pickBothPartner } = lift(APP, ['pickBothPartner', 'bothWordTooCommon', 'bothMinSongsNow', 'bothWordsClash'], env);
  const partners = (c) => {
    env.currentChallenge = c;
    const got = [], all = env.playableWords.slice();
    for (;;) { const p = pickBothPartner(songs, ['gate']); if (!p) break; got.push(p.word); env.playableWords = env.playableWords.filter((w) => w !== p.word); }
    env.playableWords = all;
    return got;
  };
  assert.equal(face('both-of-us').bothMinSongs, 4);
  assert.deepEqual(partners(face('both-of-us')), ['now', 'paper']);
  assert.deepEqual(partners(face('both-of-us', true)), ['storm', 'paper', 'violet']);
});

/* ---------- several goes at one page ---------- */

const bothEnv = (extra) => ({
  bothRuleActive: () => true, multiRuleActive: () => false, bothWords: ['wall', 'blue'], currentWord: 'wall',
  effectiveStrict: () => false, wordRegex: rx, roundNamed: [], currentSongs: [], round: 1, roundRejects: [], ...extra,
});

test('a song already sent on the page is struck with its reason, and only a song that was sent', () => {
  const env = bothEnv();
  const { triedTag } = lift(APP, ['triedTag', 'alreadyNamed'], env);
  const half = { title: 'Half', lyrics: 'a blue dress' }, none = { title: 'None', lyrics: 'a red dress' };
  assert.equal(triedTag(half), '');
  env.roundRejects = [[{ title: 'Half' }, { title: 'None' }]];
  assert.equal(triedTag(half), 'no “wall”');
  assert.equal(triedTag(none), 'no “wall” or “blue”');
  env.round = 2;                         // the next page starts clean
  assert.equal(triedTag(half), '');
  // Name Three and Double Trouble: a named song is spent in any of its pressings.
  Object.assign(env, { round: 1, bothRuleActive: () => false, multiRuleActive: () => true, roundNamed: ['Long'],
    currentSongs: [{ title: 'Long', _family: 7 }, { title: 'Long (Remix)', _family: 7 }] });
  assert.equal(triedTag({ title: 'Long (Remix)', _family: 7, lyrics: 'wall' }), 'already named');
  assert.equal(triedTag(half), 'never sings it');
  // Everywhere else a page takes one answer, so nothing is ever struck.
  env.multiRuleActive = () => false;
  assert.equal(triedTag(half), '');
});

test('the highlight passes over a spent song only for a title that fits what was typed as well', () => {
  const env = { triedTag: (s) => (s.spent ? 'spent' : ''), typedTitleKey: (q) => q, isSlipList: () => false, songMatchScore: (s) => ({ rank: s.rank }) };
  const { firstCard } = lift(APP, 'firstCard', env);
  assert.equal(firstCard([{ rank: 2 }, { rank: 2 }], 'love'), 0);
  assert.equal(firstCard([{ rank: 2, spent: true }, { rank: 2, spent: true }, { rank: 2 }], 'love'), 2);
  // A whole title typed again is sent and turned back, never swapped for a worse match.
  assert.equal(firstCard([{ rank: 0, spent: true }, { rank: 2 }], 'love story'), 0);
});

/* ---------- the verdicts ---------- */

test('Both Of Us prints a line that sings both words once, with both marked in it', () => {
  const env = bothEnv({ lyricCardLine: (song, w) => song.lyrics.split('\n').find((l) => rx(w).test(l)) });
  const { bothProofLines, bothOneLine } = lift(APP, ['bothOneLine', 'bothProofLines'], env);
  const apart = { lyrics: 'a wall of sound\nthe blue sky' };
  const once = { lyrics: 'a wall of sound\nthe blue sky\nblue on the wall' };
  assert.equal(bothOneLine(apart), '');
  assert.deepEqual(bothProofLines(apart), [{ line: 'a wall of sound', words: ['wall'] }, { line: 'the blue sky', words: ['blue'] }]);
  assert.deepEqual(bothProofLines(once), [{ line: 'blue on the wall', words: ['wall', 'blue'] }]);
  assert.equal(highlightWord('blue on the wall', ['wall', 'blue'], false).match(/<mark/g).length, 2);
  // Two of three words in one line is still one line for the pair.
  env.bothWords = ['wall', 'blue', 'dress'];
  assert.deepEqual(bothProofLines({ lyrics: 'blue on the wall\na red dress' }).map((x) => x.words), [['wall', 'blue'], ['dress']]);
});

test('the rest of a Both Of Us page is named up to seven, and counted after six', () => {
  const env = { BOTH_ALSO: 6, isAlbumAnswer: () => true, albumColor: () => '#123456', escapeHtml, censor: String, countWord };
  const { bothAlsoLine } = lift(APP, 'bothAlsoLine', env);
  const say = (n) => { const songs = Array.from({ length: n }, (_, i) => ({ title: `S${i}` })); env.releasedSongs = () => songs; return text(bothAlsoLine(songs, 'also')); };
  assert.equal(say(0), '');
  assert.equal(say(1), 'also S0');
  assert.equal(say(2), 'also S0 and S1');
  assert.equal(say(7), 'also S0, S1, S2, S3, S4, S5, and S6');
  assert.equal(say(9), 'also S0, S1, S2, S3, S4, S5, and three more');
});

test('a wrong song says why the page went, and only the clock blames the count', () => {
  const fb = { innerHTML: '' };
  const env = {
    $: (id) => (id === 'feedback' ? fb : { value: '', addEventListener() {} }),
    currentWord: 'wall', currentSongs: [], currentMode: { examples: 0 }, settings: { showExamples: false },
    currentChallenge: { rule: 'multi', need: 2 }, roundNamed: ['Named'], hintTier: 0, huntPassed: false, spiteSeconds: 6,
    multiRuleActive: () => true, bothRuleActive: () => false, tapGridActive: () => false, commonRuleActive: () => false,
    comboRuleActive: () => false, spiteRuleActive: () => false, titleProofActive: () => false, waveVerdictActive: () => true,
    roundSongByTitle: (t) => ({ title: t }), wordRegex: rx, countWord, escapeHtml, censor: String,
    verdictWord: () => env.currentWord, siblingClause: (_, w) => w, halfWrittenTitle: () => null, effectiveStrict: () => false,
    verdictMarkup: (head) => head, huntMissedNote: () => '', bothWords: [],
  };
  const { showWrongFeedback } = lift(APP, ['showWrongFeedback', 'missSentence', 'bothMissHead', 'bothWordsMissing', 'breakInNote'], env);
  const say = (song, isTimeout = false) => { showWrongFeedback(song, isTimeout); return text(fb.innerHTML); };
  const wrong = { title: 'Wrong', lyrics: 'a red dress' };
  assert.equal(say(wrong), 'your answer, Wrong never sings wall you had one of two');
  assert.equal(say(null, true), "one of two wasn't enough");
  // Both Of Us: the song that has none of the words ends the page, and the page says that is why.
  Object.assign(env, { currentChallenge: { rule: 'bothwords' }, roundNamed: [], bothWords: ['wall', 'blue'], waveVerdictActive: () => false,
    multiRuleActive: () => false, bothRuleActive: () => true });
  assert.equal(say(wrong), 'your answer, Wrong sings neither');
  env.bothWords = ['wall', 'blue', 'storm'];
  assert.equal(say(wrong), 'your answer, Wrong sings none of them');
  // It's A Clock!: the run's clock is what ran out, not the page's.
  Object.assign(env, { currentChallenge: { rule: 'combo' }, waveVerdictActive: () => true, bothRuleActive: () => false, comboRuleActive: () => true });
  assert.equal(say(null, true), 'the clock ran out on wall');
  // Home Invasion: what the miss took, and the one that leaves nothing.
  Object.assign(env, { currentChallenge: { rule: 'spite', penalty: 3 }, comboRuleActive: () => false, spiteRuleActive: () => true });
  assert.equal(say(null, true), 'the page ran out on wall broken into. 3 seconds a page, gone.');
  env.spiteSeconds = 0;
  assert.equal(say(null, true), 'the page ran out on wall broken into. nothing left to take.');
});

test("the pages list keeps the songs named on a lost page, and never the wrong song's album", () => {
  const recap = { innerHTML: '', querySelector: () => null, classList: { toggle() {} } };
  const env = {
    $: (id) => (id === 'braceletRecap' ? recap : null), document: { querySelector: () => null }, escapeHtml, censor: String, countWord,
    TOTAL_ROUNDS: 13, recapPool: [], clauseSpans: String, braceletFilledCount: (r) => r.length, braceletFinish: () => 'missed', braceletTrinketId: () => null,
    braceletLayout: (_t, _a, n) => ({ slots: Array.from({ length: n }, (_, index) => ({ index })), omitted: 0, visibleStart: 0 }),
    beadPreviewSVG: () => '', BRACELET_FINISH_COPY: {}, BRACELET_SPECIAL_TRINKETS: [], albumPalette: () => ({}), commonRuleActive: () => false,
    currentMode: { seconds: 27 }, comboRuleActive: () => false, newSongRuleActive: () => false, wroteOnMisses: () => ['Style', ''], missFits: () => '', printedWord: String,
    roundWords: ['park', 'town'], roundPrompts: [], roundSongs: [null, null], roundTimes: [26, 27], currentChallenge: { need: 3 }, IMPOSTOR_ACTS: {}, roundImpostorAct: [],
    roundMultiNamed: [[{ title: 'Fearless', album: 'Fearless' }, { title: 'dorothea', album: 'evermore' }], []],
  };
  const { renderBraceletDetails } = lift(APP, ['renderBraceletDetails', 'recapSong'], env);
  renderBraceletDetails([false, false], ['1989', 'Red'], { total: 13 });
  const rows = recap.innerHTML.split('<li').slice(1).map((r) => text('<li' + r));
  assert.match(rows[0], /two of three: Fearless \+ dorothea/);
  assert.match(rows[0], /Fearless \+ evermore · 26s/);
  assert.doesNotMatch(rows[0], /Style/, 'the songs it had are what the row is for');
  assert.match(rows[1], /the page ran out/);
  assert.doesNotMatch(recap.innerHTML, /1989|Red/);
});

/* ---------- the clocks ---------- */

test("the bar on Home Invasion is measured against page one's, with a stroke for every theft", () => {
  const bar = { html: '', props: {} };
  const wrap = { querySelectorAll: () => [], insertAdjacentHTML: (_, h) => { bar.html = h; },
    style: { removeProperty: (k) => { delete bar.props[k]; }, setProperty: (k, v) => { bar.props[k] = v; } } };
  const env = { document: { querySelector: () => wrap }, gameType: 'challenge', currentChallenge: face('home-invasion'), TIMER_CUT_TILT: [16, 25, 10] };
  const { renderTimerScale } = lift(APP, 'renderTimerScale', env);
  const at = (seconds) => { bar.html = ''; env.spiteSeconds = seconds; renderTimerScale(); return [bar.props['--bar'], (bar.html.match(/timer-cut/g) || []).length]; };
  assert.deepEqual(at(12), [undefined, 0]);
  assert.deepEqual(at(9), ['0.75', 1]);
  assert.deepEqual(at(3), ['0.25', 3]);
  env.currentChallenge = face('revolving-door');   // any other card gets its whole bar back
  assert.deepEqual(at(3), [undefined, 0]);
});

test("Revolving Door's bar has a gap for every turn of the word, and no other card's has one", () => {
  const track = { style: {} };
  const env = { document: { querySelector: () => track }, gameType: 'challenge', currentMode: { seconds: 20 }, currentChallenge: face('revolving-door') };
  const { renderTimerCuts } = lift(APP, ['renderTimerCuts', 'revolveSlots'], env);
  const gaps = () => { renderTimerCuts(); return (track.style.maskImage.match(/#0000/g) || []).length; };
  assert.equal(gaps(), 3);
  Object.assign(env, { currentChallenge: face('revolving-door', true), currentMode: { seconds: face('revolving-door', true).seconds } });
  assert.equal(gaps(), 4);
  env.currentChallenge = face('home-invasion');
  assert.equal(gaps(), 0);
});

test('a word that turns on a held Enter takes the answer, but only one that fits', () => {
  const sent = [], fits = { title: 'The Albatross', _family: 1 }, other = { title: 'The Alchemy', _family: 2 };
  const env = {
    gameType: 'challenge', currentChallenge: { rule: 'revolving' }, roundLocked: false, revolveIndex: 0, revolveSlots: () => 4,
    enterHeldFor: 'the al', effectiveDropdown: () => true, typedTitleKey: normalizeTitle, rankMatches: () => [fits, other],
    currentSongs: [fits], $: () => ({ value: 'the al', classList: { remove() {}, add() {} }, parentNode: { removeAttribute() {}, classList: { remove() {}, add() {} } } }),
    submitAnswer: (s) => { sent.push(s.title); env.roundLocked = true; }, pickWord: () => 'next', motionReduced: () => true,
  };
  const { revolveWord } = lift(APP, 'revolveWord', env);
  revolveWord();
  assert.deepEqual(sent, ['The Albatross']);
  assert.equal(env.revolveIndex, 0);
  Object.assign(env, { roundLocked: false, currentSongs: [other] });
  revolveWord();                          // the top card would have lost the page, so the word just turns
  assert.equal(sent.length, 1);
  assert.equal(env.revolveIndex, 1);
});

test('the run clock at zero stops on its own page, and a right answer writes what it really added', () => {
  let ended = 0; const settled = [];
  const env = { comboRuleActive: () => true, roundLocked: false, comboClock: 3, endGame: () => { ended++; }, submitAnswer: (...a) => settled.push(a) };
  lift(APP, 'expireComboRun', env).expireComboRun();
  assert.deepEqual([ended, settled, env.comboClock], [0, [[null, true]], 0]);
  const { isGameOver } = lift(APP, 'isGameOver', { ...env, gameType: 'challenge', surviveRuleActive: () => false, spiteRuleActive: () => false,
    insuranceRuleActive: () => false, impostorRuleActive: () => false, newSongRuleActive: () => false, round: 4, TOTAL_ROUNDS: 13 });
  assert.equal(isGameOver(), true);       // which is what makes that page's button say "the results"

  const added = [];
  const label = { textContent: '', parentElement: { appendChild: (n) => added.push(n.textContent) } };
  const clock = { $: (id) => (id === 'timerLabel' ? label : { classList: { toggle() {} } }), comboCap: () => 30,
    document: { createElement: () => ({}), querySelectorAll: () => [] }, motionReduced: () => true };
  const { windTimerBar } = lift(APP, 'windTimerBar', clock);
  windTimerBar(17, 22);
  windTimerBar(28, 30);                   // the clock stops at thirty
  assert.deepEqual(added, ['+5s', '+2s']);
  assert.equal(label.textContent, '30.0');
});

test('Thirty-One counts the pages cleared, and rules out the closest try as it goes past it', () => {
  const banner = { innerHTML: '' };
  const env = { surviveRuleActive: () => true, surviveTarget: () => 31, ensureChallBanner: () => banner, currentChallenge: { id: 'thirty-one' },
    challengeRecord: () => ({ defeated: false, closest: 21 }), runBestPage: null, roundLocked: false, round: 1, roundResults: [] };
  const { renderSurviveBanner } = lift(APP, ['renderSurviveBanner', 'closestMark'], env);
  const say = (cleared, judged = false) => {
    Object.assign(env, { roundResults: Array(cleared).fill(true), round: cleared + (judged ? 0 : 1), roundLocked: judged });
    renderSurviveBanner();
    return banner.innerHTML;
  };
  assert.equal(text(say(0)), 'sudden death0/31closest 21');
  assert.doesNotMatch(say(21), /best-old/);
  assert.match(say(22, true), /is-arriving[^]*<s class="best-old">21<\/s>/);
  assert.doesNotMatch(say(22), /is-arriving/);          // drawn on the page that went past it, and just there after
  assert.match(text(say(30)), /^last page30\/31/);
  Object.assign(env, { runBestPage: null, challengeRecord: () => ({ defeated: true, closest: 21 }) });
  assert.doesNotMatch(say(3), /closest/);               // beaten: nothing left to be closest to
});
