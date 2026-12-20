// The run's own comings and goings: a page refreshed or left by a link, the dice, the typing hint,
// the hint ladder and So Many Signs. Each test drives the function as the page does, with the
// module round it stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const between = (from, to) => { const a = source.indexOf(from); return source.slice(a, source.indexOf(to, a)); };
const classes = (...on) => {
  const set = new Set(on);
  return { contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, v) => (v ? set.add(c) : set.delete(c)) };
};
function storage() {
  const values = new Map();
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: (k) => values.delete(k) };
}

/* ---------- Leaving the page ---------- */

// One page of the notebook: the app's own pagehide, pageshow and visibilitychange listeners, the
// checkpoint code and the Daily's claim, over storage shared with the pages opened before and after.
function openPage({ tab, local, session, navigation = 'navigate', run = {} }) {
  const heard = { window: {}, document: {} };
  const listen = (where) => (type, fn) => (heard[where][type] ||= []).push(fn);
  const log = { unfinished: [], tally: [], ended: 0, quits: 0, shelfEnded: 0, notes: [] };
  const owner = {
    read: () => JSON.parse(local.getItem('owner') || 'null'),
    claim: (day, id) => {
      const held = owner.read();
      if (held && held.owner !== id && held.date === day) return false;
      local.setItem('owner', JSON.stringify({ date: day, owner: id }));
      return true;
    },
  };
  const screen = classes('active');
  const ctx = vm.createContext({
    sessionStorage: session, localStorage: local, console,
    performance: { now: () => 0, getEntriesByType: () => [{ type: navigation }] },
    window: { addEventListener: listen('window') },
    document: { hidden: false, visibilityState: 'visible', addEventListener: listen('document'), querySelector: () => null },
    $: () => null, screens: { game: { classList: screen }, bonusplay: { classList: classes() } },
    TAB_ID: tab, runProgressId: tab + ':run', runFolded: false, runCarry: null, gameType: 'classic', round: 3, score: 2,
    roundLocked: false, roundResults: [true, true], roundSongs: ['Love Story', 'Fifteen'], roundAlbums: ['Fearless', 'Fearless'],
    roundWords: ['love', 'kiss'], roundRejects: [], roundFirstKeyLeft: [], dailyRunDate: '2026-12-20', dailySurrendered: false,
    pausedClockState: null, timerId: 1, roundClockTotal: 10, clockRemaining: () => 6, DAILY_PROGRESS_VERSION: 2,
    devNoLog: false, runPauseOwners: new Set(), parkedRun: null, pageLeft: false, DAILY_OWNER_KEY: 'owner',
    boardMode: () => 'medium', todayKey: () => '2026-12-20', runFindsSnapshot: () => ({}),
    noteUnfinished: (...a) => log.unfinished.push(a), recordGameTally: (r) => log.tally.push(r), recordWordSongs: () => {},
    foldRunProgress() {}, endGame() { log.ended++; }, runDecided: () => false, dropRunPause() {},
    bonusRunDecided: () => false, quitBonusGame() { log.shelfEnded++; },
    quitGame() { log.quits++; ctx.stampDailyLiveClock(); screen.remove('active'); },
    notifyNote: (head) => log.notes.push(head), stopDailyOwnerBeat() {},
    liveRunScreen: () => (screen.contains('active') ? ctx.screens.game : null), pausesWhenAway: () => false,
    claimDailyRun: owner.claim, releaseDailyRun: (id) => { if (owner.read()?.owner === id) local.removeItem('owner'); },
    loadDailyResult: () => null, loadDailyProgress: () => JSON.parse(local.getItem('progress') || 'null'),
    saveDailyProgress: (_, data) => local.setItem('progress', JSON.stringify(data)),
    ...run,
  });
  const fn = (name) => between(`\nfunction ${name}(`, '\n}\n') + '\n}\n';
  vm.runInContext([
    between('const RUN_CHECKPOINT_KEY', '// Keep what a run left part-way found').replace('let parkedRun = null;', ''),
    ...['stampDailyLiveClock', 'surrenderDailyRun', 'endDailyOwnership', 'interruptRun', 'handleRunVisibility', 'reclaimDailyOnReturn'].map(fn),
    between('  document.addEventListener("visibilitychange", handleRunVisibility);', '  // Another tab took today\'s daily.'),
  ].join('\n'), ctx);
  const fire = (where, type, e = {}) => (heard[where][type] || []).forEach((f) => f(e));
  return {
    ctx, log, owner, run: (code) => vm.runInContext(code, ctx),
    // What a browser does on the way out, in its order: pagehide, and only then hidden.
    leave(persisted) {
      fire('window', 'pagehide', { persisted });
      ctx.document.hidden = true; ctx.document.visibilityState = 'hidden';
      fire('document', 'visibilitychange');
    },
    comeBack() {
      ctx.document.hidden = false; ctx.document.visibilityState = 'visible';
      fire('document', 'visibilitychange');
      fire('window', 'pageshow', { persisted: true });
    },
  };
}
const daily = (n) => ({ gameType: 'daily', round: n + 1, roundResults: Array(n).fill(true) });
const decided = (n) => JSON.stringify({ startDate: '2026-12-20', round: n, roundResults: Array(n).fill(true) });

