// The metronome on a Ruthless page: it starts with the clock, lands with the words and stops dead.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { swingRecord, metronomeStill, camera, parts } from '../js/metronome.js';
import { TAB_INK, pageArt } from '../js/drawnote.js';
import { MODE_ORDER } from '../js/config.js';
import { shareRows, RUTHLESS_LENSES } from '../js/bonus.js';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

const APP = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const body = (name) => { const a = APP.indexOf(`function ${name}(`); assert.ok(a > 0, name); return APP.slice(a, APP.indexOf('\n}\n', a)); };
const angle = (phi) => -31 * Math.cos(phi);

test('the arm waits at rest, then crosses once a word and lands as the word does', () => {
  const s = swingRecord();
  assert.equal(s.read(500).phi, 0, 'nothing moves before the clock starts');
  s.go(600, 1000);
  assert.ok(Math.abs(angle(s.read(1100).phi)) < 0.01, 'halfway through the second it is upright');
  assert.ok(Math.abs(angle(s.read(1600).phi) - 31) < 1e-9);
  s.go(1600, 1000);
  assert.ok(Math.abs(angle(s.read(2600).phi) + 31) < 1e-9, 'and back again');
});

test('a word up to 60ms early or late never makes the arm jump, and it does not drift', () => {
  const s = swingRecord(), beats = [0, 1000, 1960, 3060, 4000, 4940, 6055, 7000];
  let next = 0, prev = -31, most = 0;
  for (let t = 0; t < 8000; t += 1000 / 60) {
    while (next < beats.length && t >= beats[next]) s.go(beats[next++], 1000);
    const a = angle(s.read(t).phi);
    most = Math.max(most, Math.abs(a - prev)); prev = a;
  }
  assert.ok(most < 2, `largest step was ${most.toFixed(2)} degrees`);
  assert.equal(Math.round(s.read(8000).phi / Math.PI), beats.length, 'one crossing a word');
});

test('Settings holds the arm where it is, and closing it finishes the same swing', () => {
  const s = swingRecord();
  s.go(0, 1000);
  s.hold(400); s.hold(450);
  const stopped = s.read(400).phi;
  assert.equal(s.read(9000).phi, stopped, 'dead still however long it is open');
  s.go(9000, 600);   // the six tenths of the beat that were left
  assert.ok(Math.abs(s.read(9600).phi - Math.PI) < 1e-9, 'lands on the far side, not one swing further');
});

test('the arm is driven by the clock and the drip, and stopped wherever the drip is', () => {
  assert.match(body('startRuthlessDrip'), /swingRuthlessArm\(delay\)/);
  assert.match(body('stopRuthlessDrip'), /ruthlessArm\?\.hold\(\)/);
  assert.match(body('swingRuthlessArm'), /motionReduced\(\)/);
  assert.doesNotMatch(body('revealRuthlessWord'), /ruthlessArm/, 'the first word is up before the clock, so a word must never start it');
});

test('two metronomes on one page never share an id', () => {
  const ids = (svg) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  const all = [...ids(metronomeStill()), ...ids(metronomeStill({ pencil: true })), ...ids(parts(camera()).case)];
  assert.ok(all.length > 0);
  assert.equal(new Set(all).size, all.length);
});

test("every difficulty the dice can deal has its tab's own colour on the note", () => {
  for (const id of MODE_ORDER) { assert.ok(TAB_INK[id], id); assert.ok(pageArt(id).includes(TAB_INK[id])); }
});

test('a sung line too long for its row is shared evenly, never one word short', () => {
  assert.deepEqual(shareRows([50, 50, 50], 5, 200), [], 'a line that fits is left alone');
  assert.deepEqual(shareRows([50, 50, 50], 5, 160), [], 'to the pixel');
  // ten words with room for nine: the old page dropped the tenth on its own
  assert.deepEqual(shareRows(Array(10).fill(40), 5, 400, 20), [5]);
  assert.deepEqual(shareRows([300, 300], 5, 200), [1], 'a word wider than the row still gets one');
  for (let room = 120; room < 600; room += 7) {
    const wide = [30, 62, 18, 90, 41, 77, 12, 55, 100, 24, 38], breaks = shareRows(wide, 6, room, 20);
    [0, ...breaks].forEach((from, r) => {
      const row = wide.slice(from, breaks[r] ?? wide.length);
      assert.ok(row.reduce((a, w) => a + w + 6, -6) + (r ? 20 : 0) <= room, `row ${r} fits at ${room}`);
    });
  }
});

test("the song's rule, its wet words, and the metronome's ink are the section's own pen", () => {
  for (const { id } of RUTHLESS_LENSES)
    assert.ok(css.includes(`:is(.rl-sec, .rl-stage)[data-lens="${id}"]`), id);
  assert.match(css, /\.mm-ink \{ fill: var\(--rl-ink\)/);
  assert.match(css, /@keyframes rlDry \{ 0%, 40% \{ color: var\(--rl-ink\)/);
  // tilted as one block, its lines stepped to the right all the way down
  assert.doesNotMatch(readFileSync(new URL('../ink.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), /bg-stream/);
});
