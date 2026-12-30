// The line under the list of pages that asks a friend about one of the run's words (offerAskWord in js/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { wordLink } from "../js/sentlinks.js";

const SONG = { title: "Gold Rush" }, COUNTS = { rain: 40, gold: 17, crown: 1, kiss: 9, street: 12 }, playableWords = Object.keys(COUNTS);
const run = (pages, over = {}) => lift("../../js/app.js", ["askWords", "askWordText"], {
  gameType: "classic", commonRuleActive: () => false, tapGridActive: () => false, newSongRuleActive: () => false, playableWords, wordLink,
  songsSinging: (w) => ({ size: COUNTS[w], has: (song) => song === SONG }), allSongs: [{ title: "Style" }, SONG], plural: (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
  roundWords: pages.map((p) => p[0]), roundResults: pages.map((p) => p[1]), roundTimes: pages.map((p) => p[2] ?? null), wroteOnMisses: () => pages.map((p) => p[3] ?? null),
  roundRejects: pages.map((p) => p[4]), roundMultiNamed: pages.map((p) => p[5] || []), ...over,
});

test("the missed words come first, the easiest to answer at their head, then the rarest that were got", () => {
  const list = run([["rain", true, 2], ["crown", false], ["gold", false], ["kiss", true, 3], ["gold", true, 1], ["blorp", false], [null, false], [["a", "b"], false]]).askWords();
  assert.deepEqual(list.map((x) => x.word), ["gold", "crown", "kiss", "rain"], "each once, and never a fake or a page with no word of its own");
});

test("nothing is asked about a Daily, a guest's run, or a page that was a puzzle", () => {
  const pages = [["rain", false]];
  assert.equal(run(pages).askWords().length, 1);
  for (const over of [{ gameType: "daily" }, { gameType: "guest" }, { gameType: "lineup" }, { gameType: "ruthless" }, { commonRuleActive: () => true }, { tapGridActive: () => true }, { newSongRuleActive: () => true }]) assert.equal(run(pages, over).askWords().length, 0, JSON.stringify(over));
});

test("the question is true of how the page went, and ends in the word's own link", () => {
  const ask = (...page) => { const { askWords, askWordText } = run([page]); return askWordText(askWords()[0]); };
  const link = "\nhttps://swiftassociation.com/word/";
  assert.equal(ask("gold", false, null, ""), "Quick, name a Taylor Swift song with the word “gold” in it. 17 songs sing it, and I blanked." + link + "gold", "the clock took it");
  assert.match(ask("gold", false, null, false), /and I blanked\./, "it was passed");
  assert.match(ask("gold", false, 4, "Style"), /and I got it wrong\./);
  assert.match(ask("gold", false, 4, null), /and I got it wrong\./, "a line that was not the lyric");
  assert.match(ask("crown", true, 0.4), /Only 1 song sings it, and I got it in 1 second\./);
  assert.match(ask("gold", true, 2.3), /and I got it in 2 seconds\./);
  for (const slow of [null, 75]) assert.match(ask("gold", true, slow), /and I got it\.\n/);
});

test("nobody is said to have blanked who named a song that sings the word", () => {
  const ask = (...page) => { const { askWords, askWordText } = run([page]); return askWordText(askWords()[0]).split("\n")[0]; };
  const bare = "Quick, name a Taylor Swift song with the word “gold” in it. 17 songs sing it.";
  assert.equal(ask("gold", false, null, "", [{ title: "Style" }, { title: "Gold Rush" }]), bare, "another album's, or a title the page would not take");
  assert.equal(ask("gold", false, null, "", [], [{ title: "Gold Rush" }]), bare, "one of the three it wanted");
  assert.match(ask("gold", false, null, "", [{ title: "Style" }, { title: null }]), /and I blanked\.$/);
});
