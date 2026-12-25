// The words on the thirty-three challenge cards, held to the levers they describe. A card states its
// numbers in two places: the goal is written by hand, and the terms under it are read off the levers
// (challengeTermList). The first can drift, and did: Impostor's dark side took a third off the clock
// and never said so.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { CHALLENGES, CHALLENGE_BY_ID, CHALLENGE_SHELF, DARK_SIDE_IDS, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS, GLOSSARY } from '../js/config.js';
import { ruleTermsFrom, ruleShapeFor, ruleMarkMarkup } from '../js/rulemarks.js';
import { escapeHtml } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const sides = CHALLENGES.flatMap((c) => [[c.id, c], ...(c.hard ? [[`${c.id} (dark)`, { ...c, ...c.hard }]] : [])]);

const NO_TITLE_TERM = new Set(JSON.parse(app.match(/const NO_TITLE_TERM = new Set\((\[[^\]]*\])\)/)[1]));
const env = { MODES, ruleTermsFrom, ruleShapeFor, ruleMarkMarkup, escapeHtml, NO_TITLE_TERM, briefWas: (t) => `<s>${t}</s>` };
const { challengeTermList, challengeTermsHTML, briefTermsHTML } =
  lift(APP, ['challengeMode', 'modeRuleTerms', 'challengeRuleTerms', 'challengeTermList', 'challengeTermsHTML', 'termPairsHTML', 'briefTermsHTML'], env);
const words = (c) => challengeTermList(c).map((t) => t.text);

test('every goal states the figure its run is judged on', () => {
  for (const [name, c] of sides) {
    if (c.rule === 'newsong') { assert.match(c.win, new RegExp(`\\b${c.hearts || c.guesses || (c.hard && name.includes('dark') ? 1 : 3)} guess`), name); continue; }
    const figure = c.rule === 'album5' ? c.need : c.rule === 'ink' ? c.ink : c.target;
    assert.match(c.win, new RegExp(`\\b${figure}\\b`), `${name}: ${c.win}`);
    const pages = c.win.match(/(?:of|in|after|all) (\d+) (?:of )?pages/);
    if (pages) assert.equal(+pages[1], TOTAL_ROUNDS, name);
  }
});

test('every card says what its clock is, first, and the dark side of a card says its own', () => {
  for (const [name, c] of sides) {
    const clock = words(c)[0], mode = MODES[c.mode];
    const want = c.rule === 'accelerate' ? `${c.accelFrom}s down to ${c.accelTo}s`
      : c.rule === 'combo' ? `one clock, never over ${c.comboCap}s` : `${c.seconds || mode.seconds}s a page`;
    assert.equal(clock, want, name);
    assert.doesNotMatch(clock, /undefined|NaN/, name);
  }
});

test('a number of seconds in a rule is one of the levers it has', () => {
  const spelled = { two: 2, three: 3, five: 5, twelve: 12 };
  for (const [name, c] of sides) {
    const levers = Object.entries(c).filter(([k, v]) => typeof v === 'number').map(([, v]) => v);
    for (const v of Object.values(c)) if (Array.isArray(v)) levers.push(...v.filter((x) => typeof x === 'number'));
    levers.push(MODES[c.mode].seconds);
    for (const [, n] of c.desc.matchAll(/([\d.]+|two|three|five|twelve)[- ]seconds?\b/gi)) {
      const value = spelled[n.toLowerCase()] ?? +n;
      const ok = levers.some((l) => l === value || l === value * 1000)
        || (c.hard && value === (c.seconds - (CHALLENGE_BY_ID[c.id].hard?.seconds ?? 0)))
        || value === CHALLENGE_BY_ID[c.id].seconds - (c.seconds || 0);
      assert.ok(ok, `${name}: "${n} seconds" is not a lever (${c.desc})`);
    }
  }
});

