// Track by Track: what the sheet accepts, the clock it writes, giving a record up, and what the finished sheet says.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STUDIO_ALBUMS, pressingName } from '../js/config.js';
import { buildTrackIndex, buildAlbumSheet, trackCandidates, resolveTrackGuess, judgeTrack } from '../js/bonus.js';
import { normalizeTitle } from '../js/util.js';
import { lift, liftSource } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const index = buildTrackIndex(JSON.parse(read('data/songs.json')).flatMap((a) => a.songs.map((s) => ({ ...s, album: a.album }))));
const records = STUDIO_ALBUMS.map((album) => {
  const sheet = buildAlbumSheet(album, index);
  return { album, sheet, cands: trackCandidates(sheet) };
});
const on = (album) => records.find((r) => r.album === album).cands;

/* ---------- What counts as a title ---------- */

test('a title is taken however its number is written, and one run together in pieces', () => {
  for (const [album, title, ...ways] of [
    ['Fearless', 'Fifteen', '15', 'fifteen'],
    ['folklore', 'seven', '7', 'Seven'],
    ['folklore', 'the 1', 'the one', 'the 1'],
    ['Red', '22', 'twenty two', '22'],
    ['Lover', 'Death By A Thousand Cuts', 'death by 1000 cuts', '1000 cuts', 'thousand cuts', 'death by'],
    ['The Life of a Showgirl', 'Patient Zero', 'patient 0', 'patient zero'],
    ['The Tortured Poets Department', 'imgonnagetyouback', 'gonna get you back', 'im gonna get you back', "I'm gonna get", 'imgonnagetyouback'],
  ]) for (const typed of ways) assert.equal(judgeTrack(typed, on(album), title).correct, true, `${typed} for ${title}`);
});

test('part of a number is never the number', () => {
  for (const typed of ['two', 'twenty', '2']) assert.equal(resolveTrackGuess(typed, on('Red')).hit, null, typed);
});

test('one slipped letter is forgiven in a piece of two words, from eight letters up', () => {
  for (const [album, title, ...ways] of [
    ['The Tortured Poets Department', 'The Tortured Poets Department', 'tortured peots', 'tortured poet department'],
    ['The Tortured Poets Department', 'I Can Do It With a Broken Heart', 'broken haert', 'brokn heart'],
    ['folklore', 'the last great american dynasty', 'last graet', 'great amercan'],
    ['Lover', 'Miss Americana & The Heartbreak Prince', 'miss amercana'],
  ]) for (const typed of ways) assert.equal(judgeTrack(typed, on(album), title).correct, true, `${typed} for ${title}`);
  // Two slips, or a piece too short to be about one title, stay refused.
  assert.equal(resolveTrackGuess('tortued peots', on('The Tortured Poets Department')).hit, null);
  assert.equal(resolveTrackGuess('dwn bad', on('The Tortured Poets Department')).hit, 'Down Bad', 'a slip in the whole of a short title is the old rule');
  assert.equal(resolveTrackGuess('my byo', on('The Tortured Poets Department')).hit, null);
});

test('no title is ever taken for another on its record', () => {
  let titles = 0;
  for (const { album, sheet, cands } of records) {
    titles += cands.length;
    for (const slot of sheet.slots.filter((s) => !s.alt))
      for (const typed of [slot.title, slot.title.toLowerCase(), ...cands.find((c) => c.title === slot.title).also])
        for (const other of cands) assert.equal(judgeTrack(typed, cands, other.title).correct, other.title === slot.title, `${typed} for ${other.title} on ${album}`);
  }
  assert.ok(titles > 230);
});

// A slip can still land on another track where what was typed is a true piece of that one: "back" is
// "black" with a letter lost, and a whole word of imgonnagetyouback.
test('a slipped piece of a title never lands on another track it is not a piece of', () => {
  for (const { album, cands } of records) for (const c of cands) {
    const words = normalizeTitle(c.title).split(' ');
    for (let i = 0; i < words.length; i++) for (let j = i + 1; j <= words.length; j++) {
      const piece = words.slice(i, j).join(' ');
      if (piece.length < 5) continue;
      for (let k = 0; k < piece.length; k++) for (const typed of [piece.slice(0, k) + piece.slice(k + 1),
        k + 1 < piece.length ? piece.slice(0, k) + piece[k + 1] + piece[k] + piece.slice(k + 2) : piece]) {
        const { hit, why } = resolveTrackGuess(typed, cands);
        assert.ok(!hit || hit === c.title || why === 'fragment', `${typed}, from ${c.title}, was taken for ${hit} on ${album}`);
      }
    }
  }
});

/* ---------- The sheet ---------- */

