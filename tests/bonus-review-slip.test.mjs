// Spot the Slip, Correct the Slip, and Sing It Back: the words they deal, what the gap takes, the proof mark a
// page ends on, and the rows its line keeps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import * as B from '../js/bonus.js';
import { censorText, escapeHtml, mulberry32 } from '../js/util.js';
import { BONUS_ROUNDS, BONUS_SLIP_SECONDS, BONUS_FIX_SECONDS, CORRECT_THE_SLIP, BONUS_GAMES } from '../js/config.js';
import { verdictHalf, verdictMark } from '../js/verdictmark.js';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const app = read('../js/app.js'), css = read('../styles.css');
const all = JSON.parse(read('../data/songs.json')).flatMap((g) => g.songs.map((s) => ({
  ...s, album: g.album, lyrics: s.sections.flatMap((x) => x.lines).join('\n') })));
const songs = all.filter((s) => !B.ruthlessBar(s));
const ctx = B.buildWordFreq(all), lineIndex = B.buildLineIndex(all);
const slips = JSON.parse(read('../data/slips.json'));
const SPOT = BONUS_GAMES.find((g) => g.id === 'spot-the-slip'), SING = BONUS_GAMES.find((g) => g.id === 'sing-it-back');
const isSlipGame = (g) => /-the-slip$/.test(g.id);

/* ---------- What is dealt ---------- */

test('no swapped word gives itself away with a capital the real one does not have', () => {
  const { map, stale } = B.readSlipSwaps(slips, songs);
  assert.deepEqual(stale, []);
  const rows = [...map.values()].flat();
  assert.equal(rows.length, Object.values(slips).flat().length);
  for (const r of rows) assert.ok(!/^\p{Lu}/u.test(r.fake) || /^\p{Lu}/u.test(r.real), `${r.id}: ${r.fake} for ${r.real}`);
});

test('every word on a slip page can be tapped, hyphens and figures included', () => {
  const { map } = B.readSlipSwaps(slips, songs), dealt = new Set(), rng = mulberry32(3);
  let pages = 0, odd = 0;
  for (const song of songs) for (let i = 0; i < 12; i++) {
    const p = B.buildSlipPuzzle([song], map, lineIndex, rng, null, null, dealt);
    if (!p) break;
    dealt.add(p.id); pages++;
    for (const t of p.tokens) assert.equal(t.tappable, /[\p{L}\p{N}]/u.test(t.text), `${p.id}: ${t.text}`);
    odd += p.tokens.filter((t) => /\p{L}-\p{L}|\d/u.test(t.text)).length;
  }
  assert.ok(pages > 1400 && odd > 20, `${pages} pages, ${odd} hyphenated words and figures`);
});

