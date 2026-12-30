import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import { SITE_URL } from '../js/share.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const app = read('js/app.js');
const search = read('search/search.js');
const between = (source, start, end) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to >= 0, `could not find ${start}`);
  return source.slice(from, to);
};

test('repeated sections are numbered in order, so the searcher never labels a hit "Chorus 2 3"', () => {
  const context = vm.createContext({});
  vm.runInContext(between(search, 'function sectionName(', 'function makeHit('), context);
  const grouped = JSON.parse(read('data/songs.json'));
  for (const { album, songs } of grouped) for (const song of songs) {
    const shown = context.sectionDisplays(song);
    assert.equal(new Set(shown).size, shown.length, `${album}: ${song.title} repeats a section label`);
    for (const label of shown) assert.doesNotMatch(label, /\d+ \d+$/, `${album}: ${song.title} shows "${label}"`);
  }
});

test("the dev panel's route link points at the origin under test, not the public site", () => {
  const line = app.match(/^\s*link: \(slug\) => .*,$/m);
  assert.ok(line, 'route.link not found');
  const context = vm.createContext({ SITE_URL, location: { origin: 'http://localhost:8985' } });
  const link = vm.runInContext(`(${line[0].trim().replace(/^link: /, '').replace(/,$/, '')})`, context);
  assert.equal(link('records'), 'http://localhost:8985/records');
});

test('the /lyric and /lyrics stubs land on the canonical searcher URL in one hop', () => {
  const canonical = read('search/index.html').match(/<link rel="canonical" href="([^"]+)"/)[1];
  assert.equal(new URL(canonical).pathname, '/search/');
  for (const stub of ['lyric/index.html', 'lyrics/index.html']) {
    const html = read(stub);
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)[1], canonical, stub);
    assert.match(html, /location\.replace\('\/search\/' \+/, stub);
    assert.match(html, /<noscript><p><a href="\/search\/">/, stub);
  }
});

// The worker, run offline: every fetch rejects and every cache is empty but for the 404 page.
function offlineWorker() {
  const listeners = {};
  const origin = 'https://swiftassociation.com';
  const self = {
    registration: { scope: origin + '/' },
    location: new URL(origin + '/sw.js'),
    addEventListener: (type, fn) => { listeners[type] = fn; },
  };
  const notFound = new Response('torn out', { status: 200 });
  const emptyCache = { match: async () => undefined, put: async () => {}, keys: async () => [] };
  const context = vm.createContext({
    self, location: self.location, URL, Request, Response, console,
    fetch: () => Promise.reject(new TypeError('offline')),
    caches: {
      open: async () => emptyCache,
      match: async (key) => (key === '404.html' ? notFound : undefined),
      keys: async () => [],
    },
  });
  vm.runInContext(read('sw.js'), context);
  return async (path) => {
    let answer = null;
    listeners.fetch({
      request: { method: 'GET', url: origin + path, mode: 'navigate' },
      respondWith: (p) => { answer = p; },
      waitUntil: () => {},
    });
    return answer && await answer;
  };
}

test('offline, /lyric and /lyrics still reach the searcher instead of the 404 page', async () => {
  const navigate = offlineWorker();
  for (const path of ['/lyric', '/lyric/', '/lyrics/?x=1']) {
    const res = await navigate(path);
    assert.ok(res, path);
    assert.equal(res.status, 301, path);
    const to = new URL(res.headers.get('location'));
    assert.equal(to.pathname, '/search/', path);
    assert.equal(to.search, new URL('https://x' + path).search, path);
  }
});

test("the nemesis clipping's look-it-up link fixes the match mode instead of inheriting the last one", () => {
  const context = vm.createContext({
    escapeHtml: util.escapeHtml, printedWord: String, CTA_ARROW: '', URLSearchParams, settings: {},
    statsOrdinal: () => 'third', statsTape: () => '', clipTear: () => 'none', clipDeck: () => 'Third miss.', pictureButtons: () => '',
  });
  vm.runInContext(between(app, 'function statsClippingHTML(', '\n}\n') + '\n}', context);
  const html = context.statsClippingHTML("don't", 3);
  const href = html.match(/class="stp-pen-note" href="search\/#([^"]+)"/)[1];
  const params = new URLSearchParams(href);
  assert.equal(params.get('term'), "don't");
  assert.equal(params.get('mode'), 'stem');
});

