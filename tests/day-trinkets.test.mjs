import test from 'node:test';
import assert from 'node:assert/strict';
import { MAST_INKS } from '../js/config.js';
import { anniversaryArt, anniversaryFinishList } from '../js/anniversarycta.js';
import { dayTrinket } from '../js/dicetrinkets.js';

// These are drawn only on their own day, so one that throws would otherwise wait for that
// day to be noticed.
test('every record has a dice trinket, and it draws', () => {
  for (const { slug } of Object.values(MAST_INKS)) assert.match(dayTrinket(slug)?.svg || '', /^</, slug);
});

test('every release-day button finish draws', () => {
  for (const { finish } of anniversaryFinishList()) assert.match(JSON.stringify(anniversaryArt(finish)), /<(svg|i) /, finish);
});
