// Regression tests for the December 21 sweep of the saved cards, the Challenges, Album Focus, track
// and guest pages and the results strand. Each one fails on the code as it stood before the fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';

// A ruler for the card builders, which measure with a canvas: every glyph is a fixed share of the
// type size, near enough to Caveat's and Courier Prime's own averages.
globalThis.document ??= {
  documentElement: {},
  querySelector: () => null,
  createElement: () => ({ getContext: () => ({
    font: '',
    measureText(text) {
      const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]);
      return { width: Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42) };
    },
  }) }),
};
const { buildCardSVG } = await import('../js/braceletcard.js');
const { buildBackSVG } = await import('../js/backcard.js');

const DAY = { ink: '#2b2722', inkSoft: '#6f675a', paper: '#f5efe1', paperEdge: '#efe7d4', bead: '#c8951f', margin: '#b55', rule: '#ddd' };
const NIGHT = { ...DAY, ink: '#ece5d6', inkSoft: '#9d947f', paper: '#2b241b' };
const FOOTER = 'December 19, 2026';
const card = (over = {}) => buildCardSVG({
  vars: DAY, title: 'Classic Game',
  braceletMarkup: '<svg viewBox="0 0 520 132"></svg>', headline: [{ v: '12/13', l: 'strung' }], stats: [], footer: FOOTER, ...over,
}, '');

/* ---------- the saved bracelet card ---------- */

test('a long signature does not cost the saved card its web address', () => {
  const name = 'Bartholomew Longname';   // twenty letters, the most the notebook takes
  const svg = card({ signature: name, heartHands: '<svg width="52" height="42"></svg>' });
  assert.ok(svg.includes(FOOTER) && svg.includes('>swiftassociation.com</text>'), 'the address was cut off the end of the line');
  assert.ok(svg.includes(`>${name}</text>`), 'and the name is still whole');
  assert.match(card({ signature: 'Corey' }), /font-size="34" fill="#a9791f">Corey/, 'a short name keeps its size');
});