test('the line over the album names the edition the page wants', () => {
  const { trackEdition } = lift(APP, 'trackEdition', { pressingName });
  const said = Object.fromEntries(STUDIO_ALBUMS.map((a) => [a, trackEdition(a)]));
  assert.deepEqual(said, {
    'Taylor Swift': 'Deluxe Edition', Fearless: "Taylor's Version", 'Speak Now': "Taylor's Version", Red: "Taylor's Version", 1989: "Taylor's Version",
    reputation: '', Lover: '', folklore: 'deluxe version', evermore: 'deluxe version', Midnights: '3am Edition',
    'The Tortured Poets Department': 'The Anthology', 'The Life of a Showgirl': 'The Encore',
  });
});

// Two tracks and a repeat, with the pen on the second.
const sheet = () => ({ album: 'Red', total: 3, asked: 2, slots: [{ n: 1, title: 'State Of Grace', alt: false }, { n: 2, title: 'Red', alt: false }, { n: 3, title: 'State Of Grace (Acoustic Version)', alt: true }] });

test('a row is read out as what is on it, and a title in red pen as not reached', () => {
  const env = { trackSheet: sheet(), trackWritten: ['State Of Grace', null, 'State Of Grace (Acoustic Version)'], censor: (s) => s };
  const { trackRowSaid } = lift(APP, 'trackRowSaid', env);
  assert.equal(trackRowSaid(0, true), 'Track 1: State Of Grace');
  assert.equal(trackRowSaid(1, false), 'Track 2: blank');
  assert.equal(trackRowSaid(1, true), 'Track 2: Red, not reached');
});

test('a phone is not told about a key it does not have', () => {
  const hint = (touch) => lift(APP, 'trackHint', { touchFirst: () => touch }).trackHint();
  assert.doesNotMatch(hint(true), /Enter/);
  assert.match(hint(false), /^part of the title is enough .* Enter/);
});

/* ---------- The clock ---------- */