test('refreshing a Daily mid-page hands the day back, so the reloaded page can take it', () => {
  const local = storage(), session = storage();
  local.setItem('progress', decided(2));
  const page = openPage({ tab: 'a', local, session, run: daily(2) });
  assert.ok(page.owner.claim('2026-12-20', 'a'));
  page.leave(false);
  assert.equal(page.owner.read(), null, 'the page that has gone still holds the day');
  assert.ok(page.owner.claim('2026-12-20', 'b'));
});

test('a Daily left by a link is open to the next page, and the kept page gives way if it was played on', () => {
  const local = storage(), session = storage();
  local.setItem('progress', decided(2));
  const page = openPage({ tab: 'a', local, session, run: daily(2) });
  page.owner.claim('2026-12-20', 'a');
  page.leave(true);
  assert.equal(page.owner.read(), null, 'a page kept in memory locked the player out of their own Daily');
  // Back again with nothing changed: the run carries on.
  page.comeBack();
  assert.equal(page.log.quits, 0);
  assert.equal(page.owner.read().owner, 'a');
  // Left again, and this time a page opened afterwards gets two pages further.
  page.leave(true);
  local.setItem('progress', decided(4));
  page.comeBack();
  assert.equal(page.log.quits, 1, 'two pages went on playing one Daily');
  assert.equal(JSON.parse(local.getItem('progress')).round, 4);
  assert.equal(JSON.parse(local.getItem('progress')).live, undefined, 'the old page wrote its clock into the new record');
});

test('a run left by a link keeps its finds, once', () => {
  const local = storage(), session = storage();
  const page = openPage({ tab: 'a', local, session });
  page.leave(true);
  const next = openPage({ tab: 'b', local, session });
  assert.equal(next.run('recoverRunProgress()'), true, 'the pages played were thrown away');
  assert.equal(next.log.tally[0].map((r) => r.title).join(), 'Love Story,Fifteen');
  assert.equal(next.log.unfinished.join(), '2,medium');
  // Back to the kept page: its pages are banked, so it is put away rather than counted again.
  page.comeBack();
  assert.equal(page.log.quits, 1);
  assert.equal(page.ctx.runFolded, true);
});

test('an Album Focus run left by a link keeps its finds and notes no board', () => {
  const local = storage(), session = storage();
  openPage({ tab: 'a', local, session, run: { gameType: 'album' } }).leave(true);
  const next = openPage({ tab: 'b', local, session });
  assert.equal(next.run('recoverRunProgress()'), true);
  assert.equal(next.log.tally.length, 1);
  assert.equal(next.log.unfinished.length, 0);
});

test('a run that comes back whole is live again, and no other page may bank it', () => {
  const local = storage(), session = storage();
  const page = openPage({ tab: 'a', local, session });
  page.leave(true);
  page.comeBack();
  assert.equal(page.log.quits, 0);
  assert.equal(openPage({ tab: 'b', local, session }).run('recoverRunProgress()'), false);
});

test('leaving by a link on the last verdict banks the finished run', () => {
  const page = openPage({ tab: 'a', local: storage(), session: storage(), run: { runDecided: () => true } });
  page.leave(true);
  assert.equal(page.log.ended, 1);
});

test('closing the tab on a shelf run\'s last verdict files it, and a run part-way through is left alone', () => {
  const shelf = (over) => openPage({ tab: 'a', local: storage(), session: storage(), run: {
    screens: { game: { classList: classes() }, bonusplay: { classList: classes('active') } }, bonusRunDecided: () => over } });
  const done = shelf(true), partWay = shelf(false);
  done.leave(false);
  partWay.leave(false);
  assert.equal(done.log.shelfEnded, 1, 'ten answered pages and their best score were thrown away');
  assert.equal(partWay.log.shelfEnded, 0);
});

