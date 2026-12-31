// The end of a run: the tally and its best, the stamps, the list of pages, and what Enter does there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import { escapeHtml } from '../js/util.js';

const APP = '../../js/app.js';

/* ---------- the best, in the tally ---------- */

test('the tally says the best the run walked in on, and calls it the old one only when it was passed', () => {
  const cell = (score, was, now = score) => {
    const c = lift(APP, 'bestCell', { score }).bestCell(was, now);
    return c && `${c.v} ${c.l}`;
  };
  assert.equal(cell(9, { score: 13 }), '13 your best');
  assert.equal(cell(10, { score: 9 }), '9 old best');
  assert.equal(cell(9, { score: 9 }), '9 your best', 'a tie, even one won on time');
  assert.equal(cell(9, undefined), null, 'a first score has nothing to stand beside');
  assert.equal(cell(0, undefined), 'none yet your best', 'and a first run that named nothing has set none');
  assert.equal(cell(0, { score: 2 }, 3), '2 your best', 'three pages reached with nothing named beats nothing');
});

test('voiding the records over a results page takes the best out of the tally, and the undo puts it back', () => {
  const cells = ['named', 'best', 'time'].map((k) => ({ k, hidden: false }));
  const led = { style: {}, querySelector: () => cells[1], querySelectorAll: () => cells.filter((c) => !c.hidden) }, banner = { style: { display: '' } }, label = {};
  const { showTallyBest } = lift(APP, 'showTallyBest', { $: (id) => (id === 'finalLedger' ? led : banner), tallyLabel: () => label });
  showTallyBest(false);
  assert.equal(label.hidden, false, 'the line the news had taken says "the final tally" again');
  assert.deepEqual([cells[1].hidden, banner.hidden, led.style.gridTemplateColumns], [true, true, 'repeat(2, 1fr)']);
  showTallyBest(true);
  assert.deepEqual([cells[1].hidden, banner.hidden, led.style.gridTemplateColumns], [false, false, 'repeat(3, 1fr)']);
  assert.equal(label.hidden, true);
  banner.style.display = 'none';   // a run with no news keeps the plain line, whatever is undone
  showTallyBest(true);
  assert.equal(label.hidden, false);
});

test('a new best time says how much faster it was', () => {
  const { fasterBy } = lift(APP, 'fasterBy');
  assert.deepEqual([0.4, 0.99, 1.2, 1.6, 17.2].map(fasterBy),
    ['a hair faster', 'a hair faster', '1 second faster', '2 seconds faster', '17 seconds faster']);
});

/* ---------- ENCORE ---------- */

test('an encore costs a life for every page missed, and from three misses it is a new run', () => {
  const stamps = [];
  const env = { ENCORE_LIVES: 3, inkStamp: (_btn, _art, sub, _word, says) => stamps.push([sub, says]) };
  const { paintEncoreStamp } = lift(APP, 'paintEncoreStamp', env);
  const lives = [0, 1, 2, 3, 13].map((missed) => {
    env.roundResults = Array.from({ length: 13 }, (_, i) => i >= missed);
    paintEncoreStamp();
    return env.encoreLives;
  });
  assert.deepEqual(lives, [3, 2, 1, 0, 0]);
  assert.deepEqual(stamps.map(([sub]) => sub),
    ['INFINITE · 3 LIVES LEFT', 'INFINITE · 2 LIVES LEFT', 'INFINITE · 1 LIFE LEFT', 'INFINITE · FROM PAGE 1', 'INFINITE · FROM PAGE 1']);
  assert.match(stamps[2][1], /from page 14, with 1 life left/);
  assert.match(stamps[3][1], /new Infinite run from page 1/);
});

test('the press does what the stamp said', () => {
  const env = { encoreLives: 2, startingLives: () => 3, roundResults: Array(13).fill(true), TAB_ID: 't', settings: {}, $: () => ({ style: {} }) };
  const { startInfinite } = lift(APP, 'startInfinite', env);
  startInfinite('3lives', { carry: true });
  assert.deepEqual([env.lives, env.runCarry.from], [2, 13]);
  startInfinite('3lives', { carry: false });
  assert.equal(env.lives, 3, 'a new run has all of its own');
});

/* ---------- Enter ---------- */

