// The Ruthless Game's own page: the sheet you pick a section off, its records, and the metronome beside its name.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as C from '../js/config.js';
import { RUTHLESS_LENSES } from '../js/bonus.js';
import { fnv1a } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('js/app.js'), css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, ''), html = read('index.html');
const num = (name) => Number(app.match(new RegExp(`\\b${name} = ([\\d.]+)`))[1]);

const store = new Map();
globalThis.localStorage ??= { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { ruthlessRecord, recordRuthlessRun } = await import('../js/storage.js');
const board = (o) => localStorage.setItem(C.RUTHLESS_KEY, JSON.stringify(o));

// ---------- the title mark ----------
test('the title mark is drawn like every other page mark', () => {
  const symbol = html.slice(html.indexOf('<symbol id="mark-ruthless"'), html.indexOf('</symbol>', html.indexOf('<symbol id="mark-ruthless"')));
  assert.match(symbol, /viewBox="0 0 36 24"/);
  assert.doesNotMatch(symbol, /(stroke|fill)[-\w]*=/, 'an attribute here would beat the shared pen');
  assert.ok(html.includes('<span class="page-mark mark-ruthless" aria-hidden="true"><svg viewBox="0 0 36 24"><use href="#mark-ruthless"/></svg></span>'));
  const rules = [...css.matchAll(/\.page-mark\.mark-ruthless[^{]*\{[^}]*\}/g)].map((m) => m[0]);
  assert.equal(rules.length, 1, 'no size, swipe or filter of its own');
  assert.match(rules[0], /--mark-tint:/);
});

// ---------- the writing is the measurement ----------
const env = () => ({ RL_LINE_WORDS: num('RL_LINE_WORDS'), RL_LINE_FULL: num('RL_LINE_FULL'), fnv1a });
const lines = (lens) => [...lift(APP, ['rlRandom', 'rlWord', 'rlWriting', 'rlLines'], env()).rlLines(lens).matchAll(/--len:([\d.]+)%/g)].map((m) => +m[1]);

test('a longer section is never drawn shorter, and the last line stops where the words do', () => {
  const drawn = [...RUTHLESS_LENSES].sort((a, b) => a.median - b.median).map((l) => ({ l, at: lines(l) }));
  assert.equal(drawn[0].at.length, 1, 'Chorus is the one line the rest are counted in');
  for (let i = 1; i < drawn.length; i++) {
    const total = (d) => d.at.reduce((a, b) => a + b, 0);
    assert.ok(total(drawn[i]) > total(drawn[i - 1]), `${drawn[i].l.id} against ${drawn[i - 1].l.id}`);
  }
  assert.ok(drawn.every((d) => d.at.every((n) => n >= 12 && n <= 86)));
});

test('the sheet is the same sheet every time it is opened', () => {
  for (const l of RUTHLESS_LENSES) assert.deepEqual(lines(l), lines(l), l.id);
});

// ---------- how a best was got ----------
test('a best says how many songs it named, never how many it gave up', () => {
  const { ruthlessNamed } = lift(APP, 'ruthlessNamed', { BONUS_ROUNDS: C.BONUS_ROUNDS });
  assert.equal(ruthlessNamed({ bestGaveUp: 0 }), 'named all 10');
  assert.equal(ruthlessNamed({ bestGaveUp: 2 }), 'named 8 of 10');
  assert.equal([...app.matchAll(/bestGaveUp\} given up/g)].length, 0);
});

test('the strapline counts sections, then the rungs of the charms, and never runs out', () => {
  const { ruthlessCount } = lift(APP, ['fmtTime', 'ruthlessCount'], { RUTHLESS_RUN_RUNGS: C.RUTHLESS_RUN_RUNGS });
  const recs = (...best) => best.map((b) => ({ best: b, plays: b ? 1 : 0 }));
  assert.equal(ruthlessCount(recs(0, 0, 0, 0, 0, 0)).text, 'played 0/6');
  assert.equal(ruthlessCount(recs(50, 0, 0, 40, 0, 200)).text, 'played 3/6');
  assert.equal(ruthlessCount(recs(50, 40, 30, 40, 89.9, 90)).text, '5/6 under 1:30');
  assert.equal(ruthlessCount(recs(50, 40, 30, 40, 59, 61)).text, '5/6 under 1:00');
  assert.equal(ruthlessCount(recs(44, 40, 30, 40, 44, 45)).text, '5/6 under 0:45');
  assert.equal(ruthlessCount(recs(44, 40, 30, 40, 44, 44)).text, 'all six under 0:45');
  assert.equal(ruthlessCount(recs(50, 0, 0, 40, 0, 200)).spoken, '3 of 6 played');
});

