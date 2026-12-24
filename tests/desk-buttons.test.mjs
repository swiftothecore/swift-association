// The desk buttons on a tablet: from 561px to 899px wide they stand up the side of the page instead of
// running across it, on the desk from 764px and half on the page's blank margin below that. This works
// the rule's own numbers at every one of those widths.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
const open = "@media (min-width: 561px) and (max-width: 899px) {";
const at = css.indexOf(open);
const band = css.slice(at, css.indexOf("\n  }", at));
const num = (re) => { const m = band.match(re); assert.ok(m, String(re)); return m.slice(1).map(Number); };

// js/scrollbar.js floats a scrollbar over the desk where the computer always shows one: 11px or 12px
// wide in the browsers that follow ink.css, up to 17px in one that does not.
for (const bar of [0, 11, 12, 15, 17]) {
  test(`each button clears the page and the window's edge at every width, scrollbar ${bar}px`, () => {
    assert.ok(at > 0 && css.indexOf(open, at + 1) < 0, "one band, and only one");
    const [least, page, share, half, most] = num(/right: clamp\(max\((\d+)px, var\(--page-scroll-width, 0px\)\), \(100vw - (\d+)px\) \/ (\d+) - (\d+)px, (\d+)px\)/);
    const [full, sheet, clear] = num(/--side: min\((\d+)px, \(100vw - (\d+)px\) \/ 2 - var\(--page-scroll-width, 0px\) - (\d+)px\);\s*width: var\(--side\); height: var\(--side\);/);
    assert.equal(full, 44);
    assert.equal(sheet, page);
    assert.match(css, new RegExp(`\\.app \\{ width: 100%; max-width: ${page}px;`));
    for (let w = 764; w <= 899; w++) {
      const side = Math.min(full, (w - page) / 2 - bar - clear);
      // clamp(): the floor wins, so a wide scrollbar pushes past the usual 14px.
      const right = Math.max(least, bar, Math.min((w - page) / share - half, most));
      const gap = (w - page) / 2 - right - side;
      const where = `${w}px: a ${side}px button, ${right}px from the edge, ${gap}px from the page`;
      assert.ok(right >= Math.max(4, bar) && gap >= (bar ? clear : 4), where);
      // Only a mouse has that scrollbar, so only a mouse ever gets less than a finger's 44px.
      assert.ok(bar ? side >= 32 : side === 44, where);
    }
  });
}

const narrow = css.slice(css.indexOf("@media (min-width: 561px) and (max-width: 763px) {"));
for (const bar of [0, 11, 12, 15, 17]) {
  test(`below 764px each button keeps off the writing, scrollbar ${bar}px`, () => {
    const m = narrow.match(/--side: min\((\d+)px, max\((\d+)px, \(100vw - (\d+)px\) \/ 2\) - max\((\d+)px, var\(--page-scroll-width, 0px\)\) - (\d+)px\)/);
    assert.ok(m);
    const [full, strip, column, least, clear] = m.slice(1).map(Number);
    for (let w = 561; w <= 763; w++) {
      const right = Math.max(least, bar);
      const side = Math.min(full, Math.max(strip, (w - column) / 2) - right - clear);
      // The page: 18px of desk beside it, 660px at its widest, and a 30px margin down its right side.
      const writing = w - Math.max(18, (w - 660) / 2) - 30;
      assert.ok(w - right - side - writing >= clear, `${w}px: a ${side}px button`);
      assert.ok(side >= (bar ? 28 : 42), `${w}px: a ${side}px button`);
    }
  });
}

test("four buttons stand clear of each other and fit a phone on its side", () => {
  const [foot, step] = num(/bottom: calc\(max\((\d+)px, env\(safe-area-inset-bottom, 0px\)\) \+ var\(--seat, 0\) \* (\d+)px\)/);
  assert.ok(step >= 44 + 8);
  assert.ok(390 - (foot + 3 * step + 44) > 120, "the top one stays under the masthead");
  // Gear, sound, weather, jar: the jar last, so a round that hides it moves nothing else.
  assert.match(band, /\.sound-gear \{ --seat: 1; \}/);
  assert.match(band, /\.weather-gear, \.keepsakes-gear \{ --seat: 2; \}/);
  assert.match(band, /body\[data-weather\] \.keepsakes-gear \{ --seat: 3; \}/);
  // It has to come after the row's own seats, which weigh the same.
  assert.ok(at > css.indexOf("body[data-weather] .keepsakes-gear { right: 172px; }"));
});
