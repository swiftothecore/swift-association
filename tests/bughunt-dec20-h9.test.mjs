// The searcher, the album chips, the end-of-run keys and the dev panel: what a slow connection, a
// phone's keyboard, a locked album or a pale colour met there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift, liftSource } from './helpers/lift.mjs';
import { paperTextInk } from '../js/util.js';
import { ALBUM_COLORS, CB_ALBUM_COLORS } from '../js/config.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const SEARCH = '../../search/search.js';

const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
  .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (a, b, share) => '#' + [1, 3, 5].map((i) =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share))
    .toString(16).padStart(2, '0')).join('');

/* ---------- The searcher's field ---------- */

// The searcher's init() over a page of stand-in elements, each remembering its listeners.
function searcher({ typed = '', state = {}, pinned = null, touch = false } = {}) {
  const els = {};
  const el = (id) => (els[id] ||= {
    id, value: '', on: {}, focused: 0, scrolled: 0, innerHTML: '', classList: { toggle() {} }, dataset: {},
    addEventListener(type, fn) { (this.on[type] ||= []).push(fn); },
    focus() { this.focused++; }, blur() { this.focused--; }, querySelectorAll: () => [],
  });
  el('q').value = typed;
  const timers = [];
  const env = {
    $: el, SECTION_TYPES: [], SETTINGS_KEY: 's', trimming: false, pinnedAlbum: pinned, log: [],
    state: { q: '', terms: [], mode: 'stem', grouped: true, section: 'any', pos: 'any', ...state },
    onTouch: () => touch, readKept: () => null,
    window: { addEventListener() {} },
    document: { addEventListener() {}, querySelectorAll: () => [],
      getElementById: (id) => ({ scrollIntoView: () => env.log.push(env.pinnedAlbum ? 'scroll to a hidden block' : 'scroll ' + id) }) },
    runSearch: () => env.log.push('search ' + [...env.state.terms, env.state.q].filter(Boolean).join('+')),
    clearIsolate: () => env.log.push('unlock'),
    setTimeout: (fn) => timers.push(fn), clearTimeout() {},
  };
  lift(SEARCH, ['init', 'commitTerm'], env);
  env.init();
  return { env, el, fire: (id, type, e = {}) => el(id).on[type].forEach((fn) => fn({ preventDefault() {}, ...e })) };
}

test('a word typed while the lyrics are still loading is searched, not wiped', () => {
  const { env, el } = searcher({ typed: 'love' });
  assert.equal(el('q').value, 'love');
  assert.equal(env.log.at(-1), 'search love');
});

test('a shared link still runs its own search over anything typed first', () => {
  assert.equal(searcher({ typed: 'lo', state: { q: 'rain' } }).env.log.at(-1), 'search rain');
  const chips = searcher({ typed: 'lo', state: { terms: ['rain', 'midnight'] } });
  assert.equal(chips.env.log.at(-1), 'search rain+midnight');
});

test("a phone keyboard's comma commits the word, as a typed comma does", () => {
  const { env, el, fire } = searcher();
  el('q').value = 'love,';
  fire('q', 'input', { isComposing: false });
  assert.deepEqual(env.state.terms, ['love']);
  assert.equal(el('q').value, '');
  // A comma inside a pasted line is part of the line, and a word still being composed is not finished.
  for (const [value, isComposing] of [['romeo, take me', false], ['love,', true]]) {
    const s = searcher();
    s.el('q').value = value;
    s.fire('q', 'input', { isComposing });
    assert.deepEqual(s.env.state.terms, [], value);
  }
});

test("an album's flag reaches its block while another album is locked", () => {
  const { env, fire } = searcher({ pinned: 'Red' });
  env.log.length = 0;
  fire('rail', 'click', { target: { closest: () => ({ dataset: { al: '3' } }) } });
  assert.deepEqual(env.log, ['unlock', 'scroll sx-al-3']);
});

test('clearing the recent searches leaves focus in the search field', () => {
  const { el, fire } = searcher();
  const before = el('q').focused;
  fire('results', 'click', { target: { closest: (sel) => (sel === '#recentClear' ? {} : null) } });
  assert.equal(el('q').focused, before + 1);
  const phone = searcher({ touch: true }), was = phone.el('q').focused;
  phone.fire('results', 'click', { target: { closest: (sel) => (sel === '#recentClear' ? {} : null) } });
  assert.equal(phone.el('q').focused, was, 'and brings no keyboard up on a phone');
});

/* ---------- Album colours that have to carry words ---------- */

test("the searcher's song titles read on every album's tint, in both palettes and both themes", () => {
  const { songTitleInk } = lift(SEARCH, 'songTitleInk', { paperTextInk });
  for (const palette of [ALBUM_COLORS, CB_ALBUM_COLORS]) {
    for (const [album, color] of Object.entries(palette)) {
      for (const [paper, ink] of [['#f5efe1', '#2b2722'], ['#2a241b', '#ece5d6']]) {
        const title = songTitleInk(color, paper, ink);
        assert.ok(ratio(title, mix(color, paper, 0.08)) >= 4.5, `${album} ${color} on ${paper}: ${title}`);
      }
    }
  }
  // An album that already read keeps the 80/20 mix it was designed with.
  assert.equal(songTitleInk('#a32a2a', '#f5efe1', '#2b2722'), mix('#a32a2a', '#2b2722', 0.8));
});

