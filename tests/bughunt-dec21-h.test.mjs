// Settings and its ledger, the Custom form, backups, the stored notebook and the notebook's eggs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { censorText } from '../js/util.js';

const APP = '../../js/app.js';

/* ---------- The Custom form ---------- */

test('a press on the tally or the watch lands after the number still being typed', () => {
  const log = [];
  const input = { matches: (sel) => sel === '[data-fm-num]', blur: () => log.push('typed') };
  const { fmDrag } = lift(APP, 'fmDrag', { document: { activeElement: input }, window: { addEventListener() {} } });
  fmDrag(() => log.push('pressed'))({ button: 0, preventDefault() {} });
  assert.deepEqual(log, ['typed', 'pressed'], 'the typed number was filed over the pressed one');
});

test('taking a switch off after typing a number beside it keeps the number and the switch off', () => {
  const tick = (which, draft) => {
    let press = null, set = null;
    const box = { dataset: { fmTick: which }, getAttribute: () => 'true', addEventListener: (_, fn) => { press = fn; } };
    const body = { querySelectorAll: (sel) => (sel === '[data-fm-tick]' ? [box] : []), querySelector: () => null };
    lift(APP, 'wireCustomModalBody', { $: (id) => (id === 'customModalBody' ? body : null), loadCustom: () => ({ draft }),
      normalizeCustomMode: (m) => m, fmSet: (k, v) => { set = v; }, CUSTOM_DEFAULT_MODE: { rounds: 13, seconds: 15, hintBudget: 3 }, CUSTOM_HINT_UNLIMITED: -1 }).wireCustomModalBody();
    press();
    return set;
  };
  assert.equal(tick('endless', { rounds: 20 }), 20, 'the run went back to endless');
  assert.equal(tick('noclock', { seconds: 45 }), 45, 'the clock went back off');
  assert.equal(tick('unlimited', { hintBudget: 7, hintUnlimited: false }), 7);
  assert.equal(tick('endless', { rounds: 0 }), 13, 'nothing typed: back to the usual length');
});

test('Escape on the naming slip hands the keyboard back to the stamp that opened it', () => {
  let press = null, focused = 0;
  const name = { addEventListener: (_, fn) => { press = fn; } };
  const stamp = { focus: () => { focused++; }, addEventListener() {} };
  const body = { querySelectorAll: () => [], querySelector: (sel) => (sel === '[data-fm-act="file"]' ? stamp : null) };
  const env = { fmNaming: true, $: (id) => ({ customModalBody: body, fmNameInput: name })[id] || null };
  lift(APP, 'wireCustomModalBody', env).wireCustomModalBody();
  press({ key: 'Escape', preventDefault() {}, stopPropagation() {} });
  assert.equal(env.fmNaming, false);
  assert.equal(focused, 1);
});

test('a lever worked from the keyboard keeps it while the naming slip is open', () => {
  const landed = (byKey) => {
    let at = '';
    const tally = { matches: () => byKey, closest: () => ({ dataset: { fmFocus: 'tally:rounds' } }), focus: () => { at = 'tally'; } };
    const name = { value: 'Mine', focus: () => { at = 'name'; } };
    const body = { contains: () => true, querySelectorAll: () => [], querySelector: () => tally };
    const env = {
      $: (id) => ({ customModalBody: body, fmNameInput: name })[id], document: { activeElement: tally }, CSS: { escape: (s) => s },
      loadCustom: () => ({ saved: [], draft: {}, from: null }), customDraftPreset: () => ({ filed: false, src: null }),
      normalizeCustomMode: () => ({ rounds: 13, lives: 3, seconds: 10, hintBudget: 0, examples: 0 }),
      fmExamples: () => ({ easy: [], normal: [], all: [], hard: [], ultra: [] }), TAYLOR_BUCKETS: { easy: 1, hard: [1, 2], ultra: [1, 2] },
      CUSTOM_LIVES_MAX: 5, CUSTOM_MAX_PRESETS: 8, CUSTOM_PRESET_SHELF: 5, fmRenders: 0, fmNaming: true,
    };
    lift(APP, 'renderCustomModalBody', env).renderCustomModalBody();
    return at;
  };
  assert.equal(landed(true), 'tally', 'the second arrow key went to the name line');
  assert.equal(landed(false), 'name', 'a click still leaves the caret in the name');
});

