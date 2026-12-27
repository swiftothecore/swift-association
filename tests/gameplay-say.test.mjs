// What the page says: the word in the verdict's sentence, the counts under it, the help under the line,
// and the one line a screen reader is given.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { wordRegex } from '../js/match.js';
import { escapeHtml } from '../js/util.js';

const APP = '../../js/app.js';
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const app = read('js/app.js'), css = read('styles.css'), html = read('index.html');
const plain = (h) => h.replace(/<[^>]+>/g, '');

/* ---------- the word ---------- */

test('the sentence takes the form the card marks, written as a sentence would write it', () => {
  const { sungForm } = lift(APP, ['sungForm', 'matchedVariant'], { effectiveStrict: () => false, wordRegex, censor: String });
  assert.equal(sungForm('Writing in the hand', 'write'), 'writing');
  assert.equal(sungForm("Dancin' round the hall", 'dance'), "dancin'", 'the apostrophe the mark stops short of');
  assert.equal(sungForm('All the Septembers', 'September'), 'Septembers', 'a month keeps its capital');
  assert.equal(sungForm('Write it, then keep writing', 'write'), '', 'a line with the word itself has no form to show');
});

test('L.A. is printed with both its dots, everywhere, and filed without the last', () => {
  const { printedWord } = lift(APP, 'printedWord', {});
  assert.deepEqual(['L.A', 'love', "don't"].map(printedWord), ['L.A.', 'love', "don't"]);
  const lists = [JSON.parse(read('data/words.json')), ...readdirSync(new URL('../data/guests/', import.meta.url)).map((f) => JSON.parse(read(`data/guests/${f}`)).words)];
  const dotted = new Set(lists.flatMap((l) => JSON.stringify(l).match(/"[^"]*\.[^"]*"/g) || []));
  assert.deepEqual([...dotted], ['"L.A"'], 'another word with a dot in it needs a line in printedWord');
  assert.doesNotMatch(app, /escapeHtml\((?:censor\()?currentWord\)/, 'a label prints the word through printedWord');
});

/* ---------- the counts ---------- */

test('the fold says how many others would have done after a right answer, and only the rest after a miss', () => {
  const fold = (n, right, over = {}) => {
    const env = { moreSongsAllowed: () => true, MORE_EXAMPLES_BATCH: 12, MORE_CHEV: '', activeCorpus: 'guest', moreSongRow: () => '', nextLyricRevealId: () => 'x', escapeHtml,
      titleProofActive: () => false, pageLeavesSongsOut: () => false, ...over };
    const block = lift(APP, ['moreSongsBlock', 'moreLeftLabel'], env).moreSongsBlock(Array.from({ length: n }, (_, i) => ({ title: `${i}` })), [], 'love', right);
    return [...block.matchAll(/class="ctl-lab">([^<]*)</g)].map((m) => m[1]);
  };
  assert.deepEqual(fold(157, true), ['157 other songs sing it', 'show 12 more · 145 left']);
  assert.deepEqual(fold(17, true, { pageLeavesSongsOut: () => true }), ['17 other songs fit the page', 'show the last 5']);
  assert.deepEqual(fold(1, true), ['one other song sings it']);
  assert.deepEqual(fold(13, false), ['13 more songs', 'show the last one']);
  assert.deepEqual(fold(1, false), ['one more song']);
});

test('the count beside a drawing is words, not a mark out of eighty', () => {
  const { waveProof } = lift(APP, 'waveProof', {});
  assert.equal(plain(waveProof({ svg: '', hits: 1, lines: 30 }, 'c')), 'in 1 of 30 lines');
  assert.equal(plain(waveProof({ svg: '', hits: 0, lines: 82 }, 'c')), '0 of 82 lines', 'no "in" under a song that never sings it');
  assert.doesNotMatch(app, /<\/b> \/ \$\{\w+\.lines\} lines/);
});

test("a right answer on a Red page is marked in Fearless's gold, in all four palettes", () => {
  const marks = (selector) => { const at = css.indexOf(`  ${selector} `), rule = css.slice(at, css.indexOf('}', at)); assert.ok(at > 0, selector);
    return ['--highlighter', '--bead'].map((k) => rule.match(new RegExp(`${k}:([^;]+);`))[1]); };
  for (const p of ['body', ':root[data-theme="dark"] body', 'body[data-contrast="high"]', ':root[data-theme="dark"] body[data-contrast="high"]'])
    assert.deepEqual(marks(`${p}[data-era="red"] #feedback:has(.vw-good, .banner.good)`), marks(`${p}[data-era="gold"]`), p);
});

/* ---------- the help under the line ---------- */

test('the help is whole sentences while any part of it is still being taught, and then one sentence', () => {
  const hint = { dataset: {} };
  const line = (seen, segs) => {
    lift(APP, ['applyInputHints', 'typeHintTier'], { $: (id) => (id === 'gameHint' ? hint : { classList: { toggle() {} } }), phoneViewport: () => false, hintTier: 0, hintsAllowed: () => false,
      typeHintSegments: () => segs, typeHintSeen: (id) => seen[id] || 0, TYPE_HINT_FULL_PAGES: 8, TYPE_HINT_SHORT_PAGES: 30 }).applyInputHints();
    return hint.hidden ? null : hint.innerHTML.split('</span><span class="hint-bit">').map(plain);
  };
  const top = { id: 'top', full: 'Press Enter.', short: 'Enter for the top match' }, verse = { id: 'verse', full: 'Or sing the line.', short: 'or sing the line' };
  assert.deepEqual(line({}, [top, verse]), ['Press Enter.', 'Or sing the line.']);
  assert.deepEqual(line({ top: 9 }, [top, verse]), ['Press Enter.', 'Or sing the line.'], 'never a short part beside a sentence');
  assert.deepEqual(line({ top: 9, verse: 9 }, [top, verse]), ['Enter for the top match, or sing the line']);
  assert.deepEqual(line({ top: 30 }, [top, verse]), ['Sing the line.'], 'nothing to be the other half of');
  assert.deepEqual(line({ top: 30, verse: 9 }, [top, verse]), ['sing the line']);
  assert.equal(line({ top: 30, verse: 30 }, [top, verse]), null);
});

/* ---------- out loud ---------- */

const listOf = app.match(/const SAID_ALOUD = \[([\s\S]*?)\];/)[1].match(/"[^"\n]+"/g).map((s) => s.slice(1, -1)).filter((s) => s[0] === '.');

function aloud(parts, { more = false, whose = null, tally = '1 correct so far.' } = {}) {
  const el = ([cls, text, title]) => ({ cls, textContent: text, matches: (sel) => sel.split(', ').includes(`.${cls}`), getAttribute: () => null,
    querySelector: () => (title ? {} : null), cloneNode: () => ({ textContent: text, querySelectorAll: () => [] }) });
  const all = parts.map(el), named = parts.find((p) => p[3]);
  const fb = { querySelectorAll: (sel) => all.filter((x) => x.matches(sel)),
    querySelector: (sel) => (sel === '.more-songs' ? more : named ? { textContent: named[3] } : null) };
  const out = {};
  lift(APP, 'sayVerdict', { SAID_ALOUD: listOf, srTally: tally, $: (id) => (id === 'feedback' ? fb : out), whoseLineRuleActive: () => !!whose,
    document: { querySelector: () => (whose ? el(['whose-song', whose]) : null) } }).sayVerdict();
  return out.textContent;
}

test('a verdict is said in one line: its sentence, the songs by name, what it cost, and the score', () => {
  assert.equal(aloud([['vw-say', 'cardigan never sings away', true], ['vw-had', 'one life left'], ['vw-count-say', '81 songs do'], ['song-title', 'Mine'], ['song-title', 'End Game'], ['song-title', 'august']],
    { more: true, tally: '1 named so far.' }), 'cardigan never sings away. 81 songs do, such as Mine, End Game, and august. One life left. 1 named so far.');
  assert.equal(aloud([['vw-say', 'the page ran out on hero'], ['vw-count-say', 'two songs sing it'], ['song-title', 'Long Live'], ['song-title', 'Superman']]),
    'The page ran out on hero. Two songs sing it: Long Live and Superman. 1 correct so far.');
  assert.equal(aloud([['vw-say', 'Mine sings home', true, 'Mine'], ['song-title', 'Mine']]), 'Mine sings home. 1 correct so far.', "a right answer's own card is not a second song");
  assert.equal(aloud([['banner', "that's the one"], ['song-title', 'False God']]), "That's the one: False God. 1 correct so far.");
  assert.equal(aloud([['banner', 'one of three wasn’t enough'], ['vw-count-say', 'nine songs sing it'], ['red-note', 'you named'], ['song-title', 'Mine'], ['red-note', 'you could also have named'], ['song-title', 'Style']], { more: true }),
    'One of three wasn’t enough. Nine songs sing it. You named: Mine. You could also have named: Style. 1 correct so far.');
  assert.equal(aloud([['banner', 'not that one']], { whose: 'Karma' }), 'Not that one. The line is from Karma. 1 correct so far.');
});

test('every note the line is read from is still drawn, and nothing else on the page reads the verdict out', () => {
  const classes = listOf.join(', ').split(', ').map((c) => c.slice(1));
  assert.ok(classes.length > 15);
  for (const c of classes) assert.match(app, new RegExp(`class="(?:[^"]* )?${c}[ "$]`), c);
  assert.doesNotMatch(html.match(/<div id="feedback"[^>]*>/)[0], /aria-live/);
  assert.match(html, /<p id="srVerdict" class="sr-only" aria-live="polite">/);
  assert.match(app, /\["feedback", "srVerdict", "srStatus", "srTimer"\]\.includes\(el\.id\)/, 'a card over the page leaves the verdict its voice');
});

test('a new page says where it is, and leaves the score to the verdict', () => {
  const run = (over) => {
    const sr = { textContent: '' }, env = { $: (id) => (id === 'srStatus' ? sr : { classList: { toggle() {} } }), gameType: 'classic', currentMode: { label: 'Normal', seconds: 10 }, runBestPage: 0, runCarry: null,
      round: 1, roundResults: [], roundAlbums: [], lives: 3, customInfinite: () => false, surviveRuleActive: () => false, currentChallenge: null, BRACELET_ROW_CAP: 13, TOTAL_ROUNDS: 13, sessionRounds: () => 13,
      plural: (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, braceletFilledCount: () => 0, srTally: '', ...over };
    lift(APP, 'renderBracelet', env).renderBracelet();
    return [sr.textContent, env.srTally];
  };
  assert.equal(run({})[0], 'Page 1 of 13. Normal, 10 seconds a page.');
  assert.equal(run({ gameType: 'daily' })[0], 'Page 1 of 13. The Daily, 10 seconds a page.');
  assert.equal(run({ gameType: 'challenge' })[0], 'Page 1 of 13.', 'its own card has said the terms');
  assert.equal(run({ round: 2, roundResults: [true] })[0], 'Page 2 of 13.');
  assert.deepEqual(run({ round: 2, roundResults: [true, false] }), ['', '1 correct so far.'], 'the verdict: the status line is left alone');
  assert.deepEqual(run({ gameType: 'infinite', round: 2, roundResults: [true, false], lives: 2 }), ['', '1 named so far.'], 'the verdict says the lives itself');
  assert.equal(run({ gameType: 'infinite', round: 3, roundResults: [true, false], lives: 2 })[0], 'Page 3. 2 lives left.');
});
