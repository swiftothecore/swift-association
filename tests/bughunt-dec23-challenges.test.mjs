import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { STUDIO_ALBUMS, NON_ALBUM_TRACKS } from "../js/config.js";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
// A top-level function lifted out of the source by name.
function source(name) {
  const found = app.match(new RegExp(`\\nfunction ${name}\\([^]*?\\n}`));
  assert.ok(found, `missing ${name}`);
  return found[0];
}

// A catalogue where only the long pressing of one song sings the word. The original comes first
// among the songs that don't, so an unshuffled draw reaches for it.
function gridContext() {
  const original = { title: "All Too Well", album: "Red", lyrics: "autumn leaves" };
  const long = { title: "All Too Well (10 Minute Version)", album: "Red", lyrics: "autumn leaves and a keychain" };
  const other = { title: "Red", album: "Red", lyrics: "driving a new car" };
  original._family = original;
  long._family = original;
  other._family = other;
  const ctx = vm.createContext({
    currentWord: "keychain", currentSongs: [long], seaTiles: [], tapTiles: [],
    SEA_GRID_SIZE: 9, shuffle: (list) => list.slice(),
    releasedSongs: () => [original, long, other],
    wordRegex: (w) => new RegExp(`\\b${w}\\b`, "i"), effectiveStrict: () => false,
    seaMinValidNow: () => 1, seaMaxValidNow: () => 1, oddTilesNow: () => 4,
    STUDIO_ALBUMS, NON_ALBUM_TRACKS, clearOfWord: (pool, need) => pool.slice(0, need),
  });
  vm.runInContext(source("oneVersionEach"), ctx);
  return ctx;
}

test("Sea of Songs never seats another pressing of a right song as a decoy", () => {
  const ctx = gridContext();
  Object.assign(ctx, { albumsFirst: () => 0, nearForm: () => "" });
  const tiles = vm.runInContext(`${source("leanSingers")}\n${source("clearOfWord")}\n${source("buildSeaGrid")}\nbuildSeaGrid(); seaTiles;`, ctx);
  assert.deepEqual(Array.from(tiles, (t) => `${t.song.title}:${t.valid}`),
    ["All Too Well (10 Minute Version):true", "Red:false"]);
});

test("Odd One Out never deals a holder's other pressing as the odd one", () => {
  const ctx = gridContext();
  const tiles = vm.runInContext(`${["isAlbumAnswer", "albumsFirst", "leanSingers", "buildOddGrid"].map(source).join("\n")}\nbuildOddGrid(); tapTiles;`, ctx);
  assert.equal(tiles.find((t) => t.correct).song.title, "Red");
});
