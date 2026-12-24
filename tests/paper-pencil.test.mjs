// The Mastery papers are all darker than the cream page, so they carry a darker pencil. Small type is
// written in --ink-soft, and it has to read at least as well on every one of them as it does on the cream.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MASTERY_REWARDS } from "../js/config.js";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const token = (body, name) => body.match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`))?.[1];

test("small type reads as well on every paper as on the cream page", () => {
  const cream = css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {")));
  const plain = contrast(token(cream, "--ink-soft"), token(cream, "--paper"));
  const [, papers, shared] = css.match(/body:is\(((?:\[data-paper="[a-z]+"\],? ?)+)\) \{([^}]*--ink-soft[^}]*)\}/);
  const wanted = MASTERY_REWARDS.filter((r) => r.kind === "paper").map((r) => r.payload.paper);
  assert.ok(wanted.length >= 5);
  for (const name of wanted) {
    assert.ok(papers.includes(`"${name}"`), `${name} is written on in the cream page's pencil`);
    const body = css.match(new RegExp(`\\n *body\\[data-paper="${name}"\\]\\s*\\{([^}]*)\\}`))[1];
    const got = contrast(token(shared, "--ink-soft"), token(body, "--paper"));
    assert.ok(got >= plain, `${name} reads at ${got.toFixed(2)}, the cream at ${plain.toFixed(2)}`);
  }
});
