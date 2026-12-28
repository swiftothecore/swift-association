// Nashville, Running Order, and The Capitals, the three zines that ask for a fact rather than a lyric, and the
// two songs the shelf deals in more than one cut.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as bonus from '../js/bonus.js';
import * as C from '../js/config.js';
import { dealGoal, bonusDealTerms } from '../js/dealcard.js';
import { verdictMark } from '../js/verdictmark.js';
import { escapeHtml, mulberry32, normalizeLyric, normalizeTitle } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const json = (f) => JSON.parse(read(`data/${f}`));
const app = read('js/app.js'), css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const songs = json('songs.json').flatMap(({ album, songs: list }) => list.map((s) => ({
  ...s, album, lyrics: s.sections.flatMap((x) => x.lines || []).join('\n') })));
const shelf = songs.filter((s) => !bonus.ruthlessBar(s));
const byTitle = (t) => { const s = songs.find((x) => x.title === t); assert.ok(s, t); return s; };
const tracks = bonus.buildTrackIndex(songs);
const messages = new Map(Object.entries(json('secret-messages.json'))
  .flatMap(([album, rows]) => Object.entries(rows).map(([title, message]) => [title, { album, message }])));
const game = (id) => C.BONUS_GAMES.find((g) => g.id === id);
const plain = (html) => String(html).replace(/<br>/g, ' / ').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ');
const albumInWords = (a) => (a === 'Taylor Swift' ? 'her debut album' : a);
const countWord = (n) => ['no', 'one', 'two', 'three'][n] || String(n);
// One-liners, which lift() cannot cut out of the file.
const net = { bonusNet: (g) => !!g && g.id === 'nashville', bonusTimed: (g) => !!(g && g.timed),
  bestOfText: (g, best) => (g.id === 'nashville' ? `${best}` : `${best} / 10`), countWord };

/* ---------- Nashville: what a wrong call costs ---------- */

// "rwp": a page called right, one called wrong, one passed.
const log = (hows) => [...hows].map((h, i) => ({ n: i + 1, title: `Page ${i + 1}`, note: 'hers', ok: h === 'r', passed: h === 'p' }));
const scoreOf = (hows) => log(hows).reduce((sum, t) => sum + (t.ok ? 1 : t.passed ? 0 : C.NASHVILLE_WRONG), 0);

test('a pass beats a guess, and only a call you would get right two times in three breaks even', () => {
  const worth = (q) => q + (1 - q) * C.NASHVILLE_WRONG;
  assert.ok(worth(1 / 2) < 0, 'a coin');
  assert.ok(Math.abs(worth(2 / 3)) < 1e-9);
  assert.ok(worth(0.7) > 0);
});

test('every place that names the price names the one that is charged', () => {
  const price = countWord(-C.NASHVILLE_WRONG);
  assert.match(game('nashville').blurb, new RegExp(`Wrong costs ${price}\\. Passing costs nothing\\.`));
  const page = (bonusRound, bonusEndless = false) => {
    const body = { innerHTML: '', querySelectorAll: () => [] };
    lift(APP, 'renderBonusRound', { ...C, ...net, bonusRound, bonusEndless, bonusGame: game('nashville'), bonusPuzzle: { title: 'Mandolin' },
      $: () => body, escapeHtml, censor: (s) => s, isRuthlessRun: () => false, NASH_FIST: '' }).renderBonusRound();
    return body.innerHTML;
  };
  assert.match(page(1), new RegExp(`class="bg-hint">a wrong call costs ${price} points, passing is free<`));
  assert.match(page(1), new RegExp(`rather than risk ${price} points"`));
  assert.match(page(1), /one of her unreleased songs\?/);
  // Said once, and under everything, so nothing moves up when the second page comes without it.
  assert.ok(page(1).indexOf('bg-hint') > page(1).indexOf('bg-nash-pass'));
  assert.doesNotMatch(page(2), /bg-hint/);
  assert.doesNotMatch(page(1, true), /bg-hint|bg-nash-pass/, 'endless has no price and no pass');
});

