// What the desk is dealt each day: the song in the beads, its layout, and the tape and floss that go with it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const beads = read("js/beads.js"), floss = read("js/floss.js"), html = read("index.html");
const layouts = (() => {
  const from = beads.indexOf("const SCUFF_A"), to = beads.indexOf("// The rows a holiday's words");
  return new Function(beads.slice(from, to) + "; return LAYOUTS;")();
})();

test("there is a layout for every count of beads from six to twelve", () => {
  const [, few, most] = beads.match(/const FEWEST = (\d+), MOST = (\d+);/).map(Number);
  assert.deepEqual([few, most], [6, 12]);
  for (let n = few; n <= most; n++) {
    assert.equal(layouts[n].length, n);
    assert.equal(new Set(layouts[n]).size, n, "no slot is used twice");
  }
});

test("no two beads lie on each other, or off the edge of a laptop", () => {
  for (const slots of Object.values(layouts)) slots.forEach((a, i) => {
    assert.ok(a.x + 12 < 270, "the glass is 270 units along");
    for (const b of slots.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 21, `${a.x},${a.y} and ${b.x},${b.y}`);
  });
});

test("the beads stay off the cassette in a window 641px tall", () => {
  const top = (x) => 173.5 - 0.2866 * (x - 41.7);   // the cassette's top edge there, in the beads' own units
  for (const s of layouts[12]) assert.ok(top(s.x) - s.y > 10.5 / Math.cos(0.279), `${s.x},${s.y}`);
});

test("a Tortured Poets day has two sets of color, and a day keeps the one it was dealt", () => {
  assert.match(floss, /"The Tortured Poets Department": \{ other: \{ parts:/);
  assert.match(floss, /\(other && TUNE\[album\]\?\.other\) \|\| TUNE\[album\]/);
  assert.match(beads, /dyeFloss\(song\.album, undefined, null, rng\(\) < 0\.5\)/, "off the date's own dice, not Math.random");
});

test("each strand of tape is one line with the roll it leaves", () => {
  const d = html.match(/<path d="(M52\.74 70[^"]*)"\s*fill="none" stroke="#87662b"/)[1];
  const reels = [[74, 52], [118, 52]], strands = [...d.matchAll(/M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+) A([\d.]+)/g)].map((m) => m.slice(1).map(Number));
  assert.equal(strands.length, 2);
  strands.forEach(([x0, y0, x, y, r], i) => {
    const [cx, cy] = reels[i], out = [x - cx, y - cy], along = [x - x0, y - y0];
    assert.ok(Math.abs(Math.hypot(...out) - r) < 0.02, "it meets the roll on its edge");
    const lean = (out[0] * along[0] + out[1] * along[1]) / (Math.hypot(...out) * Math.hypot(...along));
    assert.ok(Math.abs(lean) < 0.01, "and runs along it there, with no corner");
  });
});