// Every word one made-up line can be asked for.
function asked(word) {
  const song = { title: 'Zebra', album: 'Red', sections: [{ label: 'Verse 1', lines: [`Lantern compass ${word} harbor velvet meadow`] }] };
  const rng = mulberry32(7), got = new Set();
  for (let i = 0; i < 80; i++) got.add(B.buildBlankPuzzle([song], ctx, rng, 1).answer);
  return got;
}
test('Sing It Back never asks for glue, and no song runs dry for it', () => {
  for (const w of ['through', 'every', 'because', 'while', 'without', 'might', 'another', "'bout", "you'll", "won't", "wouldn't", "they've", "you’re", "there's", "let's"])
    assert.ok(!asked(w).has(w.replace(/^'/, '')) && asked(w).has('compass'), w);
  for (const w of ['someone', 'nothing', 'always', 'maybe', "sayin'", "nobody's"]) assert.ok(asked(w).has(w), `${w} is still worth remembering`);
  const rng = mulberry32(5);
  for (const s of songs) assert.ok(B.buildBlankPuzzle([s], ctx, rng, 20), s.title);
});

test('a word the player has starred out is never the answer, on any of the three', () => {
  const starred = (w) => censorText(w, true) !== w;
  const sworn = songs.filter((s) => censorText(s.lyrics, true) !== s.lyrics), rng = mulberry32(2);
  const deals = (hidden) => Array.from({ length: 400 }, () => B.buildBlankPuzzle(sworn, ctx, rng, 120, null, hidden).answer).filter(starred).length;
  assert.ok(deals(null) > 0, 'the setting is what keeps them out');
  assert.equal(deals(starred), 0);
  const { map: slipSwaps } = B.readSlipSwaps(slips, songs);
  const ids = (on) => lift(APP, 'slipsStarred', { slipSwaps, censor: (t) => censorText(t, on) }).slipsStarred();
  assert.equal(ids(false).size, 0);
  assert.ok(ids(true).size > 0);
  for (const id of ids(true)) assert.ok(starred([...slipSwaps.values()].flat().find((r) => r.id === id).real), id);
  // And an endless run that has spent every line starts again from the same bar.
  const env = { bonusRecentSongs: ['Mine'], onlyDealt: null, bonusGame: SPOT, isSlipGame, bonusSongs: () => songs, slipSwaps,
    slipDealt: new Set([...slipSwaps.values()].flat().map((r) => r.id)), slipsStarred: () => ids(true) };
  lift(APP, 'endlessReshuffle', env).endlessReshuffle();
  assert.deepEqual(env.slipDealt, ids(true));
});

/* ---------- What the gap takes ---------- */

test('another spelling, the same sound, and a contraction written out are the word she sings', () => {
  const takes = (typed, answer) => B.judgeBlank(typed, { answer }, ctx.freq);
  for (const [typed, answer] of [['thru', 'through'], ['tho', 'though'], ['learnt', 'learned'], ['burnt', 'burned'], ['mum', 'mom'],
    ['kind of', 'kinda'], ['sort of', 'sorta'], ['trying to', 'tryna'], ['trying', 'tryna'], ['hole', 'whole'], ['whole', 'hole'],
    ['brake', 'break'], ['piece', 'peace'], ['through', 'threw'], ['whose', "who's"], ['loose', 'lose'], ['breath', 'breathe'],
    ['we will', "we'll"], ['you would', "you'd"], ['you had', "you'd"], ['will not', "won't"], ['He will', 'He’ll'], ['there is', "there's"]])
    assert.equal(takes(typed, answer), true, `${typed} for ${answer}`);
  for (const [typed, answer] of [['we will', 'well'], ['he will', 'hell'], ['could', "couldn't"], ['thru', 'threw'], ['will', "won't"],
    ['would', "you'd"], ['piece', 'place'], ['mum', 'man']])
    assert.equal(takes(typed, answer), false, `${typed} for ${answer}`);
});

test('no impostor is taken as the word it stands in for', () => {
  for (const [title, rows] of Object.entries(slips)) for (const [, , , real, fake] of rows)
    assert.ok(B.blankExact(fake, { answer: fake }) && !B.blankExact(fake, { answer: real }), `${title}: ${fake} for ${real}`);
});

test('the charm for every word exact forgives a spelling and never a slip', () => {
  const exact = (typed, answer) => B.blankExact(typed, { answer });
  for (const [typed, answer] of [['saying', "sayin'"], ["sayin'", 'saying'], ['doing', "doin'"], ['goin’', 'going'], ['grey', 'gray'], ['okay', 'ok'], ['thru', 'through'], ['13', 'thirteen']])
    assert.equal(exact(typed, answer), true, `${typed} for ${answer}`);
  for (const [typed, answer] of [['wait', 'waiting'], ['till', 'until'], ['thin', 'thing'], ['mum', 'mom'], ['syaing', 'saying'], ['', 'saying']])
    assert.equal(exact(typed, answer), false, `${typed} for ${answer}`);
});

test('a word sung once is one she sings on no other lyric sheet, with a g or without', () => {
  const freq = new Map([['usin', 12], ['using', 1], ['calamitous', 1], ['wonderin', 1], ['wondering', 4], ['lantern', 2]]);
  const once = (answer) => B.blankSungOnce({ answer }, freq);
  assert.deepEqual(['calamitous', 'using', "wonderin'", 'lantern'].map(once), [true, false, false, false]);
});

function judge(name, { puzzle, typed, fixing = false, game = fixing ? CORRECT_THE_SLIP : SING }) {
  const said = [], env = { settingsPauseActive: false, bonusLocked: false, slipFixing: fixing, bonusPuzzle: puzzle, bonusGame: game, blankExactRun: true,
    bonusEnterHeldFor: '', bonusTimed: () => false, isFixRun: () => game === CORRECT_THE_SLIP, isSlipGame, performance: { now: () => 5000 }, clockTookLineAt: -Infinity,
    $: () => ({ value: typed }), bonusIndexes: () => ({ ctx }), blankExact: B.blankExact, judgeBlank: B.judgeBlank, blankSungOnce: B.blankSungOnce,
    escapeHtml, censor: (t) => t, unlock: (id) => said.push(id),
    settleBonusRound: (ok, detail, late = false) => { env.bonusLocked = true; Object.assign(env, { ok, detail, late }); } };
  lift(APP, ['bonusTimeout', 'judgeFix', 'judgeGap'], env)[name]();
  return Object.assign(env, { said });
}

test('the right word left standing in the gap is handed in when the clock runs out', () => {
  const sing = { answer: 'garden' }, fix = { realWord: 'familiar', fakeWord: 'sweet', twins: [{ word: 'tender', line: 'x' }] };
  for (const [puzzle, typed, fixing] of [[sing, 'garden', false], [sing, 'gardn', false], [fix, 'familiar', true], [fix, 'tender', true]]) {
    const page = judge('bonusTimeout', { puzzle: { ...puzzle }, typed, fixing });
    assert.deepEqual([page.ok, page.late], [true, false], typed);
    assert.equal(page.clockTookLineAt, 5000, 'and the Enter already on its way does not turn the page');
  }
  for (const [puzzle, typed, fixing] of [[sing, 'window', false], [sing, '', false], [fix, 'lovely', true], [fix, 'sweet', true], [fix, '', true]]) {
    const page = judge('bonusTimeout', { puzzle: { ...puzzle }, typed, fixing });
    assert.deepEqual([page.ok, page.late, page.detail], [false, true, ''], typed);
  }
});

test('a missed word that is sung once is named, so it is not read as the word that was written', () => {
  const once = [...ctx.freq].find(([w, n]) => n === 1 && w.length > 7 && !/ing?$/.test(w))[0];
  const miss = judge('judgeGap', { puzzle: { answer: once }, typed: 'terrible' });
  assert.equal(miss.detail, `<b>${once}</b>: the only time she sings it`);
  const right = judge('judgeGap', { puzzle: { answer: once }, typed: once });
  assert.equal(right.detail, 'the only time she sings it');
  assert.deepEqual(right.said, ['write-back-a-word-sung-only-once']);
});

/* ---------- The score, the clock, and the back cover ---------- */

test('a wrong fix is quoted back masked for a player who asked for it, as the gap of Sing It Back is', () => {
  const said = (on) => { let detail; const env = { settingsPauseActive: false, bonusLocked: false, slipFixing: true, $: () => ({ value: 'shit' }), escapeHtml, censor: (t) => censorText(t, on),
      bonusIndexes: () => ({ ctx }), blankExact: B.blankExact, judgeBlank: B.judgeBlank, bonusPuzzle: { fakeWord: 'hanging', realWord: 'holding' }, settleBonusRound: (ok, line) => { detail = [ok, line]; } };
    lift(APP, 'judgeFix', env).judgeFix(); return detail; };
  assert.deepEqual(said(false), [false, 'you wrote “<b>shit</b>”']);
  assert.deepEqual(said(true), [false, `you wrote “<b>${censorText('shit', true)}</b>”`]);
  assert.notEqual(censorText('shit', true), 'shit');
});

test('the find is counted as it is made, and once', () => {
  const env = { bonusTimed: () => false, isRuthlessRun: () => false, bonusEnded: false, chainPage: 0, chainRun: 0, chainNow: 0,
    bonusEndless: false, bonusGame: CORRECT_THE_SLIP, bonusScore: 4, slipFixing: false, bonusLocked: false, isFixRun: () => env.bonusGame === CORRECT_THE_SLIP };
  const { bonusScoreText } = lift(APP, 'bonusScoreText', env);
  const said = (over) => { Object.assign(env, over); return bonusScoreText(); };
  assert.equal(said({}), '4 points');
  assert.equal(said({ slipFixing: true }), '5 points');
  assert.equal(said({ bonusLocked: true, bonusScore: 6 }), '6 points', 'the settle has banked it by then');
  assert.equal(said({ bonusLocked: false, bonusScore: 0 }), '1 point');
  assert.equal(said({ bonusEndless: true, bonusScore: 3 }), '3 in a row');
  assert.equal(said({ bonusEndless: false, bonusGame: SPOT, slipFixing: false }), '3 correct');
  // On a narrow phone the line that says so breaks at its stop.
  assert.match(app, /found it\. <span class="nowrap">now write the real word<\/span>/);
  assert.match(css, /:is\([^)]*\.bg-ask\) \.nowrap \{ white-space: nowrap; \}/);
});

test("the line at the top quotes both of Correct the Slip's clocks, whichever of them is running", () => {
  for (const running of [BONUS_SLIP_SECONDS, BONUS_FIX_SECONDS]) {
    const { bonusRunLength } = lift(APP, 'bonusRunLength', { bonusSeconds: () => running, BONUS_ROUNDS, BONUS_SLIP_SECONDS, BONUS_FIX_SECONDS, CORRECT_THE_SLIP });
    assert.equal(bonusRunLength(CORRECT_THE_SLIP)[1], '20 seconds, then 15');
    assert.equal(bonusRunLength(SPOT)[1], `${running} seconds each`);
  }
  assert.match(app, /bonusEndless \? "endless pages" : `\$\{BONUS_ROUNDS\} pages`\} · \$\{bonusRunLength\(bonusGame\)\[1\]\} · bonus game`/);
});

function settle(game, { correct, fixing = false }) {
  const el = () => { const on = new Set(); return { on, textContent: '', innerHTML: '', style: {}, value: '', classList: { add: (c) => on.add(c), contains: (c) => on.has(c) },
    querySelectorAll: () => [], querySelector: (s) => (s === '.bg-slip-head' ? head : null), addEventListener() {} }; };
  const head = { on: new Set(), classList: { add: (c) => head.on.add(c) } }, els = {}, calls = [];
  const env = { $: (id) => (els[id] ??= el()), escapeHtml, censor: (t) => t, settings: { autoAdvance: false }, bonusGame: game, isSlipGame, isFixRun: () => game === CORRECT_THE_SLIP,
    slipFixing: fixing, bonusLocked: false, bonusEndless: false, bonusDead: false, bonusRound: 1, BONUS_ROUNDS, bonusScore: 0, bonusLog: [], ruthlessShown: 0, ruthlessLensId: null,
    nashvillePassed: false, signsTurned: false, SONG_ERA_AT_REVEAL: new Set(), bonusTimed: () => false, shortAlbum: (a) => a, bonusPageScore: () => 0,
    bonusPuzzle: { song: { title: 'Wildest Dreams', album: '1989' }, answer: 5, fakeWord: 'sweet', realWord: 'familiar' },
    asSentence: (t) => `${t}.`,
    verdictMark, verdictHalf, verdictMarkup: (a, b, c) => a + b + c, bonusAnswerCard: () => '<card>', bonusBannerText: () => 'said', turnSlip: () => '', isRuthlessRun: () => false,
    strikeSlip: (i) => calls.push(i), bonusScoreText: () => '', performance: { now: () => 0 } };
  for (const f of ['stopBonusClock', 'playSound', 'hideBonusDropdown', 'foldBonusPageCharms', 'paintSongEra', 'resetLyricReveals', 'seatVerdict', 'holdRows', 'fitRows']) env[f] ??= () => {};
  lift(APP, ['settleBonusRound', 'bonusAnswerSaid'], env).settleBonusRound(correct, '');
  return { log: env.bonusLog[0], gap: els.bonusBlank, verdict: els.bonusFeedback.innerHTML, struck: calls, named: head.on.has('is-named') };
}

test('both sides end on the sheet corrected, with the word she sings on the back cover', () => {
  for (const game of [SPOT, CORRECT_THE_SLIP]) for (const correct of [true, false]) {
    const page = settle(game, { correct });
    assert.deepEqual(page.struck, [5], 'the impostor is struck whichever way the page went');
    assert.equal(page.gap.textContent, 'familiar');
    assert.ok(page.gap.on.has(correct ? 'is-got' : 'is-answer') && page.named);
    assert.equal(page.log.note, 'familiar');
    assert.doesNotMatch(page.verdict, /vmark-half/);
    // Listened to, the page is only as finished as its verdict: the word is written in the line above it.
    assert.match(page.verdict, correct ? /<\/div><span class="sr-only">\. She sings familiar, in Wildest Dreams\.<\/span>/
                                       : /<\/div><span class="sr-only">\. The slip was sweet\. She sings familiar, in Wildest Dreams\.<\/span>/);
  }
  // A page found first was struck at the find.
  assert.deepEqual(settle(CORRECT_THE_SLIP, { correct: true, fixing: true }).struck, []);
  assert.doesNotMatch(app, /was the slip|found, not fixed<|note: isFixRun/);
});

test('the song laid unseen over a slip page is not read out with the question', () => {
  const lines = { '.bg-sheet-title': 'Haunted', '.bg-line': 'Something keeps me hanging' };
  const page = { cloneNode: () => ({ querySelectorAll: (sel) => sel.split(', ').filter((s) => lines[s]).map((s) => ({ getAttribute: () => null, textContent: lines[s] })),
    querySelector: (sel) => (sel === '.bg-slip-head .bg-sheet' ? { remove() { delete lines['.bg-sheet-title']; } } : null) }) };
  assert.equal(lift(APP, 'bonusQuestionSaid', { $: () => page, bonusPuzzle: {}, censor: (t) => t, asSentence: (t) => `${t}.` }).bonusQuestionSaid(), 'Something keeps me hanging.');
});

test('found and not fixed wears the half mark on the page as on the back cover', () => {
  const half = settle(CORRECT_THE_SLIP, { correct: false, fixing: true });
  assert.equal(half.log.half, true);
  assert.match(half.verdict, /<div class="banner bad"><svg class="vmark vmark-half inl"/);
  assert.doesNotMatch(half.verdict, /class="vmark vmark-bad/);
  const mark = verdictHalf('inl');
  assert.deepEqual([...mark.matchAll(/<path class="vmark-(good|bad)"/g)].map((m) => m[1]), ['good', 'good', 'bad', 'bad']);
  const ids = [...mark.matchAll(/mask id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, 4);
  for (const id of ids) assert.ok(mark.includes(`url(#${id})`));
});

/* ---------- The line on the page ---------- */

// A line on paper `paper` wide, its words `widths`, broken where the browser would: greedily, or where a br stands.
function line(widths, paper) {
  const kids = [], on = new Set();
  const word = (w) => ({ w, getClientRects: () => [{ left: left(kids.filter((k) => k.w).findIndex((k) => k.w === w)) }], before: (br) => kids.splice(kids.findIndex((k) => k.w === w), 0, br) });
  const broken = () => { const rows = [[]]; let x = 0;
    for (const k of kids) { if (k.br) { rows.push([]); x = 0; continue; } if (!on.has('is-pinned') && x && x + k.w.n > paper) { rows.push([]); x = 0; } rows.at(-1).push(k.w.n); x += k.w.n; }
    return rows; };
  const left = (i) => { let at = 0; for (const r of broken()) { if (i < at + r.length) return r.slice(0, i - at).reduce((a, b) => a + b, 0); at += r.length; } };
  widths.forEach((n) => kids.push(word({ n })));
  return { widths: (i, n) => { kids.filter((k) => k.w)[i].w.n = n; }, rows: () => broken().map((r) => r.length), children: { [Symbol.iterator]: () => kids.filter((k) => k.w)[Symbol.iterator]() },
    clientWidth: paper, get scrollWidth() { return Math.max(...broken().map((r) => r.reduce((a, b) => a + b, 0))); },
    classList: { contains: (c) => on.has(c), add: (c) => on.add(c), remove: (c) => on.delete(c) },
    querySelectorAll: () => kids.filter((k) => k.br).map((k) => ({ remove: () => kids.splice(kids.indexOf(k), 1) })) };
}
test('a line keeps the rows it was dealt on until one of them runs off the paper', () => {
  const page = line([60, 60, 60, 60, 60], 200);
  const env = { rowWatch: { observe() {}, disconnect() {} }, document: { createElement: () => ({ br: true }) },
    $: () => ({ querySelector: (s) => (s === '.bg-line' || page.classList.contains('is-pinned') ? page : null) }) };
  const { holdRows, fitRows } = lift(APP, ['holdRows', 'fitRows'], env);
  assert.deepEqual(page.rows(), [3, 2]);
  holdRows();
  page.widths(1, 30); page.widths(0, 20);
  fitRows();
  assert.deepEqual(page.rows(), [3, 2], 'a shorter word pulls nothing up');
  page.widths(4, 130);
  fitRows();
  assert.deepEqual(page.rows(), [3, 2], 'and one that still fits pushes nothing down');
  page.widths(1, 160);
  fitRows();
  assert.deepEqual(page.rows(), [2, 2, 1], 'one that does not is dealt again');
  assert.ok(page.classList.contains('is-pinned'));
  page.widths(1, 260);
  fitRows();
  assert.ok(!page.classList.contains('is-pinned'), 'a word wider than the paper is left to fold by itself');
});

test('the impostor is struck with its punctuation left to the word beside it', () => {
  const hit = { classList: { add() {} }, innerHTML: '' };
  const env = { $: () => ({ querySelector: () => hit }), escapeHtml, GAP_SAID: '', verdictStrike: () => '',
    bonusPuzzle: { fakeWord: 'drinking', tokens: [{ text: 'was' }, { text: '(drinking,' }] } };
  lift(APP, 'strikeSlip', env).strikeSlip(1);
  assert.match(hit.innerHTML, /^\(<s class="bg-struck">drinking<\/s><span class="bg-blank bg-fix-gap" id="bonusBlank"><\/span>,$/);
  // The space belongs to the struck word, so none is left between the gap and its comma.
  assert.match(css, /\.bg-struck \{[^}]*margin-right/);
  assert.doesNotMatch(css.match(/\n {2}\.bg-word\.is-found \{ display[^}]*\}/)[0], /gap/);
});

test('in context opens round the line on the page, and lights nothing in the other lines', () => {
  const put = {}, page = { insertAdjacentHTML: (at, html) => { put[at] = html; } };
  const entry = { id: 'lyric-reveal-1', beforeId: 'b', afterId: 'a', model: { before: [{ text: 'one <i>' }], after: [{ text: 'two' }, { text: 'three' }] } };
  const env = { $: () => ({ querySelector: () => page }), lyricRevealEntry: () => entry, lyricRevealActions: () => '<acts>', albumColor: () => '#123', escapeHtml, censor: (t) => t };
  const html = lift(APP, 'slipContext', env).slipContext({ song: { album: '1989' }, realWord: 'w', realLine: 'l' });
  assert.equal(put.beforebegin, '<div class="bg-around bg-around--before" id="b" data-context-of="lyric-reveal-1" hidden><div class="lc-line">one &lt;i&gt;</div></div>');
  assert.equal(put.afterend, '<div class="bg-around bg-around--after" id="a" data-context-of="lyric-reveal-1" hidden><div class="lc-line">two</div><div class="lc-line">three</div></div>');
  assert.match(html, /^<div class="bg-context" data-lyric-reveal="lyric-reveal-1"[^>]*><acts><\/div>$/);
  assert.match(app, /document\.querySelectorAll\(`\[data-context-of="\$\{reveal\.dataset\.lyricReveal\}"\]`\)/);
});

test('a phone gives each word a thumb of height, until the writing line needs the room', () => {
  const block = css.match(/@media \(max-width: 640px\), \(max-height: 560px\) and \(pointer: coarse\) \{\n {4}\.bg-word \{[^}]*\}\n {4}\.bg-line:has\(~ \.bg-write\) \.bg-word \{[^}]*\}/)[0];
  assert.match(block, /44px - 1\.25em/);
  assert.match(css, /\[data-bonus-game\$="-the-slip"\] \{ min-height: 540px; \}/);
  // The wrong tap is a colour of the page's own ink, so it shows at night as by day.
  assert.match(css, /\n {2}\.bg-word\.is-wrong \{ color: color-mix\(in srgb, var\(--ink\)/);
});