test('only a page that was charged for has a line under its verdict, and it is the price', () => {
  const settled = (choice, { hers = true, bonusEndless = false } = {}) => {
    let said = null;
    const env = { ...C, ...net, bonusLocked: false, bonusEndless, bonusPuzzle: { hers, artist: 'Dierks Bentley' }, nashvillePassed: false, bonusEnterHeldFor: '',
      bonusGame: game('nashville'), settleBonusRound: (ok, detail) => { said = [ok, plain(detail)]; } };
    const f = lift(APP, ['judgeNashville', 'nashvilleCharged', 'bonusTimeout'], env);
    choice === 'clock' ? f.bonusTimeout() : f.judgeNashville(choice);
    return said;
  };
  assert.deepEqual(settled('hers'), [true, '']);
  assert.deepEqual(settled('not', { hers: false }), [true, '']);
  assert.deepEqual(settled('pass'), [false, '']);
  assert.deepEqual(settled('not'), [false, 'minus two']);
  assert.deepEqual(settled('hers', { hers: false }), [false, 'minus two']);
  assert.deepEqual(settled('clock'), [false, 'minus two'], 'a run-out clock is a wrong call');
  assert.deepEqual(settled('not', { bonusEndless: true }), [false, '']);
});

test('the Nashville charms can all still be won at the price', () => {
  const won = (hows) => {
    const got = [];
    lift(APP, 'foldBonusRunCharms', { ...C, ...net, bonusGame: game('nashville'), bonusEndless: false, isRuthlessRun: () => false, bonusLog: log(hows), bonusScore: scoreOf(hows),
      unlock: (id) => got.push(id) }).foldBonusRunCharms(false, log(hows).filter((t) => t.ok).length);
    return got.filter((id) => /nashville/.test(id));
  };
  assert.deepEqual(won('rrrrrrpppp'), ['finish-nashville-run-with-no-wrong-calls']);
  assert.deepEqual(won('rrrrrwwwww'), ['finish-nashville-run-below-zero']);
  // Zero on the last page's pass: two right calls to every wrong one.
  for (const hows of ['rrwppppppp', 'rrrrwwpppp', 'rrrrrrwwwp']) assert.deepEqual(won(hows), ['pass-last-nashville-page-to-finish-on-zero'], hows);
  assert.deepEqual(won('pppppppppp'), []);
});

test('the back cover prints a score that can fall on its own, and says how it was made', () => {
  const cover = (hows, best) => {
    const body = { innerHTML: '', querySelectorAll: () => [] }, el = () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {} });
    const env = { ...C, ...net, escapeHtml, censor: (s) => s, performance, ruthlessLensId: null, bonusEndless: false, bonusLog: log(hows), bonusScore: scoreOf(hows),
      bonusRunStart: 1, bonusGame: game('nashville'), bonusSweeps: () => false, bonusHasEndless: () => false, bonusMaxScore: () => 10,
      bonusRecord: () => ({}), endlessRecord: () => ({}), recordBonusRun: () => ({ best, plays: 2 }), $: (id) => (id === 'bonusPlayBody' ? body : el()) };
    lift(APP, ['endBonusRun', 'dotted', 'netPages', 'netTally', 'netRemark', 'bonusRemark'], env).endBonusRun();
    body.innerHTML = body.innerHTML.replaceAll('<i class="bg-dot"> </i>', ' · ');
    const at = (c) => plain((body.innerHTML.match(new RegExp(`class="${c}"[^>]*>([\\s\\S]*?)</div>`)) || [])[1]);
    return { score: at('bg-back-score'), aside: at('bg-back-chain'), remark: at('bg-back-remark'), foot: plain(body.innerHTML.match(/bg-back-foot"><span>(.*?)<\/span>/)[1]),
      copy: env.bonusBackRun };
  };
  const low = cover('wrrwpwwrwp', -3);
  assert.deepEqual([low.score, low.aside, low.foot], ['-7', '3 right · 5 wrong · 2 passed', 'best -3 · played 2']);
  // The copied picture is drawn from the same words.
  assert.deepEqual([low.copy.score, low.copy.scoreSub, plain(low.copy.aside)], ['-7', '', low.aside]);
  assert.equal(cover('rrrrrrrrpp', 8).aside, '8 right · 2 passed', 'a kind of page there was none of is left out');
  const said = (hows) => cover(hows, 0).remark;
  assert.equal(said('pppppppppp'), 'left them all alone');
  assert.equal(said('rrwppppppp'), 'even money');
  assert.equal(said('rrrrrwwwww'), 'too many hunches');
  assert.equal(said('rrrrrrpppp'), 'called only what you knew');
  // Seven right and three wrong comes to one point, and the card has seven ticks on it.
  assert.equal(said('rrrrrrrwww'), 'a few smudges');
  assert.equal(said('rrrrrwpppp'), 'half the book');
  assert.equal(said('rpppppwppp'), 'too many hunches');
  assert.equal(said('rppppppppp'), 'mostly margins');
});

