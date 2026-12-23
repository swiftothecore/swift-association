import test from "node:test";
import assert from "node:assert/strict";
import { drawRandom, weighPool } from "../js/random.js";

// The dice never deal Custom mode, but its entries stay in the pool for the goal card to find.
const custom = { cat: "custom", token: "custom:draft", label: "Your own rules · Unsaved mode" };
const ultra = { cat: "difficulty", token: "difficulty:ultra", label: "Ultra" };

test("the dice never deal a custom mode, at any roll or lean", () => {
  const goal = { tokens: new Set([custom.token]), weight: 3 };
  for (const roll of [0, 0.25, 0.5, 0.75, 0.999999, 1]) {
    for (const pool of [[custom, ultra], [ultra, custom]]) {
      assert.equal(drawRandom(pool, {}, () => roll, 4, goal), ultra);
    }
  }
});

test("a pool of nothing but custom modes deals nothing", () => {
  assert.equal(drawRandom([custom], {}), null);
  assert.equal(weighPool([custom], {}).weighted.length, 0);
});
