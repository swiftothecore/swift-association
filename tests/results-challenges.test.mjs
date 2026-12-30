// The results page a challenge ends on: the verdict under its number, the figures under that, the line
// about the attempts, and what it offers next. endChallenge itself is run, over the real record on file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as config from '../js/config.js';
import { escapeHtml } from '../js/util.js';
import { dareMost } from '../js/sentlinks.js';
import { lift } from './helpers/lift.mjs';

const { CHALLENGES, CHALLENGE_BY_ID, TOTAL_ROUNDS, MODES } = config;
const APP = '../../js/app.js';
const store = new Map();
let refuses = false;   // a browser that will not save
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { if (refuses) throw new Error('full'); store.set(k, String(v)); },
  removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};
const S = await import('../js/storage.js');

const text = (html) => html.replace(/<svg[^]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const pages = (right, of = TOTAL_ROUNDS) => Array.from({ length: of }, (_, i) => i < right);
const RISK = new Set(['press', 'wager', 'insurance']);
const LIFTED = ['endChallenge', 'challengeSide', 'challengeStopped', 'challengeLedger', 'challengeOldBest', 'challengeWinCheck', 'challengeJudgedFigure',
  'judgedBestUnit', 'sideUnit', 'sideBest', 'judgedForCard', 'challengeTally', 'huntGoalLine', 'sideStanding', 'markChallengeDefeated', 'recordChallengeClosest',
  'recordCompletedChallengeRun', 'challengeReturnReady', 'challengeUnlocked', 'tokensCanBuy', 'unlockPayment', 'darkSideUnlocked',
  'resolveChallenge', 'surviveTarget', 'riskResultLine', 'insuranceSurvivedLine', 'metaClauses', 'strungChainHTML',
  'tallySaid', 'resultsSaid'];
const env = {}, game = lift(APP, LIFTED, env);   // lifted once: the source is long, and every run below sets the whole of `env`

// One finished run of a card, over `record`, what its board already held.
function end(id, state = {}, { dark = false, record = {}, wallet = 0 } = {}) {
  store.clear();
  S.saveChallengeState({ [id]: { unlocked: true, attempts: 1, ...record } });
  S.saveChallengeTokens({ ...S.loadChallengeTokens(), balance: wallet });
  refuses = !!state.refuses;
  const card = CHALLENGE_BY_ID[id], c = dark ? { ...card, ...card.hard, dark: true } : card;
  const nodes = {}, seen = { tickets: [] };
  const node = (over) => ({ innerHTML: '', textContent: '', style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener() {}, querySelector: () => null, before() {}, ...over });
  for (const k of Object.keys(env)) delete env[k];
  Object.assign(env, {
    ...config, ...S, escapeHtml, plural, dareMost, friendSaid: () => '', currentChallenge: c, challengeDark: dark, gameType: 'challenge', devNoLog: false,
    $: (k) => (nodes[k] ??= node()), document: { querySelector: () => node() }, tallyLabel: () => (nodes.label ??= node()),
    score: 0, roundResults: [], roundSongs: [], roundAlbums: [], roundWords: [], roundPrompts: [], roundTimes: [], roundHinted: [], roundVerseTier: [],
    gameInk: 0, gameVersePerfect: 0, gameTimeSum: 0, gameTimedRounds: 0, hintsUsed: 0, verseBonus: 0, impostorFlagged: 0, impostorFailed: false,
    insuranceDead: false, insuranceTokens: 0, insuranceSpent: 0, riskSaved: [], comboClock: 9, spiteSeconds: 12, lives: 1, round: TOTAL_ROUNDS,
    newSongFoundPage: 0, newSongLives: 1, newSongLivesMax: 3, challengeTargetSong: null, challengeForcedRound: 9, challengeForcedWordVal: 'sandlot',
    potsWiped: 0, beadsWiped: 0, betsMade: 0, betsWon: 0, verseKeepsake: [], riskSettled: true, challengeCard: null, challSelectedId: null,
    deepCutLeader: () => ({ album: 'Red', count: env.albumCount || 0 }), albumInWords: String, albumColor: () => '#a00', censor: String,
    hasDarkSide: (k) => !!CHALLENGE_BY_ID[k].hard, riskTarget: () => c.target, inkTarget: () => c.ink, beadScoredRule: () => RISK.has(c.rule) && c.rule !== 'insurance',
    RISK_RULES: RISK, riskRuleActive: () => RISK.has(c.rule), insuranceRuleActive: () => c.rule === 'insurance', pressRuleActive: () => c.rule === 'press',
    wagerRuleActive: () => c.rule === 'wager', doubleRuleActive: () => false, verseRuleActive: () => c.rule === 'verse', inkRuleActive: () => c.rule === 'ink',
    impostorReason: () => (env.impostorFailed ? 'You flagged a real word.' : ''), challengeMasteryReached: () => false,
    tallyTime: () => null, tallyTail: () => (env.verseBonus ? [{ v: `+${env.verseBonus}`, l: 'verse bonus', gloss: 'verse-bonus' }] : []),
    lastChainLetter: (t) => t.at(-1).toLowerCase(), firstAlphaLetter: (t) => t[0].toLowerCase(), chainHook: () => '', clauseSpans: (t) => t,
    playedSideSeals: (side, rec) => ({ [side.id]: rec && (side.dark ? rec.darkDefeated : rec.defeated) ? 'cooled wax' : 'red wax' }), sealMarkup: String,
    ticketStrip: (...said) => { seen.tickets.push(said); return ''; }, unlock() {}, endRow: () => '', dailyResultIsSealed: () => false,
    setFinalTally: (v, cells, unit) => { Object.assign(seen, { head: v, unit, cells: cells.map((x) => `${x.v} ${x.l}`) }); },
    // The page read back for the words said aloud.
    resultsWords: (sel) => (/is-reason/.test(sel) ? text((nodes.finalVerdict.innerHTML.match(/is-reason">[^<]*/) || [''])[0].replace(/^.*>/, ''))
      : /chall-result-status/.test(sel) ? seen.status : ''),
    asSentences: (t) => t && t[0].toUpperCase() + t.slice(1), asSentence: (t) => (t && (/[.!?]$/.test(t) ? t : `${t}.`)),
    ...game, ...state,
  });
  game.endChallenge();
  refuses = false;
  const verdict = nodes.finalVerdict.innerHTML, foot = nodes.resultPodium.innerHTML;
  seen.status = text((verdict.match(/chall-(?:result-status|verdict-stamp)[^>]*>([^]*?)<\/div>/) || [])[1] || '');
  seen.reason = text((verdict.match(/is-reason">([^<]*)/) || [])[1] || '');
  return { ...seen, verdict, foot, seal: nodes.label.innerHTML, attempts: text((foot.match(/meta-clauses">([^]*?)<\/div>/) || [])[1] || ''),
    strip: text((foot.match(/dark-invite-note">([^<]*)/) || [])[1] || ''), stripTitle: text((foot.match(/dark-invite-title">([^<]*)/) || [])[1] || ''),
    aloud: () => env.resultsSaid(), record: () => S.challengeRecord(id) };
}

/* ---------- the dark side's one line ---------- */

test('every dark side has a line to tempt you over, and its numbers are the rule\'s', () => {
  const NUMBERS = { half: 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twice: 2 };
  // What each line says in figures, in the order it says them, worked out from the card. A new dark side needs a row.
  const figures = {
    'vanishing-word': (c, h) => [h.revealMs / 1000],
    'deep-cut': (c, h) => [h.need],
    'word-modifiers': () => [],
    'one-of-a-kind': (c, h) => [h.guesses, c.guesses],
    wildcard: (c, h) => [h.stack, 1],
    'revolving-door': (c, h) => [h.rotateMs / 1000, c.rotateMs / 1000],
    'shrinking-timer': (c, h) => [h.accelFrom, h.accelTo, 9],
    'short-title': (c, h) => [h.maxTitleWords],
    'lyric-lover': (c, h) => [h.target, c.target],
    'lyric-ink': (c, h) => [h.ink, c.ink],
    'wrapped-chain': (c, h) => [h.target, h.seconds],
    'on-tour': (c, h) => [h.target],
    'its-a-clock': (c, h) => [h.comboStart, h.comboBonus],
    'switch-up': (c, h) => [h.flips],
    'double-trouble': (c, h) => [h.target],
    'devils-path': (c, h) => [h.forks.length / c.forks.length],
    impostor: () => [],
    'sea-of-songs': (c, h) => [h.seaMinValid, h.seaMaxValid],
    'common-thread': (c, h) => [h.commonLines, 3, h.seconds],
    'odd-one-out': (c, h) => [h.tiles, 4],
    'whose-line': (c, h) => [h.seconds, c.seconds],
    'both-of-us': (c, h) => [h.words],
    'name-three': (c, h) => [h.need],
    'press-your-luck': (c, h) => [h.pressMinRide],
    'confidence-wager': () => [],
    insurance: (c, h) => [h.tokens, c.tokens, c.seconds - h.seconds],
    'the-1': (c, h) => [h.seconds],
  };
  for (const c of CHALLENGES.filter((x) => x.hard)) {
    const h = c.hard, said = h.offer;
    assert.ok(said && said.length < 62 && /^[^A-Z\u2014]*[^.]$/.test(said), `${c.id}: ${said}`);
    assert.ok(figures[c.id], `${c.id} has no row here`);
    const words = said.replace(/and rarer ones|one-word/g, (m) => (m === 'one-word' ? 'one word' : ''));
    const found = [...words.matchAll(/\d+(?:\.\d+)?|[a-z]+/g)].map(([w]) => NUMBERS[w] ?? Number(w)).filter((n) => !Number.isNaN(n));
    assert.deepEqual(found, figures[c.id](c, h), `${c.id}: ${said}`);
    const base = { ...MODES[c.mode], ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) };
    if (/rarer/.test(said)) assert.ok(c.pool === 'easy' && h.pool === null, `${c.id} promises rarer words`);
    if (/less time|tighter clock/.test(said)) assert.ok(h.seconds < base.seconds, `${c.id} promises less time`);
    if (/no suggestions|no setlist/.test(said)) assert.equal(h.dropdown, false, c.id);
  }
  const { hard } = CHALLENGE_BY_ID.impostor;
  assert.ok(hard.impostorCount > config.IMPOSTOR_COUNT && hard.impostorHardWords, 'more impostors, and better fakes');
  assert.ok(CHALLENGE_BY_ID['name-three'].hard.noTitle && !CHALLENGE_BY_ID['name-three'].noTitle);
  assert.ok(CHALLENGE_BY_ID['confidence-wager'].hard.wagerTeaseSelf);
});

test('a dark side is offered by what is different there until it has been tried, then by how it stands', () => {
  const won = { score: 11, roundResults: pages(11) }, { offer } = CHALLENGE_BY_ID['vanishing-word'].hard;
  const first = end('vanishing-word', won);
  assert.deepEqual([first.stripTitle, first.strip], ['you unlocked the dark side', offer]);
  const again = end('vanishing-word', won, { record: { defeated: true, best: 11 } });
  assert.deepEqual([again.stripTitle, again.strip], ['play the dark side', offer]);
  assert.equal(end('vanishing-word', won, { record: { defeated: true, best: 11, darkAttempts: 3 } }).strip, 'still undefeated after 3 attempts');
  assert.equal(end('vanishing-word', won, { record: { defeated: true, best: 11, darkAttempts: 3, darkDefeated: true, darkBest: 12 } }).strip, 'beaten · best 12/13');
  assert.equal(end('vanishing-word', { score: 2, roundResults: pages(2) }).strip, '', 'not until the card itself is beaten');
});

/* ---------- the number, and what it needed ---------- */

test('the page says what a run got and what it needed once each, on every card and both sides', () => {
  for (const card of CHALLENGES) for (const dark of card.hard ? [false, true] : [false]) {
    if (card.rule === 'newsong') continue;   // no number to hit
    const c = dark ? { ...card, ...card.hard } : card, where = `${card.id}${dark ? ', dark' : ''}`;
    const r = end(card.id, { score: 2, albumCount: 2, gameInk: 2, gameVersePerfect: 2, roundResults: pages(2), round: 3, lives: 0,
      insuranceDead: card.rule === 'insurance' }, { dark, record: { defeated: dark } });
    const need = card.rule === 'survive' ? c.target : card.rule === 'insurance' ? TOTAL_ROUNDS : c.ink || (card.rule === 'album5' && c.need) || c.target;
    assert.equal(Number(r.head), card.rule === 'insurance' ? TOTAL_ROUNDS - 1 : 2, where);
    if (card.rule === 'survive') assert.equal(r.unit.of, need, where);
    else if (card.rule === 'insurance') assert.equal(r.unit, 'pages survived', where);
    else assert.equal(r.cells[0], `${need} needed`, where);
    assert.doesNotMatch(text(r.verdict), /\d+ needed|needed \d+|pages? cleared/, `${where}: said twice`);
    assert.ok(r.cells.length <= 4, where);
  }
});

test('a bad call ends an Impostor run whatever it had named, so nothing says how many it needed', () => {
  const run = { score: 13, impostorFlagged: 4, roundResults: pages(12) };   // nine real words, three more than it takes
  const caught = end('impostor', { ...run, impostorFailed: true });
  assert.equal(caught.status, 'not yet');
  assert.equal(caught.reason, 'You flagged a real word.');
  assert.ok(!caught.cells.some((c) => /needed/.test(c)), caught.cells.join());
  assert.equal(caught.record().closest, 0, 'and it leaves no closest try behind');
  assert.doesNotMatch(caught.aloud(), /needed/);
  assert.match(caught.aloud(), /9 real words named\.$/);
  // Short of the words with no bad call: that is what it was short of.
  const short = end('impostor', { ...run, score: 8 });
  assert.ok(short.cells.includes('6 needed'));
  assert.match(short.aloud(), /4 real words named, needed 6\.$/);
  assert.match(text(short.foot), /all 4 impostors caught/);
});

/* ---------- the verdict ---------- */

test('a run played out and one short says so, in what the card counts', () => {
  const said = (id, state, opts) => end(id, { roundResults: pages(8), ...state }, opts).status;
  assert.equal(said('vanishing-word', { score: 8 }), 'one page short');
  assert.equal(said('vanishing-word', { score: 8 }, { record: { defeated: true, best: 9 } }), 'one page short', 'beaten before or not');
  assert.equal(said('impostor', { score: 9, impostorFlagged: 4 }), 'one real word short');
  assert.equal(said('lyric-lover', { gameVersePerfect: 5 }), 'one whole line short');
  assert.equal(said('wrapped-chain', { score: 5 }), 'one song short');
  assert.equal(said('deep-cut', { albumCount: 4 }), 'one answer short');
  assert.equal(said('press-your-luck', { score: 19 }), 'one bead short');
  // One character is no near miss, and a run its rule stopped has a reason to give instead.
  assert.equal(said('lyric-ink', { gameInk: 899 }), 'not yet');
  assert.equal(said('its-a-clock', { score: CHALLENGE_BY_ID['its-a-clock'].target - 1, comboClock: 0 }), 'not yet');
  assert.equal(said('vanishing-word', { score: 7 }), 'not yet');
  assert.equal(said('vanishing-word', { score: 7 }, { record: { defeated: true, best: 9 } }), 'not this time');
});

test('a run its own rule ended says why under the verdict, and one that ran its course does not', () => {
  const lost = { score: 4, roundResults: pages(4, 5) };
  const why = (id, state) => end(id, { ...lost, ...state }).reason.replace(/\u00a0/g, ' ');
  assert.equal(why('its-a-clock', { comboClock: 0 }), 'the clock ran out on page 5');
  assert.equal(why('home-invasion', { spiteSeconds: 0 }), 'the fourth break-in ended it on page 5');
  assert.equal(why('thirty-one', { lives: 0, round: 5 }), 'a miss on page 5 ended it');
  assert.equal(why('insurance', { insuranceDead: true, insuranceTokens: 2 }), 'a miss on page 5 ended it, with 2 shields still in hand');
  assert.equal(why('insurance', { insuranceDead: true, insuranceTokens: 1 }), 'a miss on page 5 ended it, with 1 shield still in hand');
  assert.equal(why('insurance', { insuranceDead: true, insuranceTokens: 0 }), 'a miss on page 5 ended it, with no shields left');
  for (const id of ['its-a-clock', 'home-invasion', 'vanishing-word']) assert.equal(why(id), '', id);
  // It's A Clock! can be won with the clock run dry, where that is no reason for anything.
  const dry = end('its-a-clock', { score: 10, roundResults: pages(10, 11), comboClock: 0 });
  assert.equal(dry.status, 'challenge defeated');
  assert.equal(dry.reason, '');
  assert.match(text(dry.foot), /the clock ran out on page 11/);
});

test('One Of A Kind says where its song was under the verdict, won or lost', () => {
  const hunt = { challengeTargetSong: { title: 'Dear John', album: 'Speak Now' }, score: 3, roundResults: pages(3, 5) };
  const lost = end('one-of-a-kind', { ...hunt, newSongLives: 0 });
  assert.equal(lost.status, 'out of guesses. the song got away');
  assert.match(text(lost.verdict).replace(/\s+\./g, '.'), /It was waiting on page 9\. The word was sandlot\./);
  assert.deepEqual(lost.cells, ['3/5 pages right']);
  const found = end('one-of-a-kind', { ...hunt, roundSongs: ['Dear John'], newSongFoundPage: 5, newSongLives: 3 });
  assert.match(text(found.verdict), /found on page 5 , with all 3 guesses left/);
});

/* ---------- the line about the attempts ---------- */

test('a best that was beaten is in the figures as it stood, and called new under the page', () => {
  const at = (score, record, extra) => end('vanishing-word', { score, roundResults: pages(score), ...extra }, { record: { attempts: 4, ...record } });
  const beat = at(12, { defeated: true, best: 10 });
  assert.deepEqual([beat.cells, beat.attempts], [['9 needed', '10 old best'], '4 attempts · new best']);
  assert.equal(beat.record().best, 12);
  assert.match(at(12, { defeated: true, best: 10 }).aloud(), /needed 9\. A new best/, 'and read aloud');
  for (const same of [10, 9]) {
    const r = at(same, { defeated: true, best: 10 });
    assert.deepEqual([r.cells, r.attempts], [['9 needed'], '4 attempts · best 10/13']);
    assert.doesNotMatch(r.aloud(), /new best/i);
  }
  // The win that beats a card is its own best, so it says how many tries it took.
  assert.equal(at(12, {}).attempts, 'beaten on attempt 4');
  assert.equal(at(12, { attempts: 1 }).attempts, 'beaten on your first try');
  assert.equal(at(5, { defeated: true, best: 10 }).attempts, 'beaten before · 4 attempts · best 10/13');
  // Four figures at most: the verse bonus gives up its place.
  const full = end('deep-cut', { albumCount: 8, score: 9, roundResults: pages(9), verseBonus: 2 }, { record: { defeated: true, best: 6, judged: true } });
  assert.deepEqual(full.cells, ['5 needed', '6 old best', '9/13 pages right', '+2 verse bonus']);
  // One Of A Kind's best is a page, and the lower one wins.
  const hunt = (page) => end('one-of-a-kind', { challengeTargetSong: { title: 'Dear John' }, roundSongs: ['Dear John'], newSongFoundPage: page, score: 1, roundResults: pages(1) },
    { record: { defeated: true, best: 6 } }).attempts;
  assert.equal(hunt(4), '1 attempt · your earliest yet');
  assert.equal(hunt(8), '1 attempt · best: found on page 6');
});

test('a card still unbeaten says how near the nearest try came, and when this one came nearer', () => {
  const at = (score, record, id = 'vanishing-word') => end(id, { score, roundResults: pages(score), round: score + 1, lives: 0 }, { record: { attempts: 3, ...record } });
  assert.equal(at(7, { closest: 5 }).attempts, '3 attempts · your closest yet');
  assert.equal(at(7, { closest: 5 }).record().closest, 7);
  assert.match(at(7, { closest: 5 }).aloud(), /Your closest yet/);
  assert.doesNotMatch(at(5, { closest: 7 }).aloud(), /closest/);
  assert.equal(at(5, { closest: 7 }).attempts, '3 attempts · closest 7/13');
  assert.equal(at(5, { closest: 7 }).record().closest, 7);
  assert.equal(at(5, {}).attempts, '3 attempts', 'nothing on file to be nearer than');
  assert.equal(at(4, { closest: 3 }, 'wrapped-chain').attempts, '3 attempts · your closest yet');
  assert.equal(at(3, { closest: 4 }, 'wrapped-chain').attempts, '3 attempts · closest 4 songs');
  // Thirty-One has room for it in the figures.
  assert.deepEqual(at(20, { closest: 12 }, 'thirty-one').cells, ['12 old closest']);
  const under = at(8, { closest: 12 }, 'thirty-one');
  assert.deepEqual([under.cells, under.attempts], [['12 your closest'], '3 attempts']);
});

test('a win the browser would not keep is still a win on the page, and pays nothing', () => {
  const won = { score: 11, roundResults: pages(11), refuses: true };
  const r = end('vanishing-word', won, { record: { attempts: 0 }, wallet: 1 });
  assert.equal(r.status, 'challenge defeated');
  assert.match(r.seal, /cooled wax/);
  assert.equal(r.attempts, 'beaten on your first try');
  assert.deepEqual(r.tickets, []);
  assert.match(end('vanishing-word', won, { dark: true, record: { attempts: 0, defeated: true } }).seal, /cooled wax/);
  assert.equal(end('vanishing-word', { ...won, score: 3, roundResults: pages(3) }, { record: { attempts: 0 } }).attempts, '1 attempt');
});

/* ---------- under the number, and under the keys ---------- */

test('Wrapped Like A Chain hangs its titles over the keys, and keeps them out of the verdict', () => {
  for (const score of [3, 6]) {
    const songs = ['Red', 'Dear John', 'Never Grow Up', 'peace', 'exile', 'evermore'].slice(0, score);
    const r = end('wrapped-chain', { score, roundSongs: songs, roundResults: pages(score) });
    assert.deepEqual([r.head, r.unit], [score, 'songs chained']);
    for (const title of songs) {
      assert.ok(text(r.foot).replace(/ /g, '').includes(title.replace(/ /g, '')), title);
      assert.ok(!text(r.verdict).replace(/ /g, '').includes(title.replace(/ /g, '')), title);
    }
    assert.ok(r.foot.startsWith('<div class="strung">'), 'they lead what is under the strand');
  }
});


test('a token won, or a card to hand back, is a ticket to the card it is about', () => {
  const won = { score: 11, roundResults: pages(11) }, lost = { score: 3, roundResults: pages(3) };
  const [[card, title, note], ...rest] = end('vanishing-word', won).tickets;
  assert.deepEqual([title, note, rest.length], ['open a new challenge', 'you just earned a token', 0]);
  const next = config.byShelf(CHALLENGES).find((c) => !c.free && !c.mastery && c.id !== 'vanishing-word');
  assert.equal(card, next.id, 'the first on the shelf still locked');
  assert.deepEqual(end('vanishing-word', won, { record: { defeated: true, best: 9 } }).tickets, []);
  assert.deepEqual(end('vanishing-word', { ...won, score: 12 }, { dark: true, record: { defeated: true } }).tickets, [], 'a dark side pays in wax');
  // The seventh run that falls short on a card a token opened.
  const bought = CHALLENGES.find((c) => !c.free && !c.mastery && c.rule === 'revolving').id;
  assert.deepEqual(end(bought, lost, { record: { returnRuns: 6, runs: 6 } }).tickets, [[bought, 'hand this one back', 'trade it in for its token']]);
  assert.deepEqual(end(bought, lost, { record: { returnRuns: 5, runs: 5 } }).tickets, []);
  assert.deepEqual(end(bought, lost, { record: { returnRuns: 7, runs: 9 } }).tickets, [], 'said once');
});

test('a part of the attempts line too long for the column turns inside itself, and a short one never does', () => {
  // "closest 4 answers from one album" was cut off at the edge of a small phone at large text.
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '');
  const rule = (end) => css.split('\n').filter((l) => l.includes('~ .podium > .meta-clauses' + end)).join('');
  assert.doesNotMatch(rule(' span'), /nowrap/);
  assert.match(rule(' span {'), /padding-left: 3ch/);
  assert.match(rule(' span::before {'), /margin-left: -3ch/);
  // The first letter's pull narrows the box under its own words, which turned "1 attempt" in two.
  assert.match(rule(' > div {'), /text-indent: 0 !important/);
});
