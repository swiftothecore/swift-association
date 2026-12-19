// The front of the notebook: routes, the Stats page, the results recap, the margin note over a Hard
// page, tooltips and the censor. Each test runs the function as the page does, with the module
// round it stood in for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { ACHIEVEMENTS, EXPLORER_TOKENS, MODE_ORDER } from '../js/config.js';
import { censorText, escapeHtml, mulberry32 } from '../js/util.js';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const classes = (...on) => {
  const set = new Set(on);
  return { contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c), toggle: (c, v) => (v ? set.add(c) : set.delete(c)) };
};

test('the forward button onto a panel this tab opened owns its address again, so back clears it', () => {
  // The handler as the page registers it, run against a document that has just been reloaded.
  const from = source.indexOf('window.addEventListener("popstate", ') + 'window.addEventListener("popstate", '.length;
  const body = source.slice(from, source.indexOf('\n});\n', from) + 2);
  const run = (state) => {
    const screen = (on) => ({ classList: classes(...(on ? ['active'] : [])) });
    const env = { opened: [] };
    const fn = new Function('env', `let routeOwned = false, routing = false, bonusEnded = false;
      const { screens, currentRouteSlug, PANEL_ROUTES, routeOpeners, history } = env;
      const closeFullSong = () => {}, closeCustomModal = closeFullSong, closeKeepsakes = closeFullSong, closeSettings = closeFullSong;
      const clearRoute = closeFullSong, backToScreen = closeFullSong, leaveBonusGame = closeFullSong;
      (${body})();
      return routeOwned;`);
    const owned = fn({ screens: { start: screen(true), game: screen(false), bonusplay: screen(false), records: screen(false) },
      currentRouteSlug: () => 'records', PANEL_ROUTES: { records: 'records' },
      routeOpeners: { records: () => env.opened.push('records') }, history: { state } });
    assert.deepEqual(env.opened, ['records']);
    return owned;
  };
  assert.equal(run({ panel: 'records' }), true);
  assert.equal(run(null), false, 'an entry nobody signed has no front page known to be beneath it');
});

test('the nemesis cutting looks its word up by the matching the game is set to', () => {
  const link = (stemMatching) => {
    const env = { settings: { stemMatching }, escapeHtml, mulberry32, STATS_ORDINALS: ['', 'first', 'second', 'third'],
      statsTape: () => '', statsClipTear: () => '', CTA_ARROW: '' };
    const html = lift(APP, ['statsClippingHTML', 'statsOrdinal'], env).statsClippingHTML('rain', 3);
    return new URLSearchParams(html.match(/href="search\/#([^"]+)"/)[1]).get('mode');
  };
  assert.equal(link(false), 'exact');
  assert.equal(link(undefined), 'stem');
});

test('a Stats redraw gives the keyboard back the month arrow, the songbook door and the cutting', () => {
  for (const lone of ['.stp-dp-nav-prev', '.stp-dp-nav-next', '.stp-blot-hd .stp-door', '.stp-pen-note', '.stp-ps-st']) {
    const focused = [];
    const control = (tag) => ({ dataset: {}, matches: (q) => q === lone, focus: () => focused.push(tag) });
    let page = control('old');
    const el = { clientWidth: 500, contains: () => true, querySelectorAll: () => [], querySelector: (q) => (q === lone ? page : null) };
    const env = { $: () => el, statsView: { lastScore: null, viewMode: 'all' }, statsLayoutWidth: 400,
      screens: { stats: { classList: classes('active') } }, document: { activeElement: page },
      renderStats: () => { page = control('new'); } };
    lift(APP, 'refreshStatsLayout', env).refreshStatsLayout();
    assert.deepEqual(focused, ['new'], lone);
  }
});