// ---------- the board ----------
test('a damaged best reads as unplayed, and the next run takes the record', () => {
  for (const best of [0, -4, 3, null, 'abc', {}]) {
    board({ chorus: { best, plays: 5, bestGaveUp: 1, last: 80 } });
    const r = ruthlessRecord('chorus');
    assert.deepEqual([r.best, r.plays, r.bestGaveUp], [0, 0, 0], String(best));
    const run = recordRuthlessRun('chorus', 95.5, 2);
    assert.deepEqual([run.isBest, run.best, run.bestGaveUp], [true, 95.5, 2], String(best));
    assert.equal(recordRuthlessRun('chorus', 99).isBest, false);
  }
});

test('an honest board is read and beaten exactly as before', () => {
  board({ bridge: { best: 72.41, plays: 3, bestGaveUp: 0, last: 90, date: '2026-12-01' } });
  assert.deepEqual(ruthlessRecord('bridge'), { best: 72.41, bestGaveUp: 0, plays: 3, last: 90, date: '2026-12-01' });
  assert.equal(recordRuthlessRun('bridge', 72.41).isBest, false, 'level is not a new best');
  assert.equal(recordRuthlessRun('bridge', 72.4).isBest, true);
  assert.equal(ruthlessRecord('bridge').plays, 5);
  assert.equal(ruthlessRecord('verse-2').plays, 0);
});

// ---------- the page ----------
test('it is fitted every time it is shown, by whichever door', () => {
  const show = app.slice(app.indexOf('function showScreen('), app.indexOf('\n}\n', app.indexOf('function showScreen(')));
  assert.ok(show.indexOf('if (name === "ruthless") fitRuthlessDoc();') > show.indexOf('updateTagline()'), 'after the masthead has its line');
});

test('a player reads "section" everywhere, and the charms link opens this mode\'s charms', () => {
  for (const a of C.ACHIEVEMENTS) assert.doesNotMatch(a.desc, /\blens(es)?\b/i, a.id);
  for (const g of C.GLOSSARY) assert.doesNotMatch(JSON.stringify(g.defn), /\blens(es)?\b/i, g.slug);
  assert.doesNotMatch(app, /"handed it back"/, 'the button says give up, so the page does too');
  const entry = C.GLOSSARY.find((g) => g.slug === 'section');
  assert.equal(entry.seen, 'ruthlessPlayed');
  assert.ok(!C.GLOSSARY.some((g) => g.slug === 'lens' || (g.also || []).includes('lens')));
  assert.match(app, /const GLOSS_LOOSE = \[[^\]]*"section"/);
  assert.match(app, /ruthlessCharmsBtn"\)\.addEventListener\("click", \(\) => openAchievements\("ruthless", "ruthless"\)\)/);
});

// ---------- the pens ----------
const lum = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
test('all six pens can be read on the page, day and night', () => {
  const sets = [...css.matchAll(/\{((?:\s*--rl-ink-[\w-]+:\s*#[0-9a-f]{6};)+)\s*\}/g)].map((m) => [...m[1].matchAll(/#[0-9a-f]{6}/g)].map((x) => x[0]));
  assert.equal(sets.length, 4, 'day, night, and high contrast for each');
  sets.forEach((set, i) => { assert.equal(new Set(set).size, 6); for (const ink of set) assert.ok(ratio(ink, i % 2 ? '#2a241b' : '#f4ede0') >= (i > 1 ? 6 : 4.5), `${ink} in set ${i}`); });
});
