// The closed notebook cover: where its stickers go, whose name is on it, and how it shuts and opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { STICKERS } from '../js/stickers.js';
import { COVER_STICKER_LIMIT } from '../js/config.js';
import { fnv1a, mulberry32 } from '../js/util.js';

const APP = '../../js/app.js', COVER = '../../js/stickercover.js';

/* ---------- The deal ---------- */

const coverSource = readFileSync(new URL('../js/stickercover.js', import.meta.url), 'utf8');
const number = (name) => {
  const found = coverSource.match(new RegExp(`\\b${name} = ([\\d.]+)`));
  assert.ok(found, `missing ${name}`);
  return +found[1];
};
const NUMBERS = ['SIZE_MIN', 'SIZE_MAX', 'SIZE_OF_FIELD', 'SIZE_SPECK', 'EVEN_FROM', 'EVEN_TO', 'EVEN_GAP', 'GAP', 'EDGE',
  'TRIES', 'CLUSTER_ODDS', 'CLUSTER_NEAR', 'CLUSTER_FAR', 'ROT', 'MIRROR_GUARD'];
const rect = (x, y, w, h) => ({ x, y, w, h });

// The cover's parts as a browser measures them: [left, top, width, height].
function dealt(w, h, parts) {
  const cov = { offsetWidth: w, offsetHeight: h };
  cov.querySelector = (sel) => {
    const [offsetLeft, offsetTop, offsetWidth, offsetHeight] = parts[sel.replace('.nb-cover-', '')];
    return { offsetLeft, offsetTop, offsetWidth, offsetHeight, offsetParent: cov };
  };
  const env = { ...Object.fromEntries(NUMBERS.map((n) => [n, number(n)])), STICKERS, COVER_STICKER_LIMIT, fnv1a, mulberry32,
    rect, grow: (r, by) => rect(r.x - by, r.y - by, r.w + by * 2, r.h + by * 2) };
  const { readCover, dealEvenly } = lift(COVER, ['readCover', 'dealEvenly', 'deal', 'hits'], env);
  const geo = readCover(cov);
  return { geo, spots: dealEvenly(geo) };
}
const DESK = () => dealt(660, 750, { board: [0, 2, 656, 743], plate: [114, 288, 360, 174], spine: [0, 0, 32, 745],
  elastic: [561, -30, 13, 810], ribbon: [459, -6, 16, 76], 'corner--tr': [616, 2, 40, 40], 'corner--br': [616, 705, 40, 40] });
const PHONE = () => dealt(370, 570, { board: [0, 2, 366, 563], plate: [40, 206, 256, 158], spine: [0, 0, 32, 565],
  elastic: [309, -23, 13, 616], ribbon: [250, -6, 16, 76], 'corner--tr': [326, 2, 40, 40], 'corner--br': [326, 525, 40, 40] });
const fifteen = STICKERS.slice(0, COVER_STICKER_LIMIT).map((s) => s.id);

test('a desktop cover is dealt exactly as it always has been', () => {
  // Measured on the live game on 2026-12-25. A sticker never moves: if this fails, put the packer
  // back rather than these numbers.
  const was = { 'vault-door': [334.6, 574.2, 78.3], 'junior-jewels-tee': [144.9, 19.6, 75.2], 'rocking-horse': [297.8, 43.4, 87.3],
    'hat-22': [440, 485, 74.8], boombox: [346.6, 187.2, 79.9], 'band-aid': [55.2, 476.9, 89.1], 'jewel-bathtub': [181.7, 577.5, 86.1],
    'champagne-coupe': [387.2, 103, 76.6], solitaire: [73.2, 176.2, 78.3], 'chess-queen': [54.7, 643.5, 76.5],
    'lavender-sprig': [456.6, 159, 83.1], matchbook: [204.1, 112.4, 81], 'poet-bust': [437.1, 586.2, 85.5],
    ufo: [235.6, 484.1, 72.8], 'cat-in-a-tiara': [59.3, 77.8, 75.7] };
  const { spots } = DESK();
  for (const id of fifteen) assert.deepEqual([spots[id].x, spots[id].y, spots[id].size].map((n) => +n.toFixed(1)), was[id], id);
});

