import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { liftSource } from "./helpers/lift.mjs";
import { ALBUM_ERA, ERAS, TENDER_ERAS, FINALE_ERAS, ACH_BY_ID } from "../js/config.js";

const APP = new URL("../js/app.js", import.meta.url);
const app = readFileSync(APP, "utf8");
const ID = "answer-page-era-colour-3-in-a-row";

// The charm's own block out of the verdict, run a page at a time.
const from = app.indexOf("  if (correct && song && shuffledEra");
const block = app.slice(from, app.indexOf("\n  }\n", app.indexOf("eraMatchRun = 0;", from)) + 4);
const play = (pages) => {
  const got = [];
  new Function("pages", "ALBUM_ERA", "unlock", `let eraMatchRun = 0;
    for (const { correct = true, album, shuffledEra } of pages) { const song = album ? { album } : null; ${block} }`)(pages, ALBUM_ERA, (id) => got.push(id));
  return got.includes(ID);
};
const red = { album: "Red", shuffledEra: "red" };

test("three pages running in the page's own colour earn the charm", () => {
  assert.ok(ACH_BY_ID[ID]);
  assert.ok(play([red, { album: "Lover", shuffledEra: "lover" }, { album: "The Life of a Showgirl", shuffledEra: "gold" }]));
  assert.ok(!play([red, red]));
});

test("a miss, another album or a page the run coloured breaks it", () => {
  for (const gap of [{ ...red, correct: false }, { album: "Lover", shuffledEra: "red" }, { album: null, shuffledEra: "red" },
    { album: "Red", shuffledEra: null }, { album: "Unreleased", shuffledEra: "red" }]) {
    assert.ok(!play([red, red, gap, red, red]), JSON.stringify(gap));
  }
});

test("only a shuffled page has a colour to match", () => {
  const deal = (gameType) => new Function("ALBUM_ERA", "ERAS", "TENDER_ERAS", "FINALE_ERAS", "gameType", `
    let shuffledEra = "stale", recentEras = [], round = 1, dailyRng = null;
    const focusAlbum = "Red", dailyAlbum = "Red", lineupWash = "red", currentChallenge = null, TOTAL_ROUNDS = 13, guestEra = () => "guest-x";
    ${liftSource(APP, "pickEra")}
    const era = pickEra(); return { era, shuffledEra };`)(ALBUM_ERA, ERAS, TENDER_ERAS, FINALE_ERAS, gameType);
  for (const type of ["album", "guest", "lineup", "daily"]) assert.equal(deal(type).shuffledEra, null, type);
  const classic = deal("classic");
  assert.equal(classic.shuffledEra, classic.era);
});