test('the note of barred titles names a song once, however many pressings of it there are', () => {
  const base = { title: 'All Too Well' }, long = { title: "All Too Well (10 Minute Version)" };
  base._family = base; long._family = base;
  const others = ['Well One', 'Well Two'].map((title) => { const s = { title }; s._family = s; return s; });
  const el = { style: {}, innerHTML: '' };
  const env = { $: () => el, effectiveNoTitle: () => true, effectiveDropdown: () => false, promptWordLegible: () => true,
    titleSongsForWord: () => [base, long, ...others], effectiveStrict: () => false, currentWord: 'well', gameType: 'classic',
    focusAlbum: null, escapeHtml, censor: (t) => t };
  lift(APP, ['renderExcludedNote', 'oneVersionEach'], env).renderExcludedNote();
  assert.deepEqual([...el.innerHTML.matchAll(/ex-title">([^<]+)/g)].map((m) => m[1]), ['All Too Well', 'Well One', 'Well Two']);
  assert.doesNotMatch(el.innerHTML, /more/);
});

test('the censor reaches a swear with a front half of its own', () => {
  for (const w of ['bullshit', 'apeshit', 'batshit', 'dipshit', "mothafuckin'", 'motherfucker']) {
    assert.match(censorText(`a ${w} b`, true), /^a \w\*+\w'? b$/, w);
    assert.equal(censorText(w, false), w, `${w} with the setting off`);
  }
  assert.equal(censorText('Pushit, country, Dickens', true), 'Pushit, country, Dickens');
});

test('words cracked counts the words still on the list, so the box is full on the last of them', () => {
  let drawn = null;
  const env = { playableWords: ['rain', 'sun', 'moon'], fmtN: String, statsTicksSVG: () => '', statsWordBoxSVG: (n, of) => { drawn = [n, of]; return ''; } };
  const html = lift(APP, 'statsStampsHTML', env).statsStampsHTML({ roundsCorrect: 3, roundsTotal: 4 }, { words: { rain: 2, sun: 1, bridge: 1 } }, false);
  assert.deepEqual(drawn, [2, 3]);
  assert.match(html, /2 words cracked, of 3/);
});

// A page just big enough for the recap: what each selector finds, and the listeners laid on it.
function recapPage(charms, found) {
  const control = (name, ...cls) => ({ name, dataset: {}, classList: classes(...cls), on: {}, focused: 0, matches: (q) => cls.includes(q.slice(1)),
    addEventListener(type, fn) { this.on[type] = fn; }, remove() { this.gone = true; }, focus() { this.focused++; } });
  const names = (n) => Array.from({ length: n }, (_, i) => control('name' + i, 'ach-recap-name'));
  const page = { chips: Array.from({ length: charms }, (_, i) => control('chip' + i, 'ach-chip')), names: names(Math.min(charms, 3)),
    more: control('+N', 'ach-chip--more'), namesMore: control('more', 'ach-names-more'),
    folded: Array.from({ length: Math.max(0, found - 3) }, (_, i) => control('found' + i, 'found-folded')), foundMore: control('tag', 'found-chip--more') };
  const list = { set innerHTML(_) { page.names = names(charms); }, querySelectorAll: () => [] };
  const el = { style: {}, classList: classes(), innerHTML: '',
    querySelector: (q) => (q === '.found-chip--more' ? page.foundMore : q === '.ach-chip--more' ? page.more : q === '.ach-recap-names' ? list : null),
    querySelectorAll: (q) => (q === '.ach-chip' ? page.chips : q === '.ach-recap-name' ? page.names
      : q === '.found-folded' ? page.folded : q === '.ach-chip--more, .ach-names-more' ? [page.more, page.namesMore] : []) };
  const ids = page.chips.map((_, i) => 'c' + i);
  const by = Object.fromEntries(ids.map((id) => [id, { id, name: id, desc: '', icon: 'x' }]));
  const env = { $: () => el, dailyResultIsSealed: () => false, newlyUnlocked: ids, ACH_BY_ID: by, earnedAchievements: by, escapeHtml,
    foundRecapItems: () => page.folded, foundRecapHTML: () => '', charmMarkup: () => '', achColor: () => '', unlockNameLine: () => '',
    ACH_RECAP_SHOWN: 5, ACH_NAMES_SHOWN: 3, syncRecapBand: () => {} };
  lift(APP, 'renderResultRecap', env).renderResultRecap();
  return page;
}
const press = (b, detail) => b.on.click({ currentTarget: b, target: b, detail });

test('unfolding the recap from the keyboard moves on to the first thing it unfolded', () => {
  let page = recapPage(7, 5);
  press(page.more, 0);
  assert.equal(page.chips[5].focused, 1);
  page = recapPage(7, 5);
  press(page.namesMore, 0);
  assert.equal(page.names[3].focused, 1);
  page = recapPage(7, 5);
  press(page.foundMore, 0);
  assert.equal(page.folded[0].focused, 1);
  page = recapPage(7, 5);
  for (const b of [page.more, page.namesMore, page.foundMore]) press(b, 1);
  assert.equal([...page.chips, ...page.names, ...page.folded].filter((c) => c.focused).length, 0, 'a pointer moves no focus');
});

test('the usual answer stamp shows its tip when the keyboard lands on it, and keeps it while it is there', () => {
  const heard = {};
  const shown = [];
  let placed = 0;
  const doc = { addEventListener: (t, fn) => { heard[t] = fn; } };
  const stamp = { isConnected: true, matches: (q) => /tabindex/.test(q) && /focus-visible/.test(q), getAttribute: () => 'tip' };
  const env = { document: doc, window: { addEventListener: (t, fn) => { heard[t] = fn; } }, _tipTarget: null, _tipEl: {},
    TIP_STOP: '[data-tip][tabindex]', showTip: (t) => { shown.push(t); env._tipTarget = t; }, hideTip: () => { env._tipTarget = null; },
    positionTip: () => { placed++; } };
  const names = ['setupTooltips', ...(/^function tipHeldByFocus/m.test(source) ? ['tipHeldByFocus'] : [])];
  lift(APP, names, env).setupTooltips();
  heard.focusin?.({ target: stamp });
  assert.deepEqual(shown, [stamp]);
  heard.scroll();
  assert.equal(env._tipTarget, stamp, 'the scroll that brings it into view leaves the tip up');
  assert.equal(placed, 1);
  heard.focusout({ target: stamp });
  assert.equal(env._tipTarget, null);
});

test('the Stats pass paged back to this month follows the month again', () => {
  const navs = {};
  const el = { clientWidth: 500, querySelectorAll: () => [], querySelector: (q) => (/nav/.test(q) ? { addEventListener: (_, fn) => { navs[q] = fn; } } : null) };
  let today = '2026-12-31';
  const env = { $: () => el, todayKey: () => today, statsCalendarMonth: null, MODES: { medium: {} }, lastStatsDifficulty: null,
    redrawKeepingFocus: (a, b, c, redraw) => redraw(), MODE_ORDER: [], shiftMonthKey: null };
  const fns = lift(APP, ['renderStats', 'shiftMonthKey'], env);
  fns.renderStats(null, 'all');
  navs['.stp-dp-nav-prev']({});
  assert.equal(env.statsCalendarMonth, '2026-11');
  navs['.stp-dp-nav-next']({});
  assert.equal(env.statsCalendarMonth, null);
});

test('Explorer only says every difficulty if it asks for every difficulty', () => {
  const { desc } = ACHIEVEMENTS.find((a) => a.id === 'play-every-required-mode');
  const asksAll = MODE_ORDER.every((m) => EXPLORER_TOKENS.includes('classic:' + m));
  assert.equal(asksAll, false);
  assert.doesNotMatch(desc, /every difficulty/i);
});
