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