test('a Ruthless run with its tenth page answered is finished; a Track by Track sheet has no pages to count', () => {
  const env = { bonusEnded: false, bonusLocked: true, bonusEndless: false, bonusDead: false, BONUS_ROUNDS: 10, bonusRound: 10,
    bonusLog: Array(10).fill({}), bonusTimed: (g) => !!g.timed, bonusGame: { id: 'ruthless-game', timed: true } };
  lift(APP, 'bonusRunDecided', env);
  assert.equal(env.bonusRunDecided(), true, 'quitting there lost the time, the XP and the history row');
  env.bonusRound = 6; env.bonusLog = Array(6).fill({});
  assert.equal(env.bonusRunDecided(), false);
  Object.assign(env, { bonusRound: 10, bonusLog: Array(10).fill({}), bonusGame: { id: 'track-by-track', timed: true } });
  assert.equal(env.bonusRunDecided(), false);
});

/* ---------- The dice ---------- */

// startTicket and startStillWanted as the file has them, one line or several.
function wireTickets(env) {
  const take = (name) => {
    const at = source.indexOf(`function ${name}(`), line = source.slice(at, source.indexOf('\n', at));
    return line.endsWith('}') ? line : source.slice(at, source.indexOf('\n}\n', at) + 2);
  };
  const scope = new Proxy(env, { has: (t, k) => typeof k === 'string' && k in t });
  // eslint-disable-next-line no-new-func
  Object.assign(env, new Function('scope', `with (scope) { ${take('startTicket')} ${take('startStillWanted')} return { startTicket, startStillWanted }; }`)(scope));
}

function diceDesk() {
  const body = classes(), dealt = [];
  const env = {
    runProgressId: 'desk', screen: 'start', settingsPauseActive: false, diceRolling: false,
    activeScreenName: () => env.screen, document: { body: { classList: body } }, $: () => null,
    motionReduced: () => true, dealRandom: async () => dealt.push('run'), setTimeout, clearTimeout, clearInterval,
  };
  wireTickets(env);
  lift(APP, 'rollRandom', env);
  return { env, body, dealt };
}

test('a drawer opened while the dice are in the air is the answer: nothing is dealt under it', async () => {
  const { env, body, dealt } = diceDesk();
  env.motionReduced = () => false;
  env.$ = () => ({ setAttribute() {}, removeAttribute() {}, classList: classes() });
  env.throwDice = async () => body.add('modal-open');
  await env.rollRandom();
  assert.deepEqual(dealt, []);
  env.throwDice = async () => body.remove('modal-open');
  await env.rollRandom();
  assert.deepEqual(dealt, ['run']);
});

test('a start that waited on a download does not open under the keepsakes drawer, but does under Settings', () => {
  const { env, body } = diceDesk();
  const ticket = env.startTicket();
  body.add('modal-open');
  assert.equal(env.startStillWanted(ticket), false);
  env.settingsPauseActive = true;   // Settings holds the run's clock until it closes
  assert.equal(env.startStillWanted(ticket), true);
});

test('a drawn zine with nothing to deal is not a pick, and the dice draw again', async () => {
  const picks = [], started = [];
  const env = {
    runProgressId: 'desk', screen: 'start', settingsPauseActive: false, bonusGame: null, devNoLog: false,
    activeScreenName: () => env.screen, document: { body: { classList: classes() } },
    BONUS_GAMES: [{ id: 'so-many-signs' }, { id: 'aaron-or-jack' }],
    signsLoaded: () => false, loadSigns: async () => false, MODES: { easy: { id: 'easy' } },
    startBonusGame: (g) => { started.push(g.id); },     // hands itself back: bonusGame stays null
    startGame: () => started.push('classic'),
    loadRandomSeen: () => ({}), goalLean: () => null, resolveRandomDifficulty() {}, randomDrawLabel: () => 'drawn',
    notifyNote() {}, drawRandom: (pool) => pool[0], foldDicePick: () => picks.push(started.at(-1)),
  };
  wireTickets(env);
  lift(APP, ['dispatchRandom', 'dealRandom'], env);
  const classic = { cat: 'difficulty', mode: 'easy' };
  env.buildRandomPool = () => [{ cat: 'bonus', bonus: 'so-many-signs' }, classic];
  await env.dealRandom();
  env.buildRandomPool = () => [{ cat: 'bonus', bonus: 'aaron-or-jack' }, classic];
  await env.dealRandom();
  assert.deepEqual(picks, ['classic', 'classic'], 'a game that never opened was counted as a pick of the dice');
  // One that opens counts.
  env.startBonusGame = (g) => { env.bonusGame = g; started.push(g.id); };
  await env.dealRandom();
  assert.equal(picks.at(-1), 'aaron-or-jack');
});

