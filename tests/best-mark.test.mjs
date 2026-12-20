// The best mark on an Infinite run's count line: the board's best typed from page one, ruled
// through on the first page past it, and the page the run is on typed beside it from there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

function page(overrides = {}) {
  const classes = new Set();
  const el = {
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    classList: {
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)),
      remove: (c) => classes.delete(c),
      has: (c) => classes.has(c),
    },
  };
  const reads = [];
  const env = {
    $: (id) => (id === 'bestWrap' ? el : null),
    gameType: 'infinite', runBestPage: null,
    boardMode: () => 'inf-3lives-medium',
    loadRecords: (token) => { reads.push(token); return [{ score: 24 }, { score: 9 }]; },
    ...overrides,
  };
  const { renderBestMark } = lift(APP, 'renderBestMark', env);
  return { el, env, reads, renderBestMark };
}

test('the best is typed on the count line before it is passed, and read from the board once', () => {
  const { el, env, reads, renderBestMark } = page();
  renderBestMark(1);
  assert.equal(el.hidden, false);
  assert.match(el.innerHTML, /best <b>24<\/b>$/);
  renderBestMark(2);
  renderBestMark(24);                    // the best's own page is level, not past
  assert.match(el.innerHTML, /best <b>24<\/b>$/);
  assert.deepEqual(reads, ['inf-3lives-medium']);
  assert.equal(env.runBestPage, 24);
});

test('the first page past the best rules it through and types the page beside it', () => {
  const { el, renderBestMark } = page();
  renderBestMark(24);
  renderBestMark(25);
  assert.match(el.innerHTML, /<s class="best-old">24<\/s><b class="best-new">25<\/b>$/);
  assert.equal(el.classList.has('is-arriving'), true);
  renderBestMark(26);                    // every page after: the number turns over, the rule does not redraw
  assert.match(el.innerHTML, /<s class="best-old">24<\/s><b class="best-new">26<\/b>$/);
  assert.equal(el.classList.has('is-arriving'), false);
});

test('a verdict on the passing page does not rebuild the line and restart the rule', () => {
  const { el, renderBestMark } = page();
  renderBestMark(24);
  renderBestMark(25);
  el.innerHTML = 'untouched';
  renderBestMark(25);                    // renderBracelet runs again when the page is answered
  assert.equal(el.innerHTML, 'untouched');
  assert.equal(el.classList.has('is-arriving'), true);
});

test('a run resumed past its best finds the rule already drawn', () => {
  const { el, renderBestMark } = page();
  renderBestMark(25);
  assert.match(el.innerHTML, /best-old/);
  assert.equal(el.classList.has('is-arriving'), false);
});

test('a board with no best, and every mode but Infinite, shows nothing', () => {
  const first = page({ loadRecords: () => [] });
  first.renderBestMark(5);
  assert.equal(first.el.hidden, true);
  assert.equal(first.env.runBestPage, 0);

  let read = false;
  const classic = page({ gameType: 'classic', loadRecords: () => { read = true; return [{ score: 13 }]; } });
  classic.el.hidden = false; classic.el.dataset.key = '24:to'; classic.el.textContent = 'left over';
  classic.renderBestMark(3);
  assert.equal(classic.el.hidden, true);
  assert.equal(classic.el.textContent, '');
  assert.equal('key' in classic.el.dataset, false);
  assert.equal(read, false);
});

test('the rule is placed from the figures, and a phone gives the best its own line', () => {
  assert.match(styles, /\.best-old::after \{[^}]*top: calc\(0\.792em - 0\.295em - 0\.5px\)/);
  assert.match(styles, /\.best-wrap\[hidden\] \{ display: none; \}/);
  assert.match(styles, /@media \(max-width: 560px\) \{\s*\.best-wrap \{ display: block;/);
});