/* ---------- Settings switched over a page that is already up ---------- */

test('Reduced flashing switched on over a perfect result stops its shimmer', () => {
  const cleared = (reducedFlashing) => {
    let n = 0;
    lift(APP, 'applySettings', { settings: { reducedFlashing }, tapeVars: () => ({}), clearPerfectFX: () => { n++; },
      window: { dispatchEvent() {} }, CustomEvent: class {}, document: { body: { setAttribute() {}, removeAttribute() {} },
        documentElement: { setAttribute() {}, toggleAttribute() {} }, querySelectorAll: () => [] } }).applySettings();
    return n;
  };
  assert.equal(cleared(true), 1);
  assert.equal(cleared(false), 0, 'any other switch leaves it running');
});

/* ---------- Names written with an IME ---------- */

test('the Enter that confirms a composed word does not sign the Records page', () => {
  const listeners = [];
  lift(APP, 'wireInput', {
    document: { addEventListener: (type, fn, capture) => { if (type === 'keydown' && capture === true) listeners.push(fn); }, fonts: { ready: { then() {} } } },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} }, settingsPauseActive: false,
  }).wireInput();
  let stopped = false;
  const target = { matches: (sel) => sel.split(',').some((s) => s.trim() === '#recSignInput'), closest: () => null };
  for (const fn of listeners) fn({ key: 'Enter', isComposing: true, keyCode: 229, target, preventDefault() {}, stopImmediatePropagation() { stopped = true; } });
  assert.ok(stopped);
});

/* ---------- The ledger ---------- */

const screensAt = (name) => new Proxy({}, { get: (_, k) => ({ dataset: {}, classList: { contains: (c) => c === 'active' && k === name } }) });

test('voiding the Daily over its own results page redraws the pass it heads', () => {
  const drawn = (gameType) => {
    let n = 0;
    lift(APP, 'performDanger', { screens: screensAt('results'), gameType, renderDailyResultPanel: () => { n++; }, $: () => null }).performDanger('daily');
    return n;
  };
  assert.equal(drawn('daily'), 1);
  assert.equal(drawn('classic'), 0);
});

test('a pass with no days left on it has no day it runs since', () => {
  const host = { innerHTML: '' };
  lift(APP, 'renderDailyResultPanel', { $: () => host, todayKey: () => '2026-12-19', dailyRunDate: '2026-12-19', dailyPlayedDates: () => ({}),
    loadDailyStreak: () => ({ current: 0, best: 0, lastPlayed: null }), dayShift: (k) => k, passDate: () => '20 DEC', TOTAL_ROUNDS: 13 }).renderDailyResultPanel();
  assert.match(host.innerHTML, /<em>0<\/em>/);
  assert.doesNotMatch(host.innerHTML, /since/);
});

test('voiding Achievements over the Mastery page hands back the door to the secret hints', () => {
  let n = 0;
  lift(APP, 'performDanger', { screens: screensAt('mastery'), renderMasteryPage: () => { n++; }, $: () => null }).performDanger('ach');
  assert.equal(n, 1);
});

