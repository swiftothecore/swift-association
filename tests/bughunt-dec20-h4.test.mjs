import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/bonus.js';
import * as C from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const escapeHtml = (s) => String(s);

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};
const S = await import('../js/storage.js');

// An element with just enough of one: attributes, classes, and whatever a test hangs on it.
const el = (over = {}) => {
  const cls = new Set();
  return {
    style: { setProperty(k, v) { this[k] = v; } }, dataset: {}, innerHTML: '', textContent: '', attrs: {},
    classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c),
      toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)) },
    setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; },
    querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, ...over,
  };
};

// "one" folds to "1", and one character was turned away as a probe.
test('Track by Track takes "one" where a single title on the record has it', () => {
  const sheet = (...titles) => B.trackCandidates({ slots: titles.map((title, i) => ({ n: i + 1, title, alt: false })) });
  const red = sheet('Red', '22', 'The Lucky One'), speakNow = sheet('Mine', 'Foolish One');
  assert.equal(B.resolveTrackGuess('one', red).hit, 'The Lucky One');
  assert.equal(B.resolveTrackGuess('One', speakNow).hit, 'Foolish One');
  // Still a probe guard, and a numeral is never half of another.
  for (const probe of ['1', '2', 'l', 'lu', 'two', '...']) assert.equal(B.resolveTrackGuess(probe, red).hit, null, probe);
  assert.equal(B.resolveTrackGuess('22', red).hit, '22');
});

test('a run that scored nothing is a run played, on the album and the guest panel', async () => {
  store.clear();
  S.recordAlbumFocusRun('Midnights', 0, 'hard');
  S.recordGuestRun('beyonce', 0, 'hard');
  assert.deepEqual(S.albumFocusRecord('Midnights').diffs, { hard: 0 });
  S.recordAlbumFocusRun('Midnights', 4, 'easy');
  S.recordAlbumFocusRun('Midnights', 2, 'easy');
  assert.deepEqual(S.albumFocusRecord('Midnights').diffs, { hard: 0, easy: 4 });

  const body = el();
  const env = {
    $: () => body, escapeHtml, albumFocusRecord: S.albumFocusRecord, guestRecord: S.guestRecord,
    TOTAL_ROUNDS: C.TOTAL_ROUNDS, ALBUM_FOCUS_TARGET: C.ALBUM_FOCUS_TARGET, MODES: C.MODES, GUESTS: C.GUESTS,
    diffLabel: (d) => C.MODES[d].label, afSelectedDiff: 'hard', guestSelectedDiff: 'hard', guestSelected: 'beyonce',
    loadGuest: async () => ({ albums: [], words: [] }), guestCounts: () => ({ songs: 0, records: 0, words: 0 }),
    normalizeGuestPalette: () => ({ axis: 'album', colors: {} }),
  };
  const { renderAlbumDetail, renderGuestDetail } = lift(APP, ['renderAlbumDetail', 'renderGuestDetail'], env);
  renderAlbumDetail('Midnights');
  assert.match(body.innerHTML, /Hard · best 0\/13/);
  assert.match(body.innerHTML, /Play again/);
  env.afSelectedDiff = 'ultra';
  renderAlbumDetail('Midnights');
  assert.match(body.innerHTML, /Ultra · not played yet/);
  await renderGuestDetail('beyonce');
  assert.match(body.innerHTML, /class="best-num">0<span class="best-unit"> \/ 13</);
  assert.match(body.innerHTML, /best on Hard/);
});

test('the keepsake buttons never drop a keyboard\'s focus while they work', async () => {
  const body = { tagName: 'BODY' };
  const doc = { activeElement: null, body };
  const btn = el({ focus() { doc.activeElement = btn; } });
  let off = false;
  Object.defineProperty(btn, 'disabled', { get: () => off, set: (v) => { off = v; if (v && doc.activeElement === btn) doc.activeElement = body; } });
  let later = null;
  let copies = 0;
  const env = { document: doc, pictureAtWork: null, setTimeout: (fn) => { later = fn; }, copyPng: async () => { copies++; }, touchFirst: () => false,
    PICTURE_SAYS: { copied: ['Copied', 'Picture copied.'] }, $: () => el() };
  const { takePicture } = lift(APP, 'takePicture', env);
  const press = () => takePicture(btn, 'copy', () => ({ noun: 'bracelet', draw: async () => 'png' }));
  doc.activeElement = btn;
  await press();
  assert.equal(doc.activeElement, btn);
  // It says it is busy without being `disabled`, and a second press meanwhile does nothing.
  assert.equal(btn.attrs['aria-disabled'], 'true');
  await press();
  assert.equal(copies, 1);
  later();
  assert.equal(doc.activeElement, btn);
  assert.equal(btn.attrs['aria-disabled'], 'false');
  // Moved on meanwhile, or pressed with a pointer that never focused it: left alone.
  await press();
  const other = {};
  doc.activeElement = other;
  later();
  assert.equal(doc.activeElement, other);
});

