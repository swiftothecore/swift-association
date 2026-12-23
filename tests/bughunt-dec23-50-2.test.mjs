// Records, keepsakes, desk and Mastery fixes, 23 December.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

// Measured in a browser at 320px: "Chairman of the Department" takes three lines there, and in a
// card held at one height its last line and its whole description lay under the drawer front.
test("a prestige title card grows with its title instead of sliding under the drawer", () => {
  const card = css.match(/^ {2}\.tf-card \{([^}]*)\}/m)[1].replace(/\/\*[^]*?\*\//g, "");
  const box = css.match(/^ {2}\.tf-box \{([^}]*)\}/m)[1];
  assert.match(card, /(^|[; ])min-height: 176px/);
  assert.doesNotMatch(card, /(^|[; ])height: /);
  const foot = +card.match(/padding: 24px 26px (\d+)(px)?;/)[1], covered = -box.match(/margin-top: (-\d+)px/)[1];
  assert.ok(foot >= covered, `the drawer covers ${covered}px of the card and its foot keeps ${foot} clear`);
});