test('So Many Signs taken down with no connection says why nothing opened', async () => {
  const notes = [];
  const env = {
    bonusStartHeld: false, bonusGame: null, bonusPick: 'x', signsLoaded: () => false, loadSigns: async () => false,
    activeScreenName: () => 'bonus', notifyNote: (head, line) => notes.push(line),
  };
  lift(APP, 'startBonusGame', env);
  env.startBonusGame({ id: 'so-many-signs' });
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(notes.some((n) => /couldn't fetch/.test(n)));
});

/* ---------- The typing hint, the rule marks and the ladder ---------- */

test('a tap grid, which hides the writing line, spends none of the typing hint', () => {
  let grid = true;
  const env = { tapGridActive: () => grid, holdPageLines() {}, clearTimeout() {}, applyInputHints() {},
    $: () => ({ classList: classes() }), hintsAllowed: () => false };
  lift(APP, 'renderHintAffordance', env);
  env.renderHintAffordance();
  assert.equal(env.typeHintCountArmed, false);
  grid = false;
  env.renderHintAffordance();
  assert.equal(env.typeHintCountArmed, true);
});

test('turning hints off in Settings over a live page takes the hint mark off it', () => {
  const clicks = {};
  const control = { dataset: { toggle: 'enableHints' }, addEventListener: (_, fn) => { clicks.go = fn; } };
  let marks = 'hint';
  const env = {
    $: (id) => (id === 'settingsBody' ? { querySelectorAll: (sel) => (sel === '[data-toggle]' ? [control] : []), querySelector: () => null } : { classList: classes(), addEventListener() {} }),
    settings: { enableHints: true }, screens: new Proxy({}, { get: (_, k) => ({ classList: classes(...(k === 'game' ? ['active'] : [])) }) }),
    roundLocked: false, countdownId: null, hintTier: 0, hintsAllowed: () => false,
    renderRuleTerms: () => { marks = env.settings.enableHints ? 'hint' : 'none'; },
  };
  lift(APP, ['wireSettingsBody', 'redrawUnderSettings'], env);
  env.SETTINGS_DRAWN_IN = new Set();
  env.wireSettingsBody();
  clicks.go();
  assert.equal(env.settings.enableHints, false);
  assert.equal(marks, 'none', 'the page still promised "a hint is there if you want one"');
});

test('a star set between the words of a title is not counted as a word', () => {
  const { titleWordCount } = lift(APP, 'titleWordCount', {});
  assert.equal(titleWordCount("SWEET ★ HONEY ★ BUCKIIN'"), 3);
  assert.equal(titleWordCount('SMOKE HOUR ★ WILLIE NELSON'), 4);
  assert.equal(titleWordCount('Anti-Hero'), 2);
  assert.equal(titleWordCount('Forever & Always'), 3);
});

test('the colour-blind palette reaches the front page and a page being played as it is switched', () => {
  const drawn = [];
  const at = (name) => new Proxy({}, { get: (_, k) => ({ classList: classes(...(k === name ? ['active'] : [])) }) });
  const env = { SETTINGS_DRAWN_IN: new Set(['colorBlindAlbums', 'clock']), screens: at('start'), roundLocked: false };
  for (const fn of ['renderDailyButtonState', 'renderAnniversaryNote', 'renderBracelet', 'renderDayTape']) env[fn] = () => drawn.push(fn);
  lift(APP, 'redrawUnderSettings', env);
  env.redrawUnderSettings('clock');
  assert.deepEqual(drawn, []);
  env.redrawUnderSettings('colorBlindAlbums');
  assert.deepEqual(drawn.splice(0), ['renderDailyButtonState', 'renderAnniversaryNote'], 'the ticket kept its old beads');
  env.screens = at('game');
  env.redrawUnderSettings('colorBlindAlbums');
  assert.deepEqual(drawn, ['renderBracelet', 'renderDayTape']);
});

/* ---------- So Many Signs ---------- */

test('turning the second card over leaves the player on the writing line', () => {
  const heard = {}, focused = [];
  const el = (id) => ({ id, addEventListener: (type, fn) => { (heard[id] ||= {})[type] = fn; } });
  const nodes = { bonusSignTurn: el('bonusSignTurn'), bonusInput: el('bonusInput') };
  let turned = 0;
  const env = { $: (id) => nodes[id], bonusPuzzle: { first: {} }, bonusLocked: false, bonusEndless: false,
    turnSignsOver: () => { turned++; }, focusRoundInput: (input) => focused.push(input.id) };
  lift(APP, 'renderSignsPage', env);
  env.renderSignsPage({});
  focused.length = 0;
  heard.bonusSignTurn.click();
  assert.equal(turned, 1);
  assert.deepEqual(focused, ['bonusInput'], 'the pressed card is taken off the page and focus went with it');
});
