// How a run is dealt, left, kept and ended: the countdown under a finished run, the pause card,
// the word draw on long runs. Each test drives the function as the page does, with the module
// round it stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { paperTextInk, wordTaken } from '../js/util.js';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const between = (from, to) => { const a = source.indexOf(from); return source.slice(a, source.indexOf(to, a)); };
const screen = (active) => ({ classList: { contains: () => active } });

/* ---------- Leaving on a finished run ---------- */

test('a run ended under its last countdown is not ended again when the countdown runs out', () => {
  const ticking = new Set([7]);
  const env = {
    gameType: 'challenge', countdownId: 7, clearInterval: (id) => ticking.delete(id),
    FINALE_ERAS: ['gold'], runProgressId: null,
  };
  lift(APP, 'endGame', env).endGame();
  assert.equal(ticking.size, 0);
  assert.equal(env.countdownId, null);
});

test('the pause card does not lie over the results of a run that ended as the page was left', () => {
  const log = [];
  const env = {
    screens: { game: screen(true) }, runDecided: () => true, gameType: 'classic',
    dropRunPause: () => log.push('card down'), endGame: () => log.push('run ended'),
  };
  lift(APP, 'parkRun', env).parkRun();
  assert.deepEqual(log, ['card down', 'run ended']);
});

test('nor over the back cover of a shelf run ended the same way', () => {
  const log = [];
  let hide = null;
  const body = between('  window.addEventListener("pagehide", (e) => {', '  // Charms earned, or voided, in another tab.');
  new Function('window', 'interruptRun', 'screens', 'bonusRunDecided', 'dropRunPause', 'quitBonusGame', 'parkRun', 'let pageLeft;' + body)(
    { addEventListener: (_, fn) => { hide = fn; } }, () => log.push('paused'), { bonusplay: screen(true), game: screen(false) },
    () => true, () => log.push('card down'), () => log.push('run ended'), () => {});
  hide({ persisted: true });
  assert.deepEqual(log, ['paused', 'card down', 'run ended']);
});

/* ---------- The word draw ---------- */

test('an endless run that outlasts its word pool keeps a word off the pages just after it', () => {
  const words = Array.from({ length: 40 }, (_, i) => 'word' + String.fromCharCode(97 + (i % 26)) + (i > 25 ? 'x' : 'q'));
  const env = {
    gameType: 'infinite', currentChallenge: null, focusAlbum: null, currentMode: { id: 'easy' },
    wordBuckets: { easy: words }, effectivePool: () => 'easy', effectiveStrict: () => false,
    bothRuleActive: () => false, oddOneRuleActive: () => false, openerWords: () => null, normalTailOpen: () => false,
    dailyRng: null, dailyAlbumPool: null, noveltySeen: null, usedWords: [], wordTaken, warpLevelNow: () => 0,
  };
  env.wordSpent = (w) => wordTaken(env.usedWords, w);
  const { pickWord } = lift(APP, 'pickWord', env);
  for (let i = 0; i < 400; i++) pickWord();
  assert.equal(new Set(env.usedWords.slice(0, 40)).size, 40, 'every word once before any comes back');
  const gaps = env.usedWords.map((w, i) => i - env.usedWords.lastIndexOf(w, i - 1)).filter((g, i) => i && env.usedWords.indexOf(env.usedWords[i]) < i);
  assert.ok(Math.min(...gaps) > 20, `closest repeat was ${Math.min(...gaps)} pages`);
});

/* ---------- Two tabs ---------- */

