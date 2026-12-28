// What an ending is to somebody who hears it, or sees it through a contrast theme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), app = read('../js/app.js'), css = read('../styles.css');

// The number's own heading, over a page that has nothing else to head.
function heading({ song = false } = {}) {
  const attrs = { 'aria-label': 'left by the last run' };
  const tally = { textContent: '9 / 13', setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; } };
  const at = { finalScore: { classList: { contains: (c) => song && c === 'is-song' } }, 'screen-results': { querySelector: () => tally, querySelectorAll: () => [] } };
  lift('../../js/app.js', ['headResults'], { $: (id) => at[id], tallySaid: () => '9 out of 13' }).headResults();
  return attrs;
}

test('the number is a heading, and says what it counts', () => {
  assert.deepEqual(heading(), { role: 'heading', 'aria-level': 2, 'aria-label': '9 out of 13' });
});

test('One Of A Kind is headed by the song alone, since the line over it already says who was looking', () => {
  assert.deepEqual(heading({ song: true }), { role: 'heading', 'aria-level': 2 });
  assert.match(app, /classList\.add\("is-song"\)[^]{0,900}tallyLabel\(\)\.textContent = won \? "you found" : "you were looking for"/);
});

test('every back cover is headed by its game, and what the run turned up is a heading under it', () => {
  assert.equal(app.match(/<h2 class="bg-back-name">/g).length, 2, 'the shelf and the Ruthless card');
  assert.match(app, /<h2 class="tbt-sheet-head">/);
  assert.match(app, /<div class="tbt-end-time" role="heading" aria-level="2">/, 'the time stands over the charms, which are a level down');
  for (const lab of ['bg-charms-lab', 'found-recap-lab']) assert.match(app, new RegExp(`<p class="sr-lab ${lab}" role="heading" aria-level="3">`));
});

test('the dark side’s name and its note are two sentences in the name of the button', () => {
  assert.match(app, /"play the dark side"}<\/span><span class="sr-only">\. <\/span>` \+\s*`<span class="dark-invite-note">/);
});

test('a contrast theme keeps the stamps, the words on the keys, and the ticket', () => {
  const block = css.match(/@media \(forced-colors: active\) \{\s*:is\(([^)]*)\) \{ mix-blend-mode: normal !important; \}([^]*?)\n  \}/);
  for (const stamp of ['.run-stamp', '.bg-stamp', '.chall-verdict-stamp', '.kg-stamp']) assert.ok(block[1].split(', ').includes(stamp), stamp);
  assert.match(block[2], /\.keep-going \{ --stamp-ink: ButtonText !important; \}/);
  assert.match(block[2], /\.token-tk-words \{ forced-color-adjust: none; \}/);
});

// The dot after a name, and where a list of them wraps.
function dots(names) {
  const items = names.map(([top, width = 80]) => {
    const li = { offsetTop: top, offsetWidth: width, offsetHeight: 20, end: true };
    li.classList = { toggle: (c, on) => { if (c === 'is-line-end') li.end = on; } };
    return li;
  });
  lift('../../js/app.js', ['nameLines'], {}).nameLines({ children: items });
  return items.map((li) => li.end);
}

test('a name that ends its line drops the dot after it, and the rest keep theirs', () => {
  assert.deepEqual(dots([[0], [0], [24], [24], [48]]), [false, true, false, true, false]);
  assert.deepEqual(dots([[0], [2], [1]]), [false, false, false], 'one line, names a hair apart');
  // a folded name is not on a line, so the one before it is not measured against it
  assert.deepEqual(dots([[0], [0, 0], [24]]).filter((_, i) => i !== 1), [true, false]);
  assert.match(css, /> \.is-line-end::after \{ visibility: hidden; \}/, 'hidden rather than gone, so nothing moves');
});
