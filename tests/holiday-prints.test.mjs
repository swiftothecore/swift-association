// Christmas Day and New Year's Day wear their own prints on the desk; no other songday has one.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import * as config from "../js/config.js";
import * as util from "../js/util.js";
import { DAY_PRINTS } from "../js/dayprints.js";

const { TS_MILESTONES, GUEST_DAYS } = config;
const { anniversaryNote, guestDayNote } = util;
const { dayPrintOn } = lift("../../js/app.js", ["dayPrintOn"], { DAY_PRINTS, TS_MILESTONES, GUEST_DAYS, anniversaryNote, guestDayNote });

test("the two holidays wear their prints, every year", () => {
  for (const year of [2026, 2027, 2031]) {
    const xmas = dayPrintOn(`${year}-12-25`), ny = dayPrintOn(`${year}-01-01`);
    assert.deepEqual([xmas.id, xmas.name, xmas.sub], ["day-12-25", "merry swiftmas", "from the farm"]);
    assert.deepEqual([ny.id, ny.name, ny.sub], ["day-01-01", "happy new year", "glitter on the floor"]);
    assert.equal(xmas.art, DAY_PRINTS.christmas);
    assert.equal(ny.art, DAY_PRINTS.newyear);
  }
});

test("every print a row names is in the book, and the other songdays still have none", () => {
  for (const m of TS_MILESTONES.filter((m) => m.kind === "songday")) {
    if (m.print) assert.ok(DAY_PRINTS[m.print.art]?.startsWith("<svg"), m.title);
    else assert.equal(dayPrintOn(`2027-${m.md}`), null, m.title);
  }
});

test("the album days, her birthday, and a guest's day are as they were", () => {
  assert.equal(dayPrintOn("2027-11-10").art, DAY_PRINTS.reputation);
  assert.equal(dayPrintOn("2027-11-12").art, DAY_PRINTS["Red (Taylor's Version)"]);
  assert.equal(dayPrintOn("2027-12-13").art, DAY_PRINTS.birthday);
  assert.equal(dayPrintOn("2027-02-01").art, DAY_PRINTS["harry-styles"]);
});