test('the explicit-words switch masks the lyrics already on a page being played, and hands them back', () => {
  const nodes = ['So shit up', 'a clean line'].map((nodeValue) => ({ nodeValue, parentElement: { closest: () => null } }));
  let on = true, asked = 0;
  const walker = () => { let i = -1; return { nextNode: () => ++i < nodes.length, get currentNode() { return nodes[i]; } }; };
  const env = { document: { createTreeWalker: walker }, NodeFilter: { SHOW_TEXT: 4 }, uncensoredText: new WeakMap(), censor: (s) => censorText(s, on) };
  const { recensorPage } = lift(APP, 'recensorPage', env);
  recensorPage({});
  assert.deepEqual(nodes.map((n) => n.nodeValue), ['So s**t up', 'a clean line']);
  on = false;
  recensorPage({});
  assert.equal(nodes[0].nodeValue, 'So shit up');
  for (const name of ['game', 'bonusplay']) {
    const screens = screensAt(name);
    lift(APP, 'redrawUnderSettings', { screens, SETTINGS_DRAWN_IN: new Set(['censorExplicit']), recensorPage: () => { asked++; }, repaintLivePage: () => { asked++; }, bonusEnded: false, isTrackRun: () => false }).redrawUnderSettings('censorExplicit');
  }
  assert.equal(asked, 2);
});

/* ---------- The Settings dividers ---------- */

test('the strip of dividers brings the open one to the middle, wherever it was left', () => {
  // Three across a phone, as laid: the rest are stacked at the ends, 7px each. A browser stops at the two ends itself.
  const N = 8, TAB = 106, STEP = 7, WIDTH = 3 * TAB + (N - 3) * STEP, END = N * TAB - WIDTH;
  const settle = (open, from) => {
    const tabs = Array.from({ length: N }, () => ({ offsetWidth: TAB }));
    const rail = { children: tabs, at: from, get scrollLeft() { return this.at; }, set scrollLeft(v) { this.at = Math.min(END, Math.max(0, v)); } };
    lift(APP, 'showOpenDivider', { settingsPanel: 'open', $: (id) => (id === 'settingsTabs' ? rail : tabs[open]),
      getComputedStyle: () => ({ columnGap: '0px' }) }).showOpenDivider();
    return rail.scrollLeft;
  };
  // where a sticky tab is seen: its own place, held inside the two stacks
  const seen = (i, at) => Math.min(WIDTH - TAB - (N - 1 - i) * STEP, Math.max(i * STEP, i * TAB - at));
  for (let open = 0; open < N; open++) for (const from of [0, 200, END]) {
    const at = settle(open, from), first = Math.min(N - 3, Math.max(0, open - 1));
    for (const i of [first, first + 1]) assert.equal(seen(i + 1, at) - seen(i, at), TAB, `divider ${open}, from ${from}: ${i} is partly covered`);
  }
  assert.equal(settle(0, END), 0, 'reopened on the first divider, still scrolled to the last');
  assert.equal(settle(N - 1, 0), END, 'an arrow key walked past the end of the strip');
});

/* ---------- The message in a bottle ---------- */

test('the bottle and its note stay on the screen when there is no desk beside the page', () => {
  const surface = (side, screenW, cardLeft, cardRight) => {
    const wrap = { style: {}, classList: { add() {} }, setAttribute() {}, querySelector: () => ({ addEventListener() {} }) };
    const card = { getBoundingClientRect: () => ({ left: cardLeft, right: cardRight, top: 97, height: 465 }) };
    const table = { getBoundingClientRect: () => ({ left: cardLeft, right: cardRight, top: 22 }), appendChild() {} };
    lift(APP, 'surfaceBottle', { document: { querySelector: (sel) => (sel === '.app' ? table : card), createElement: () => wrap, documentElement: { clientWidth: screenW } },
      bottleTimers: [], BOTTLE_DESK: 250, BOTTLE_WATERLINE: 86, setTimeout: () => 0 }).surfaceBottle(side);
    // the side of the window the bottle comes from, in screen pixels
    return wrap.className.includes('on-left') ? cardRight - parseFloat(wrap.style.right) : cardLeft + parseFloat(wrap.style.left);
  };
  const REACH = 248;   // .bottle-note: 66px out, 182px wide
  for (const side of ['left', 'right']) for (const [w, l, r] of [[375, 10, 365], [900, 120, 780], [1300, 320, 980]]) {
    const from = surface(side, w, l, r), out = w === 1300 && side === 'left' ? from - REACH : from + REACH;
    assert.ok(Math.min(from, out) >= 0 && Math.max(from, out) <= w, `${side} at ${w}px runs from ${from} to ${out}`);
  }
});

