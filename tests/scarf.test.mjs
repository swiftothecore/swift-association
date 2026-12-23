// The scarf on the Songbook's Words tab: one stitch a word, sorted, on one scale of colour.
import test from "node:test";
import assert from "node:assert/strict";
import { scarfInk, scarfSVG, scarfKey } from "../js/scarf.js";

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
