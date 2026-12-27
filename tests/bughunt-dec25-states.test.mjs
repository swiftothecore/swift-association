// A phone in states nobody lays out by hand: hundred-page runs, long names, large text at 320px.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

test("nothing on a phone takes the results stamp out of its corner", () => {
  assert.match(css, /\.run-stamp \{\s*position: absolute;/);
  // The stamp is a glossary word as well, and a phone's list of grown targets placed those
  // relatively, at a strength that beat .run-stamp and dropped it to the foot of the page.
  const lists = [...css.matchAll(/^ *:is\(([^{]*)\) \{ position: relative; \}/gm)].map((m) => m[1]);
  assert.ok(lists.some((l) => l.includes(".rp-pass-stats")), "the grown targets are still listed");
  for (const l of lists) assert.doesNotMatch(l, /\.gloss-word|\.run-stamp|\.gloss-term/);
  assert.match(css, /:where\(\.gloss-word\) \{ position: relative; \}/);
});

test("a streak of two figures is written smaller on a phone, and three smaller still, clear of the page count", () => {
  assert.match(app, /classList\.toggle\("is-two", correctStreak > 9 && correctStreak < 100\)/);
  assert.match(app, /classList\.toggle\("is-long", correctStreak > 99\)/);
  const phone = css.slice(css.indexOf(".streak-mark.is-yielding")), size = (sel) => +phone.match(new RegExp(`\\.streak-mark${sel} \\{[^}]*font-size: calc\\(([\\d.]+)px`))[1];
  assert.ok(size("") > size("\\.is-two") && size("\\.is-two") > size("\\.is-long"));
  assert.match(phone, /\.streak-mark \{ left: -1\.5px;[^}]*width: 18px;/);   // the margin is 17px, and the figures lean
});

test("the take sheet's pages and time keep to their columns on a phone", () => {
  assert.match(app, /h\.s >= 100 \? ' class="far"'/);
  assert.match(app, /time\.length > 6 \? " fine"/);
  assert.match(css, /\.rec-take \.pg small\.far \{ display: none; \}/);
  assert.match(css, /\.rec-take \.tm\.fine \{ font-size: calc\(14px/);
});

test("a custom mode's name with no space in it stays in its box on the form", () => {
  assert.match(css, /\.fm-note \{[^}]*overflow-wrap: anywhere/);
});
