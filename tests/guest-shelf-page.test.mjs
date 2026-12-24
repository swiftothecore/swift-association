// The guest shelf and the artist's page behind each pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const app = read('js/app.js');
const LOOSE = new Set(['Christmas Songs', 'Soundtracks', 'Collaborations', 'Singles']);
const rec = (over = {}) => ({ best: 0, bestDiff: null, admitted: false, admittedDiff: null, diffs: {}, ...over });

test('only real records are counted, and the groups that are not come last', () => {
  assert.match(app, /const GUEST_LOOSE = new Set\(\["Christmas Songs", "Soundtracks", "Collaborations", "Singles"\]\);/);
  const { guestCounts } = lift(APP, 'guestCounts', { GUEST_LOOSE: LOOSE });
  const real = { 'olivia-rodrigo': 3, 'wicked-soundtrack': 2, 'hannah-montana': 5, 'billie-eilish': 5, 'ariana-grande': 8,
    'harry-styles': 4, 'sabrina-carpenter': 8, beyonce: 10, 'miley-cyrus': 12 };
  for (const g of C.GUESTS) {
    const cat = JSON.parse(read(g.file));
    assert.equal(guestCounts(cat).records, real[g.id], g.id);
    assert.equal(guestCounts(cat).songs, g.songCount, g.id);
    const names = cat.albums.map((a) => a.album), at = names.findIndex((n) => LOOSE.has(n));
    if (at >= 0) assert.ok(names.slice(at).every((n) => LOOSE.has(n)), g.id + ' has a record after its loose groups');
  }
});

test('the goal is true whatever has been done already', () => {
  const { guestGoalHTML } = lift(APP, 'guestGoalHTML', { GUEST_TARGET: C.GUEST_TARGET });
  assert.match(guestGoalHTML(rec()), /without a hint, on any difficulty/);
  assert.match(guestGoalHTML(rec({ best: 13 })), /You got all 13, but with a hint/);
  assert.match(guestGoalHTML(rec({ best: 13, admitted: true, admittedDiff: 'medium' })), /better stamp[\s\S]*a harder difficulty/);
  assert.match(guestGoalHTML(rec({ best: 13, admitted: true, admittedDiff: 'ultra' })), /Clear all 13 on Lyricist/);
  assert.match(guestGoalHTML(rec({ best: 13, admitted: true, admittedDiff: 'lyricist' })), /the best stamp there is/);
});

test('an artist opens on their own best, then on the difficulty the front page is set to', () => {
  let r = rec();
  const env = { guestRecord: () => r, pickedMode: { id: 'hard' }, GUEST_DIFFS: ['relaxed', 'easy', 'medium', 'hard', 'ultra', 'lyricist'] };
  const { guestOpeningDiff } = lift(APP, 'guestOpeningDiff', env);
  assert.equal(guestOpeningDiff('beyonce'), 'hard');
  r = rec({ best: 12, bestDiff: 'relaxed' });
  assert.equal(guestOpeningDiff('beyonce'), 'relaxed');
  r = rec({ best: 0, bestDiff: 'ultra', diffs: { ultra: 0 } });
  assert.equal(guestOpeningDiff('beyonce'), 'ultra', 'a nought is a game played');
  r = rec(); env.pickedMode = { id: 'custom' };
  assert.equal(guestOpeningDiff('beyonce'), 'medium');
});

test('a pass says aloud what is printed on it', () => {
  const { guestPassSpoken } = lift(APP, 'guestPassSpoken', { TOTAL_ROUNDS: C.TOTAL_ROUNDS, diffLabel: (d) => C.MODES[d].label });
  const g = C.GUESTS.find((x) => x.id === 'ariana-grande');
  assert.equal(guestPassSpoken(g, rec()), 'Ariana Grande, 159 songs, not played yet');
  assert.equal(guestPassSpoken(g, rec({ best: 0, diffs: { ultra: 0 } })), 'Ariana Grande, 159 songs, best 0 of 13');
  assert.equal(guestPassSpoken(g, rec({ best: 13, diffs: { relaxed: 13 } })), 'Ariana Grande, 159 songs, best 13 of 13, with a hint');
  assert.equal(guestPassSpoken(g, rec({ best: 13, admitted: true, admittedDiff: 'hard', diffs: { hard: 13 } })), 'Ariana Grande, 159 songs, admitted on Hard');
});

test('an artist\'s page is a step of history over the shelf, and back is spent on it once', () => {
  const entries = [{ slug: 'guests', state: {} }];
  const history = { get state() { return entries.at(-1).state; }, back() { entries.pop(); },
    replaceState(s) { entries.at(-1).state = s; } };
  const env = { history, routing: false, steppingBack: false, setTimeout() {}, BOARD_PAGES: { guestdetail: { slug: 'guests', entry: () => ({ page: 'beyonce', diff: env.diff, top: 904 }) } },
    currentRouteSlug: () => entries.at(-1).slug, pushRoute: (slug, state) => entries.push({ slug, state }), diff: 'medium' };
  const { stepIn, keepStep, steppedBackOver } = lift(APP, ['stepIn', 'keepStep', 'steppedBackOver'], env);
  stepIn('guestdetail'); stepIn('guestdetail');
  assert.equal(entries.length, 2, 'one step however often it is drawn');
  env.diff = 'hard'; keepStep('guestdetail');
  assert.deepEqual({ ...history.state }, { over: 'guests', page: 'beyonce', diff: 'hard', top: 904 });
  assert.equal(steppedBackOver('guests'), true);
  assert.equal(entries.length, 1);
  assert.equal(steppedBackOver('guests'), true, 'a second quick press waits for the first');
  assert.equal(entries.length, 1);
  env.steppingBack = false;   // popstate
  assert.equal(steppedBackOver('guests'), false, 'nothing left to go back over');
});

test('a phone\'s two-to-a-rail width is the same in the code and the styles', () => {
  const width = app.match(/const GUEST_PHONE_RAIL = (\d+);/)[1];
  const queries = [...read('styles.css').matchAll(/@container guestrack \(max-width: (\d+)px\)/g)].map((m) => m[1]);
  assert.ok(queries.length && queries.every((q) => q === width), queries.join());
});

test('a page opened again from the history keeps its tab, and a pass pressed afresh takes its own', () => {
  const env = { history: { state: { page: 'beyonce', diff: 'hard', top: 904 } }, GUESTS: C.GUESTS, LINEUP_OPEN: false, LINEUP_PASS: { id: 'lineup' },
    GUEST_DIFFS: ['relaxed', 'easy', 'medium', 'hard', 'ultra', 'lyricist'], guestDiffPicked: false, guestSelectedDiff: 'medium', guestShelfScrollY: 0,
    screens: { guests: { classList: { contains: () => false } } }, window: { scrollY: 0 }, guestOpeningDiff: () => 'relaxed',
    stepIn() {}, keepStep() {}, renderGuestDetail() {}, flipAwayToScreen() {}, placeWindowAfterTurn() {} };
  const { openGuestRoute, selectGuest } = lift(APP, ['selectGuest', 'openGuestRoute'], env);
  assert.equal(openGuestRoute(), true);
  assert.equal(env.guestSelectedDiff, 'hard');
  assert.equal(env.guestShelfScrollY, 904);
  selectGuest('beyonce');
  assert.equal(env.guestSelectedDiff, 'relaxed');
});
