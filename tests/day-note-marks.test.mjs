// On a phone the day's mark is drawn large at the page's edge, and each drawing is pulled there by
// its own measured pair in styles.css. A new icon without one would stand in from the edge.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("every day-note mark has its own place on the page's edge", () => {
  const app = read("js/app.js"), css = read("styles.css");
  const from = app.indexOf("function dayNoteIcon(");
  const body = app.slice(from, app.indexOf("\n}", from));
  const icons = [...body.matchAll(/note\.icon === "(\w+)"/g)].map((m) => m[1]).filter((i) => i !== "thirteen");
  assert.ok(icons.length >= 6);
  for (const icon of [...icons, "heart"]) {
    assert.match(css, new RegExp(`\\.an-under \\.an-mark\\[data-mark="${icon}"\\][^{]*\\{[^}]*--an-l:`), icon);
  }
});