test('a changed word pool is always said, and never carried over from the other side', () => {
  // Two cards deal from Easy's words and break out of them on purpose, so neither may promise it:
  // One Of A Kind's deciding page takes the rarest word its song will bear, and Both Of Us draws the
  // second word from the whole list. Its card has one thing to add, and it is not about the words.
  // One Of A Kind's dark side deals its other pages from Normal's words, and does say that.
  const breaksOut = { newsong: (c) => (c.pool ? 'rarer words' : undefined), bothwords: () => 'title songs have to be typed out' };
  for (const [name, c] of sides) {
    if (c.rule in breaksOut) { assert.equal(c.extra, breaksOut[c.rule](c), name); continue; }
    const pool = c.pool !== undefined ? c.pool : MODES[c.mode].pool;
    const said = c.extra || '';
    if (pool === 'easy') assert.match(said, /common words/, name);
    else assert.doesNotMatch(said, /common words/, name);
  }
});

// Every other number a card writes out, built from the lever it stands for, so a retune that forgets
// the words fails here. A new number on a card needs a row.
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
const list = (a) => (a.length < 3 ? a.join(' and ') : `${a.slice(0, -1).join(', ')}, and ${a.at(-1)}`);
const span = (ms) => ({ 500: 'half a second', 1200: 'about a second', 1500: 'a second and a half' })[ms] || `${ms}ms`;
// The first page Word Games warps on a given rung (1 jumbled, 2 gaps, 3 backwards, 4 all three).
const firstPageOn = (c, rung) => {
  const { wordFxLevel } = lift(APP, 'wordFxLevel', { currentChallenge: c });
  return Array.from({ length: TOTAL_ROUNDS }, (_, i) => i + 1).find((page) => wordFxLevel(page) === rung);
};
const WRITTEN = {
  'vanishing-word': (c) => [span(c.revealMs)],
  'deep-cut': (c) => (c.randomAlbum ? [NUMBER[c.need]] : [`${NUMBER[c.need]} right answers`, `all ${NUMBER[c.need]}`]),
  'word-modifiers': (c, base) => (c === base ? [] : [`letters on page ${NUMBER[firstPageOn(c, 2)]}`,
    `backwards on page ${NUMBER[firstPageOn(c, 3)]}`, `by page ${NUMBER[firstPageOn(c, 4)]}`]),
  'choose-your-path': (c) => [`After pages ${list(c.forks)}`],
  'devils-path': (c) => [new RegExp(`after pages ${list(c.forks)} `, 'i')],
  'wildcard': (c) => (c.stack ? [`${NUMBER[c.stack]} rules at once`] : ['its own rule']),
  'revolving-door': (c) => [`every ${c.rotateMs / 1000} seconds`],
  'shrinking-timer': (c) => [`${c.accelFrom} seconds`, new RegExp(`\\b${c.accelTo}\\b`)],
  'short-title': (c) => [c.maxTitleWords === 1 ? 'One-word titles only' : 'one- or two-word titles'],
  'lyric-lover': (c, base) => (c === base ? [] : [`${NUMBER[c.target - base.target]} more lines`]),
  'wrapped-chain': (c, base) => (c === base ? [] : [new RegExp(`${NUMBER[c.seconds]} seconds a link`, 'i'), `${NUMBER[c.target - base.target]} more links`]),
  'on-tour': (c, base) => (c === base ? [`${NUMBER[TOTAL_ROUNDS]} nights`, `${NUMBER[STUDIO_ALBUMS.length]} studio albums`] : []),
  'its-a-clock': (c) => [new RegExp(`${c.comboStart}[- ]second`), new RegExp(`adds ${c.comboBonus}\\b`)],
  'double-trouble': (c) => [new RegExp(`${NUMBER[c.need]} (different )?songs`, 'i')],
  'ready-for-it': (c) => [span(c.revealMs)],
  'home-invasion': (c) => [`${c.seconds} seconds a page`, `steals ${c.penalty}`, Math.ceil(c.seconds / c.penalty) === 4 ? 'the fourth one ends the run' : 'the wrong count'],
  'sea-of-songs': (c) => [c.seaMaxValid ? `${NUMBER[c.seaMinValid]} or ${NUMBER[c.seaMaxValid]} of them` : 'Two to four of them'],
  'common-thread': (c) => [`${NUMBER[c.commonLines || 3]} lines from ${NUMBER[c.commonLines || 3]} songs`, `${c.seconds} seconds`],
  'odd-one-out': (c) => [`${NUMBER[c.tiles || 4]} songs`, `${NUMBER[(c.tiles || 4) - 1]} of them`],
  'whose-line': (c) => [`${NUMBER[c.seconds]} seconds`],
  'both-of-us': (c) => [c.words === 3 ? 'A third word' : 'Two words'],
  'name-three': (c) => [`${NUMBER[c.need]} different songs`, `costs ${c.missCost} seconds`],
  'press-your-luck': (c) => (c.pressMinRide ? [`${NUMBER[c.pressMinRide]} pages deep`] : []),
  'confidence-wager': (c) => [`start with ${plural(c.startBeads, 'bead')}, stake up to ${c.maxStake}`],
  'insurance': (c, base) => [`${NUMBER[c.tokens]} shields`, ...(c === base ? [] : [`${NUMBER[base.seconds - c.seconds]} seconds less`])],
  'switch-up': (c, base) => (c === base ? [] : [`${NUMBER[c.flips]} of them change their mind`]),
  'the-1': (c, base) => (c === base ? ['one right answer'] : [`${NUMBER[c.seconds]} seconds`]),
};
test('every number written into a rule is the lever it stands for', () => {
  for (const base of CHALLENGES) {
    const said = WRITTEN[base.id];
    for (const c of base.hard ? [base, { ...base, ...base.hard }] : [base]) {
      const text = `${c.desc} ${c.extra || ''}`;
      if (!said) { assert.doesNotMatch(text.replace(/\bone\b/gi, ''), /\d|\b(two|three|four|five|six|seven|eight|nine|ten|twelve)\b/i, `${base.id} writes a number with no row: ${text}`); continue; }
      for (const want of said(c, base)) {
        const hit = want instanceof RegExp ? want.test(text) : text.toLowerCase().includes(want.toLowerCase());
        assert.ok(hit, `${base.id}${c === base ? '' : ' (dark)'}: "${want}" is not in "${text}"`);
      }
    }
  }
});