function bootRouteHarness() {
  // A tab's history: entries with their URL and state, and the index of the one on show.
  const tab = { entries: [{ url: '/records', state: null }], at: 0 };
  const current = () => tab.entries[tab.at];
  const location = {
    get pathname() { return new URL('https://x' + current().url).pathname; },
    get search() { return new URL('https://x' + current().url).search; },
    get hash() { return new URL('https://x' + current().url).hash; },
  };
  const history = {
    get state() { return current().state; },
    replaceState: (state, _title, url) => { tab.entries[tab.at] = { url, state }; },
    pushState: (state, _title, url) => { tab.entries.splice(tab.at + 1); tab.entries.push({ url, state }); tab.at++; },
  };
  let opened = 0;
  const context = vm.createContext({
    location, history, PANEL_ROUTES: { records: 'records' },
    routeOpeners: { records: () => { opened++; } }, SONGLESS_ROUTES: [],
  });
  vm.runInContext('let routeOwned = false, routing = false, skipNextFlip = false;\n' +
    between(app, 'function currentRouteSlug()', '// Put a panel') +
    between(app, 'function openBootRoute()', '/* First paint after loadData()'), context);
  return { tab, context, opened: () => opened };
}

test('reloading a panel URL does not stack another front page under it each time', () => {
  const { tab, context, opened } = bootRouteHarness();
  assert.equal(context.openBootRoute(), true);
  assert.deepEqual(tab.entries.map((e) => e.url), ['/', '/records']);
  // A reload keeps the entries and the state of the one on show; only the page restarts.
  for (let reload = 0; reload < 3; reload++) assert.equal(context.openBootRoute(), true);
  assert.deepEqual(tab.entries.map((e) => e.url), ['/', '/records']);
  assert.equal(vm.runInContext('routeOwned', context), true);
  assert.equal(opened(), 4);
});

test('the no-results tip names the typo mode the way its button does', () => {
  const page = read('search/index.html');
  const fuzzyButton = page.match(/data-mode="fuzzy"[^>]*>\s*<span class="sx-seg-name">([^<]+)<\/span>/)[1];
  const counter = { innerHTML: '' };
  const blank = { innerHTML: '', textContent: '', dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, querySelectorAll: () => [] };
  const context = vm.createContext({ ...util, ...match,
    $: (id) => (id === 'counter' ? counter : blank), clearIsolate() {}, renderRail() {}, setEraTint() {}, checkNeverSang() {},
    state: { grouped: true, section: 'any', pos: 'any', mode: 'stem' },
  });
  vm.runInContext('let pinnedAlbum = null, LAST_COUNTS = null;\n' + between(search, 'function render(terms, groups)', 'if (!songs) {') +
    between(search, 'if (!songs) {', '// "Play this word"') + '}', context);
  context.render(['zzzq'], []);
  assert.match(counter.innerHTML, /No lyrics match/);
  assert.ok(counter.innerHTML.includes(fuzzyButton), counter.innerHTML);
  assert.doesNotMatch(counter.innerHTML, /fuzzy/);
});

test("the searcher's lyric tag turns to the new day as soon as the game's time zone changes", async () => {
  let stored = JSON.stringify({ timezone: 'auto' });
  const host = { innerHTML: '', style: {} };
  const listeners = {};
  const context = vm.createContext({
    SETTINGS_KEY: 'settings', console,
    localStorage: { getItem: () => stored },
    document: { querySelector: () => host, addEventListener() {}, hidden: false },
    window: { addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); } },
    setInterval() {},
    fetch: async () => ({ ok: true, json: async () => [{ title: 'a line' }] }),
    // Kiritimati is already on tomorrow.
    dayKeyIn: (zone) => (zone === 'Pacific/Kiritimati' ? '2026-12-17' : '2026-12-16'),
    dealDay: (_days, key) => ({ pick: key }),
    tagSVG: (pick) => ({ svg: pick, W: 252 }),
  });
  vm.runInContext('let notebookSettings = readNotebookSettings();\n' +
    between(search, 'function readNotebookSettings()', 'function albumColor(') +
    between(search, 'let lyricDays = null', '// Only a window wide enough'), context);
  await context.loadLyricDay();
  assert.equal(host.innerHTML, '2026-12-16');
  stored = JSON.stringify({ timezone: 'Pacific/Kiritimati' });
  for (const fn of listeners.storage || []) fn({ key: 'settings' });
  assert.equal(host.innerHTML, '2026-12-17');
});

