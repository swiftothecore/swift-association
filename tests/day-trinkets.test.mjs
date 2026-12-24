import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUEST_DAYS, MAST_INKS } from '../js/config.js';
import { anniversaryArt, anniversaryFinishList } from '../js/anniversarycta.js';
import { dayTrinket } from '../js/dicetrinkets.js';

// These are drawn only on their own day, so one that throws would otherwise wait for that
// day to be noticed.
test('every record has a dice trinket, and it draws', () => {
  for (const { slug } of Object.values(MAST_INKS)) assert.match(dayTrinket(slug)[0]?.svg || '', /^</, slug);
});

test('every guest day has a dice trinket and its own inks', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const { guest } of GUEST_DAYS) {
    const pieces = dayTrinket(guest);
    assert.ok(pieces.length, guest);
    for (const { svg } of pieces) { assert.match(svg, /^</, guest); assert.doesNotMatch(svg, /NaN|undefined/, guest); }
    assert.ok(css.includes(`data-day-ink="${guest}"`), guest);
  }
  assert.match(dayTrinket('christmas')[0].svg, /^</);
  assert.deepEqual(dayTrinket(''), []);
});

test('every release-day button finish draws', () => {
  for (const { finish } of anniversaryFinishList()) assert.match(JSON.stringify(anniversaryArt(finish)), /<(svg|i) /, finish);
});