test('a phone gets fifteen stickers of a size to make out, clear of each other and of the label', () => {
  const { geo, spots } = PHONE();
  const at = fifteen.map((id) => ({ id, r: spots[id].size / 2, x: spots[id].x + spots[id].size / 2, y: spots[id].y + spots[id].size / 2 }));
  const sizes = at.map((a) => a.r * 2);
  assert.ok(Math.min(...sizes) >= 44, `smallest is ${Math.min(...sizes).toFixed(1)}px`);
  assert.ok(Math.max(...sizes) / Math.min(...sizes) < 1.4, 'and none of them towers over the rest');
  for (const a of at) {
    for (const b of at) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `${a.id} on ${b.id}`);
    for (const m of geo.mask) {
      const dx = a.x - Math.max(m.x, Math.min(a.x, m.x + m.w)), dy = a.y - Math.max(m.y, Math.min(a.y, m.y + m.h));
      assert.ok(Math.hypot(dx, dy) >= a.r - 0.01, `${a.id} under something on the cover`);
    }
  }
});

/* ---------- The label ---------- */

// The boot script's own function, which app.js calls too, painting one label.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function label() {
  const start = html.indexOf('boot.paintName = function'), end = html.indexOf('\n  };\n', start) + 5;
  assert.ok(start > 0, 'missing boot.paintName');
  const props = {}, writes = [];
  let text = "a songwriter's notebook";
  const kick = { get textContent() { return text; }, set textContent(v) { text = v; writes.push(v); },
    style: { setProperty: (k, v) => { props[k] = +v; } } };
  const boot = {};
  new Function('boot', 'document', html.slice(start, end))(boot, { querySelector: () => kick });
  return { sign: (name) => { boot.paintName(name); return text; }, props, writes };
}

test('the label carries the name the notebook is signed with', () => {
  assert.equal(label().sign('Betty'), "Betty's notebook");
  assert.equal(label().sign(' James '), "James' notebook");
  for (const none of ['', '   ', null, undefined]) assert.equal(label().sign(none), "a songwriter's notebook");
  const once = label();
  once.sign('Betty'); once.sign('Betty');
  assert.deepEqual(once.writes, ["Betty's notebook"]);
  once.sign('');
  assert.deepEqual([once.writes.at(-1), once.props['--kick-n']], ["a songwriter's notebook", 23]);
});

test('a name is only ever text, and what is not on a typewriter is counted wide', () => {
  const { sign, props } = label();
  assert.equal(sign('<b>Bo</b>'), "<b>Bo</b>'s notebook");
  assert.equal(props['--kick-n'], 20);
  for (const wide of ['泰勒', '✨✨', '⭐❤', '🐍🐍']) {
    sign(wide);
    assert.ok(Math.abs(props['--kick-n'] - 15.2) < 1e-9, wide);
  }
});

test('the page signs the label itself, before the modules and after the stickers', () => {
  // The stickers in the desk memory go back only on a cover whose markup hashes as it was served,
  // so a name painted first would leave the visit's first frame with none.
  assert.ok(html.indexOf('boot.paintName(settings.playerName)') > html.indexOf('boot.lay("desk")'));
  const calls = [];
  lift(APP, 'paintCoverName', { window: { __deskBoot: { paintName: (n) => calls.push(n) } }, settings: { playerName: 'Betty' } }).paintCoverName();
  assert.deepEqual(calls, ['Betty']);
});

test('nothing about the label can make it taller for a long name', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const rule = css.match(/\n {2}\.nb-cover-kicker \{([^}]*)\}/)[1];
  assert.match(rule, /white-space: nowrap/);
  assert.match(rule, /line-height: calc\(11px \+ var\(--text-size-adjust\)\)/, 'fixed, not a multiple of a size that shrinks to fit');
});

/* ---------- The book and its page ---------- */

test('the cover opens onto a page no shorter than itself', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /\n {2}\.loading \{[^}]*min-height: var\(--book-h\)/);
  assert.match(css, /"screen-start"\]\)\.card:not\(\.is-booting\) \{[^}]*min-height: var\(--book-h\)/);
  // The stickers are dealt inside the board's box, so it is the paint that reaches the edge, never the box.
  assert.match(css, /\.nb-cover-board \{[^}]*inset: 2px 4px 5px 0;/);
  assert.match(css, /\.nb-cover-board::before \{[^}]*inset: -2px -4px -5px 0;/);
});

/* ---------- Shutting it and opening it ---------- */

const classes = (...on) => {
  const set = new Set(on);
  return { contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c) };
};
// The front page with its book open, and a page turn that lands when `land` is called.
function desk() {
  const calls = [], attrs = {}, nodes = {
    loading: { classList: classes(), style: {}, setAttribute: (k, v) => { attrs[k] = v; }, addEventListener() {}, removeEventListener() {} },
    coverOpenTab: { hidden: true, focus: () => calls.push('focus') },
  };
  const env = { $: (id) => nodes[id] || null, screens: { start: { classList: classes('active') } }, coverAdmireBack: null,
    admiringCover: () => nodes.loading.classList.contains('is-admiring'),
    document: { addEventListener() {}, removeEventListener() {}, contains: () => true }, window: { scrollTo() {} }, motionReduced: () => true,
    sweepHolo: () => calls.push('sweep'), shutNotebook: (done) => { env.land = done; }, revealNotebook: (done) => { calls.push('opening'); done(); },
    hideCover: () => calls.push('gone'), refreshStartBoard() {} };
  Object.assign(env, lift(APP, ['openCoverAdmire', 'closeCoverAdmire', 'endCoverAdmire', 'dropCoverAdmire', 'notebookStillShut'], env));
  return { env, calls, attrs, tag: nodes.coverOpenTab };
}

