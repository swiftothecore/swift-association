import test from "node:test";
import assert from "node:assert/strict";
import { answerHabit, habitRemarkDue } from "../js/util.js";

const base = (t) => t.replace(/ \(.*\)$/, "");
const same = (a, b) => base(a) === base(b);

test("breaking a habit needs the same song at least twice, and nothing else before", () => {
  assert.deepEqual(answerHabit({ Daylight: 2 }, "Dress"), { broke: "Daylight" });
  assert.equal(answerHabit({ Daylight: 1 }, "Dress"), null);
  assert.equal(answerHabit({ Daylight: 5, "End Game": 1 }, "Dress"), null);
  assert.equal(answerHabit({}, "Dress"), null);
  assert.equal(answerHabit(undefined, "Dress"), null);
});

test("a repeat counts this page in", () => {
  assert.deepEqual(answerHabit({ Daylight: 4 }, "Daylight"), { again: 5 });
  assert.deepEqual(answerHabit({ Daylight: 4, Dress: 1 }, "Dress"), { again: 2 });
});

test("another pressing of a song is the same habit", () => {
  const counts = { "State Of Grace": 2, "State Of Grace (Acoustic Version)": 1 };
  assert.deepEqual(answerHabit(counts, "State Of Grace (Acoustic Version)", same), { again: 4 });
  assert.deepEqual(answerHabit(counts, "Dress", same), { broke: "State Of Grace" });
});

test("repeats are only remarked on now and then", () => {
  assert.deepEqual(Array.from({ length: 45 }, (_, i) => i + 1).filter(habitRemarkDue), [3, 5, 8, 13, 20, 30, 40]);
});