test("a hint's album chip never prints cream on a stock too pale to hold it", () => {
  for (const palette of [ALBUM_COLORS, CB_ALBUM_COLORS]) {
    const { albumChipStyle } = lift('../../js/app.js', 'albumChipStyle', {
      paperTextInk, albumColor: (a) => palette[a] || null, document: {}, getComputedStyle: () => ({ getPropertyValue: () => '#7a55b0' }),
    });
    for (const [album, color] of Object.entries(palette)) {
      const ink = /--chip-ink:(#[0-9a-f]{6})/.exec(albumChipStyle(album))[1];
      assert.ok(ratio(ink, color) >= 4.5, `${album}: ${ink} on ${color}`);
    }
    // A guest's record is on nobody's palette and wears the run's bead (its night lettering is tested in dec21-e).
    assert.match(albumChipStyle('a guest record'), /^--chip:#7a55b0;/);
  }
  assert.match(read('../styles.css'), /\.hint-chip \{[^}]*color: var\(--chip-ink, #fffdf6\)/);
  // Both chips go through it: the hint ladder's and Home Turf's album buttons.
  const app = read('../js/app.js');
  assert.equal(app.match(/class="(?:hint-chip[^"]*|cpa-album)"[^>]*style="\$\{albumChipStyle\(/g).length, 2);
  assert.match(read('../styles.css'), /\.cpa-album \{[^}]*color: var\(--chip-ink, #fffdf6\)/);
});

/* ---------- Words cut short, and one lost on a dark plate (measured in the browser) ---------- */

test('the end keys, the void ledger and the bookplate title keep the rules that stop them being cut or lost', () => {
  const css = read('../styles.css');
  assert.match(css, /\.end-row \{ display: flex; flex-wrap: wrap;/);
  const count = /\n  \.led-count \{([^}]*)\}/.exec(css)[1];
  assert.doesNotMatch(count, /nowrap|ellipsis/);
  assert.match(css, /data-theme="dark"\] :is\(\.bp-title-nm[^{]*\{ color: #d79ab9; \}/);
});

/* ---------- The dev panel's answers ---------- */

test("an answer in the dev panel's strip outlives the status tick, then gives the strip back", () => {
  const dev = read('../js/dev.js');
  const from = dev.indexOf('  let statusLine ='), at = from < 0 ? dev.indexOf('  function tick() {') : from;
  const source = dev.slice(at, dev.indexOf('  tick();\n', at));
  const readout = { textContent: '—', classList: { toggle() {} } };
  let now = 1000;
  const api = { getState: () => ({ screen: 'start', round: 0, total: 13, score: 0, mode: 'easy', gameType: 'classic', era: 'red' }) };
  // eslint-disable-next-line no-new-func
  const tick = new Function('readout', 'api', 'renderRevealBox', 'showFrozen', 'Date', `${source}\nreturn tick;`)(readout, api, () => {}, () => {}, { now: () => now });
  tick();
  const status = readout.textContent;
  readout.textContent = 'glossary: 20/24 shown';
  for (let i = 0; i < 5; i++) { now += 600; tick(); }
  assert.equal(readout.textContent, 'glossary: 20/24 shown');
  now += 8000; tick();
  assert.equal(readout.textContent, status);
});

test("a freeze left on one page neither outlives the next page's clock nor leaves the button saying so", () => {
  const env = { devFrozenRemaining: 9.5 };
  lift('../../js/app.js', 'startTimer', env);
  env.startTimer();
  assert.equal(env.devFrozenRemaining, null);
  const dev = read('../js/dev.js');
  const from = dev.indexOf('  const freezeBtn = btn('), end = dev.indexOf('  body.append(section("timer"', from);
  const start = dev.lastIndexOf('  // ---- Timer', from);
  let left = null;
  const timer = { frozen: () => left != null, freeze: () => { left = 5; return true; }, unfreeze: () => { left = null; } };
  const btn = (textContent, press) => ({ textContent, press, classList: { add() {}, remove() {}, toggle() {} } });
  // eslint-disable-next-line no-new-func
  const { freezeBtn, showFrozen } = new Function('api', 'btn', `${dev.slice(start, end)}
    return { freezeBtn, showFrozen: typeof showFrozen === 'function' ? showFrozen : () => {} };`)({ timer }, btn);
  freezeBtn.press();
  assert.equal(freezeBtn.textContent, 'unfreeze');
  left = null;          // the page turned and its own clock started
  showFrozen();         // the panel's tick
  assert.equal(freezeBtn.textContent, 'freeze');
});
