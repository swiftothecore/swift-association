// The scarf on the Songbook's Words tab: one stitch a word, sorted, on one scale of colour.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { scarfInk, scarfSVG, scarfKey, scarfSwatch } from "../js/scarf.js";

const count = (svg, cls) => svg.split(`class="${cls}"`).length - 1;
const inks = (svg) => [...svg.matchAll(/--c:(#[0-9a-f]{6})/g)].map((m) => m[1]);
const light = (hex) => [1, 3, 5].reduce((a, i) => a + parseInt(hex.slice(i, i + 2), 16), 0);

test("a filed word's ink only ever deepens, and gold is kept for every song found", () => {
  const shades = Array.from({ length: 100 }, (_, i) => light(scarfInk(i / 100)));
  shades.forEach((v, i) => i && assert.ok(v <= shades[i - 1], `lighter again at ${i}%`));
  assert.equal(scarfInk(1), "#dba62c");
  assert.notEqual(scarfInk(0.999), scarfInk(1));
});

test("every word is one stitch, filed ones first whatever order they come in", () => {
  const svg = scarfSVG([0, 0.2, 0, 1, 0.6, 0, 0, 0, 0, 0, 0, 0, 0, 0], 594);
  assert.equal(count(svg, "scarf-on"), 3);
  assert.equal(count(svg, "scarf-off"), 11);
  assert.deepEqual(inks(svg), [scarfInk(1), scarfInk(0.6), scarfInk(0.2)]);
  assert.ok(svg.lastIndexOf('class="scarf-on"') < svg.indexOf('class="scarf-off"'));
});

test("the needle is there while there is knitting to do, and not before or after", () => {
  assert.equal(count(scarfSVG(Array(50).fill(0), 594), "scarf-needle"), 0);
  assert.equal(count(scarfSVG([1, ...Array(49).fill(0)], 594), "scarf-needle"), 1);
  assert.equal(count(scarfSVG(Array(50).fill(0.3), 594), "scarf-needle"), 0);
});

test("the same record knits the same scarf, at a phone's width too", () => {
  const shares = Array.from({ length: 858 }, (_, i) => (i % 4 ? 0 : (i % 9) / 8));
  for (const w of [250, 326, 594]) {
    assert.equal(scarfSVG(shares, w), scarfSVG(shares, w));
    assert.doesNotMatch(scarfSVG(shares, w), /NaN|undefined/);
  }
  assert.doesNotMatch(scarfKey(), /NaN|undefined/);
});

test("the end of the scarf is whole, and its fringe is tied to the last stitch of every row", () => {
  const words = JSON.parse(readFileSync(new URL("../data/words.json", import.meta.url), "utf8")).length;
  for (const [width, rows] of [[326, 13], [594, 11]]) {
    assert.equal(words % rows, 0, `${words} words leave a hole in the end of ${rows} rows`);
    const ties = (n) => [...new Set([...scarfSVG(Array(n).fill(0), width).matchAll(/scarf-wool" d="M([\d.]+) ([\d.]+)/g)].map((m) => +m[1]).filter((x) => x > width / 2))];
    assert.equal(ties(words).length, 1);
    const [far, near] = ties(words + 3).sort((a, b) => b - a), stitch = (width - 2 * (width - far)) / Math.ceil((words + 3) / rows);
    assert.ok(Math.abs(far - near - stitch) < 0.05, "three words more, and the rows below them end one stitch early");
  }
});

test("the key runs the way the scarf does, and has no blank to explain once every word is in", () => {
  const said = (html) => [...html.matchAll(/every song|some|none yet/g)].map((m) => m[0]);
  assert.deepEqual(said(scarfKey()), ["every song", "some", "none yet"]);
  assert.deepEqual(said(scarfKey(true)), ["every song", "some"]);
  assert.equal(count(scarfKey(true), "scarf-off"), 0);
});

test("a word's swatch is two short rows of its own color, and a blank one is all blank", () => {
  assert.deepEqual([...new Set(inks(scarfSwatch(0.4)))], [scarfInk(0.4)]);
  assert.equal(count(scarfSwatch(0.4), "scarf-on"), 6);
  assert.equal(count(scarfSwatch(0), "scarf-off"), 6);
  assert.equal(count(scarfSwatch(1, 5), "scarf-on"), 10);
});
