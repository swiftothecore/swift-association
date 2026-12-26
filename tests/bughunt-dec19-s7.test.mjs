// Settings, the Custom form and the first-game notes: what a keyboard, an open page or a finished
// run met there. Each test drives the function as the page does, with the module round it stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { ledger } from './helpers/ledger.mjs';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const has = (name) => new RegExp(`^(?:async )?function ${name}\\(`, 'm').test(source);
const classes = (...on) => {
  const set = new Set(on);
  return { contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, v) => (v ? set.add(c) : set.delete(c)) };
};
const SCREENS = ['start', 'game', 'results', 'stats', 'records', 'achievements', 'challenges', 'bonus', 'bonusplay',
  'songbook', 'albumfocus', 'inktray', 'mastery', 'glossary', 'credits'];
const screensAt = (name) => Object.fromEntries(SCREENS.map((k) => [k, { classList: classes(...(k === name ? ['active'] : [])) }]));

/* ---------- A held Enter ---------- */

// Enter going down on a focused button, as a browser runs it: the capture listeners, then a click
// unless one of them refused it. A held key does this again for every auto-repeat.
function pressEnter(listeners, button, repeat) {
  let refused = false, stopped = false;
  const e = { key: 'Enter', repeat, target: button, preventDefault() { refused = true; }, stopPropagation() {},
    stopImmediatePropagation() { stopped = true; } };
  for (const fn of listeners) { if (!stopped) fn(e); }
  if (!refused) button.click();
}

test('Enter held down on a ledger line opens its slip and never voids it, and held on the stamp it never undoes it', () => {
  const listeners = [], voided = [];
  const led = ledger(['hof', 'all'], {
    document: { addEventListener: (type, fn, capture) => { if (type === 'keydown' && capture === true) listeners.push(fn); },
      fonts: { ready: { then() {} } } },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} }, settingsPauseActive: true,
    undoable: (wipe) => { wipe(); return () => voided.push('undone'); },
    performDanger: (which, putBack) => { (putBack || (() => voided.push(which)))(); led.env.renderSettingsBody(); },
  });
  lift(APP, 'wireInput', led.env);
  led.env.wireInput();
  for (const which of ['hof', 'all']) {
    voided.length = 0;
    const row = led.row(which);
    pressEnter(listeners, row, false);
    assert.ok(led.slip, 'the first press asks');
    for (let i = 0; i < 40; i++) { led.wait(50); pressEnter(listeners, row, true); }
    assert.ok(led.slip, 'and the repeats leave the question up');
    assert.deepEqual(voided, [], 'one long press erased something');
    const { stamp } = led.slip;
    pressEnter(listeners, stamp, false);
    assert.deepEqual(voided, [which], 'a second press, on the stamp, still voids');
    // The keyboard is handed to the line, which is its own undo now: the rest of that press must not take it.
    for (let i = 0; i < 40; i++) { led.wait(50); pressEnter(listeners, led.row(which), true); }
    assert.deepEqual(voided, [which]);
  }
});

/* ---------- Keyboard focus after a void or a photo ---------- */

// #settingsBody as it stands after the re-render, with just enough of querySelector for the
// selectors settingsFocusSelector writes: attributes, :not([disabled]) and "any later sibling".
function redrawnBody(controls) {
  const matches = (c, part) => {
    if (/:not\(\[disabled\]\)/.test(part) && c.disabled) return false;
    if (/\.led-row/.test(part) && !c.row) return false;
    const attr = part.match(/\[data-(\w+)="([^"]+)"\]/);
    return !attr || c.data[attr[1]] === attr[2];
  };
  return {
    innerHTML: '',
    querySelector: (sel) => controls.find((c, i) => sel.split(',').some((one) => {
      const [first, later] = one.trim().split(' ~ ');
      return later ? matches(c, later) && controls.slice(0, i).some((x) => matches(x, first)) : matches(c, first);
    })) || null,
  };
}
function refocus(dataset, controls) {
  const focused = [];
  const control = (c) => ({ ...c, focus: () => focused.push(c.name) });
  const body = redrawnBody(controls.map(control));
  const tab = control({ name: 'tab' });
  const env = {
    settings: {}, settingsPanel: 'data', MODE_ORDER: [], document: { activeElement: { dataset } },
    CSS: { escape: String }, SETTINGS_PANELS: [{ id: 'data' }], settingsPanels: () => [{ id: 'data' }],
    $: (id) => (id === 'settingsBody' ? body : id === 'set-tab-data' ? tab : null),
  };
  lift(APP, ['renderSettingsBody', 'settingsFocusSelector'], env);
  env.renderSettingsBody();
  return focused;
}
const led = (name, disabled = false) => ({ name, row: true, disabled, data: { danger: name } });

test('voiding a ledger line from the keyboard leaves focus on it for the undo, or on the next line that can be voided', () => {
  assert.deepEqual(refocus({ danger: 'hof' }, [led('hof'), led('stats'), led('all')]), ['hof']);
  // Its undo let go by the void after it, the line is dead.
  assert.deepEqual(refocus({ danger: 'hof' }, [led('hof', true), led('stats', true), led('ach'), led('all')]), ['ach']);
  // Over a live run the rest can all be dead or locked: the divider tab, not the page body.
  assert.deepEqual(refocus({ danger: 'daily' }, [led('hof'), led('daily', true), led('settings', true), led('all', true)]), ['tab']);
});