function clock({ bottom, board = {} }) {
  const classes = new Set();
  const hint = { classList: { contains: (c) => classes.has(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
    text: 'part of the title is enough', firstChild: null, set innerHTML(h) { this.text = h; this.firstChild = { fig: '' }; }, set textContent(t) { this.text = t; } };
  const label = { at: bottom, getBoundingClientRect() { return { bottom: this.at }; } };
  const env = { performance: { now: () => env.now }, now: 1000, trackClockAway: false, trackClockAsked: 0, window: {}, trackSheet: { album: 'Red' }, loadTracks: () => board,
    $: (id) => (id === 'bonusTimerLabel' ? label : { querySelector: () => hint }), setClockText: (el, t) => { el.fig = t; }, trackHint: () => 'part of the title is enough' };
  lift(APP, ['paintTrackClock', 'fmtTimeFine'], env);
  return { env, hint, label, isClock: () => classes.has('is-clock') };
}

test('the line under the writing line is the clock only while the first one is off the window', () => {
  const c = clock({ bottom: 240, board: { Red: { best: 107.6, plays: 2 } } });
  c.env.paintTrackClock(42.531);
  assert.equal(c.label.fig, '0:42.53', 'written the way a best is');
  assert.equal(c.isClock(), false);
  c.label.at = -30;
  c.env.now += 250;
  c.env.paintTrackClock(102.5);
  assert.equal(c.isClock(), true);
  assert.equal(c.hint.firstChild.fig, '1:42.50');
  assert.match(c.hint.text, /best 1:47\.60/);
  c.label.at = 240;
  c.env.now += 250;
  c.env.paintTrackClock(103);
  assert.deepEqual([c.isClock(), c.hint.text], [false, 'part of the title is enough']);
});

test('with no best on the record it is just the time', () => {
  const c = clock({ bottom: -30 });
  c.env.paintTrackClock(9.5);
  assert.equal(c.isClock(), true);
  assert.doesNotMatch(c.hint.text, /best/);
});

test('a clock tick asks the page where things are five times a second, not sixty', () => {
  const c = clock({ bottom: 240 });
  let asked = 0;
  c.label.getBoundingClientRect = () => { asked++; return { bottom: 240 }; };
  for (let i = 0; i < 60; i++) { c.env.now += 1000 / 60; c.env.paintTrackClock(i / 60); }
  assert.ok(asked <= 6, `${asked} times`);
});

test('a paused sheet says when it stopped the way its clock does', () => {
  const said = (track) => lift(APP, ['pausedClockLine', 'fmtTimeFine'], { pausedClockState: null, isTrackRun: () => track,
    pausedBonusState: { clock: { kind: 'ruthless', elapsed: 102.53 } } }).pausedClockLine();
  assert.equal(said(true), 'the clock stopped at 1:42.53');
  assert.equal(said(false), 'the metronome stopped at 102.5s');
});

/* ---------- Giving a record up ---------- */

test('a record is given up once its clock has run, and put back before', () => {
  const under = (over) => lift(APP, 'trackUnderWay', { isTrackRun: () => true, trackSheet: sheet(), ruthlessStart: 12, bonusEnded: false, ...over }).trackUnderWay();
  assert.equal(under({}), true);
  assert.equal(under({ ruthlessStart: 0 }), false, 'the clock never started');
  assert.equal(under({ bonusEnded: true }), false, 'a sheet already over');
  assert.equal(under({ isTrackRun: () => false }), false, 'a Ruthless run keeps the same clock');
});

test('giving up names the track the pen was on, and banks nothing', () => {
  const no = (what) => () => assert.fail(what);
  let head = '';
  const said = () => head.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim();
  const env = { trackSheet: sheet(), trackAt: 1, bonusEnded: false, bonusLocked: false, escapeHtml: (s) => s, censor: (s) => s,
    closeTrackSheet: (h) => { head = h; }, recordTrackRun: no('a time'), saveTracks: no('a play'), foldTrackCharms: no('a charm'), bonusCharmRow: no('a charm') };
  lift(APP, 'giveUpTrackRun', env).giveUpTrackRun();
  assert.deepEqual([env.bonusEnded, env.bonusLocked], [true, true]);
  assert.equal(said(), 'You had 1 of 3. Track 2 was Red. no time kept');
  assert.match(head, /tbt-end-stuck">Red</);
  env.trackSheet.slots[1].title = 'How Did It End?';
  env.giveUpTrackRun();
  assert.match(said(), /was How Did It End\? no time/, 'two marks in a row');
});

test('quitting an album goes to the board of albums, and its other doors where they went', () => {
  const left = (track, to) => {
    const went = [];
    const env = { isTrackRun: () => track, gameType: 'classic', dropBonusRun() {}, renderTrackPicker: () => went.push('drawn'),
      flipInToScreen: (s) => went.push(s), backToScreen: (s) => went.push(s) };
    lift(APP, 'leaveBonusGame', env).leaveBonusGame(to);
    return went;
  };
  assert.deepEqual(left(true, 'bonus'), ['drawn', 'tracks']);
  assert.deepEqual(left(true, 'start'), ['start']);
  assert.deepEqual(left(false, 'bonus'), ['bonus']);
});

/* ---------- The finished sheet ---------- */

function headFor({ marks = [{ n: 1, t: 3 }, { n: 2, t: 15.4 }, { n: 3, t: 17 }], wrong = 0, rec, secs }) {
  const env = { trackSheet: sheet(), trackWrong: wrong, trackMarks: marks, escapeHtml: (s) => s, censor: (s) => s, trackEndSleeve: () => '<svg></svg>' };
  const html = lift(APP, ['trackEndHead', 'trackRemark', 'trackSecsSaid', 'trackLongestPause', 'fmtTimeFine'], { ...env, roundHundredth: (s) => Math.round(s * 100) / 100 }).trackEndHead(rec, secs);
  return { html, said: html.replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|') };
}

test('a new best says what it beat, and is the only run stamped', () => {
  const { html, said } = headFor({ rec: { isBest: true, plays: 3, best: 21.2, was: 47.39 }, secs: 21.2, wrong: 4 });
  assert.match(said, /You beat your best by 26\.19 seconds\./);
  assert.match(said, /3 tracks · 4 wrong · \|was 0:47\.39/);
  assert.match(html, /tbt-stamp/);
  assert.match(headFor({ rec: { isBest: true, plays: 2, best: 21.2, was: 101.2 }, secs: 21.2 }).said, /by 1:20\.00\./, 'a minute and more is written as a time');
  const first = headFor({ rec: { isBest: true, plays: 1, best: 21.2, was: 0 }, secs: 21.2 });
  assert.match(first.said, /Straight down the sleeve/);
  assert.doesNotMatch(first.html, /tbt-stamp|was 0|best 0/);
  const slower = headFor({ rec: { isBest: false, plays: 4, best: 18.26, was: 18.26 }, secs: 21.2, wrong: 5 });
  assert.match(slower.said, /2\.94 seconds slower than your best\./, "the clock is the score, so the line answers that before the wrong titles");
  assert.match(headFor({ rec: { isBest: false, plays: 4, best: 21.2, was: 21.2 }, secs: 21.2 }).said, /Level with your best\./);
  assert.match(headFor({ rec: { isBest: true, plays: 1, best: 21.2, was: 0 }, secs: 21.2, wrong: 5 }).said, /You got there in the end\./);
  assert.match(slower.said, /3 tracks · 5 wrong · \|best 0:18\.26/);
  assert.doesNotMatch(slower.html, /tbt-stamp/);
});

test('it names the track that took longest, the first timed from the clock starting', () => {
  const rec = { isBest: true, plays: 1, best: 17, was: 0 };
  const [one, two] = sheet().slots.map((s) => s.title);
  assert.ok(headFor({ rec, secs: 17 }).said.includes(`longest pause: ${two}, |12.4 seconds`));
  assert.ok(headFor({ rec, secs: 17, marks: [{ n: 1, t: 9 }, { n: 2, t: 10 }] }).said.includes(`: ${one}, |9.0 seconds`));
  assert.ok(headFor({ rec, secs: 90, marks: [{ n: 1, t: 1 }, { n: 2, t: 73.5 }] }).said.includes(`: ${two}, |1:12.50`));
});

test('a new best hands back the time it took the place of', async () => {
  const kept = new Map(), was = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) } });
  try {
    const { recordTrackRun, loadTracks } = await import('../js/storage.js');
    assert.equal(recordTrackRun('Red', 50).was, 0, 'a first run beats nothing');
    const second = recordTrackRun('Red', 40);
    assert.deepEqual([second.isBest, second.was, second.best], [true, 50, 40]);
    assert.equal('was' in loadTracks().Red, false, 'and it is not kept');
  } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: was }); }
});