const enter = (over = {}, key = {}) => {
  let played = 0;
  const body = {}, stamp = { id: 'replayBtn', getClientRects: () => [1], click: () => played++ };
  const page = (on, parts = {}) => ({ inert: false, classList: { contains: () => on }, querySelector: (sel) => parts[sel] || null });
  const { keys = {}, shelf = false } = over;
  const env = { screens: { results: page(!shelf, keys), bonusplay: page(shelf, keys) }, bonusEnded: shelf, endRowAt: 1000, activePageTurn: null, browseKeyIsFree: () => true,
    document: { activeElement: body, body }, gameType: 'classic', replayRun: { at: 1000 }, performance: { now: () => 9000 }, RESULTS_DEAF_MS: 1200,
    $: () => stamp, ...over };
  if (keys['.end-key.is-again']) keys['.end-key.is-again'].click = () => played++;
  lift(APP, 'handleReplayEnter', env).handleReplayEnter({ key: 'Enter', repeat: false, preventDefault() {}, ...key });
  return played;
};
test('Enter plays again from the results, and from nothing else', () => {
  assert.equal(enter(), 1);
  assert.equal(enter({ document: { activeElement: { classList: { contains: (c) => c === 'screen' } } } }), 1, 'the page itself holds the keyboard');
  assert.equal(enter({}, { repeat: true }), 0, 'a held key');
  assert.equal(enter({ performance: { now: () => 1400 } }), 0, 'the Enter that ended the run, pressed twice');
  assert.equal(enter({ gameType: 'daily' }), 0, 'KEEP WRITING wears the same stamp');
  assert.equal(enter({ browseKeyIsFree: () => false }), 0, 'a field or a window has it');
  assert.equal(enter({ document: { activeElement: { classList: { contains: () => false } } } }), 0, 'a button tabbed to keeps its own');
  assert.equal(enter({ $: () => ({ getClientRects: () => [], click: () => assert.fail() }) }), 0, 'nothing on the page to press');
});
test('Enter presses REPLAY on every other ending, by the same rules', () => {
  const key = () => ({ '.end-key.is-again': { id: 'replayChallenge', getClientRects: () => [1] } });
  const stamp = { $: () => ({ getClientRects: () => [], click: () => assert.fail('the hidden stamp was pressed') }) };
  for (const shelf of [false, true]) {
    assert.equal(enter({ ...stamp, keys: key(), shelf, replayRun: null }), 1);
    assert.equal(enter({ ...stamp, keys: key(), shelf, replayRun: null, performance: { now: () => 1400 } }), 0, 'its own clock, from when the keys were laid');
  }
  assert.equal(enter({ ...stamp, keys: key(), shelf: true, bonusEnded: false }), 0, 'a shelf page still in play');
  assert.equal(enter({ ...stamp, keys: { ...key(), '.dark-invite.is-fresh': {} }, gameType: 'challenge' }), 0, 'a dark side has just opened, and is not to be swept away');
});

test('the name is asked for once, so a second press of the last page\'s Enter does not answer it', () => {
  let now = 0, signed = null;
  const says = {}, name = {}, input = { value: '' }, marks = [];
  const line = { style: {}, contains: () => false, querySelector: () => says, classList: { toggle: (_, on) => { signed = on; } } };
  const { promptSignOnce } = lift(APP, ['promptSignOnce', 'signLine'], { $: (id) => ({ namePrompt: line, nameInput: input, saveNameBtn: {}, signedName: name })[id],
    performance: { now: () => now }, RESULTS_DEAF_MS: 1200, settings: {}, setTimeout: () => 0, setPlayerName: String, markCoachmark: (id) => marks.push(id) });
  const press = (at) => { now = at; input.onkeydown({ key: 'Enter' }); return line.style.display; };
  promptSignOnce();
  assert.deepEqual([signed, says.textContent], [false, 'sign your notebook']);
  assert.deepEqual(marks, ['signName'], 'asked is asked, whatever is done with it');
  assert.equal(press(300), '');
  assert.equal(press(1500), 'none', 'an empty line goes away');
  promptSignOnce();
  input.value = 'Someone';
  assert.equal(press(1600), '', 'a name already written is taken at once, and stays where it was signed');
  assert.deepEqual([signed, says.textContent, name.textContent], [true, 'signed', 'Someone']);
});

/* ---------- the list of pages ---------- */

test('a missed page remembers the title that ended it, or that nothing was handed in', () => {
  const { wroteOnMisses } = lift(APP, 'wroteOnMisses', {
    roundResults: [true, false, false, false], roundTyped: [true, true, false, true],
    roundRejects: [[{ title: 'Mean' }], [{ title: 'Mine' }, { title: 'Style' }], [{ title: 'Mine' }], [{ title: null }]] });
  assert.deepEqual(wroteOnMisses(), [null, 'Style', '', null]);
});