test('the dice quote a Nashville best in points, and ring the whole of one below zero', () => {
  const goal = (best, plays = 3) => lift(APP, ['dealFacts'], { ...C, ...net, dealGoal, bonusDealTerms, bonusSeconds: () => 8, bonusMaxScore: () => 10,
    bonusRecord: () => ({ best, plays }), bonusBest: () => best }).dealFacts({ cat: 'bonus', bonus: 'nashville' }).goal;
  assert.equal(goal(6), 'Your best is 6 points.');
  assert.equal(goal(1), 'Your best is 1 point.');
  assert.equal(goal(0, 0), 'Score all you can.');
  const [, ring] = app.match(/const BRIEF_GOAL = \/(.*?)\/;/);
  assert.equal(goal(-7).match(new RegExp(ring))[0], '-7');
  assert.equal('Clear 9 of 13 pages.'.match(new RegExp(ring))[0], '9');
});

test('a best that is a time has words after it on the dice\'s card too, so no full stop is left outside the ring', () => {
  const env = { ...C, ...net, dealGoal, bonusDealTerms, ruthlessDealTerms: () => [], bonusSeconds: () => 0, bonusRecord: () => ({}),
    loadTracks: () => ({ Red: { best: 204.1, plays: 1 } }), ruthlessLens: (id) => ({ id }), ruthlessRecord: () => ({ best: 187.43, plays: 1 }), ruthlessGiveUp: () => ({ penalty: 29 }) };
  const { dealFacts } = lift(APP, ['dealFacts', 'fmtTimeFine'], env);
  assert.equal(dealFacts({ cat: 'bonus', bonus: 'track-by-track', album: 'Red' }).goal, 'Your best is 3:24.10 so far.');
  assert.equal(dealFacts({ cat: 'bonus', bonus: 'track-by-track', album: 'Lover' }).goal, 'No time on this one yet.');
  assert.equal(dealFacts({ cat: 'ruthless', lens: 'chorus' }).goal, 'Your best is 3:07.43 so far.');
});