test('the finished sheet wears the sleeve the picker will show', () => {
  const env = { trackSheet: { album: 'Red' }, loadTracks: () => ({ Red: { best: 40, plays: 2 } }), trackIndexNow: () => index, albumColor: () => '#c22',
    trackAlbums: () => ['Red', 'The Tortured Poets Department'], sleeveName: (a) => a, commonNameSize: (names) => names.length, albumSleeve: (...a) => a };
  assert.deepEqual(lift(APP, ['trackEndSleeve', 'fmtTimeFine'], env).trackEndSleeve(), ['Red', '#c22', '0:40.00', 2]);
});

test('what the head says is said aloud after the page takes the keyboard, a full stop to each line', () => {
  const lines = ['0:21.20', 'You beat your best by 26.19 seconds.', '3 tracks\u00a0· 4 wrong · was 1:47.39'], asked = [];
  const el = { style: {}, addEventListener() {}, prepend() {}, set textContent(_) { assert.fail('said before the page was focused'); } };
  const env = { $: () => el, document: { body: { classList: { add() {} } }, createElement: () => ({ querySelectorAll: (sel) => { asked.sel = sel; return lines.map((textContent) => ({ textContent })); }, querySelector: () => null }) },
    bonusEnded: true, sayNext: (said, still) => asked.push([said, still]),
    asSentences: new Function(`${read('js/app.js').match(/^const asSentence = .*$/m)[0]} ${read('js/app.js').match(/^const asSentences = .*$/m)[0]} return asSentences;`)(), plural: (n, one) => `${n} ${one}${n === 1 ? '' : 's'}` };
  lift(APP, ['closeTrackSheet', 'timeSaid'], env).closeTrackSheet('');
  assert.equal(asked.length, 1);
  assert.equal(asked[0][0](), '21.20 seconds. You beat your best by 26.19 seconds. 3 tracks, 4 wrong, was 1 minute 47.39 seconds.', 'and a time is said as one');
  assert.equal(asked.sel, '.tbt-end-words > :not(.tbt-keep)', 'and the two picture buttons beside the lines are not read as one of them');
  assert.equal(asked[0][1](), true);
  env.bonusEnded = false;
  assert.equal(asked[0][1](), false, 'not over a sheet begun again');
});

/* ---------- The page under it ---------- */

test('the red pen note has room under the writing line, and starts where the line does on a computer', () => {
  const feet = [...css.matchAll(/\.tbt-pen \{[^}]*?padding: 10px \d+px (?:max\()?(\d+)px/g)].map((m) => +m[1]);
  assert.deepEqual(feet, [8, 8], 'the foot of its arrow ran off the window');
  assert.match(css, /@media \(min-width: 561px\) \{\s*\.tbt-pen \.bg-write \{ margin-left: 0; \}\s*\.tbt-pen \.bg-hint \{ text-align: left; \}\s*\.tbt-pen \.bg-note \{ justify-content: flex-start; \}/);
});

test('the writing line is the paper it lies on', () => {
  const pen = css.match(/\.tbt-pen \{[^}]*\}/)[0];
  assert.match(pen, /var\(--margin-line\)[^;]*var\(--paper\);/, 'the red rule is carried down through it');
  assert.doesNotMatch(css, /--tbt-foot|\.tbt-rule--miss/);
});

test('the rules stand over the sleeves', () => {
  const src = liftSource(APP, 'renderTrackPicker');
  const sleeves = src.indexOf('class="tbt-shelf"');
  assert.ok(src.indexOf('Part of a title is enough.') < sleeves && src.indexOf('no skipping,') < sleeves);
  assert.ok(src.indexOf('vault and bonus tracks included') > sleeves);
});