test('a held Enter does not run on through a challenge card', () => {
  const heard = [];
  const env = { document: { addEventListener: (type, fn, capture) => { if (type === 'keydown' && capture) heard.push(fn); } },
    window: { addEventListener() {} } };
  try { lift(APP, 'wireInput', env).wireInput(); } catch { /* the rest of the wiring needs a page */ }
  const press = (repeat, inside) => {
    let stopped = false;
    const target = { matches: () => false, closest: (sel) => (sel.split(',').some((s) => s.trim() === inside) ? {} : null) };
    const e = { key: 'Enter', repeat, target, preventDefault() {}, stopImmediatePropagation() { stopped = true; } };
    heard[0](e);
    return stopped;
  };
  assert.equal(press(true, '.chall-act'), true);
  assert.equal(press(true, '.chall-return-slot'), true);
  assert.equal(press(false, '.chall-act'), false);
  assert.equal(press(true, '.mx-track'), false);
});

test('the album palette redraws the track picker, its sheet and a finished strand', () => {
  const drawn = [];
  let on = '';
  const screens = new Proxy({}, { get: (_, name) => ({ classList: { contains: () => name === on } }) });
  const env = { screens, SETTINGS_DRAWN_IN: new Set(['clock', 'colorBlindAlbums', 'censorExplicit']), isTrackRun: () => true,
    renderTrackPicker: () => drawn.push('tracks'), repaintTrackSheet: () => drawn.push('sheet'),
    repaintFinishedBracelet: () => drawn.push('strand'), applyAgainBtnLabel: () => drawn.push('postmark') };
  const { redrawUnderSettings } = lift(APP, 'redrawUnderSettings', env);
  for (on of ['tracks', 'bonusplay', 'results']) redrawUnderSettings('colorBlindAlbums');
  redrawUnderSettings('clock');
  assert.deepEqual(drawn, ['tracks', 'sheet', 'strand', 'postmark', 'postmark']);
});

test('a finished strand is restrung in the palette now on, with its postmark and open note kept', () => {
  const strung = [];
  const env = {
    ALBUM_COLORS: C.ALBUM_COLORS, CB_ALBUM_COLORS: C.CB_ALBUM_COLORS, settings: { colorBlindAlbums: true },
    albumPalette: () => C.CB_ALBUM_COLORS, dailyResultIsSealed: () => false, postmarkAt: 'then', screens: { results: { classList: { contains: () => false } } },
    braceletMemoryOpen: () => true, setBraceletMemoryOpen: (v) => strung.push(v), $: () => null,
    renderFinishedBracelet: (_results, _albums, opts) => strung.push(opts),
    finishedStrand: { results: [true], albums: ['Red'], opts: { colors: C.ALBUM_COLORS } },
  };
  lift(APP, 'repaintFinishedBracelet', env).repaintFinishedBracelet();
  const [opts, open] = strung;
  assert.equal(opts.colors, C.CB_ALBUM_COLORS);
  assert.equal(opts.postmarkAt, 'then');
  assert.equal(open, true);
});