test('taking the photo off the bookplate leaves focus on the photo', () => {
  assert.deepEqual(refocus({ avatar: 'remove' }, [{ name: 'change', data: { avatar: 'change' } }]), ['change']);
});

/* ---------- Back arrows that would go round for ever ---------- */

const BACKS = {
  statsBackTarget: 'start', recordsBackTarget: 'start', songbookBackTarget: 'stats', achievementsBackTarget: 'start',
  masteryBackTarget: 'start', challengesBackTarget: 'start', bonusBackTarget: 'start', albumFocusBackTarget: 'start',
  ruthlessBackTarget: 'start', guestBackTarget: 'start', howToBackTarget: 'start', glossaryBackTarget: 'start',
  graveyardBackTarget: 'start', creditsBackTarget: 'start',
};
function throughTheBookplate(from, over = {}) {
  const opened = [];
  const env = {
    ...BACKS, screens: screensAt(from), bpTitleBtn: () => ({ classList: classes() }), liveRunScreen: () => null,
    settings: {}, openMastery: (...a) => opened.push(a), ...over,
  };
  env.notebookStillShut = () => false;
  lift(APP, ['bookplateTitleToMastery', has('backWithoutLoop') && 'backWithoutLoop'].filter(Boolean), env);
  env.bookplateTitleToMastery();
  return opened;
}

test("Mastery opened off a page that already leads back to Mastery keeps its own way out", () => {
  // Mastery -> hints door -> charms -> songbook -> Settings -> "chosen in Mastery".
  assert.deepEqual(throughTheBookplate('songbook', { songbookBackTarget: 'achievements', achievementsBackTarget: 'mastery' }),
    [['start', 'titles']]);
  assert.deepEqual(throughTheBookplate('credits', { creditsBackTarget: 'mastery', masteryBackTarget: 'results' }),
    [['results', 'titles']]);
  assert.deepEqual(throughTheBookplate('achievements', { achievementsBackTarget: 'mastery' }), [['start', 'titles']]);
  // An ordinary page is still where Mastery goes back to.
  assert.deepEqual(throughTheBookplate('songbook', { songbookBackTarget: 'stats' }), [['songbook', 'titles']]);
});

// #settingsBody's live controls, by the attribute wireSettingsBody looks them up with.
function wiredSettings(env, attr, dataset, extra = {}) {
  let fire = null;
  const control = { dataset, ...extra, addEventListener: (type, fn) => { fire = fn; } };
  const body = { querySelectorAll: (sel) => (sel === `[${attr}]` ? [control] : []), querySelector: () => null };
  Object.assign(env, { $: (id) => (id === 'settingsBody' ? body : null), settingsOverRun: () => false });
  lift(APP, ['wireSettingsBody', ...['redrawUnderSettings', 'backWithoutLoop'].filter(has)], env);
  env.wireSettingsBody();
  return () => fire();
}

test('Credits opened from a Mastery that backs onto Credits does not back onto Mastery', () => {
  const opened = [];
  const press = wiredSettings({ ...BACKS, masteryBackTarget: 'credits', creditsBackTarget: 'results',
    screens: screensAt('mastery'), openCredits: (from) => opened.push(from) }, 'data-action', { action: 'credits' });
  press();
  assert.deepEqual(opened, ['results']);
});

/* ---------- A finished run left through the bookplate ---------- */

test('leaving a decided run through the bookplate leaves its results page behind Mastery', () => {
  const run = (ends) => {
    const screens = screensAt('game');
    return throughTheBookplate('game', {
      screens, liveRunScreen: () => screens.game, settings: { confirmLeave: false },
      quitGame: () => { screens.game.classList.remove('active'); screens[ends].classList.add('active'); },
    });
  };
  assert.deepEqual(run('results'), [['results', 'titles']], 'the run was banked and its results never seen');
  assert.deepEqual(run('start'), [['start', 'titles']]);
});

/* ---------- The "stuck?" note ---------- */

test('the one-time "stuck?" note waits for Settings to close instead of going up over it', () => {
  const shown = [], timers = [];
  const env = {
    coachmarkSeen: () => false, shownCoachmarkId: '', firstGameGuideEligible: () => true, HINT_URGE_MS: 6000,
    showGuideBeat: (id) => shown.push(id), setTimeout: (fn) => timers.push(fn), settingsPauseActive: true, hintUrgeTimer: null,
  };
  lift(APP, 'maybeGuideHint', env);
  env.maybeGuideHint();
  assert.deepEqual(shown, []);
  assert.equal(env.hintUrgeTimer, 1, 'typing or a hint has to be able to cancel the wait');
  env.settingsPauseActive = false;
  timers.shift()();
  assert.deepEqual(shown, ['guideHint']);
});

/* ---------- The page open under Settings ---------- */

