// Challenges: each card's stated rule against what the page takes and what the results say.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { UNRELEASED_ALBUM, STUDIO_ALBUMS } from "../js/config.js";

const APP = "../../js/app.js";

test("Deep Cut is not won on unreleased songs, which its own tally says are no album", () => {
  const run = (albums, album) => {
    const env = { UNRELEASED_ALBUM, currentChallenge: { rule: "album5", need: 5, album: album || null },
      roundAlbums: albums, roundResults: albums.map(() => true) };
    lift(APP, ["deepCutLeader", "challengeWinCheck", "challengeTally"], env);
    return { won: env.challengeWinCheck(env.currentChallenge), got: env.challengeTally(env.currentChallenge).got };
  };
  assert.deepEqual(run(Array(5).fill(UNRELEASED_ALBUM)), { won: false, got: 0 });
  assert.deepEqual(run(Array(5).fill(STUDIO_ALBUMS[0])), { won: true, got: 5 });
  assert.deepEqual(run(Array(5).fill(STUDIO_ALBUMS[0]), STUDIO_ALBUMS[1]), { won: false, got: 0 }, "a dealt album counts alone");
});

test("a run already on its target says so, instead of counting more slips than it has pages", () => {
  const line = (rule, need, results) => {
    const wrap = { dataset: {}, innerHTML: "" };
    const env = { UNRELEASED_ALBUM, MARGIN_BLIND: new Set(), MARGIN_ECHO: new Set(), TOTAL_ROUNDS: 13, gameType: "challenge",
      currentChallenge: { rule, target: need, need }, roundResults: results, roundAlbums: results.map(() => "Red"),
      score: results.filter(Boolean).length, sessionRounds: () => 13, runOver: () => results.length === 13,
      ensureChallMargin: () => wrap, $: () => null, tallyMarks: () => "", escapeHtml: String,
      challengeTally: () => null, beadScoredRule: () => false, deadRunReason: () => "play on" };
    lift(APP, ["deepCutLeader", "challengeWinCheck", "challengeSlips", "renderChallengeMargin"], env);
    env.renderChallengeMargin();
    return wrap.innerHTML.replace(/<[^>]+>/g, "");
  };
  const hits = (n) => Array(n).fill(true);
  assert.equal(line("sea", 9, hits(12)), "target met", "page thirteen, nine needed, twelve in hand");
  assert.equal(line("album5", 5, hits(5)), "target met");
  assert.match(line("sea", 9, hits(8)), /^4 slips left/);
  assert.match(line("sea", 9, [...hits(8), false, false, false, false]), /^no slips left/);
  assert.equal(line("sea", 9, hits(13)), "target met");
});
