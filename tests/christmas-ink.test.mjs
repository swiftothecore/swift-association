import test from 'node:test';
import assert from 'node:assert/strict';
import { faviconSVG, highlighterTint } from '../js/favicon.js';

test("Christmas Day's tab icon has a green swipe and a red star, and other inks keep one colour", () => {
  const red = '#a81f27', green = '#1f6b3a';
  const day = faviconSVG(red, false, green);
  assert.ok(day.includes(`fill="${highlighterTint(green)}"`));
  assert.ok(day.includes(`fill="${red}"`));
  assert.ok(!day.includes(highlighterTint(red)));
  assert.equal(faviconSVG(red, false, ''), faviconSVG(red, false));
  assert.ok(faviconSVG(red, false).includes(highlighterTint(red)));
});