test("the dev panel's route opener reaches its panel from another routed panel", () => {
  const tab = { entries: [{ url: '/', state: null }], at: 0 };
  const later = [], tasks = [];
  let shown = 'start', popstate = null;
  const screen = (name) => ({ classList: { contains: (c) => c === 'active' && shown === name } });
  const location = { get pathname() { return tab.entries[tab.at].url; }, search: '', hash: '' };
  const history = {
    replaceState: (state, _t, url) => { tab.entries[tab.at] = { url, state }; },
    pushState: (state, _t, url) => { tab.entries.splice(tab.at + 1); tab.entries.push({ url, state }); tab.at++; },
    // The traversal is asynchronous: its popstate arrives after the page's own queued tasks.
    back: () => later.push(() => { tab.at--; popstate(); }),
  };
  const context = vm.createContext({
    location, history, PANEL_ROUTES: { records: 'records', charms: 'achievements' },
    screens: { start: screen('start'), records: screen('records'), achievements: screen('achievements'),
      game: screen('game'), bonusplay: screen('bonusplay') },
    window: { addEventListener: (type, fn) => { if (type === 'popstate') popstate = fn; } },
    setTimeout: (fn) => tasks.push(fn),
    $: () => ({ style: {} }), renderStartPickers() {}, flipInToScreen: (name) => { shown = name; },
    notebookStillShut: () => false, stepOffBook() {},
  });
  const open = app.match(/\n(\s*)open: \(slug\) => \{[^]*?\n\1\},/)[0].trim().replace(/^open: /, '').replace(/,$/, '');
  vm.runInContext('let routing = false, routeOwned = false, archivedDailyDate = null;\n' +
    between(app, 'function backToScreen(prev, onDone)', '/* ---------- Address-bar routes') +
    between(app, 'const ROUTE_SLUGS =', '// Browser back/forward.') +
    between(app, 'window.addEventListener("popstate",', '// Boot: open the panel') +
    'const routeOpeners = {' +
    ' records: () => { flipInToScreen("records"); routeTo("records", "start"); },' +
    ' charms: () => { flipInToScreen("achievements"); routeTo("charms", "start"); } };\n' +
    `const routeOpen = ${open};`, context);
  const settle = () => { while (tasks.length || later.length) (tasks.shift() || later.shift())(); };
  vm.runInContext('routeOpen("records")', context);
  settle();
  assert.equal(shown, 'records');
  vm.runInContext('routeOpen("charms")', context);
  settle();
  assert.equal(shown, 'achievements');
  assert.equal(tab.entries[tab.at].url, '/charms');
  assert.deepEqual(tab.entries.map((e) => e.url), ['/', '/charms']);
});

test('every route opener puts its own slug in the bar when it opens from the front page', () => {
  const tab = { entries: [{ url: '/', state: null }], at: 0 };
  const location = { get pathname() { return tab.entries[tab.at].url; }, search: '', hash: '' };
  const history = {
    replaceState: (state, _t, url) => { tab.entries[tab.at] = { url, state }; },
    pushState: (state, _t, url) => { tab.entries.splice(tab.at + 1); tab.entries.push({ url, state }); tab.at++; },
  };
  const PANEL_ROUTES = Object.fromEntries([...read('js/config.js')
    .match(/export const PANEL_ROUTES = \{([^}]*)\}/)[1].matchAll(/"?([a-z-]+)"?: "([a-z]+)"/g)].map((m) => [m[1], m[2]]));
  const context = vm.createContext({ location, history, PANEL_ROUTES, statsBleedSeq: 0,
    renderStats() {}, flipAwayToScreen() {}, stepOffBook() {} });
  vm.runInContext('let routing = false, routeOwned = false, statsBackTarget, statsCalendarMonth;\n' +
    between(app, 'const ROUTE_SLUGS =', '// Browser back/forward.'), context);
  // Each openX("start") stands in for the real one by naming the slug its body routes to.
  const block = between(app, 'const routeOpeners = {', '// True while a popstate');
  for (const [, fn] of block.matchAll(/(open[A-Za-z]+)\(/g)) {
    // a page behind a pass or a snapshot, which only a step already in the history opens
    if (fn.endsWith('Route')) { context[fn] = () => false; continue; }
    const slug = between(app, `function ${fn}(`, '\n}\n').match(/routeTo\("([a-z-]+)", from\)/)[1];
    context[fn] = () => context.routeTo(slug, 'start');
  }
  vm.runInContext(block.replace('const routeOpeners', 'var routeOpeners'), context);
  for (const slug of Object.keys(PANEL_ROUTES)) {
    tab.entries = [{ url: '/', state: null }]; tab.at = 0;
    context.routeOpeners[slug]();
    assert.equal(tab.entries[tab.at].url, '/' + slug, slug);
  }
});