test('a charm earned here keeps the ones another tab has earned since this page was opened', () => {
  let stored = { old: '1' };
  const shown = [];
  const env = {
    pageLeft: false, devNoLog: false, challengeRunActive: false, dailySealHolding: false, dailyResultIsSealed: () => false, bonusGame: null, bonusEnded: false,
    ACH_BY_ID: { old: {}, there: {}, here: {} }, earnedAchievements: { old: '1' }, newlyUnlocked: [], activeScreenName: () => 'start',
    loadAchievements: () => ({ ...stored }), saveAchievements: (o) => { stored = { ...o }; }, showToast: (a) => shown.push(a),
  };
  const { unlock } = lift(APP, 'unlock', env);
  stored.there = '2';   // the other tab
  unlock('here');
  assert.deepEqual(Object.keys(stored).sort(), ['here', 'old', 'there']);
  stored = { ...stored, late: '3' };
  env.ACH_BY_ID.late = {};
  unlock('late');       // already earned over there: not earned, toasted or re-dated again
  assert.equal(stored.late, '3');
  assert.equal(shown.length, 1);
});

test('settings changed in another tab are taken on, not written back over by the next page here', () => {
  const heard = {};
  let stored = { theme: 'light', stemMatching: true, typingHintsSeen: { a: 1 } };
  let applied = 0, live = true;
  const box = new Function('window', 'loadSettings', 'settingsOverRun', 'applySettings', '$', 'SETTINGS_KEY',
    "const SETTINGS_DRAWN_IN = new Set(), refreshStatsLayout = () => {}, redrawUnderSettings = () => {};" +
    "let settings = loadSettings(), heldStem = null;\n" + between('  const adoptSettings = () => {', '  // The front page prints the Daily') +
    "\nreturn { get settings() { return settings; }, get heldStem() { return heldStem; } };")(
    { addEventListener: (type, fn) => { heard[type] = fn; } }, () => ({ ...stored }), () => live, () => { applied++; },
    () => ({ classList: { contains: () => false } }), 'settings');
  stored = { theme: 'dark', stemMatching: false, typingHintsSeen: { a: 1 } };
  heard.storage({ key: 'settings' });
  assert.equal(box.settings.theme, 'dark');
  assert.equal(box.heldStem, true, 'a run in hand keeps its word forms');
  assert.equal(box.settings.stemMatching, false, 'and never writes them back over the other tab');
  assert.equal(applied, 1);
  live = false;
  stored = { ...stored, typingHintsSeen: { a: 9 } };
  heard.storage({ key: 'settings' });
  assert.equal(box.settings.typingHintsSeen.a, 9);
  assert.equal(applied, 1, 'the hint counts alone repaint nothing');
  stored = { ...stored, theme: 'light' };
  heard.pageshow({ persisted: true });
  assert.equal(box.settings.theme, 'light');
});

test('the front page ticket is redrawn when the Daily is played in another tab', () => {
  let hear = null, drawn = 0, board = 0, cards = 0, onStart = true;
  const body = between('  window.addEventListener("storage", (e) => {\n    if (!screens.start', '  // One press shuts one thing.');
  new Function('window', 'screens', 'DAILY_KEY', 'RECORDS_KEY', 'DAILY_OWNER_KEY', 'METRICS_KEY', 'BONUS_KEY', 'TRACKS_KEY', 'renderDailyButtonState', 'refreshStartBoard', 'updateCardLines', body)(
    { addEventListener: (_, fn) => { hear = fn; } }, { start: { classList: { contains: () => onStart } } },
    'app.daily', 'app.records', 'app.dailyOwner', 'app.metrics', 'app.bonus', 'app.tracks', () => { drawn++; }, () => { board++; }, () => { cards++; });
  hear({ key: 'app.dailyOwner' });   // the other tab's heartbeat, every few seconds
  hear({ key: 'app.settings' });
  assert.equal(drawn, 0);
  hear({ key: 'app.daily.2026-12-21' });
  hear({ key: 'app.records.hard' });
  assert.deepEqual([drawn, board, cards], [2, 2, 2]);
  hear({ key: 'app.metrics' });   // pages played there count on the Stats card here
  assert.equal(cards, 3);
  drawn = 2;
  onStart = false;
  hear({ key: 'app.daily.2026-12-21' });
  assert.equal(drawn, 2);
});

