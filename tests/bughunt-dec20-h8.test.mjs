// Settings, the Custom form, the glossary, sound, and what leaving the page does to a finished run.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { ACHIEVEMENTS, GLOSSARY, MASTERY_REWARDS } from '../js/config.js';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const has = (name) => new RegExp(`^(?:async )?function ${name}\\(`, 'm').test(source);
const classes = () => ({ contains: () => false, add() {}, remove() {}, toggle() {} });
const screensAt = (name) => new Proxy({}, { get: (_, k) => ({ classList: { contains: (c) => c === 'active' && k === name } }) });

/* ---------- The Custom form ---------- */

// One number box on the form, wired by the page's own wiring, with the order of what happens to it.
function numberBox(env = {}) {
  const on = {}, log = [];
  const inp = {
    dataset: { fmNum: 'rounds', cells: '3', min: '1', max: '500', seed: 'rc' }, value: '13', defaultValue: '13',
    closest: () => ({ querySelectorAll: () => [], insertAdjacentHTML() {} }),
    addEventListener: (type, fn) => { on[type] = fn; }, select() {},
    blur: () => log.push('blur'), focus: () => log.push('focus'),
  };
  const body = { querySelectorAll: (sel) => (sel === 'input[data-fm-num]' ? [inp] : []), querySelector: () => null };
  lift(APP, 'wireCustomModalBody', { $: (id) => (id === 'customModalBody' ? body : null), ...env }).wireCustomModalBody();
  const key = (k) => on.keydown({ key: k, preventDefault() {}, stopPropagation() {} });
  return { inp, log, key };
}

test('a number box is redrawn only once the focus has landed on the next control', () => {
  let drawn = 0;
  const later = [];
  const env = { fmRenders: 0, fmPointerHeld: false, renderCustomModalBody: () => { drawn++; }, setTimeout: (fn) => later.push(fn),
    $: () => ({ classList: { contains: () => true } }) };
  lift(APP, 'fmRedrawSoon', env).fmRedrawSoon();
  assert.equal(drawn, 0, 'the redraw took away the control Tab was on its way to');
  later.forEach((fn) => fn());
  assert.equal(drawn, 1);
});

test('Enter in a number box keeps the keyboard in the box', () => {
  const { log, key } = numberBox();
  key('Enter');
  assert.deepEqual(log, ['blur', 'focus']);
});

test('Escape in a number box puts the old number back before the form is redrawn', () => {
  let atRedraw = null;
  const box = numberBox({ renderCustomModalBody: () => { atRedraw = box.inp.value; } });
  box.inp.value = '27';
  box.key('Escape');
  assert.equal(atRedraw, '13', 'taking a changed field off the page files what was in it');
});

/* ---------- Names written with an IME ---------- */

test('the Enter that confirms a composed word does not sign the notebook or file the copy', () => {
  const listeners = [];
  lift(APP, 'wireInput', {
    document: { addEventListener: (type, fn, capture) => { if (type === 'keydown' && capture === true) listeners.push(fn); }, fonts: { ready: { then() {} } } },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} }, settingsPauseActive: false,
  }).wireInput();
  for (const id of ['songInput', 'bonusInput', 'nameInput', 'fmNameInput']) {
    let stopped = false;
    const target = { matches: (sel) => sel.split(',').some((s) => s.trim() === '#' + id), closest: () => null };
    for (const fn of listeners) fn({ key: 'Enter', isComposing: true, keyCode: 229, target, preventDefault() {}, stopImmediatePropagation() { stopped = true; } });
    assert.ok(stopped, id);
  }
});

/* ---------- The glossary ---------- */

test('a card lifted onto the glossary keeps the id its highlighter colour hangs on', () => {
  const card = {
    id: 'masteryBtn', dataset: {}, removeAttribute(n) { if (n === 'id') this.id = ''; }, querySelectorAll: () => [],
    cloneNode() { return this; },
    get outerHTML() { return `<button${this.id ? ` id="${this.id}"` : ''} data-flip-id="${this.dataset.flipId}"><mask id="m0"/><g mask="url(#m0)"/><use href="#pin"/></button>`; },
  };
  const { glossLifted } = lift(APP, 'glossLifted', { $: () => card, document: {}, glossLiftSeq: 0 });
  const html = glossLifted('masteryBtn');
  assert.match(html, /data-flip-id="masteryBtn"/);
  assert.match(html, /<mask id="m0--gl1"\/><g mask="url\(#m0--gl1\)"\/><use href="#pin"\/>/);
});

