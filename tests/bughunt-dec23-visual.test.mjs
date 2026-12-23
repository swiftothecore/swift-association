// Readability fixes measured off rendered pages (day, night and both High contrast palettes).
// These can't measure a render, so each pins the rule behind a measured failure.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const raw = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const css = raw.replace(/\/\*[^]*?\*\//g, "");

test("no comment closes twice and takes the next rule down with it", () => {
  for (const file of ["../styles.css", "../ink.css", "../search/search.css"]) {
    const left = readFileSync(new URL(file, import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
    assert.doesNotMatch(left, /\*\/|\/\*/, file);
  }
});

test("the printed margin rule's wash is never used to write a message in", () => {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /(^|[;\s])color:\s*var\(--margin\)/.test(m[2]));
  for (const [, selector] of rules) assert.match(selector, /margin-tally|^\s*\d+%/, selector.trim());
});

test("a line drawn on the page follows the theme instead of staying the day's ink", () => {
  assert.match(css, /--line-rgb: 43, 39, 34;/);
  assert.match(css, /--line-rgb: 236, 229, 214;/);
  for (const selector of [".bg-blank", ".bg-track", ".bg-back-head", ".rl-page", ".guest-detail-head", ".custom-change-btn",
    ".set-tab", ".mode-tab", ".set-choice .mode-tab", ".song-modal-nav", ".risk-tease", ".ach-themes", ".ach-plate", ".sb-meter"]) {
    const at = css.indexOf(`\n  ${selector} {`);
    assert.ok(at > 0, selector);
    const body = css.slice(at, css.indexOf("}", at));
    assert.match(body, /rgba\(var\(--line-rgb\)/, selector);
    assert.doesNotMatch(body, /border[^;]*rgba\((43, ?39, ?34|60, ?40, ?18)/, selector);
  }
});

test("High contrast reaches the inks printed on the props", () => {
  for (const selector of ["#recordsBody", ".stp ", ".stp-dp ", ".guest-admit", ".rw-obj", ".mastery-page", ".tagline-row", ".sb-title"])
    assert.ok(css.split("}").some((r) => r.includes('[data-contrast="high"]') && (r.split("{")[0] + " ").includes(selector)), selector);
});
