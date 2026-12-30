// The desk, the routes and the Stats page: each test drives the app's own function with the module
// round it stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { lift } from './helpers/lift.mjs';
import { wordRegex, variantBody, highlightWord } from '../js/match.js';
import { escapeRegExp } from '../js/util.js';

const APP = '../../js/app.js';

/* ---------- Stats ---------- */

test('the pages right stamp prints the percentage its own count makes', () => {
  const percent = (roundsCorrect, roundsTotal) => {
    const env = { playableWords: [], fmtN: String };
    const html = lift(APP, 'statsStampsHTML', env).statsStampsHTML({ roundsCorrect, roundsTotal }, {}, false);
    return +html.match(/stp-ps-val">(\d+)<small>%/)[1];
  };
  for (let n = 0; n <= 100; n++) assert.equal(percent(n, 100), n, `${n} of 100`);
  assert.equal(percent(29, 50), 58);
  assert.equal(percent(199, 200), 99, 'still rounded down, so only a clean notebook reads 100');
});

/* ---------- The cover while the songs load ---------- */

const classes = (...on) => {
  const set = new Set(on);
  return { contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c) };
};
// The front page's card and its cover, as the boot (`shut`) or the keepsakes drawer (`admiring`) leaves them.
function cover({ shut = false, admiring = false } = {}) {
  const nodes = {
    startContent: { style: { display: shut || admiring ? 'none' : '' } },
    loading: { classList: classes(...(admiring ? ['is-admiring'] : [])) },
  };
  return {
    nodes, $: (id) => nodes[id] || null, admiringCover: () => nodes.loading.classList.contains('is-admiring'),
    screens: { start: { classList: classes('active', ...(shut || admiring ? ['is-booting'] : [])) } },
  };
}

test('back from How to play before the songs land leaves the board under the cover', () => {
  const board = (state) => {
    const env = { ...cover(state), routing: true, routeOwned: false, currentRouteSlug: () => null };
    lift(APP, ['backToScreen', 'notebookStillShut'], env).backToScreen('start');
    return env.nodes.startContent.style.display;
  };
  assert.equal(board({ shut: true }), 'none');
  assert.equal(board({ admiring: true }), '', 'a book shut again to be admired has its songs');
  assert.equal(board({}), '');
});

test('look at the cover does nothing more to a cover still shut for the songs', () => {
  const look = (state) => {
    const env = { ...cover(state), coverAdmireBack: null, document: { addEventListener() {} }, window: { scrollTo() {} } };
    env.nodes.loading.addEventListener = env.nodes.loading.setAttribute = () => {};
    const opened = lift(APP, ['openCoverAdmire', 'notebookStillShut'], env).openCoverAdmire(null);
    return [opened, env.nodes.loading.classList.contains('is-admiring')];
  };
  assert.deepEqual(look({ shut: true }), [false, false]);
  assert.deepEqual(look({}), [true, true]);
});

// The app's popstate listener, lifted whole out of the source and fired at a given address.
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
function pressForward(slug, state) {
  const start = source.indexOf('window.addEventListener("popstate", () => {');
  const body = source.slice(start, source.indexOf('\n});\n', start) + 4);
  const desk = cover(state), opened = [];
  const ctx = vm.createContext({
    ...desk, window: { addEventListener: (_, fn) => fn() }, history: { state: { panel: slug } },
    PANEL_ROUTES: { challenges: 'challenges', 'how-to-play': 'howto' }, archivedDailyDate: null, routeOwned: false, routing: false, bonusEnded: true, goingHome: false, leavingForRun: false,
    routeOpeners: { challenges: () => opened.push('challenges'), 'how-to-play': () => opened.push('how-to-play') },
    currentRouteSlug: () => slug, notebookStillShut: lift(APP, 'notebookStillShut', desk).notebookStillShut,
    BOARD_PAGES: {}, activeScreenName: () => 'start', scrollBackToAuto() {}, liveRunScreen: () => null, setTimeout() {},
    clearRoute() {}, closeFullSong() {}, closeCustomModal() {}, closeKeepsakes() {}, closeSettings() {}, backToScreen() {},
    settings: { firstRunDone: true }, closeFirstRun: () => opened.push('card closed'),
  });
  Object.assign(desk.screens, { game: { classList: classes() }, bonusplay: { classList: classes() },
    challenges: { classList: classes() }, howto: { classList: classes() } });
  vm.runInContext(source.match(/^const SONGLESS_ROUTES = .*$/m)?.[0] || '', ctx);
  vm.runInContext(body, ctx);
  assert.equal(opened.shift(), 'card closed', 'the favourite era card goes with the page it was asked on');
  return opened;
}

test('forward into a page that needs the songs waits for them', () => {
  assert.deepEqual(pressForward('challenges', { shut: true }), [], 'openBootRoute opens it when they land');
  assert.deepEqual(pressForward('how-to-play', { shut: true }), ['how-to-play'], 'a page to read needs none');
  assert.deepEqual(pressForward('challenges', {}), ['challenges']);
  assert.deepEqual(pressForward('challenges', { admiring: true }), ['challenges'], 'nor does a cover shut to be looked at');
});