test('a missed page names songs it would have taken, and only where it took any that sing the word', () => {
  const song = (title, near = 0) => ({ title, near });
  const env = { gameType: 'classic', escapeHtml, censor: String, oneVersionEach: (l) => l, effectiveStrict: () => false, effectiveNoTitle: () => true,
    isAlbumAnswer: () => true, wordProximity: (s) => s.near, dailySeed: (t) => t.length, recapPool: [] };
  const { missFits } = lift(APP, ['missFits', 'recapSong'], env);
  const fits = (...songs) => { env.validSongs = (_w, _s, noTitle) => { assert.equal(noTitle, true); return songs; }; return missFits('rain').replace(/<\/?b>/g, '').replace(/&nbsp;/g, ' '); };
  assert.equal(fits(), '');
  assert.equal(fits(song('Mine')), 'only Mine fits');
  assert.equal(fits(song('Style', 1), song('Mine')), 'Mine and Style fit');
  assert.equal(fits(song('Clean'), song('Mine'), song('Forever & Always', 1), song('Dear John', 1)), 'Mine, Clean, and 2 more fit');
  env.recapPool = [song('Mine')];
  assert.equal(fits(song('Mine')), 'only <span class="recap-song" role="button" tabindex="0" data-song="Mine">Mine</span> fits', 'a song of the run opens from its row');
  for (const kind of ['challenge', 'album', 'guest', 'lineup']) { env.gameType = kind; assert.equal(fits(song('Mine')), '', kind); }
});

test('an old Daily that kept no titles says its pages were missed, and a hostile one is only text', () => {
  const env = { DAILY_BRACELET_VERSION: 1, TOTAL_ROUNDS: 13, settings: {}, dailySeed: () => 1 };
  const { normalizeDailyBracelet } = lift(APP, 'normalizeDailyBracelet', env);
  assert.deepEqual(normalizeDailyBracelet({ roundResults: [false] }, '2026-12-01').wrote, []);
  assert.deepEqual(normalizeDailyBracelet({ bracelet: { results: [false, false, false], wrote: ['Style', '', { x: 1 }] } }, '2026-12-01').wrote, ['Style', '', null]);
  const kept = [{ line: 'a', tier: 'verse', short: true }, { line: 'b', tier: 'verse' }];
  assert.deepEqual(normalizeDailyBracelet({ bracelet: { results: [true, true], verseKeepsake: kept } }, '2026-12-31').verseKeepsake.map((k) => !!k.short), [true, false], 'a verse short of its last line is not called whole when the day is opened again');
});

test('the list says what was written, that the page ran out, was passed, or was only missed', () => {
  const recap = { querySelector: () => null, classList: { toggle() {} } };
  const env = { $: (id) => (id === 'braceletRecap' ? recap : null), TOTAL_ROUNDS: 13, recapPool: [], roundHinted: [], friendsOnPage: () => [], document: { querySelector: () => null }, escapeHtml, censor: String, printedWord: String,
    braceletFilledCount: (r) => r.length, braceletFinish: () => 'clear', braceletLayout: (_t, _a, n) => ({ slots: Array.from({ length: n }, (_, index) => ({ index })), omitted: 0, visibleStart: 0 }),
    beadPreviewSVG: () => '', BRACELET_FINISH_COPY: {}, albumPalette: () => ({}), roundWords: ['rain', 'town', 'park'], roundPrompts: [], roundSongs: [], roundTimes: [3, 10, 4],
    roundMultiNamed: [], roundImpostorAct: [], IMPOSTOR_ACTS: {}, commonRuleActive: () => false, comboRuleActive: () => false, newSongRuleActive: () => false,
    verdictMark: () => 'X ', wroteOnMisses: () => ['<b>Style', '', null], missFits: () => 'Mine fits', currentMode: { seconds: 10 } };
  const { renderBraceletDetails } = lift(APP, ['renderBraceletDetails', 'recapSong'], env);
  const rows = () => { renderBraceletDetails([false, false, false], [], {}); return recap.innerHTML.split('<li').slice(1).map((r) => r.match(/-title">(.*)<span class="sr-only"> · /)[1]); };
  assert.deepEqual(rows(), ['X <span class="sr-only">you wrote </span>&lt;b&gt;Style', 'the page ran out', 'missed']);
  assert.doesNotMatch(recap.innerHTML, /\ds</, 'a missed page has no time');
  env.currentMode = { seconds: 0 };
  assert.equal(rows()[1], 'you passed', 'a page with no clock cannot run out');
});
