// Everything after a run ends: each test drives the app's own code with the module round it
// stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { lift } from './helpers/lift.mjs';

const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

/* ---------- A Daily reopened from the calendar ---------- */

// The postmark's listener, lifted out of the source, and pressed once.
function pressPostmark(env) {
  const start = source.indexOf('$("againBtn").addEventListener("click", () => {');
  const body = source.slice(start, source.indexOf('\n  });\n', start) + 6);
  const ctx = vm.createContext({
    archivedOffBook: false, ...env, $: () => ({ style: {}, addEventListener: (_, fn) => fn() }),
    applyEra() {}, renderStartPickers() {}, flipInToScreen() {}, applyAgainBtnLabel() {}, refreshStatsLayout() {},
    landOnStatsCalendar: (day) => { ctx.landed = day; },
    backToScreen: (name, done) => { ctx.went.push(name); done?.(); }, went: [],
  });
  ctx.steppedBackOver = () => false;
  vm.runInContext(source.match(/\nfunction closeArchivedDaily\([\s\S]*?\n}/)[0], ctx);
  vm.runInContext(body, ctx);
  return ctx;
}

test('back to your calendar leaves Stats pointing home, not at the reopened day', () => {
  // The stats card on the reopened day set Stats to turn back to it.
  const ctx = pressPostmark({ archivedDailyDate: '2026-12-22', statsBackTarget: 'results' });
  assert.deepEqual([...ctx.went], ['stats']);
  assert.equal(ctx.statsBackTarget, 'start');
});

test('the way home off a finished run leaves the Stats back link alone', () => {
  const ctx = pressPostmark({ archivedDailyDate: null, statsBackTarget: 'results' });
  assert.equal(ctx.statsBackTarget, 'results');
});

/* ---------- The finished run's colour wash ---------- */

// The app's own page switch and turn back, over three pages and a stand-in desk.
function desk(washAtTheEnd, ending = 'results') {
  let wash = washAtTheEnd;
  const page = (active) => {
    const on = new Set(active ? ['active'] : []);
    return { style: {}, classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), contains: (c) => on.has(c) } };
  };
  const env = {
    endingEra: {}, screens: { results: page(ending === 'results'), bonusplay: page(ending === 'bonusplay'), records: page(false), start: page(false), ruthless: page(false) },
    activeScreenName: () => Object.keys(env.screens).find((n) => env.screens[n].classList.contains('active')),
    noteTyping() {}, document: { body: { dataset: {}, getAttribute: () => wash }, fonts: { status: 'loaded' } }, applyEra: (era) => { wash = era; }, flipDisabled: () => true,
  };
  const fns = lift('../../js/app.js', ['showScreen', 'flipInToScreen'], env);
  return { ...fns, wash: () => wash };
}

test('a results page or a back cover keeps its wash through a visit to a panel', () => {
  for (const ending of ['results', 'bonusplay']) {
    const d = desk('midnight', ending);
    d.showScreen('records');
    assert.equal(d.wash(), 'gold', 'the panel is the plain desk');
    d.flipInToScreen(ending);
    assert.equal(d.wash(), 'midnight', ending);
  }
});

test('turning back to any other page leaves it on the gold desk', () => {
  const d = desk('midnight');
  d.showScreen('records');
  d.flipInToScreen('start');
  assert.equal(d.wash(), 'gold');
});