function redrawn(page, run, env = {}) {
  const drawn = [];
  const rec = (name) => () => drawn.push(name);
  Object.assign(env, { screens: screensAt(page), takesShown: 13, renderRecordsPage: rec('records'), renderSongbook: rec('songbook'),
    renderAchievementsPage: rec('achievements'), renderMasteryPage: rec('mastery'), renderAlbumFocusPage: rec('albumfocus') });
  run(env);
  return drawn;
}

test('a void redraws the open page that prints what was voided', () => {
  const after = (page, which) => redrawn(page, (env) => {
    Object.assign(env, { settings: {}, DEFAULT_SETTINGS: {}, settingsOverRun: () => false });
    lift(APP, 'performDanger', env);
    env.performDanger(which);
  });
  assert.deepEqual(after('records', 'stats'), ['records'], "the B-sides kept the voided verse bonus");
  assert.deepEqual(after('achievements', 'tally'), ['achievements'], "the quest card kept the voided count");
  assert.deepEqual(after('songbook', 'daily'), ['songbook'], "the book stayed covered for a Daily that is gone");
  assert.deepEqual(after('achievements', 'stats'), []);
});

const DRAWN_IN = new Set(JSON.parse(source.match(/const SETTINGS_DRAWN_IN = new Set\((\[[^\]]*\])\)/)?.[1] || '[]'));
test('a setting a page is drawn from redraws it while it is open under Settings', () => {
  const changed = (page, attr, dataset, extra, settings = {}) =>
    redrawn(page, (env) => { env.settings = settings; env.SETTINGS_DRAWN_IN = DRAWN_IN; wiredSettings(env, attr, dataset, extra)(); });
  assert.deepEqual(changed('records', 'data-choice', { choice: 'clock', val: '24' }), ['records']);
  assert.deepEqual(changed('records', 'data-select', { select: 'timezone' }, { value: 'UTC' }), ['records']);
  assert.deepEqual(changed('songbook', 'data-toggle', { toggle: 'colorBlindAlbums' }), ['songbook']);
  assert.deepEqual(changed('songbook', 'data-toggle', { toggle: 'hideDailyScore' }, {}, { hideDailyScore: true }), ['songbook']);
  assert.deepEqual(changed('achievements', 'data-toggle', { toggle: 'censorExplicit' }), ['achievements']);
  assert.deepEqual(changed('records', 'data-toggle', { toggle: 'sparkles' }), []);
});

/* ---------- The Custom form's naming slip ---------- */

test('changing a lever with the naming slip open keeps the name already written on it', () => {
  // The slip's input is a new element after every redraw, as innerHTML makes it.
  let input = { value: 'Sudden death' };
  const body = { contains: () => false, querySelectorAll: () => [], querySelector: () => null,
    set innerHTML(_) { input = { value: '', focus() {} }; } };
  const env = {
    $: (id) => (id === 'customModalBody' ? body : id === 'fmNameInput' ? input : null), document: { activeElement: null },
    loadCustom: () => ({ saved: [], draft: {}, from: null }), customDraftPreset: () => ({ filed: false, src: null }),
    normalizeCustomMode: () => ({ rounds: 13, lives: 3, seconds: 10, hintBudget: 0, examples: 0 }),
    fmExamples: () => ({ easy: [], normal: [], all: [], hard: [], ultra: [] }),
    TAYLOR_BUCKETS: { easy: 1, hard: [1, 2], ultra: [1, 2] }, CUSTOM_LIVES_MAX: 5, CUSTOM_MAX_PRESETS: 8,
    CUSTOM_PRESET_SHELF: 5, fmRenders: 0, fmNaming: true,
  };
  lift(APP, 'renderCustomModalBody', env);
  env.renderCustomModalBody();
  assert.equal(input.value, 'Sudden death');
});

test('the slip cannot file a second copy of a mode whose levers have been put back', () => {
  let state = { saved: [{ id: 'a', name: 'One', mode: { seconds: 9 }, stock: 0 }], from: 'a', draft: { seconds: 9 } };
  let fileIt = null;
  const same = () => state.draft.seconds === 9;
  const button = { addEventListener: (type, fn) => { fileIt = fn; } };
  const env = {
    $: (id) => (id === 'customModalBody' ? { querySelectorAll: () => [],
      querySelector: (sel) => (sel === '[data-fm-act="file-it"]' ? button : null) }
      : id === 'fmNameInput' ? { value: 'Two', addEventListener() {} } : null),
    loadCustom: () => structuredClone(state), saveCustom: (next) => { state = next; },
    customDraftPreset: () => ({ filed: same() }), normalizeCustomMode: (m) => ({ ...m }), CUSTOM_MAX_PRESETS: 8, CUSTOM_NAME_MAX: 20,
    newCustomId: () => 'b', uniqueCustomName: (n) => n, pickCustomStock: () => 1, CSS: { escape: String },
  };
  lift(APP, 'wireCustomModalBody', env);
  env.wireCustomModalBody();
  fileIt();
  assert.equal(state.saved.length, 1, 'the pad held the same mode twice');
  state.draft.seconds = 5;
  fileIt();
  assert.equal(state.saved.length, 2);
});
