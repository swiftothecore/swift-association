// Layout fixes from rendering the game at phone widths. These can't measure a render, so each
// pins the rule that stops the measured breakage.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const search = readFileSync(new URL("../search/search.css", import.meta.url), "utf8");

// The declarations of the rule that opens a line with exactly this selector.
function rule(selector, sheet = css) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const found = sheet.match(new RegExp(`^ *${escaped} \\{([^}]*)\\}`, "m"));
  assert.ok(found, `missing rule ${selector}`);
  return found[1].replace(/\/\*[^]*?\*\//g, "");
}

test("the page count never splits a word to a line on a narrow phone", () => {
  assert.match(html, /bracelet-meta-left">page&nbsp;<b id="pageNum">/);
  assert.match(rule("#pageTotalWrap"), /white-space: nowrap/);
  assert.match(rule(".bracelet-meta"), /grid-template-columns: minmax\(min-content, 1fr\) minmax\(0, max-content\)/);
  assert.match(rule(".bracelet-meta-right"), /min-width: 0/);
});

test("an unbroken player name stays inside the take sheet", () => {
  assert.match(rule(".rec-ts-fields"), /grid-template-columns: auto minmax\(0, auto\)/);
  assert.match(rule(".rec-ts-fields b"), /overflow-wrap: anywhere/);
});

test("the searcher's underlines sit under their words, not at the foot of a 44px target", () => {
  for (const selector of [".sx-play", ".sx-copy", ".sx-leg-more"]) {
    const body = rule(selector, search);
    assert.match(body, /min-height: 44px/);
    assert.doesNotMatch(body, /border-bottom/);
    assert.match(body, /text-decoration: underline dashed/);
  }
});

test("Ruthless leaves no phone padding between its keys and the skills under them", () => {
  assert.match(css, /\.tbt-end \.bg-end-actions, \.rl-back \+ \.bg-end-actions \{ padding-bottom: 0; \}/);
});

test("a chain with no letter wraps as one sentence", () => {
  assert.match(app, /<span class="chain-cue"><span>\$\{score > 0 \? "no letter to follow" : "first link"\}/);
  assert.match(rule(".chain-cue b"), /white-space: nowrap/);
});

test("the longest one-word title has room on the narrowest tap tile", () => {
  assert.match(css, /@media \(max-width: 359px\) \{\s*\.tap-tile \{ padding-left: 7px; padding-right: 5px; \}\s*\.tap-tile-title \{ font-size: calc\(16px/);
});
