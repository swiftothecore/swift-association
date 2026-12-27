import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import * as config from '../js/config.js';
import { DECK, byId } from '../js/lineupdeck.js';
import { validateHand } from '../js/lineuphand.js';
import { judge, WON, DEAD } from '../js/lineupgoals.js';

const APP = '../../js/app.js';
const { GUESTS, HOME_ARTIST } = config;
const shelf = [HOME_ARTIST, ...GUESTS.map((g) => g.name)];

// A row of buttons that forgets its old ones when its markup is replaced, the way the page does.
// `attr` is the data attribute the buttons are keyed by.
function liveRow(attr, buttonClass) {
  const doc = { activeElement: null };
  const row = {
    id: 'row', hidden: false, buttons: [], html: '',
    get innerHTML() { return this.html; },
    set innerHTML(html) {
      if (this.buttons.includes(doc.activeElement)) doc.activeElement = null;   // focus falls to the body
      this.html = html;
      this.buttons = [...html.matchAll(new RegExp(`<button[^>]*data-${attr}="([^"]*)"`, 'g'))].map(([, value]) => ({
        dataset: { [attr]: value }, addEventListener() {}, focus() { doc.activeElement = this; },
      }));
    },
    contains(el) { return this.buttons.includes(el); },
    querySelectorAll(sel) {
      assert.ok(sel === buttonClass || sel === `[data-${attr}]`, sel);
      return this.buttons;
    },
  };
  return { doc, row, press: (value) => { doc.activeElement = row.buttons.find((b) => b.dataset[attr] === value); } };
}

/* Whether any run of thirteen answered pages wins every card in a hand, over the artists a
   notebook leaves open. Guests are interchangeable, so a new one is always the next unused. */
function winnable(ids, admitted) {
  const ctx = { pages: 13, shelf, home: HOME_ARTIST, named: [], admitted };
  const cards = ids.map((id) => byId[id]);
  const open = shelf.filter((a) => !admitted.includes(a));
  const walk = (run) => {
    const pages = run.map((a) => ({ artists: [a], ms: 1000, dropdown: false, sung: true, hinted: false }));
    const states = cards.map((c) => judge(c, pages, ctx));
    if (states.includes(DEAD)) return false;
    if (run.length === 13) return states.every((s) => s === WON);
    return open.some((a) => walk([...run, a]));
  };
  return walk([]);
}

test('the felt refuses a hand that a nearly full board of admissions leaves nobody to answer', () => {
  const legal = (ids, admitted) => validateHand(ids, byId, { ctx: { shelf, home: HOME_ARTIST, admitted } }).ok;
  const guests = GUESTS.map((g) => g.name);
  for (const left of [0, 1]) {
    const admitted = guests.slice(left);
    const others = DECK.map((c) => c.id).filter((id) => id !== 'nobody-admitted' && !byId[id].names);
    let checked = 0;
    for (let i = 0; i < others.length; i++) for (let j = i; j < others.length; j++) {
      const hand = [...new Set(['nobody-admitted', others[i], others[j]])];
      if (!legal(hand, admitted)) continue;
      checked++;
      assert.ok(winnable(hand, admitted), `${hand.join(', ')} with ${left} guest left open`);
    }
    assert.ok(checked > 20, 'the felt still offers hands');
  }
  // Named, so the reason is plain: only Taylor is left, and she cannot take turns with herself.
  assert.equal(legal(['nobody-admitted', 'one-and-done'], guests), false);
  assert.equal(legal(['nobody-admitted', 'quiet-half'], guests), false);
  // One guest is Undercard's whole supply, and seven is the most they can answer taking turns.
  assert.equal(legal(['nobody-admitted', 'one-and-done', 'undercard'], guests.slice(1)), false);
  // The same hands with room to play stay on the table.
  assert.equal(legal(['nobody-admitted', 'one-and-done', 'undercard'], guests.slice(2)), true);
  assert.equal(legal(['nobody-admitted', 'quiet-half'], guests.slice(1)), true);
  assert.equal(legal(['nobody-admitted', 'one-and-done'], guests.slice(1)), true);
});

test("Off The Cuff's countdown stands still while Settings or the pause card is up", () => {
  const el = { dataset: { cuff: '10' }, textContent: '', classList: { toggle(c, on) { this[c] = on; }, remove() {} } };
  const env = {
    gameType: 'lineup', roundLocked: false, roundClockPending: false,
    screens: { game: { classList: { contains: () => true } } }, document: { querySelector: () => el },
    roundStart: 1000, pausedStopwatchAt: 4000,   // opened three seconds into the page
    performance: { now: () => 30000 },
  };
  lift(APP, ['paintLineupCuff'], env);
  env.paintLineupCuff();
  assert.equal(el.textContent, '7s');
  assert.equal(el.classList['is-over'], false);
});

