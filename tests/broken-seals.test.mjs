// The seal a harder charm comes out of on a challenge's results: what it says, and the wax itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as config from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const { ACHIEVEMENTS, ACH_ICONS, CHALLENGE_BY_ID, CHALLENGE_SEALS, brokenSealSvg } = config;
const HARDER = ACHIEVEMENTS.filter((a) => a.reveal);
const { harderWay } = lift('../../js/app.js', ['harderWay'], { CHALLENGE_BY_ID });

test('a seal says how its charm is won, and never names the challenge the page is already about', () => {
  assert.ok(HARDER.length >= 21);
  for (const a of HARDER) {
    const said = harderWay(a), name = CHALLENGE_BY_ID[a.reveal].name;
    assert.match(said, /^[a-z]/, a.id);
    assert.doesNotMatch(said, /dark side/, a.id);
    if (a.id !== 'fill-name-three-page-from-one-album') assert.ok(!said.includes(name), `${a.id}: ${said}`);
    assert.ok(a.desc.endsWith(said.replace('win it again ', '')) || said === a.desc[0].toLowerCase() + a.desc.slice(1), `${a.id}: ${said}`);
  }
  assert.equal(harderWay(config.ACH_BY_ID['close-the-chain']), 'win it again with a chain that ends on the letter it began with');
});

test('no two broken seals share their wax, their break, or their drawing, and none ever changes', () => {
  const seals = HARDER.map(brokenSealSvg), part = (re) => new Set(seals.map((s) => s.match(re)[0].replace(/wax-[\w-]+/g, '')));
  assert.deepEqual(HARDER.map(brokenSealSvg), seals);
  assert.equal(part(/<path id="[^"]*-blob" d="[^"]*"/).size, HARDER.length);
  assert.equal(part(/<clipPath id="[^"]*-l">.*?<\/clipPath>/s).size, HARDER.length);
  assert.equal(new Set(HARDER.map((a) => a.icon)).size, HARDER.length);
  for (const [i, a] of HARDER.entries()) {
    assert.ok(ACH_ICONS[a.icon] && a.icon !== 'placeholder', a.id);
    assert.ok(!CHALLENGE_SEALS[a.id], a.id);   // a charm's id heads its seal's own ids, so it can't be a challenge's
    assert.doesNotMatch(seals[i], /NaN|undefined/, a.id);
  }
});