test('a dark side saved from the night page is marked in the ink the night page uses', () => {
  const chip = (over) => /fill="([^"]+)"\/><text[^>]*fill="([^"]+)">DARK SIDE/.exec(card({ dark: true, ...over })).slice(1);
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const [, ink, stock] = /\n  \.dark-label \{[^}]*color: (#\w+);[^]*?--dl-stock, (#\w+)\)/.exec(css);
  const [, nightStock, nightInk] = /dark"\] \.dark-label \{ --dl-stock: (#\w+); color: (#\w+); \}/.exec(css);
  assert.deepEqual(chip({}), [stock, ink]);
  assert.deepEqual(chip({ night: true, vars: NIGHT }), [nightStock, nightInk], 'the day chip sinks into the night paper');
});

/* ---------- the saved back cover ---------- */

const back = (over = {}) => buildBackSVG({
  vars: DAY, name: 'Name That Song', kicker: 'lyric in, title out', remark: 'a clean copy',
  score: '7', scoreSub: '/10', foot: 'best 7 / 10', footer: FOOTER,
  tracks: [{ n: 1, ok: true, title: 'Babylon' }, { n: 2, ok: false, title: 'Opalite' }], ...over,
}, '');

test('a back cover saved at night is still written in ink on its cream card', () => {
  const night = back({ night: true, vars: NIGHT });
  const inkOf = (text) => new RegExp(`fill="([^"]+)"[^>]*>${text}`).exec(night)[1];
  for (const text of ['Name That Song', 'a clean copy', '7<', 'Babylon', 'Opalite', 'best 7'])
    assert.ok(['#2b2722', '#6f675a'].includes(inkOf(text)), `${text} was written in ${inkOf(text)} on cream`);
  assert.equal(inkOf('December 19'), NIGHT.inkSoft, 'the page behind the card is the night page');
  const look = (theme) => lift(APP, 'pictureLook', { document: { documentElement: { dataset: { theme } }, body: { dataset: {} }, querySelector: () => null }, getComputedStyle: () => ({}), settings: {} }).pictureLook();
  assert.deepEqual([look('dark').night, look('light').night], [true, false]);
});

test('a long signature on a back cover stops short of the date line', () => {
  const svg = back({ signature: 'Bartholomew Longname', heartHands: '<svg width="52" height="42"></svg>' });
  const foot = [...svg.matchAll(/<text x="([\d.]+)"[^>]*text-anchor="end" font-family="Courier Prime"[^>]*font-size="([\d.]+)"[^>]*>([^<]+)/g)].filter((m) => [FOOTER, 'swiftassociation.com'].includes(m[3]));
  const hands = /<svg x="([\d.]+)" y="[\d.]+" width="(\d+)"/.exec(svg.slice(svg.indexOf('Bartholomew Longname</text>')));
  assert.equal(foot.length, 2, 'the day and the address');
  for (const [, right, size, words] of foot) {
    const left = +right - Array.from(words).length * +size * 0.6, ends = +hands[1] + +hands[2];
    assert.ok(ends < left, `the name ran to ${ends} and ${words} starts at ${Math.round(left)}`);
  }
});

/* ---------- what the saved card says ---------- */

// The card's chips for a finished run, as "value label" strings, headline first.
function cardChips(over) {
  const env = { window: {}, document: { documentElement: { dataset: {} }, body: { dataset: {} } }, settings: {}, $: () => ({ innerHTML: '' }),
    Date, TOTAL_ROUNDS: 13, todayKey: () => '2026-12-21', GAMETYPE_LABELS: { classic: 'Classic' }, GUESTS: [{ id: 'g', name: 'A Guest' }],
    roundResults: Array(13).fill(true), roundTimes: Array(13).fill(4), gameTimedRounds: 13, gameTimeSum: 52, verseBonus: 6, hintsUsed: 0,
    currentMode: { label: 'Normal', seconds: 10 }, customInfinite: () => false, customSessionLen: 13, customPreset: null,
    challengeCard: null, currentChallenge: null, focusAlbum: null, guestRunId: null, ruthlessCard: null, dailyResultIsSealed: () => false,
    fmtTime: (s) => `0:${s}`, fmtClock: () => '', ...over };
  const { buildCardMeta } = lift(APP, ['buildCardMeta', 'tallyTime', 'relaxedStopwatch', 'verseRuleActive', 'inkRuleActive'], env);
  const meta = buildCardMeta();
  return [...meta.headline, ...meta.stats].map((c) => `${c.v} ${c.l}`);
}

test('a saved card keeps the time and the verse bonus its results page printed', () => {
  const runs = {
    classic: { gameType: 'classic' },
    relaxed: { gameType: 'classic', currentMode: { label: 'Relaxed', seconds: 0 }, gameTimedRounds: 0, gameTimeSum: 0 },
    infinite: { gameType: 'infinite' }, album: { gameType: 'album', focusAlbum: 'Red' }, guest: { gameType: 'guest', guestRunId: 'g' },
    custom: { gameType: 'custom' },
    challenge: { gameType: 'challenge', challengeCard: { name: 'Title...?', score: 13, total: 13, won: true, secs: 52, ink: null } },
  };
  for (const [name, run] of Object.entries(runs)) {
    const chips = cardChips(run);
    assert.ok(chips.includes('0:52 time taken'), `${name} lost its time: ${chips.join(', ')}`);
    assert.ok(chips.includes('+6 verse bonus'), `${name} lost its verse bonus: ${chips.join(', ')}`);
  }
  // Except on the two cards made of nothing but lines, whose results page leaves the bonus out as well.
  for (const rule of ['verse', 'ink']) {
    const chips = cardChips({ ...runs.challenge, currentChallenge: { rule } });
    assert.ok(!chips.some((c) => /verse bonus/.test(c)), `${rule}: ${chips.join(', ')}`);
  }
  const ruthless = cardChips({ gameType: 'ruthless', ruthlessCard: { lens: 'Chorus', secs: 90, named: 8, pages: 10 } });
  assert.ok(!ruthless.some((c) => /verse bonus/.test(c)), 'a Ruthless run sings nothing; the bonus was the last run\'s');
  assert.ok(!cardChips({ gameType: 'classic', verseBonus: 0 }).some((c) => /verse bonus/.test(c)));
});

/* ---------- Track by Track and the results strand ---------- */

test('finishing a Track by Track sheet brings the time to the player', () => {
  const calls = [];
  const env = { performance, ruthlessStart: 0, trackSheet: { album: 'Red' }, motionReduced: () => true,
    recordTrackRun: () => ({}), snapTrackGrid: () => calls.push('snap'), $: () => ({ style: {}, prepend() {}, addEventListener() {} }),
    document: { body: { classList: { add() {} } }, createElement: () => ({ querySelector: () => null, querySelectorAll: () => [{ textContent: '0:31.22' }] }) },
    focusScreen: (name) => calls.push('focus ' + name), window: { scrollTo: (o) => calls.push('scroll ' + o.top) } };
  lift(APP, ['endTrackRun', 'closeTrackSheet'], env).endTrackRun();
  assert.deepEqual(calls, ['snap', 'focus bonusplay', 'scroll 0'], 'the sheet was left at its last track with its result off the top');
});

test('a Ruthless card restrings its bracelet when the album palette is switched', () => {
  const drawn = [];
  const env = { finishedStrand: { results: [true], albums: ['Red'], opts: { colors: 'old', total: 10 } }, dailyResultIsSealed: () => false,
    screens: { results: { classList: { contains: (c) => c === 'rl-end' || c === 'active' } } }, albumPalette: () => 'new',
    braceletMemoryOpen: () => false, postmarkAt: 'then', setBraceletMemoryOpen: () => {}, $: () => null, recapPool: ['the run\'s own songs'],
    renderFinishedBracelet: (r, a, opts) => drawn.push(opts) };
  lift(APP, 'repaintFinishedBracelet', env).repaintFinishedBracelet();
  assert.deepEqual(drawn, [{ colors: 'new', total: 10, pool: ['the run\'s own songs'], postmarkAt: 'then' }], 'the strand on the card kept the old colours');
});

test('the track being written is scrolled clear of the writing line stuck over the foot of the window', () => {
  let margin = null;
  const row = { style: {}, offsetHeight: 32, scrollIntoView() { margin = this.style.scrollMarginBottom; } };
  const env = { isTrackRun: () => true, bonusEnded: false, keyboardInset: '0px', motionReduced: () => true,
    $: () => ({ querySelector: (sel) => (sel === '.tbt-pen' ? { offsetHeight: 91 } : row) }) };
  lift(APP, 'showTrackRow', env).showTrackRow();
  assert.equal(margin, '123px', 'the row was brought to the window edge, under the line or in the fade above it');
  lift(APP, 'showTrackRow', { ...env, keyboardInset: '283px' }).showTrackRow();
  assert.equal(margin, '406px', 'the row was left behind the keyboard');
  assert.match(readFileSync(new URL('../js/app.js', import.meta.url), 'utf8'), /focusTrackInput\(\);\n  showTrackRow\(\);\n\}/, 'an answer no longer walks the sheet on');
});