test('a guest the dice drew that fails to download after the player moved on deals nothing over them', async () => {
  let drop;
  const told = [], started = [];
  const env = {
    ...config, runProgressId: 'desk', screen: 'start', gameType: 'classic', guestCorpora: new Map(), devNoLog: true,
    activeScreenName: () => env.screen,
    loadGuest: () => new Promise((_, reject) => { drop = () => reject(new Error('offline')); }),
    notifyNote: (head, line) => told.push(line),
    dealt: { cat: 'guest', guest: GUESTS[0].id, diff: 'medium' }, dealStarting: false, diceRolling: false, dealPassed: new Set(),
    randomToken: (cat, key) => `${cat}:${key}`, $: () => ({ querySelector: () => null }),
    startTicket: () => ({ run: env.runProgressId, screen: env.screen }),
    startStillWanted: (t) => t.run === env.runProgressId && t.screen === env.screen,
    foldDicePick: () => started.push('pick'),
  };
  env.screen = 'deal'; env.devNoLog = false;
  lift(APP, ['startGuestRun', 'dispatchRandom', 'startDealt'], env);
  const start = env.startDealt();
  // Tired of waiting, the player starts a Classic run of their own, and then the fetch gives up.
  env.runProgressId = 'mine'; env.screen = 'game';
  drop();
  await start;
  assert.deepEqual(told, [], 'no shelf error lands on the run');
  assert.equal(env.dealPassed.size, 0);
  // Still at the card, the failed guest is said, nothing is counted, and the next roll offers no guest.
  env.runProgressId = 'desk'; env.screen = 'deal';
  const again = env.startDealt();
  drop();
  await again;
  assert.deepEqual(started, []);
  assert.ok(told.some((line) => /songs didn’t come through/.test(line)));
  assert.equal(env.dealPassed.size, GUESTS.length);
  assert.equal(env.dealStarting, false);
});

test('picking a front page tab keeps the keyboard on that tab', () => {
  for (const [render, attr, first, then] of [
    ['renderModePicker', 'mode', { currentMode: config.MODES.medium }, { currentMode: config.MODES.easy }],
    ['renderTypePicker', 'type', { gameType: 'classic' }, { gameType: 'infinite' }],
    ['renderVariantPicker', 'variant', { infiniteVariant: '3lives' }, { infiniteVariant: 'sudden' }],
  ]) {
    const { doc, row, press } = liveRow(attr, '.mode-tab');
    const env = {
      ...config, document: doc, $: () => row, firstDeskOn: () => false, standTabs() {}, updateBlurb() {},
      GAME_TYPES: ['classic', 'infinite', 'custom'], typeOpen: () => true, TYPE_GLYPHS: {}, GAMETYPE_LABELS: {}, VARIANT_LABELS: {}, ...first,
    };
    // rebuildTabs is the shared half of the three, and older source has no such function.
    lift(APP, [render], env);
    try { lift(APP, ['rebuildTabs'], env); } catch { /* drawn in place */ }
    env[render]();
    assert.equal(doc.activeElement, null, `${render} never takes focus it was not given`);
    const picked = Object.values(then)[0].id || Object.values(then)[0];
    press(picked);
    Object.assign(env, then);
    env[render]();
    assert.ok(row.buttons.includes(doc.activeElement), `${render} dropped focus to the page`);
    assert.equal(doc.activeElement.dataset[attr], picked);
  }
});

test('naming a guest on the felt keeps the keyboard on that name', () => {
  const { doc, row, press } = liveRow('who', '.lu-who');
  const env = {
    ...config, document: doc, $: () => row, escapeHtml: (s) => String(s), lineupDiff: 'medium',
    lineupKept: ['three-chairs'], lineupNamed: [], blendCorpus: null, namesWanted: () => 3,
    lineupNameable: () => ['Wicked', 'Billie Eilish', 'Harry Styles'], lineupNameVeto: () => '',
    lineupRunPool: () => 'normal', diffLabel: () => 'Normal',
  };
  env.renderLineupFelt = () => env.renderLineupNaming();
  lift(APP, ['renderLineupNaming', 'toggleLineupName'], env);
  env.renderLineupNaming();
  press('Billie Eilish');
  env.toggleLineupName('Billie Eilish');
  assert.deepEqual(env.lineupNamed, ['Billie Eilish']);
  assert.ok(row.buttons.includes(doc.activeElement), 'focus fell to the page');
  assert.equal(doc.activeElement.dataset.who, 'Billie Eilish');
});

test("a page of hers with no era of its own takes the desk off the last guest's wash", () => {
  const painted = [];
  const env = { ...config, lineupWash: 'gold', applyEra: (era) => painted.push(era) };
  lift(APP, ['lineupEraFor', 'rollLineupWash'], env);
  const ariana = GUESTS.find((g) => g.name === 'Ariana Grande');
  env.rollLineupWash(['Ariana Grande'], { _record: 'Sweetener' });
  env.rollLineupWash([HOME_ARTIST], { _record: 'Songs From Movies' });
  assert.deepEqual(painted, [ariana.era, 'gold']);
  // A song off a shelf of hers with no era, shared with a guest, is painted by the guest.
  env.rollLineupWash([HOME_ARTIST, 'Ariana Grande'], { _record: 'Holiday Collection' });
  assert.equal(env.lineupWash, ariana.era);
  // Her records still wear their own, and a missed page still changes nothing.
  env.rollLineupWash([HOME_ARTIST], { _record: 'Red' });
  env.rollLineupWash([], null);
  assert.equal(env.lineupWash, 'red');
});

test('a finished lineup keeps the wash of whoever was answered last, not a random finale era', () => {
  let onDesk = '';
  const env = {
    ...config, gameType: 'lineup', lineupWash: 'guest-wicked', roundResults: [], DECK: [], devNoLog: true,
    applyEra: (era) => { onDesk = era; }, judgeLineupHand: () => [], lineupCovered: () => [],
    lineupPages: () => [], lineupCtx: () => ({}),
  };
  lift(APP, ['endGame', 'endLineup'], env);
  env.endGame();
  assert.equal(onDesk, 'guest-wicked');
});