/* ---------- The hint button ---------- */

test('asking for a hint leaves the phone keyboard shut for a player who turned it off', () => {
  const body = between('  $("hintBtn").addEventListener("click", () => {', '\n  $("flagBtn")');
  const press = (openKeyboard) => {
    let tap = null, focused = 0;
    const env = { settingsPauseActive: false, settings: { openKeyboard }, phoneViewport: () => true, briefingHoldsKeyboard: () => false };
    const { focusRoundInput } = lift(APP, 'focusRoundInput', env);
    new Function('$', 'useHint', 'input', 'focusRoundInput', body)(
      () => ({ addEventListener: (_, fn) => { tap = fn; } }), () => {}, { focus: () => { focused++; } }, focusRoundInput);
    tap();
    return focused;
  };
  assert.equal(press(false), 0);
  assert.equal(press(true), 1);
});

test("a guest's record in the first hint can be read on the night desk", () => {
  const chip = (bead) => {
    const env = { albumColor: () => null, paperTextInk, getComputedStyle: () => ({ getPropertyValue: () => ` ${bead}` }), document: {} };
    return lift(APP, 'albumChipStyle', env).albumChipStyle('Dangerously in Love');
  };
  assert.match(chip('#e8b259'), /^--chip:#e8b259;--chip-ink:#17130f$/, 'the night bead is pale, so dark lettering');
  assert.match(chip('#b0701a'), /--chip-ink:#17130f$/, 'cream stops at 4:1 on the day bead');
  assert.match(chip('#7a55b0'), /--chip-ink:#fffdf6$/, 'a deep bead still takes the cream');
});

/* ---------- The Daily's pass ---------- */

test('a Daily finished with storage full is punched on its own pass', () => {
  const host = { innerHTML: '', firstElementChild: { classList: { remove() {} } } };
  const env = {
    $: () => host, todayKey: () => '2026-12-19', dailyRunDate: '2026-12-19', passWatch: null, TOTAL_ROUNDS: 13, score: 9,
    dailyPlayedDates: () => ({}), loadDailyStreak: () => ({ current: 0, best: 0, lastPlayed: null }), dailyResultIsSealed: () => false,
    settings: {}, yesterdayOf: (k) => new Date(Date.parse(k) - 864e5).toISOString().slice(0, 10),
    dayShift: (k, n) => new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10), passDate: (k) => k,
    dailyPunchSVG: () => '<punch>', window: {},
  };
  lift(APP, 'renderDailyResultPanel', env).renderDailyResultPanel({ fresh: true });
  assert.match(host.innerHTML, /<em>1<\/em>/);
  assert.match(host.innerHTML, /day<br>running/);
  assert.doesNotMatch(host.innerHTML, /<dt>since/, 'a first day has nothing to say it has run since');
  assert.match(host.innerHTML, /<punch>/);
});
/* ---------- The shelf's page turn ---------- */

test('a shelf game left while its page is still turning starts no clock when the turn lands', () => {
  let land = null, clocks = 0;
  const env = {
    bonusDead: false, bonusEndless: false, bonusRound: 0, BONUS_ROUNDS: 10, bonusGame: { id: 'name-that-song' }, bonusEnded: false,
    buildBonusPuzzle: () => ({ song: { title: 'Lover' } }), bonusBansRepeats: () => false, bonusRunStart: 0,
    flipAwayToScreen: (_, done) => { land = done; }, startBonusClock: () => { clocks++; },
  };
  const { nextBonusRound } = lift(APP, 'nextBonusRound', env);
  nextBonusRound({ entering: true });
  env.bonusGame = null;      // quit before the turn has landed
  env.bonusEnded = true;
  land();
  assert.equal(clocks, 0);
  env.bonusGame = { id: 'name-that-song' };
  env.bonusEnded = false;
  nextBonusRound({ entering: true });
  land();
  assert.equal(clocks, 1);
});