test('nothing on a card is in two voices, or written as a separated list', () => {
  for (const [name, c] of sides) {
    assert.equal(c.blurb, undefined, name);
    for (const t of words(c)) assert.doesNotMatch(t, /·|—/, name);
    for (const line of [c.desc, c.win]) assert.doesNotMatch(line, /·|—| \/ /, name);
    assert.ok(/[.?!]$/.test(c.desc) && /[.?!]$/.test(c.win), name);
  }
});

test('a tap card promises no list and no typing, and a lyric card offers no title', () => {
  for (const [name, c] of sides) {
    const list = words(c);
    if (['sea', 'oddone', 'whoseline'].includes(c.rule)) {
      assert.ok(list.includes('no typing'), name);
      assert.ok(!list.some((t) => /suggestions|title/.test(t)), name);
    }
    if (c.mode === 'lyricist') assert.ok(list.includes('lyrics only, no titles'), name);
  }
  const dark = { ...CHALLENGE_BY_ID['name-three'], ...CHALLENGE_BY_ID['name-three'].hard };
  assert.ok(words(CHALLENGE_BY_ID['name-three']).includes('word can be in the title'));
  assert.ok(words(dark).includes('not in the title'));
});

test('the card and the briefing print the same terms, and the briefing strikes the clock that moved', () => {
  const text = (html) => html.replace(/<s>.*?<\/s>/g, '').replace(/<span class="sr-only">,<\/span>/g, '').replace(/<svg.*?<\/svg>/g, '').match(/>([^<>]+)</g).map((t) => t.slice(1, -1).trim()).filter(Boolean);
  for (const id of CHALLENGE_SHELF) {
    const c = CHALLENGE_BY_ID[id];
    assert.deepEqual(text(challengeTermsHTML(c)), text(briefTermsHTML(c, null, 1)), id);
    if (!c.hard) continue;
    const dark = { ...c, ...c.hard }, out = briefTermsHTML(dark, c, 1);
    assert.deepEqual(text(challengeTermsHTML(dark)), text(out), id);
    if (words(c)[0] !== words(dark)[0]) assert.match(out, new RegExp(`<s>${words(c)[0]}</s>`), id);
  }
});

/* ---------- The page around the cards ---------- */

