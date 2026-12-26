// The page's reading inks against every paper they are written on, held to 4.5:1. Read out of
// styles.css, so a token retuned by eye fails here before it reaches a page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
  .reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const token = (block, name) => new RegExp(`${name}: ?(#[0-9a-f]{6})`).exec(block)?.[1];
const block = (selector) => { const at = css.indexOf(selector); assert.ok(at >= 0, selector); return css.slice(at, css.indexOf("\n  }", at)); };
const reads = (ink, paper, what) => assert.ok(ratio(ink, paper) >= 4.5, `${what}: ${ink} on ${paper} is ${ratio(ink, paper).toFixed(2)}:1`);

const day = css.slice(css.indexOf("  :root {\n    --paper:"));
const night = block('  :root[data-theme="dark"] {\n    --paper:');
const papers = [...css.matchAll(/body\[data-paper="(\w+)"\]\s*\{ --paper:(#\w{6})/g)].map((m) => [m[1], m[2]]);
const eras = [...css.matchAll(/^  body\[data-era="([\w-]+)"\]\s*\{ --ink-accent:(#\w{6})/gm)];
const nightEras = [...css.matchAll(/^  :root\[data-theme="dark"\] body\[data-era="([\w-]+)"\]\s*\{ --ink-accent:(#\w{6})/gm)];

test("the pencil, the red pen and the accent read on the plain page, day and night", () => {
  for (const [when, sheet] of [["day", day], ["night", night]]) {
    for (const name of ["--ink-soft", "--red-pen", "--ink-accent", "--zine-teal"]) reads(token(sheet, name), token(sheet, "--paper"), `${name} by ${when}`);
  }
});

test("every era's accent reads on the plain page, day and night", () => {
  assert.ok(eras.length >= 19 && nightEras.length === eras.length, `${eras.length} eras, ${nightEras.length} at night`);
  for (const [, era, ink] of eras) reads(ink, token(day, "--paper"), era);
  for (const [, era, ink] of nightEras) reads(ink, token(night, "--paper"), `${era} at night`);
});

test("every ink still reads on every earned paper", () => {
  assert.equal(papers.length, 5);
  const shared = css.slice(css.indexOf('  body:is([data-paper="manila"]')).split("\n")[0];
  const deeper = new Map([...css.matchAll(/body\[data-paper\]:not\(\[data-contrast="high"\]\)\[data-era="([\w-]+)"\]\s*\{ --ink-accent:(#\w{6})/g)].map((m) => [m[1], m[2]]));
  for (const [paper, sheet] of papers) {
    for (const name of ["--ink-soft", "--red-pen", "--ink-accent", "--zine-teal"]) reads(token(shared, name), sheet, `${name} on ${paper}`);
    for (const [, era, ink] of eras) reads(deeper.get(era) || ink, sheet, `${era} on ${paper}`);
  }
});

test("the word reads over the swipe behind it on every night page, and a turning page keeps its swipe", () => {
  const hex = (rgb) => "#" + rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const paper = rgb(token(night, "--paper")), ink = token(night, "--ink");
  for (const [start, era] of nightEras) {
    const [r, g, b, a] = /--word-swipe:rgba\(([^)]+)\)/.exec(css.slice(css.indexOf(start)).split("\n")[0])?.[1].split(",").map(Number) || assert.fail(`${era} has no night swipe`);
    // the rarest word, whose swipe is at full strength: 3:1 is the bar for letters this large
    const swipe = hex([r, g, b].map((n, i) => n * a + paper[i] * (1 - a)));
    assert.ok(ratio(ink, swipe) >= 3, `${era}: ${ratio(ink, swipe).toFixed(2)}:1`);
  }
  assert.match(block('  :root[data-theme="dark"] body[data-contrast="high"] {\n    --paper:'), /--word-swipe: initial;/);
  assert.match(readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), /const FLIP_PALETTE_TOKENS = \[[^\]]*"--word-swipe"/);
});