test('the way back in is tied on once the cover has landed', () => {
  const { env, calls, attrs, tag } = desk();
  assert.equal(env.openCoverAdmire(null), true);
  assert.deepEqual([tag.hidden, calls], [true, []], 'nothing yet, the cover is still coming over');
  assert.equal(attrs['aria-label'], 'your notebook, shut');
  env.land();
  assert.deepEqual([tag.hidden, calls], [false, ['focus', 'sweep']]);
  env.closeCoverAdmire();
  assert.deepEqual([tag.hidden, attrs['aria-label'], env.admiringCover()], [true, 'opening the notebook', false]);
});

test('opened again before the cover has landed, it leaves no tag behind', () => {
  for (const leave of ['closeCoverAdmire', 'dropCoverAdmire']) {
    const { env, calls, tag } = desk();
    env.openCoverAdmire({ focus: () => calls.push('back') });
    env[leave]();
    env.land();
    assert.equal(tag.hidden, true, leave);
    assert.ok(!calls.includes('focus') && !calls.includes('sweep'), leave);
  }
});

test('the drawer offers the way back to a cover that is already shut', () => {
  const button = (admiring, stillShut) => lift(APP, 'stickerShelfHTML', { STICKERS: [], COVER_STICKER_LIMIT,
    screens: { start: { classList: classes('active') } }, admiringCover: () => admiring, notebookStillShut: () => stillShut,
  }).stickerShelfHTML().match(/data-close-notebook>([^<]+)</)[1];
  assert.equal(button(false, false), 'Look at the cover');
  assert.equal(button(true, false), 'Back to the cover');
  assert.equal(button(false, true), 'Back to the cover');
});

/* ---------- Stuck shut ---------- */

function stuck(err, { onLine = true } = {}) {
  const heard = [], tag = { dataset: {}, setAttribute() {}, querySelector: () => ({ addEventListener() {} }), isConnected: true };
  let reloads = 0;
  const env = { navigator: { onLine }, location: { reload: () => { reloads++; } }, escapeHtml: String, shut: true, page: 'active', modal: '',
    addEventListener: (type, fn) => heard.push([type, fn]), notebookStillShut: () => env.shut, removeEventListener() {},
    screens: { start: { classList: { contains: (c) => c === env.page } } },
    LOAD_ERROR_WHY: { offline: 'offline', missing: 'missing', broken: 'broken' }, document: { createElement: () => tag, fonts: null, body: { classList: { contains: (c) => c === env.modal } } },
    $: () => ({ classList: classes(), style: {}, dataset: {}, querySelector: () => null, setAttribute() {}, append() {}, addEventListener() {} }) };
  const cause = lift(APP, ['showLoadError', 'loadErrorCause'], env).showLoadError(err);
  return { cause, env, html: tag.innerHTML, online: () => { heard.filter(([t]) => t === 'online').forEach(([, fn]) => fn()); return reloads; } };
}

test("the browser's own words are on the tag only when the fault is ours", () => {
  assert.doesNotMatch(stuck(new TypeError('Failed to fetch')).html, /Failed to fetch/);
  assert.doesNotMatch(stuck(new Error('Could not fetch data files')).html, /data files/);
  assert.match(stuck(new Error('x is not a function')).html, /x is not a function/);
});

test('a book stuck offline tries again when the connection comes back, and only then', () => {
  const away = stuck(new TypeError('Failed to fetch'));
  assert.deepEqual([away.cause, away.online()], ['offline', 1]);
  const opened = stuck(new TypeError('Load failed'));
  opened.env.shut = false;
  assert.equal(opened.online(), 0, 'not under a book that has been opened since');
  assert.equal(stuck(new Error('x is not a function')).online(), 0);
  const reading = stuck(new TypeError('Failed to fetch'));
  reading.env.page = '';
  assert.equal(reading.online(), 0, 'nor from under How to play');
  Object.assign(reading.env, { page: 'active', modal: 'modal-open' });
  assert.equal(reading.online(), 0, 'nor from under Settings');
});
