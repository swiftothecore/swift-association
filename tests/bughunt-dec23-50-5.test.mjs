import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const classes = (...on) => {
  const set = new Set(on);
  return { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c) };
};

test("a word that vanishes over an open list leaves Enter the card that is highlighted", async () => {
  // "sp" on a Wildcard page for "fly": Sparks Fly is struck as a giveaway only while the word shows.
  const shown = ["Speak Now", "Blank Space"], blind = ["Sparks Fly", "Speak Now", "Blank Space"];
  const wrap = { classList: classes() };
  const els = { dropdown: { classList: classes("show") }, songInput: { value: "sp" } };
  const env = {
    $: (id) => els[id], setTimeout, clearTimeout, performance, vanishTimer: null, vanishDeadline: 0,
    allMatches: () => (wrap.classList.contains("vanished") ? blind : shown),
    dropdownItems: shown.slice(), dropdownTotal: 2, activeIndex: 0, enterHeldFor: "",
    roundLocked: false, effectiveDropdown: () => true,
  };
  lift(APP, ["scheduleVanish", "rerankOpenDropdown", "rankMatches"], env);
  env.scheduleVanish(wrap, 0);
  await new Promise((done) => setTimeout(done, 20));
  assert.equal(env.rankMatches("sp")[env.activeIndex], "Speak Now");
  assert.deepEqual(env.dropdownItems, blind);
});

test("the suggestions never spell out a word the page is hiding", () => {
  const songs = ["Love Story", "Lover", "London Boy"].map((title) => ({ title }));
  const env = {
    allSongs: songs, gameType: "challenge", currentChallenge: { rule: "tiny" }, currentWord: "love",
    normalizeTitle: (t) => t.toLowerCase(), dropdownLate: () => false, isGiveawayPick: () => false,
    songMatchScore: (s, q) => { const idx = s.title.toLowerCase().indexOf(q); return idx < 0 ? null : { rank: 2, idx }; },
    effectiveNoTitle: () => true, effectiveStrict: () => false, wordRegex: (w) => new RegExp(`\\b${w}`, "i"),
    promptWordLegible: () => false, roundWildcard: null,
  };
  lift(APP, ["allMatches", "roundAcceptsSong"], env);
  const list = () => env.allMatches("lo").map((s) => s.title);
  assert.deepEqual(list(), ["London Boy", "Love Story", "Lover"], "The Smallest Song keeps every title on offer");
  env.promptWordLegible = () => true;
  assert.deepEqual(list(), ["London Boy"], "a word on show still bars its titles");

  // Wildcard's dark side can pair "the word must be in the title" with a jumbled word.
  env.effectiveNoTitle = () => false;
  env.currentChallenge = { rule: "wildcard" };
  const holds = (s) => /love/i.test(s.title), oneWord = (s) => !/ /.test(s.title);
  env.roundWildcard = { id: "titleword", accepts: (s) => holds(s) && oneWord(s),
    parts: [{ id: "titleword", accepts: holds }, { id: "scramble", accepts: null }] };
  env.promptWordLegible = () => false;
  assert.deepEqual(list(), ["London Boy", "Love Story", "Lover"]);
  env.roundWildcard.parts[1] = { id: "oneword", accepts: oneWord };
  assert.deepEqual(list(), ["Lover"], "a rule about the title alone still narrows the list");
});
