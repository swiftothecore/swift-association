// The records page, the charm collection and the charms' own wording. Functions are lifted out
// of app.js and run as the page runs them, with the module round them stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { ACHIEVEMENTS, ACH_BY_ID, ACH_GROUP_OF } from '../js/config.js';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

test('the Enter that confirms a composed word does not sign the records page', () => {
  // Every name field's id is on the list the composition guard stops Enter for.
  const guard = source.match(/\(e\.isComposing \|\| e\.keyCode === 229\) && e\.target\.matches\("([^"]+)"\)/)[1];
  for (const id of ['#nameInput', '#recSignInput', '#fmNameInput']) assert.ok(guard.split(', ').includes(id), id);
});

test('the games-played ladder names the games it counts', async () => {
  const held = new Map();
  globalThis.localStorage = { getItem: (k) => held.get(k) ?? null, setItem: (k, v) => held.set(k, String(v)), removeItem: (k) => held.delete(k) };
  const { updateStats, totalPlayed } = await import('../js/storage.js');
  for (let i = 0; i < 20; i++) updateStats(9, 'inf-3lives-easy', 4);
  assert.equal(totalPlayed(), 0);   // an Infinite run never counts, so "Play 5 games" was not the ask
  updateStats(9, 'easy', 4);
  assert.equal(totalPlayed(), 1);
  for (const [id, n] of [['play-5-games', 5], ['play-15-games', 15], ['play-89-games', 89]]) {
    assert.match(ACH_BY_ID[id].desc, new RegExp(`\\b${n} Classic games`), id);
  }
});

test('Hits Different names its three game types, since there are seven', () => {
  const unlocked = [];
  const env = {
    markTypePlayed: () => env.seen, shelfTypesPlayed: (o) => Object.keys(o).length, SHELF_TYPES: new Array(7),
    markDayTypePlayed: () => 0, todayKey: () => '2026-12-21', unlock: (id) => unlocked.push(id),
  };
  const { foldShelfBreadth } = lift(APP, 'foldShelfBreadth', env);
  env.seen = { album: true, challenge: true, custom: true, guest: true };
  foldShelfBreadth('guest');
  assert.deepEqual(unlocked, []);   // four types played and the charm is not earned
  env.seen = { classic: true, infinite: true, daily: true };
  foldShelfBreadth('daily');
  assert.ok(unlocked.includes('play-all-three-game-types'));
  for (const type of [/Classic/, /Infinite/, /Daily/]) assert.match(ACH_BY_ID['play-all-three-game-types'].desc, type);
});

test('a title written with its full stop earns Once Again With Feeling, and the charm says which marks', () => {
  const written = (title, line) => {
    const unlocked = [];
    lift(APP, 'checkCatalogueCharms', {
      catalogueCharmsLive: () => true, cataloguePageHasWord: () => false, isTrackNumber: () => false, round: 1,
      releasedSongs: () => [{ title: 'a' }, { title: 'bb' }], ownRunSongs: () => [], roundSongs: [],
      $: () => ({ value: line }), unlock: (id) => unlocked.push(id),
    }).checkCatalogueCharms({ title });
    return unlocked.includes('type-title-punctuation-exactly');
  };
  assert.ok(written('Mr. Perfectly Fine', 'mr. perfectly fine'));
  assert.ok(!written('Mr. Perfectly Fine', 'mr perfectly fine'));
  assert.ok(written('So It Goes...', 'so it goes...'));
  assert.ok(written('Is It Over Now?', 'Is It Over Now?'));
  // An apostrophe or a comma is how the title is spelled, and never counted.
  assert.ok(!written("Don't You", "don't you"));
  assert.match(ACH_BY_ID['type-title-punctuation-exactly'].desc, /“!”, “\?” or “\.”/);
});

test('Climbed Right Back Up is not filed under Infinite, where it cannot be earned', () => {
  // endGame reads it only when the run was not an Infinite one, whose last page is always a miss.
  const classicOnly = source.slice(source.indexOf('  if (!isInfinite) {\n    if (score === TOTAL_ROUNDS) unlock("perfect-13");'));
  assert.ok(classicOnly.slice(0, classicOnly.indexOf('\n  if (isInfinite) {')).includes('unlock("finish-on-5-streak-after-miss")'));
  assert.equal(ACH_GROUP_OF['finish-on-5-streak-after-miss'], 'misfires');
  assert.equal(ACH_GROUP_OF['recover-after-miss-3-times-one-game'], 'misfires');
});