const rec = (o = {}) => ({ defeated: false, darkDefeated: false, clean: false, darkClean: false, pinned: false, ...o });
function shelfEnv(board) {
  return { hasDarkSide: (id) => id.startsWith('d'), perfectedChallenge: (id, r) => (id.startsWith('d') ? r.darkClean : r.clean),
    recOf: (c) => rec(board[c.id]) };
}

test('the page opens on the nearest thing to play', () => {
  const cards = [{ id: 'd1' }, { id: 'n1' }, { id: 'd2' }, { id: 'm', mastery: 6 }];
  const pick = (board, open, tokens, pins = true) => {
    const e = shelfEnv(board);
    const { challengeToOpen } = lift(APP, ['challengeNextStep', 'challengeToOpen'], e);
    return challengeToOpen(cards, { recOf: e.recOf, isOpen: (c) => open.includes(c.id), tokens, pins });
  };
  const won = rec({ defeated: true });
  assert.equal(pick({ d2: { pinned: true } }, ['d1', 'd2'], 0), 'd2', 'a pinned one still to beat');
  assert.equal(pick({ d2: { pinned: true } }, ['d1', 'd2'], 0, false), 'd1', 'pins do not steer one tape');
  assert.equal(pick({ d1: won }, ['d1'], 1), 'n1', 'one the wallet can afford');
  assert.equal(pick({ d1: won }, ['d1'], 0), 'd1', 'a dark side, before a card nothing can open');
  assert.equal(pick({ d1: { ...won, darkDefeated: true }, n1: won }, ['d1', 'n1'], 0), 'd1', 'a clean win');
  assert.equal(pick({ d1: { ...won, darkDefeated: true, darkClean: true } }, ['d1'], 0), 'n1', 'then the first shut one');
});

test('the token corner stays only while a token can buy something', () => {
  const run = (roster, open) => lift(APP, 'tokensCanBuy', { CHALLENGES: roster }).tokensCanBuy((c) => open.includes(c.id));
  const roster = [{ id: 'a', free: true }, { id: 'b' }, { id: 'c', mastery: 6 }];
  assert.equal(run(roster, ['a']), true);
  assert.equal(run(roster, ['a', 'b']), false, 'a Mastery card is not for sale');
});

test('a losing run leaves how near it came, on its own side, until that side is beaten', () => {
  let board = {};
  const e = { challengeRecord: (id) => ({ ...rec(), closest: 0, darkClosest: 0, ...board[id] }),
    loadChallengeState: () => board, saveChallengeState: (st) => { board = st; } };
  const { recordChallengeClosest } = lift(APP, 'recordChallengeClosest', e);
  recordChallengeClosest('a', 5, false);
  recordChallengeClosest('a', 8, false);
  recordChallengeClosest('a', 3, false);
  recordChallengeClosest('a', 0, true);
  assert.equal(board.a.closest, 8);
  assert.equal(board.a.darkClosest, 0);
  board.a.defeated = true;
  recordChallengeClosest('a', 9, false);
  assert.equal(board.a.closest, 8, 'a beaten side keeps its best instead');
  recordChallengeClosest('a', 4, true);
  assert.equal(board.a.darkClosest, 4);
});

test('the way to a token names cards that can be played for one', () => {
  const roster = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }];
  const say = (over) => lift(APP, 'tokenRouteHTML', { CHALLENGES: roster, byShelf: (l) => l.slice(), escapeHtml,
    challengeReturnReady: () => false, challengeUnlocked: (id) => id !== 'd', challengeRecord: (id) => rec({ defeated: id === 'a' }), ...over })
    .tokenRouteHTML().replace(/<[^>]+>/g, '');
  assert.equal(say(), 'beat B or C to earn one');
  assert.equal(say({ challengeReturnReady: (id) => id === 'c' }), 'C can be handed back for its token');
});

test('a hand back has one name everywhere a player meets it', () => {
  const page = app.slice(app.indexOf('function renderChallengeDetail('), app.indexOf('function startChallenge('));
  assert.doesNotMatch(page.replace(/\/\/.*$/gm, ''), /back on the shelf|return it|trade it back|eligible|challenge return/i);
  assert.match(GLOSSARY.find((g) => g.slug === 'token').defn, /hand it back/);
  assert.equal(plural(DARK_SIDE_IDS.length, 'dark side'), '27 dark sides');
});