test('the glossary names only what Mastery still lets you choose', () => {
  const defn = GLOSSARY.find((g) => g.slug === 'mastery').defn;
  const kinds = new Set(MASTERY_REWARDS.map((r) => r.kind));
  for (const [, kind] of defn.split('choose:')[1].matchAll(/your (\w+)/g)) assert.ok(kinds.has(kind), `Mastery unlocks no ${kind}`);
});

/* ---------- Leaving with a finished bonus run ---------- */

/* ---------- Sound ---------- */

test('a first tap wakes a suspended sound context, though a finger going down cannot', async () => {
  const heard = {};
  let gesture = false;
  const node = { gain: {}, connect() {} };
  const had = [globalThis.window, globalThis.fetch];
  let ctx;
  globalThis.window = {
    addEventListener: (t, fn) => { (heard[t] ||= new Set()).add(fn); }, removeEventListener: (t, fn) => { heard[t]?.delete(fn); },
    AudioContext: class { constructor() { ctx = this; this.state = 'suspended'; } createGain() { return node; }
      resume() { if (gesture) this.state = 'running'; return gesture ? Promise.resolve() : Promise.reject(new Error('no gesture')); } },
  };
  globalThis.fetch = () => Promise.reject(new Error('offline'));
  const fire = async (type, counts) => { gesture = counts; for (const fn of [...(heard[type] || [])]) fn({ type }); gesture = false; await null; await null; };
  try {
    const { sfx } = await import('../js/sound.js?first-tap');
    sfx.setEnabled(true);
    await fire('pointerdown', false);
    await fire('pointerup', true);
    assert.equal(ctx.state, 'running');
    await fire('keydown', true);
    assert.equal(Object.values(heard).reduce((n, s) => n + s.size, 0), 0, 'nothing left listening once it runs');
  } finally { delete globalThis.window; globalThis.fetch = had[1]; }
});

/* ---------- Settings over a results page ---------- */

const voidOver = (page, which, { putBack = null, ...over } = {}) => {
  const calls = [];
  const note = (name) => (arg) => { calls.push(arg === undefined ? name : `${name} ${arg}`); };
  lift(APP, 'performDanger', {
    screens: screensAt(page), settings: {}, DEFAULT_SETTINGS: {}, boardMode: () => 'medium', afSelectedAlbum: 'Red',
    $: () => ({ querySelector: (sel) => (sel === '.best-line' ? {} : null) }), settingsOverRun: () => false, dailyResultIsSealed: () => false,
    showTallyBest: (on) => calls.push(`best ${on ? 'back' : 'gone'}`), renderResultRecap: note('recap'),
    refreshDateSurfaces: note('dates'), renderAlbumDetail: note('album'), repaintFinishedBracelet: note('strand'), ...over,
  }).performDanger(which, putBack);
  return calls;
};

test('voiding Records or Achievements over a results page takes the voided best and charms off it', () => {
  assert.deepEqual(voidOver('results', 'hof'), ['best gone']);
  assert.deepEqual(voidOver('results', 'hof', { putBack: () => {} }), ['best back'], 'the undo brings it back');
  assert.deepEqual(voidOver('results', 'ach'), ['recap']);
});

test('voiding Settings moves the desk to the day the default time zone makes it', () => {
  assert.deepEqual(voidOver('start', 'settings'), ['dates']);
  assert.deepEqual(voidOver('albumdetail', 'settings'), ['album Red', 'dates']);
  const page = (name) => Object.assign(screensAt(name), { tracks: { classList: classes(...(name === 'tracks' ? ['active'] : [])) } });
  const calls = [];
  voidOver('tracks', 'settings', { screens: page('tracks'), renderTrackPicker: () => calls.push('tracks') });
  assert.deepEqual(calls, ['tracks']);
});

test('the colour-blind palette restrings a finished bracelet and leaves its postmark', () => {
  const strung = [];
  const names = ['redrawUnderSettings', 'repaintFinishedBracelet'].filter(has);
  const opts = { colors: { Red: 'old' }, total: 13 };
  const pool = [{ title: 'Clean' }];   // the run's own songs, which a guest has taken back by now
  const over = (o) => lift(APP, names, { SETTINGS_DRAWN_IN: new Set(['colorBlindAlbums', 'clock']), screens: screensAt('results'), albumPalette: () => ({ Red: 'new' }),
    finishedStrand: { results: [true], albums: ['Red'], opts: o }, recapPool: pool, turnRecap: null, postmarkAt: 'then', dailyResultIsSealed: () => false, multiRuleActive: () => false, renderFinishedBracelet: (r, a, x) => strung.push(x) }).redrawUnderSettings('colorBlindAlbums');
  over(opts);
  assert.deepEqual(strung, [{ colors: { Red: 'new' }, total: 13, pool, postmarkAt: 'then' }]);
  over({ beadTints: ['#123'] });
  assert.equal(strung[1].colors, undefined, "a guest's strand stays in the guest's own colours");
});

