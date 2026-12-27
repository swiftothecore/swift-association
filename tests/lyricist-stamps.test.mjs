// The run stamp in a run where a lyric line is the only answer taken.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STUDIO_ALBUMS, NON_ALBUM_TRACKS, UNRELEASED_ALBUM, TOTAL_ROUNDS } from "../js/config.js";

const APP = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const src = APP.slice(APP.indexOf("const STORY_COMEBACK_TAIL"), APP.indexOf("let devStoryForce"));

// Each page is a miss (null) or a landed line: { song, album, tier, left, forced, clock }.
function stamp(pages, over = {}) {
  const env = { STUDIO_ALBUMS, NON_ALBUM_TRACKS, UNRELEASED_ALBUM, TOTAL_ROUNDS, gameType: "classic",
    currentMode: { lyricOnly: true }, sungPages: [], lyricLineAnswers: 0, hintsUsed: 0, gameTimeouts: 1,
    roundRejects: [], roundResults: [], roundClockTotal: 20, surviveRuleActive: () => false,
    sessionRounds: () => TOTAL_ROUNDS, forced: true, ...over };
  env.lyricModeNow = () => env.forced;
  return new Function("env", "pages", `with (env) { ${src}
    pages.forEach((p) => {
      roundResults.push(!!p);
      if (!p) return;
      if ("forced" in p) env.forced = p.forced;
      if ("clock" in p) env.roundClockTotal = p.clock;
      lyricLineAnswers++;
      noteSungPage({ tier: p.tier || "good", fuzzy: !!p.fuzzy }, { title: p.song, album: p.album }, p.left === undefined ? 12 : p.left);
    });
    return (RUN_STORIES.find((s) => s.test()) || {}).id || null; }`)(env, pages);
}
const line = (i, over = {}) => ({ song: "song " + i, album: STUDIO_ALBUMS[i % 4], ...over });
const run = (n, over) => Array.from({ length: n }, (_, i) => line(i, over));
const end = [null, null];   // two misses to close on, so COMEBACK never answers first

test("an ordinary Lyricist run goes unstamped, where FROM MEMORY used to land", () => {
  assert.equal(stamp([...run(9), ...end]), null);
});
test("each way of singing presses its own stamp", () => {
  assert.equal(stamp([line(0, { tier: "verse" }), ...run(6), ...end]), "whole-verse");
  assert.equal(stamp([...run(5, { tier: "perfect" }), ...end]), "word-perfect");
  assert.equal(stamp([...run(8).map((p, i) => ({ ...p, album: STUDIO_ALBUMS[i] })), ...end]), "full-setlist");
  assert.equal(stamp([...run(6), line(0), line(0), ...end]), "on-repeat");
  assert.equal(stamp([...run(3, { left: 2.9 }), ...run(3), ...end].map((p, i) => p && { ...p, song: "s" + i })), "late-cue");
});
test("WORD PERFECT wants every word spelt right, though the grade forgives a slip", () => {
  assert.equal(stamp([...run(4, { tier: "perfect" }), line(5, { tier: "perfect", fuzzy: true }), ...end]), null);
});
test("each stops one short of its line", () => {
  assert.equal(stamp([...run(4, { tier: "perfect" }), ...end]), null);
  assert.equal(stamp([...run(5, { tier: "perfect" }), line(6), ...end]), null);
  assert.equal(stamp([...run(7).map((p, i) => ({ ...p, album: STUDIO_ALBUMS[i] })), ...end]), null);
  assert.equal(stamp([...run(6), line(0), ...end]), null);
  assert.equal(stamp([...run(3, { left: 3 }), ...end]), null);
});
test("the unreleased shelf is not an album on the setlist", () => {
  assert.equal(stamp([...run(7).map((p, i) => ({ ...p, album: STUDIO_ALBUMS[i] })), line(8, { album: UNRELEASED_ALBUM }), ...end]), null);
});
test("one album's worth of songs never counts as a song on repeat", () => {
  assert.equal(stamp([line(0), line(0), line(0), line(4), ...end]), null);
});
test("a short clock, or none, is never a late cue", () => {
  assert.equal(stamp([...run(4, { left: 1, clock: 5 }), ...end]), null);
  assert.equal(stamp([...run(4, { left: null, clock: 0 }), ...end]), null);
});
test("a long Infinite run pays more for the same stamp", () => {
  const long = [...run(37), line(0, { tier: "verse" }), ...end];
  assert.equal(stamp(long.map((p, i) => p && { ...p, song: "s" + i }), { gameType: "infinite" }), null);
});
test("CLEAN COPY and COMEBACK still come first", () => {
  assert.equal(stamp(run(13, { tier: "verse" }), { gameTimeouts: 0 }), "clean-copy");
  assert.equal(stamp([null, null, null, ...run(6, { tier: "verse" })]), "comeback");
  assert.equal(stamp([null, null, ...run(6, { tier: "verse" })]), "whole-verse", "two misses are not a comeback");
});
test("FROM MEMORY counts only the pages where a title would have done", () => {
  const mixed = { currentMode: {}, forced: false };
  assert.equal(stamp([...run(3), ...end], mixed), "from-memory");
  assert.equal(stamp([...run(6, { forced: true }), ...run(2, { forced: false }), ...end], mixed), null);
});
test("a reopened Daily keeps FROM MEMORY and never takes a sung stamp off the start page's mode", () => {
  assert.equal(stamp([...end], { gameType: "daily", lyricLineAnswers: 3 }), "from-memory");
  assert.equal(stamp([line(0, { tier: "verse", forced: false }), ...end], { gameType: "daily" }), null);
});