test('the record under a Nashville title never takes a third row, where the doors are', () => {
  const laid = (rows, dropped) => {
    const on = new Set(), span = (offsetHeight, offsetTop) => ({ offsetHeight, offsetTop });
    const meta = { children: [span(13, 0), span(13, 0), span(13 * rows, dropped ? 13 : 0)], classList: { toggle: (c, yes) => { if (yes) on.add(c); } } };
    lift(APP, 'markNashvilleDoors', { $: (id) => (id === 'bonusNashMeta' ? meta : { querySelectorAll: () => [], querySelector: () => null }), escapeHtml, NASH_TICK: '',
      bonusPuzzle: { hers: false, artist: 'Lee Ann Womack', album: 'Elsewhere', year: 2005 } }).markNashvilleDoors(null);
    return [...on];
  };
  assert.deepEqual(laid(1, false), []);
  assert.deepEqual(laid(1, true), ['is-two'], 'a row of its own');
  assert.deepEqual(laid(2, true), ['is-run'], 'too long for one, so it runs on from the name');
  assert.match(css, /#bonusNashMeta\.is-run \.bg-nash-rec \{ display: inline; \}/);
});

test('a Nashville page says aloud whose the song was, however it was answered, and the run its points', () => {
  const said = (puzzle, correct = false) => lift(APP, 'bonusAnswerSaid', { bonusGame: game('nashville'), bonusPuzzle: puzzle, censor: (s) => s, }).bonusAnswerSaid(correct);
  assert.equal(said({ hers: true, song: { title: 'Mandolin' } }), 'It was hers, and never released.');
  const theirs = { hers: false, song: { title: 'Then I Did' }, artist: 'Rascal Flatts', album: 'Feels Like Today', year: 2004 };
  assert.equal(said(theirs), 'It was by Rascal Flatts, from Feels Like Today, 2004.');
  assert.equal(said({ ...theirs, album: 'Rascal Flatts' }), 'It was by Rascal Flatts, 2004.', 'a self-titled record is not named twice');
  // The right verdicts leave it out, except the one that has not said whose it was.
  assert.equal(said({ hers: true, song: { title: 'Mandolin' } }, true), '');
  assert.equal(said(theirs, true), said(theirs));
  assert.match(app, /timed \|\| bonusNet\(bonusGame\) \? bonusScoreText\(\) : `\$\{bonusScore\} out of/);
});

test('a passed page has a drawn dash and a miss keeps its cross', () => {
  const strokes = (kind) => verdictMark(kind).match(/class="vmark-ink"/g).length;
  assert.deepEqual(['good', 'bad', 'pass'].map(strokes), [2, 2, 1]);
  assert.match(verdictMark('pass', 'inl'), /class="vmark vmark-pass inl"/);
  assert.match(verdictMark('nonsense'), /vmark-bad/);
  assert.match(app, /banner pass">\$\{verdictMark\("pass", "inl"\)\}/);
});

/* ---------- Running Order: the climb, and where a wrong guess sits ---------- */

const trackOf = (song) => tracks.of.get(song.title).track;

test('a ten-page run climbs the record, always finds a page, and never asks for a track twice', () => {
  for (let seed = 0; seed < 1500; seed++) {
    const rng = mulberry32(seed), dealt = new Set(), albums = [];
    for (let page = 1; page <= C.BONUS_ROUNDS; page++) {
      const p = bonus.buildTrackPuzzle(shelf, tracks, rng, 120, dealt, new Set(albums.slice(-2)), page);
      assert.ok(p, `run ${seed} had nothing for page ${page}`);
      const stretch = C.TRACK_CLIMB.find((s) => page <= s.pages);
      assert.ok(p.track >= stretch.from && p.track <= stretch.to, `page ${page} asked for track ${p.track}`);
      assert.ok(!dealt.has(p.song.title));
      assert.ok(!albums.slice(-2).includes(p.album), 'no album twice in three pages');
      dealt.add(p.song.title); albums.push(p.album);
    }
  }
});

test('the climb covers the run and every track number, and no stretch can run dry', () => {
  assert.equal(C.TRACK_CLIMB.at(-1).pages, C.BONUS_ROUNDS);
  C.TRACK_CLIMB.forEach((s, i) => assert.equal(s.from, i ? C.TRACK_CLIMB[i - 1].to + 1 : 1));
  assert.equal(C.TRACK_CLIMB.at(-1).to, Infinity);
  for (const s of C.TRACK_CLIMB)
    assert.ok(shelf.filter((x) => tracks.ask.has(x.title) && trackOf(x) >= s.from && trackOf(x) <= s.to).length > C.BONUS_ROUNDS * 3);
  // And if one ever did, the page is dealt from whatever is left rather than lost.
  const deep = shelf.filter((x) => tracks.ask.has(x.title) && trackOf(x) > 13);
  assert.ok(bonus.buildTrackPuzzle(deep, tracks, () => 0, 120, null, null, 1).track > 13);
});

test('an endless run is dealt from the whole pool, and still never repeats before it is spent', () => {
  const rng = mulberry32(7), dealt = new Set(), first = new Set();
  const pool = shelf.filter((x) => tracks.ask.has(x.title)).length;
  for (let i = 0; i < pool; i++) {
    const p = bonus.buildTrackPuzzle(shelf, tracks, rng, 120, dealt);
    assert.ok(p && !dealt.has(p.song.title));
    if (i < 40) first.add(p.track > 13 ? 'deep' : p.track > 7 ? 'middle' : 'opening');
    dealt.add(p.song.title);
  }
  assert.equal(bonus.buildTrackPuzzle(shelf, tracks, rng, 120, dealt), null);
  assert.equal(first.size, 3, 'its opening pages come from all over the record');
  // The page of the run is what turns the climb on, so the endless side has to hand none.
  const asked = [];
  for (const bonusEndless of [false, true])
    lift(APP, 'buildBonusPuzzle', { bonusEndless, bonusRound: 6, bonusRecentSongs: [], bonusRecentAlbums: [], bonusGame: { id: 'running-order' },
      buildTrackPuzzle: (...a) => { asked.push(a[6]); } }).buildBonusPuzzle();
  assert.deepEqual(asked, [6, null]);
});

test('a wrong track is told where it really sits', () => {
  const spot = (asked, wrote) => plain(lift(APP, 'trackSpot', { ...C, escapeHtml, albumInWords, bonusIndexes: () => ({ trackIndex: tracks }),
    bonusPuzzle: { song: byTitle(asked), ...tracks.of.get(asked) } }).trackSpot(byTitle(wrote)));
  assert.equal(spot('mad woman', 'epiphany'), ', track 13', 'the same record needs no name');
  assert.equal(spot('All Too Well', 'Blank Space'), ', track 2 from 1989');
  assert.equal(spot('All Too Well', 'Mr. Perfectly Fine'), ", track 22 from Fearless (Taylor's Version)");
  assert.equal(spot('All Too Well', 'Our Song'), ', track 11 from her debut album', 'never a song from her');
  // The edition that was asked about opens with the standard record, so a song on that is on it too.
  assert.equal(spot('Nothing New', 'All Too Well'), ', track 5');
  assert.equal(spot('All Too Well', 'Nothing New'), `, track ${trackOf(byTitle('Nothing New'))} from Red (Taylor's Version)`);
  assert.equal(spot('All Too Well', "You're Losing Me"), '', 'no number, nothing to say');
});

/* ---------- The Capitals: a message in capitals ---------- */

const { bookletLine: line } = lift(APP, 'bookletLine');

test('a message loses the full stop it ends on and nothing else', () => {
  assert.equal(line('Toby.'), 'Toby');
  assert.equal(line('For you...'), 'For you...');
  assert.equal(messages.size, 73);
  for (const { message } of messages.values()) {
    assert.ok(message.startsWith(line(message)) && message.length - line(message).length <= 1, message);
    assert.doesNotMatch(line(message), /[^.]\.$/);
  }
});

test('the message is in capitals wherever it is printed, and the title over it never is', () => {
  const rule = (sel) => { const at = css.indexOf(`${sel} {`); assert.ok(at >= 0, sel); return css.slice(at, css.indexOf('}', at)); };
  for (const sel of ['.bg-sheet--ask .bg-caps-note', '.bg-caps-said', '.bg-track-note'])
    assert.match(rule(sel), /text-transform: uppercase/, sel);
  for (const sel of ['.bg-sheet-title', '.bg-sheet--ask .bg-sheet-title', '.bg-track-title'])
    assert.doesNotMatch(rule(sel), /text-transform/, sel);
  // The heading is the message's until the page is answered, and gives up its capitals with the class.
  assert.match(app, /slot\.classList\.remove\("bg-caps-note", "is-long"\);/);
});

/* ---------- The back cover: a miss says what was asked ---------- */

test('a missed row prints the question, and a row that was got prints what it always has', () => {
  const f = lift(APP, ['trackNote', 'capsNote', 'bookletLine'], { STATS_ALBUM_SHORT: { 'The Tortured Poets Department': 'TTPD' } });
  assert.equal(f.trackNote({ track: 5, album: 'Red' }, false, 10), '5 · Red');
  assert.equal(f.trackNote({ track: 28, album: 'The Tortured Poets Department' }, false, 4), '28 · TTPD');
  assert.equal(f.trackNote({ track: 5, album: 'Red' }, true, 0.5), '0.50s');
  const page = { song: byTitle('Hey Stephen'), message: 'Love and theft.' };
  assert.equal(f.capsNote(page, false), '“Love and theft”');
  assert.equal(f.capsNote(page, true), 'Fearless');
});

test('the copied picture keeps the small s, and prints a missed message whole on lines of its own', () => {
  const v = { ink: 'INK', inkSoft: 'SOFT' }, src = read('js/backcard.js'), at = src.indexOf('const NOTE_FONT = ');
  const measureText = (s) => String(s).length * 6, names = ['NOTE_FONT', 'NOTE_GAP', 'TITLE_X', 'PIC', 'PIC_GAP', 'noteWidth', 'SAID_LINE', 'TITLE_LINE'];
  const set = new Function('measureText', `${src.slice(at, src.indexOf('function wrapText'))} return { ${names} };`)(measureText);
  const { track } = lift('../../js/backcard.js', ['track', 'setTrack', 'wrapText'], { PAGE_TIME: new RegExp(src.match(/const PAGE_TIME = \/(.*?)\/;/)[1]),
    fitText: (s) => s, measureText, esc: String, COL_W: 272, RED: 'RED', TICK: '', CROSS: '', DASH: '', ...set });
  const row = (over) => track({ n: 1, title: 'Style', ok: false, passed: false, ...over }, 0, 20, v);
  assert.match(row({ ok: true, note: '0.50s' }), />0\.50s</);
  assert.match(row({ ok: true, note: '1989' }), />1989</);
  assert.match(row({ note: '“For you”' }), />“FOR YOU”</);
  const said = '“She said it was a sad and tragic love affair for her”';
  const texts = [...row({ title: 'We Are Never Ever', note: said, said: true }).matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)].map(([, x, y, t]) => ({ x: +x, y: +y, t }));
  const [title, ...lines] = texts.slice(1);
  assert.equal(title.t, 'We Are Never Ever');
  assert.equal(lines.map((l) => l.t).join(' '), said.toUpperCase());
  assert.ok(lines.length > 1 && lines.every((l) => l.x === title.x && l.t.length * 6.7 <= 272 - title.x), 'under the title, in line with it, and inside the row');
  assert.ok(lines.every((l, i) => l.y > (i ? lines[i - 1].y : title.y) + 9), 'each clear of the one over it');
  // The card's own column does the same.
  assert.match(css, /\.bg-track-note\.is-time \{[^}]*text-transform: none/);
});

/* ---------- Either cut of one song ---------- */

const CUTS = [['All Too Well', 'All Too Well (10 Minute Version)'], ['Bad Blood', 'Bad Blood (Remix)']];
const either = new Set(JSON.parse(app.match(/const EITHER_CUT = new Set\((\[.*?\])\);/)[1]));
const { baseTitleOf } = lift(APP, 'baseTitleOf');

function hand(id, dealt, wrote, over = {}) {
  let said = null;
  const env = { ruthlessBar: bonus.ruthlessBar, sungKey: bonus.sungKey, normalizeLyric, escapeHtml, censor: (s) => s, typedTitleKey: normalizeTitle, EITHER_CUT: either,
    settingsPauseActive: false, bonusLocked: false, bonusDdItems: [], bonusDdIndex: -1, bonusDdSteered: false, bonusEndless: false, redactPeeled: 0,
    bonusGame: { id }, bonusTimed: () => false, bonusPageScore: () => 6, signsTurned: true, $: () => ({ value: wrote, classList: { add() {}, remove() {} } }),
    bonusPuzzle: { song: byTitle(dealt), album: byTitle(dealt).album, line: 'zzz', rows: [[{ pre: '', core: 'zzz', post: '' }]] },
    settleBonusRound: (ok, detail) => { said = [ok, plain(detail)]; }, ...over };
  lift(APP, ['judgeName', 'otherCut', 'cutNote', 'secondCutCounts', 'baseTitleOf', 'redactDetail', 'trackSpot'], env).judgeName(byTitle(wrote));
  return { said, page: env.bonusPuzzle };
}

test('two songs are dealt in more than one cut, and either title names them', () => {
  const titles = new Set(shelf.map((s) => s.title));
  const pairs = shelf.map((s) => [baseTitleOf(s.title), s.title]).filter(([base, t]) => base !== t && titles.has(base));
  assert.deepEqual(pairs.sort(), CUTS, 'a third one needs its own look at what cutNote calls it');
  const notes = { 'All Too Well': 'the original', 'All Too Well (10 Minute Version)': 'the 10 Minute Version', 'Bad Blood': 'the original', 'Bad Blood (Remix)': 'the remix' };
  for (const pair of CUTS) for (const [dealt, wrote] of [pair, [...pair].reverse()]) {
    const nts = hand('name-that-song', dealt, wrote);
    assert.deepEqual(nts.said, [true, `only on ${notes[dealt]}`]);
    assert.equal(nts.page.song.title, dealt, 'the page keeps the cut its line came off');
    assert.deepEqual(hand('redacted', dealt, wrote).said, [true, `6 points · not one strip peeled / only on ${notes[dealt]}`]);
  }
  assert.deepEqual(hand('the-capitals', ...CUTS[0]).said, [true, 'printed under the original']);
  // The very song that was dealt has nothing to add, and another song is still wrong.
  assert.deepEqual(hand('name-that-song', 'Bad Blood', 'Bad Blood').said, [true, '']);
  assert.deepEqual(hand('name-that-song', 'Bad Blood', 'Style').said, [false, 'right record']);
});

test('a line both cuts sing still belongs to the one that was named, and a track is one pressing', () => {
  const [plainCut, long] = CUTS[0];
  const both = hand('name-that-song', long, plainCut, { bonusPuzzle: { song: byTitle(long), line: '', also: [plainCut] } });
  assert.equal(both.said[0], true);
  assert.doesNotMatch(both.said[1], /only on/);
  assert.equal(both.page.song.title, plainCut);
  const order = hand('running-order', plainCut, long, { bonusIndexes: () => ({ trackIndex: tracks }), pressingName: C.pressingName, albumInWords,
    bonusPuzzle: { song: byTitle(plainCut), ...tracks.of.get(plainCut) } });
  assert.equal(order.said[0], false);
});

test("The Capitals' list leaves out the cuts no booklet had, and nothing else on those records", () => {
  const { bonusSuggestPool } = lift(APP, ['bonusSuggestPool', 'baseTitleOf'], { bonusSongs: () => shelf, bonusGame: { id: 'the-capitals' }, secretMessages: messages });
  const offered = new Set(bonusSuggestPool().map((s) => s.title)), records = new Set([...messages.values()].map((r) => r.album));
  const left = shelf.filter((s) => records.has(s.album) && !offered.has(s.title)).map((s) => s.title);
  assert.deepEqual(left.sort(), CUTS.map(([, cut]) => cut).sort());
  for (const title of ["Mary's Song (Oh My My My)", 'Ronan', 'New Romantics']) assert.ok(offered.has(title), title);
});
