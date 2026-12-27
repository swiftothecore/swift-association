import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { lineSubstance } from "../js/bonus.js";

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
    roundLocked: false, effectiveDropdown: () => true, barredTag: () => "",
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
    promptWordLegible: () => false, roundWildcard: null, impostorRuleActive: () => false,
  };
  lift(APP, ["allMatches", "roundAcceptsSong", "barredTag", "shortTitleRuleActive", "isOffLimitsPick", "titleHoldsWord"], env);
  const list = () => env.allMatches("lo").map((s) => s.title);
  assert.deepEqual(list(), ["London Boy", "Love Story", "Lover"], "The Smallest Song keeps every title on offer");
  env.promptWordLegible = () => true;
  assert.deepEqual(env.allMatches("lo").map((s) => [s.title, env.barredTag(s)]), [["London Boy", ""], ["Love Story", "in the title"], ["Lover", "in the title"]],
    "a word on show strikes its titles, and says why, below the ones that can be used");
  env.impostorRuleActive = () => true;
  assert.deepEqual(env.allMatches("lo").map((s) => s.title), ["London Boy"], "on Impostor a struck title would prove the word is real, so it is left out");
  env.impostorRuleActive = () => false;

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

test("Whose Line?'s dark side never deals a chorus line, as its card promises", () => {
  const groups = JSON.parse(readFileSync(new URL("../data/songs.json", import.meta.url), "utf8"));
  const songs = groups.flatMap((a) => a.songs).map((s) => (
    { ...s, lyrics: s.sections.flatMap((x) => x.lines || []).join("\n") }));
  const env = { currentChallenge: { minWords: 4 }, WHOSE_HARD_POOL: 5, shuffle: (list) => list.reverse(),
    whoseMinWordsNow: () => 4, lineHoldsTitle: () => false, lineSubstance };
  lift(APP, ["pickWhoseLine", "hookLines"], env);
  const loose = (l) => l.toLowerCase().replace(/[^a-z0-9 ]+/g, "").replace(/\s+/g, " ").trim();
  let dealt = 0;
  for (const song of songs) {
    const line = env.pickWhoseLine(song, true);
    if (!line) continue;
    dealt++;
    const chorus = song.sections.filter((x) => /^chorus/i.test(x.label)).flatMap((x) => x.lines.map(loose));
    assert.ok(!chorus.includes(loose(line)), `${song.title}: ${line}`);
  }
  assert.ok(dealt > songs.length * 0.9, `only ${dealt} of ${songs.length} songs can still be dealt`);
});

test("a swapped-in word is not marked hinted for a hint taken on the word it replaced", () => {
  const env = {
    skipTokens: 2, round: 5, roundLocked: false, roundClockPending: false, hintsUsed: 1,
    roundFirstKeyLeft: [], roundHinted: [false, false, false, false, true],
    clearTimer() {}, startTimer() {}, advanceRound() { env.round += 1; },
  };
  lift(APP, ["usePathSkip"], env);
  env.usePathSkip();
  assert.equal(env.round, 5);
  assert.equal(!!env.roundHinted[env.round - 1], false, "the new word's bead is a clean one");
  assert.equal(env.hintsUsed, 1, "the hint was still spent");
});

test("Both Of Us strikes a title holding either of the page's words from the suggestions", () => {
  const env = {
    gameType: "challenge", currentChallenge: { rule: "bothwords" }, currentWord: "hate", bothWords: ["hate", "burn"],
    effectiveNoTitle: () => false, promptWordLegible: () => true, isWildcardRound: () => false,
    effectiveStrict: () => false, wordRegex: (w) => new RegExp(`\\b${w}`, "i"), giveawaysHidden: true, perkNoTitleOff: false,
  };
  lift(APP, ["isGiveawayPick", "titleHoldsWord", "bothRuleActive"], env);
  assert.equal(env.isGiveawayPick({ title: "Picture To Burn" }), true, "typing burn and Enter was the answer");
  assert.equal(env.isGiveawayPick({ title: "I Hate It Here" }), true);
  assert.equal(env.isGiveawayPick({ title: "Mean" }), false);
});