/* ---------- Storage the browser refuses ---------- */

test('Export and Everything still answer when the browser blocks storage', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  try {
    const { exportData, clearAllData } = await import('../js/storage.js');
    let told = 0, reloaded = 0;
    const env = { exportData, clearAllData, notifyNote: () => { told++; }, location: { reload: () => { reloaded++; } }, screens: screensAt('start') };
    lift(APP, ['exportBackup', 'performDanger'], env);
    env.exportBackup();
    assert.equal(told, 1);
    env.performDanger('all');
    assert.equal(reloaded, 1, 'the reload is what empties a notebook held only in memory');
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});

test('the Custom form keeps its marks when the browser will not store them', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let full = true;
  const kept = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (k) => kept.get(k) ?? null, removeItem: (k) => kept.delete(k),
    setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); kept.set(k, v); },
  } });
  try {
    const { loadCustom, saveCustom, resetCustom } = await import('../js/storage.js');
    const first = loadCustom();
    saveCustom({ ...first, draft: { ...first.draft, pool: 'hard' } });
    assert.equal(loadCustom().draft.pool, 'hard');
    assert.equal(loadCustom().hand, first.hand, 'and the marks stay in one hand');
    full = false;
    saveCustom(loadCustom());
    assert.equal(JSON.parse([...kept.values()][0]).draft.pool, 'hard', 'kept as soon as there is room');
    resetCustom();
    assert.notEqual(loadCustom().draft.pool, 'hard');
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});

test('a name and a photo hold for the visit when the browser will not store them', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const refuse = () => { throw new Error('blocked'); };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: refuse, setItem: refuse } });
  try {
    const { setPlayerName, getPlayerName, setAvatar, getAvatar } = await import('../js/storage.js');
    setPlayerName('Corey');
    setAvatar('data:image/jpeg;base64,AA');
    assert.equal(getPlayerName(), 'Corey');
    assert.equal(getAvatar(), 'data:image/jpeg;base64,AA');
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});

/* ---------- Restoring a backup ---------- */

test('a backup from before the take count numbers its takes off its own log', async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const kept = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    get length() { return kept.size; }, key: (i) => [...kept.keys()][i] ?? null, getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); },
  } });
  try {
    const { importData, loadTakes } = await import('../js/storage.js');
    const { HISTORY_KEY, TAKES_KEY } = await import('../js/config.js');
    const now = JSON.stringify({ n: 200, since: '2026-12-01T10:00:00.000Z' });
    kept.set(TAKES_KEY, now);
    const log = JSON.stringify([{ s: 5, d: '2026-03-02T10:00:00.000Z' }, { s: 4, d: '2026-03-01T10:00:00.000Z' }]);
    importData({ [HISTORY_KEY]: log });
    assert.deepEqual(loadTakes(), { n: 2, since: '2026-03-01T10:00:00.000Z' });
    importData({ [HISTORY_KEY]: log, [TAKES_KEY]: now });
    assert.equal(loadTakes().n, 200, 'a backup with its own count keeps it');
  } finally {
    if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage;
  }
});

test('a backup the browser cannot read says so', () => {
  const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const start = source.indexOf('$("importFile").addEventListener("change", ');
  const handler = source.slice(source.indexOf('(e) => {', start), source.indexOf('\n  });\n', start) + 4);
  let reader = null, told = 0;
  class FileReader { constructor() { reader = this; } readAsText() {} }
  new Function('FileReader', 'notifyNote', 'importData', 'location', `return ${handler}`)(FileReader, () => { told++; })({ target: { files: [{}], value: '' } });
  reader.onerror?.();
  assert.equal(told, 1);
});
