// The Album Focus quilt (js/quilt.js): what a record looks like, and that it is laid out right at every width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_ALBUMS } from '../js/config.js';

// Lettering is measured on a canvas, so here one stands in that measures every letter the same, a little wide.
globalThis.document = { createElement: () => ({ getContext: () => ({ font: '', measureText(t) {
  const px = +this.font.match(/([\d.]+)px/)[1];
  return { actualBoundingBoxLeft: 0, actualBoundingBoxRight: t.length * px * (/Courier/.test(this.font) ? 0.6 : 0.36), actualBoundingBoxAscent: px * 0.6, actualBoundingBoxDescent: px * 0.1 };
} }) }) };
const { quiltSVG, quiltScrap, quiltSwatch, quiltStarred, quiltMissing, cells, CUT, lettering, tagBox } = await import('../js/quilt.js');

const NON_ALBUM = ['Holiday Collection', 'Songs From Movies', 'Written for Others', 'Collaborations'];
const NAMES = { 'The Tortured Poets Department': 'TTPD', 'The Life of a Showgirl': 'Showgirl' };
const entry = (id, best, over = {}) => ({ id, name: NAMES[id] || id, i: STUDIO_ALBUMS.indexOf(id), best, played: best != null && best >= 0, beaten: best >= 9, perfect: best >= 13, ...over, ...(best == null || best < 0 ? { best: 0, played: false } : {}) });
const board = (best, over) => STUDIO_ALBUMS.map((id) => entry(id, best, over));
const WIDTHS = Array.from({ length: 46 }, (_, i) => 250 + i * 10);

test('every studio album has a cloth and a place on the quilt, at both cuts', () => {
  assert.deepEqual(quiltMissing(STUDIO_ALBUMS), []);
  assert.deepEqual(quiltMissing([...STUDIO_ALBUMS, 'A Thirteenth Album']), ['A Thirteenth Album']);
});

test('the patches read in the order the albums came out, and cover the blanket once', () => {
  for (const cut of [CUT.wide, CUT.slim]) {
    const cs = cells(cut, 500);
    assert.deepEqual(cs.map((c) => c.id), STUDIO_ALBUMS);
    assert.equal(cs.reduce((sum, c) => sum + (c.x1 - c.x0) * (c.y1 - c.y0), 0), 500 * cut.h);
  }
});

test('the quilt draws at every width, score, and text size with no broken number in it', () => {
  for (const width of WIDTHS) for (const best of [-1, 0, 4, 8, 9, 13]) for (const step of best === 4 ? [-1, 0, 2] : [0]) {
    const svg = quiltSVG(board(best), width, step);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|="-\d[\d.]*" height|width="-/, `${width} wide at ${best}`);
    assert.equal(svg.match(/class="q-hit"/g).length, STUDIO_ALBUMS.length);
  }
  assert.doesNotMatch(quiltSVG(board(5), 0), /NaN|width="0"/);   // asked for before the page has a width
});

test('no label is wider than its patch, and all twelve are lettered at one size', () => {
  const by = Object.fromEntries(board(13).map((e) => [e.id, e]));
  for (const width of WIDTHS) for (const step of [-1, 0, 2]) {
    const slim = width < 470, cs = cells(slim ? CUT.slim : CUT.wide, width - (slim ? 26 : 36)), S = lettering(cs, by, step, slim);
    for (const c of cs) { const b = tagBox(by[c.id], c, S); assert.ok(b.x >= c.x0 + 3 && b.x + b.w <= c.x1 - 3, `${c.id} at ${width}, step ${step}`); }
    const svg = quiltSVG(board(13), width, step);
    assert.equal(new Set([...svg.matchAll(/class="q-nm"[^>]*font-size:([\d.]+)px/g)].map((m) => m[1])).size, 1);
  }
});

test('a patch is only finished once its album is beaten, whatever the best score says', () => {
  const stitched = (e) => quiltScrap(e).replace(/q[a-z]*\d+/g, '');
  const hinted = entry('Red', 13, { beaten: false, perfect: false });
  assert.match(stitched(hinted), /class="q-fold"/);   // the corner is still turned back
  assert.equal(stitched(hinted), stitched(entry('Red', 8)));   // and it is sewn no further than an eight
  assert.doesNotMatch(stitched(entry('Red', 9)), /q-fold/);
  assert.notEqual(stitched(entry('Red', 13)), stitched(entry('Red', 13, { perfect: false })));
});

test('a score its patch does not match is starred, and said to have come from hints', () => {
  const label = (e) => quiltSVG(board(-1).map((x) => (x.id === e.id ? e : x)), 572).match(/data-album="Red" aria-label="([^"]*)"/)[1];
  assert.equal(label(entry('Red', -1)), 'Red: not played yet');
  assert.equal(label(entry('Red', 0)), 'Red: half sewn, best 0 of 13');
  assert.equal(label(entry('Red', 11)), 'Red: sewn in, best 11 of 13');
  assert.equal(label(entry('Red', 13)), 'Red: sewn in gold, 13 of 13');
  assert.equal(label(entry('Red', 9, { beaten: false })), 'Red: half sewn, best 9 of 13 with hints');
  assert.equal(label(entry('Red', 13, { perfect: false })), 'Red: sewn in, best 13 of 13 with hints');
  assert.deepEqual([entry('Red', 8), entry('Red', 9), entry('Red', 9, { beaten: false }), entry('Red', 13), entry('Red', 13, { perfect: false })].map(quiltStarred), [false, false, true, false, true]);
});

test('Midnights has thirteen windows lit, however it is cut', () => {
  for (const svg of [quiltSwatch('Midnights'), quiltScrap(entry('Midnights', 10)), quiltSVG(board(10), 572), quiltSVG(board(10), 326)])
    assert.equal(svg.match(/class="q-lit" d="([^"]*)"/)[1].match(/M/g).length, 13);
});

test('the four collections have a cloth for the Songbook, and no place on the quilt', () => {
  const cloths = NON_ALBUM.map((a) => quiltSwatch(a, '#123456'));
  for (const [i, svg] of cloths.entries()) {
    assert.doesNotMatch(svg, /#123456|NaN|undefined/, NON_ALBUM[i]);
    assert.ok(!STUDIO_ALBUMS.includes(NON_ALBUM[i]));
  }
  assert.equal(new Set(cloths.map((svg) => svg.replace(/ id="[^"]*"|url\([^)]*\)/g, ''))).size, NON_ALBUM.length);
  assert.match(quiltSwatch('An album still to come', '#123456'), /fill="#123456"/, 'plain cotton till it has one');
});

test('no two drawings share an id, and every clip that is used exists', () => {
  const html = quiltSVG(board(5), 572) + quiltSVG(board(5), 326) + STUDIO_ALBUMS.map((a) => quiltScrap(entry(a, 5)) + quiltSwatch(a)).join('') + NON_ALBUM.map((a) => quiltSwatch(a)).join('');
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), id);
});