test('a charm earned in another tab survives the next one earned here', () => {
  let stored = { 'streak-5': 'a', 'open-settings-menu': 'b' };   // the second came from another tab
  const env = {
    devNoLog: false, challengeRunActive: false, CHALLENGE_ACH_IDS: new Set(), ACH_BY_ID, dailySealHolding: false,
    earnedAchievements: { 'streak-5': 'a' }, newlyUnlocked: [], bonusGame: null, bonusEnded: false, gameType: 'classic',
    loadAchievements: () => ({ ...stored }), saveAchievements: (o) => { stored = { ...o }; },
    dailyResultIsSealed: () => false, checkMetaAchievements() {}, activeScreenName: () => 'game', showToast() {},
  };
  const { unlock } = lift(APP, 'unlock', env);
  unlock('type-reputation-tv');
  assert.deepEqual(Object.keys(stored).sort(), ['open-settings-menu', 'streak-5', 'type-reputation-tv']);
  unlock('open-settings-menu');   // already earned over there: not new here
  assert.deepEqual(env.newlyUnlocked, ['type-reputation-tv']);
});

test('a name signed in another tab is not written over by the next switch pressed here', () => {
  const start = source.indexOf('  window.addEventListener("storage", (e) => {\n    if (e.key !== SETTINGS_KEY');
  const listener = source.slice(start, source.indexOf('\n  });', start) + 6);
  const heard = [];
  const settings = { playerName: '', sound: false, stemMatching: true };
  let running = false;
  // eslint-disable-next-line no-new-func
  new Function('window', 'SETTINGS_KEY', 'settings', 'loadSettings', 'settingsOverRun', listener)(
    { addEventListener: (_, fn) => heard.push(fn) }, 'settings', settings,
    () => ({ playerName: 'Corey', sound: false, stemMatching: false }), () => running);
  running = true;
  heard[0]({ key: 'settings', newValue: '{}' });
  assert.deepEqual(settings, { playerName: 'Corey', sound: false, stemMatching: true });   // a live run keeps its word forms
  running = false;
  heard[0]({ key: 'settings', newValue: '{}' });
  assert.equal(settings.stemMatching, false);
});

test('a range that opens two days before a month ends names one month, not two on top of each other', () => {
  const day = (k) => new Date(k + 'T00:00:00Z');
  const plus = (k, n) => { const d = day(k); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const months = (today) => {
    const { sessionsHTML } = lift(APP, 'sessionsHTML', {
      _sessView: 'm1', todayKey: () => today, settings: { weekStart: 'mon' }, keyMinus: (k, n) => plus(k, -n), keyPlus: plus,
      keyMonth: (k) => day(k).getUTCMonth(), MON_ABBR: ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
      sessLevel: () => 0, sessHatch: () => '', sessionDayLabel: () => '', escapeHtml: (s) => s,
    });
    return [...sessionsHTML([]).matchAll(/left:[\d.]+%">([a-z]{3})</g)].map((m) => m[1]);
  };
  assert.deepEqual(months('2026-12-28'), ['dec']);          // opens on Nov 29
  assert.deepEqual(months('2026-12-19'), ['nov', 'dec']);   // opens on Nov 20
});

test('a jump down the charm collection lays every tile out before it aims', () => {
  const tiles = [{ style: {} }, { style: {} }];
  let aimed = null;
  const { scrollToCharms } = lift(APP, 'scrollToCharms', {
    $: () => ({ querySelectorAll: () => tiles }), motionReduced: () => false,
  });
  scrollToCharms({ scrollIntoView: (o) => { aimed = { ...o, laid: tiles.every((t) => t.style.contentVisibility === 'visible') }; } });
  assert.deepEqual(aimed, { behavior: 'smooth', block: 'start', laid: true });
  scrollToCharms(null);   // a theme with no section on the page
});