/* ---------- Charms ---------- */

test('the revenge charm says it wants no hints, and which boards it reads', () => {
  const { desc } = ACHIEVEMENTS.find((a) => a.id === 'beat-personal-best-score');
  assert.match(source, /improvedScore && hintsUsed === 0\) unlock\("beat-personal-best-score"\)/);
  assert.match(desc, /without hints/);
  assert.doesNotMatch(desc, /any board/);
});

/* ---------- The glossary's note on a verdict ---------- */

test('a note opened on a verdict holds the page it explains', () => {
  let held = 0;
  const word = (inVerdict) => ({ dataset: { gloss: 'verse-bonus' }, closest: (sel) => (inVerdict && sel.includes('#feedback') ? {} : null),
    getBoundingClientRect: () => ({}), setAttribute() {} });
  const open = (term) => lift(APP, 'openGlossNote', { GLOSSARY_BY_SLUG: { 'verse-bonus': { term: 'verse bonus' } }, SKILL_BY_ID: {}, glossNoteFor: null,
    pauseAutoAdvanceForReading: () => { held++; } }).openGlossNote(term);
  open(word(true));
  assert.equal(held, 1);
  open(word(false));
  assert.equal(held, 1, 'nothing is counting down anywhere else');
});

test("voiding Records takes the best Daily off the front page's ticket", () => {
  let redrawn = 0;
  voidOver('start', 'hof', { renderDailyButtonState: () => { redrawn++; } });
  assert.equal(redrawn, 1);
});

/* ---------- Pages redrawn as they stand ---------- */

test('a charm earned over the charm collection shows on it at once', () => {
  const earnOn = (screen) => {
    let drawn = 0;
    lift(APP, 'unlock', { devNoLog: false, challengeRunActive: false, ACH_BY_ID: { poke: {} }, earnedAchievements: {}, newlyUnlocked: [], bonusEnded: false,
      bonusGame: null, gameType: 'classic', dailySealHolding: false, dailyResultIsSealed: () => false, activeScreenName: () => screen,
      renderAchievementsPage: () => { drawn++; } }).unlock('poke');
    return drawn;
  };
  assert.equal(earnOn('achievements'), 1);
  assert.equal(earnOn('start'), 0);
});

test('a new text size measures the newest-charm card again', () => {
  let drawn = 0;
  lift(APP, 'redrawUnderSettings', { screens: screensAt('achievements'), isTrackRun: () => false, SETTINGS_DRAWN_IN: new Set(),
    renderAchievementsPage: () => { drawn++; } }).redrawUnderSettings('textSize');
  assert.equal(drawn, 1);
});

test('the glossary is laid out again once its text has settled on its left edge', () => {
  const frames = [];
  let laid = 0;
  const env = { $: () => ({}), screens: { glossary: { querySelector: () => null, classList: { contains: () => true } } }, GLOSS_PLATES: [], GLOSS_LOOSE: [], GLOSSARY: [],
    POLAROIDS: [], loadKeepsakes: () => ({}), polaroidArtLoaded: true, glossLayoutKey: 'old', requestAnimationFrame: (fn) => frames.push(fn),
    layoutGlossary: () => { if (env.glossLayoutKey === '') laid++; env.glossLayoutKey = 'laid'; } };
  lift(APP, ['renderGlossary', 'relayGlossary'], env).renderGlossary();
  assert.equal(laid, 1);
  while (frames.length) frames.shift()();
  assert.equal(laid, 2);
});

test('a setting that moves the glossary\'s words lays its pointers out again', () => {
  let laid = 0;
  const env = { screens: screensAt('glossary'), isTrackRun: () => false, SETTINGS_DRAWN_IN: new Set(), relayGlossary: () => { laid++; } };
  const { redrawUnderSettings } = lift(APP, 'redrawUnderSettings', env);
  redrawUnderSettings('textSize');
  redrawUnderSettings('reduceMotion');
  redrawUnderSettings('paperGrain');
  assert.equal(laid, 2);
});