test('the songs landing under an open How to play leave it on its card', () => {
  const land = (slug, screen, open) => {
    const opened = [], env = {
      currentRouteSlug: () => slug, history: { state: { panel: slug } }, skipNextFlip: false, routing: false,
      SONGLESS_ROUTES: ['how-to-play', 'glossary', 'graveyard', 'credits'], PANEL_ROUTES: { [slug]: screen },
      screens: { [screen]: { classList: classes(...(open ? ['active'] : [])) } }, routeOpeners: { [slug]: () => opened.push(slug) },
    };
    return [lift(APP, 'openBootRoute', env).openBootRoute(), opened.length, env.skipNextFlip];
  };
  assert.deepEqual(land('how-to-play', 'howto', true), [true, 0, false], 'and the next page turn still turns');
  assert.deepEqual(land('how-to-play', 'howto', false), [true, 1, true], 'a deep link still opens it');
  assert.deepEqual(land('songbook', 'songbook', true), [true, 1, true], 'a page drawn without the songs is drawn again');
});

/* ---------- The word forms note ---------- */

test('the word forms note names the form the card highlights', () => {
  const env = { effectiveStrict: () => false, wordRegex, variantBody, escapeRegExp };
  const { matchedVariant } = lift(APP, 'matchedVariant', env);
  const marked = (line, word) => highlightWord(line, word, false).match(/<mark>(.*?)<\/mark>/)[1].replace(/&#39;/g, "'");
  for (const [line, word] of [["She's goin' off about it", 'going'], ['Nothin\' to say', 'nothing'], ['I was praying', 'pray']]) {
    assert.equal(matchedVariant(line, word), marked(line, word), line);
  }
  assert.equal(matchedVariant('I was praying, I pray', 'pray'), '', 'a line with the word itself credits no form');
});

/* ---------- The address bar ---------- */

test('a panel opened from a page with no address of its own takes the bar, and gives it back', () => {
  const start = source.indexOf('const routeUnder = {};');
  const ctx = vm.createContext({
    bar: null, routing: false, routeOwned: true, archivedDailyDate: null, ROUTE_SLUGS: { stats: 'stats', challenges: 'challenges', achievements: 'charms' },
    currentRouteSlug: () => ctx.bar, pushRoute: (slug) => { if (!ctx.routing) ctx.bar = slug; },
    history: { back() { ctx.bar = null; } }, flipInToScreen() {}, renderStartPickers() {}, ...cover(),
    notebookStillShut: () => false, keepStep() {},
  });
  const fn = (name) => source.slice(source.indexOf(`function ${name}(`), source.indexOf('\n}\n', source.indexOf(`function ${name}(`)) + 3);
  vm.runInContext((start < 0 ? '' : 'const routeUnder = {};\n') + fn('routeTo') + fn('backToScreen') + fn('nameEntry'), ctx);
  const bars = [];
  const go = (code) => { vm.runInContext(code, ctx); bars.push(ctx.bar); };
  go("routeTo('stats', 'start')");             // Stats, where a punched day reopens that Daily over the results page
  go("routeTo('challenges', 'results')");
  go("backToScreen('results')");
  go("routeTo('charms', 'results')");
  go("backToScreen('results')");
  go("backToScreen('stats')");
  go("backToScreen('start')");
  assert.deepEqual(bars, ['stats', 'challenges', 'stats', 'charms', 'stats', 'stats', null]);
  go("routeTo('charms', 'results')");
  go("backToScreen('results')");
  assert.deepEqual(bars.slice(-2), [null, null], 'a run cleared the bar, so its results give a panel none');
});

test("the counts over the score graph's bars keep clear of each other on a phone", () => {
  const { statsGraphSVG } = lift(APP, 'statsGraphSVG', { mulberry32: () => () => .5, pencilCurve: () => '', pencilStroke: () => '' });
  const figures = (counts, W) => [...statsGraphSVG(counts, null, W).matchAll(/class="stp-ct"(?: style="font-size:([\d.]+)px")? x="([\d.]+)"[^>]*>(\d+)</g)]
    .map(([, size, x, n]) => ({ x: +x, half: n.length * .45 * (+size || 13) / 2, size: +size || 13 }));
  const full = [2, 5, 11, 24, 60, 118, 163, 172, 168, 171, 165, 120, 101, 38];
  for (const W of [229, 269, 284, 560]) {
    const at = figures(full, W);
    assert.equal(at.length, 14);
    at.slice(1).forEach((f, i) => assert.ok(f.x - at[i].x >= f.half + at[i].half - 1, `${W}px, bar ${i + 1}`));
  }
  assert.equal(figures(full, 560)[7].size, 13, 'full size wherever there is room');
  assert.equal(figures([0, 0, 0, 0, 0, 0, 0, 1110, 0, 0, 0, 0, 0, 2], 229)[0].size, 13, 'and over a bar with no neighbour');
});

test("the bookplate's Mastery door waits for the songs too", () => {
  const knock = (state) => {
    const did = [], desk = cover(state);
    Object.assign(desk.screens, { game: { classList: classes() }, bonusplay: { classList: classes() }, mastery: { classList: classes() } });
    const env = { ...desk, settings: {}, bpTitleBtn: () => ({ classList: classes() }), backWithoutLoop: (_, from) => from,
      closeSettings: () => did.push('settings shut'), pushRoute: (slug) => did.push('/' + slug), openMastery: (from) => did.push('opened from ' + from) };
    lift(APP, ['bookplateTitleToMastery', 'notebookStillShut'], env).bookplateTitleToMastery();
    return did;
  };
  assert.deepEqual(knock({ shut: true }), ['settings shut', '/mastery']);
  assert.ok(knock({}).includes('opened from start'));
});
