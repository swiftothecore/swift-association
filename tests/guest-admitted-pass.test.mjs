// The pass once a guest has let you in. A guest added without a card color or a place for its sticker would
// throw the first time somebody was admitted, which is the last moment anybody would think to try.
import test from "node:test";
import assert from "node:assert/strict";
import { GUESTS } from "../js/config.js";
import { STICKER_BY_ID } from "../js/stickers.js";

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test("every guest has a card color the cream writing can be read on", () => {
  for (const g of GUESTS) {
    assert.match(g.ink.card || "", /^#[0-9a-f]{6}$/i, `${g.id} has no ink.card`);
    const ratio = (light("#fdf6e6") + 0.05) / (light(g.ink.card) + 0.05);
    assert.ok(ratio >= 4.5, `${g.id}: ${ratio.toFixed(2)} to 1`);
  }
});

test("every guest's sticker is drawn, and has its place on the pass", () => {
  for (const g of GUESTS) {
    assert.ok(STICKER_BY_ID["guest-" + g.id], `${g.id} has no souvenir sticker`);
    for (const k of ["turn", "w", "right", "up"]) assert.equal(typeof g.stick?.[k], "number", `${g.id}: stick.${k}`);
  }
});