test("a perfect challenge's keepsake is pressed in foil like its results page", () => {
  const card = (over, missed = 0) => {
    const env = { gameType: 'challenge', roundResults: Array.from({ length: 13 }, (_, i) => i >= missed), currentMode: C.MODES.medium, gameTimeSum: 40,
      window: {}, todayKey: () => '2026-12-19', settings: {}, $: () => ({ innerHTML: '' }), sameFriend: () => null, hintsUsed: 0, fmtTime: String,
      document: { documentElement: { dataset: {} }, body: { dataset: {} } }, TOTAL_ROUNDS: 13, currentChallenge: {},
      challengeCard: { name: 'Vanishing Word', dark: false, won: true, score: 13, total: 13, bead: false, ink: null, secs: 40, ...over } };
    return lift(APP, 'buildCardMeta', env).buildCardMeta();
  };
  assert.equal(card({}).perfect, true);
  assert.equal(card({ score: 12 }).perfect, false);
  assert.equal(card({ won: false }).perfect, false);             // thirteen pages, and the goal still missed
  // Beads are not pages, so a card scored in them is asked about its pages.
  assert.equal(card({ bead: true, score: 27, target: 26 }).perfect, true);
  assert.equal(card({ bead: true, score: 13, target: 10 }, 1).perfect, false);
  assert.equal(card({ bead: true, score: 13, target: 20, won: false }).perfect, false);
});

test('the beads note says what each challenge page showed and every song it took', () => {
  const recap = el(), nodes = { braceletRecap: recap };
  const env = {
    printedWord: String,
    $: (id) => nodes[id] || null, document: { querySelector: () => null }, escapeHtml, censor: String, TOTAL_ROUNDS: 13,
    braceletFilledCount: (r) => r.length, braceletFinish: () => 'gloss', braceletTrinketId: () => null,
    braceletLayout: (_t, _a, n) => ({ slots: Array.from({ length: n }, (_, index) => ({ index })), omitted: 0, visibleStart: 0 }),
    beadPreviewSVG: () => '', BRACELET_FINISH_COPY: {}, BRACELET_SPECIAL_TRINKETS: [], albumPalette: () => ({}),
    roundWords: [null, null, 'cry'], roundPrompts: [['rain', 'car'], '', 'cry'], roundSongs: ['Fearless', 'Mean', 'Mine'],
    roundMultiNamed: [[], [], [{ title: 'Cold As You', album: 'Taylor Swift' }]], roundTimes: [],
    commonRuleActive: () => false, IMPOSTOR_ACTS: {}, roundImpostorAct: [], recapPool: [], clauseSpans: String,
  };
  const { renderBraceletDetails } = lift(APP, ['renderBraceletDetails', 'recapSong'], env);
  renderBraceletDetails([true, true, true], ['Fearless', 'Speak Now', 'Speak Now'], { total: 13 });
  const rows = recap.innerHTML.split('<li').slice(1);
  assert.match(rows[0], />rain \+ car<\/b> page 1</);
  assert.match(rows[1], /-page">page 2</);
  assert.match(rows[2], />cry<\/b> page 3</);
  assert.match(rows[2], /Cold As You \+ Mine/);
  assert.match(rows[2], /Taylor Swift \+ Speak Now/);
  // A saved Daily with no words in it gives its page number alone, never the last live run's word.
  renderBraceletDetails([true], ['Fearless'], { total: 13, words: [], songs: ['Fearless'] });
  assert.match(recap.innerHTML, /-page">page 1</);
});

test("an open ink tray turns over to a release day's line with the title", () => {
  const line = el({ textContent: 'tap an ink · the title above is written in it' });
  const env = {
    document: { querySelector: (sel) => (sel.startsWith('#inkTrayBody') ? line : null) }, $: () => null, window: {},
    TS_MILESTONES: C.TS_MILESTONES, MAST_INKS: C.MAST_INKS, MAST_INK_BY_SLUG: C.MAST_INK_BY_SLUG, todayKey: () => '2026-10-22',
    christmasFinishFor: (day) => (day.endsWith('12-25') ? 'anv-christmas' : ''),
  };
  const { refreshDateSurfaces } = lift(APP, ['albumTileName', 'dayInkFor', 'inkTrayLine', 'refreshDateSurfaces'], env);
  refreshDateSurfaces();
  assert.equal(line.textContent, 'tap an ink · today the title wears Red');
  env.todayKey = () => '2026-10-23';
  refreshDateSurfaces();
  assert.equal(line.textContent, 'tap an ink · the title above is written in it');
  env.todayKey = () => '2026-12-25';
  refreshDateSurfaces();
  assert.equal(line.textContent, 'tap an ink · today the title wears red and green');
});
