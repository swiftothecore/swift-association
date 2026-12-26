// What was settled on 2026-12-23 after the fifty-bug hunt.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { normalizeTitle, censorText } from "../js/util.js";
import { hasTaylorsVersion, STUDIO_ALBUMS, UNRELEASED_ALBUM, TITLE_ALIASES } from "../js/config.js";

const APP = "../../js/app.js";
const albums = JSON.parse(readFileSync(new URL("../data/songs.json", import.meta.url), "utf8"));
const songs = albums.flatMap((g) => g.songs.map((s) => ({ ...s, album: g.album })));
const titleIndex = new Map(songs.map((s) => [normalizeTitle(s.title), s]));
for (const [title, list] of Object.entries(TITLE_ALIASES)) {
  for (const a of list) titleIndex.set(normalizeTitle(a), titleIndex.get(normalizeTitle(title)));
}
const VERSION_TAGS = ["taylors version", "taylor version", "tv"].map((t) => t + " from the vault");
const { typedTitleKey, resolveTypedTitle } = lift(APP, ["typedTitleKey", "resolveTypedTitle"], {
  normalizeTitle, titleIndex, hasTaylorsVersion, VERSION_TAGS,
  typedTitleSong: (k) => titleIndex.get(k) || null, typoTitleSong: () => null,
});
const names = (typed) => resolveTypedTitle(typed)?.title ?? null;

test("a re-recorded song answers to its Taylor's Version title", () => {
  assert.equal(names("Love Story (Taylor's Version)"), "Love Story");
  assert.equal(names("love story taylors version"), "Love Story");
  assert.equal(names("Red (Taylor’s Version)"), "Red");
  assert.equal(names("Style TV"), "Style");
  assert.equal(names("Mr. Perfectly Fine (Taylor's Version) (From The Vault)"), "Mr. Perfectly Fine");
  assert.equal(names("All Too Well (10 Minute Version) (Taylor's Version) (From The Vault)"), "All Too Well (10 Minute Version)");
  assert.equal(names("Bad Blood (feat. Kendrick Lamar) (Taylor's Version)"), "Bad Blood (Remix)");
  assert.equal(names("Safe & Sound (Taylor's Version)"), "Safe & Sound");
});
test("a song she never re-recorded has no Taylor's Version", () => {
  for (const t of ["Lover", "willow", "Karma", "Delicate", "Tim McGraw", "Carolina"]) {
    assert.equal(names(t), t);
    assert.equal(names(`${t} (Taylor's Version)`), null, t);
  }
});
test("the list keeps the song while the tag is being typed, and every plain title is left alone", () => {
  assert.equal(typedTitleKey("love story (tay"), "love story");
  assert.equal(typedTitleKey("love story t"), "love story t");
  for (const s of songs) assert.equal(typedTitleKey(s.title), normalizeTitle(s.title));
});

test("Deep Cut counts one song twice, and only on one of the twelve albums", () => {
  const leader = (list) => lift(APP, "deepCutLeader", { currentChallenge: {}, STUDIO_ALBUMS,
    roundResults: list.map(() => true), roundAlbums: list }).deepCutLeader();
  assert.deepEqual(leader([UNRELEASED_ALBUM, UNRELEASED_ALBUM, UNRELEASED_ALBUM, "Red"]), { album: "Red", count: 1 });
  assert.deepEqual(leader(["Red", "Red"]), { album: "Red", count: 2 });
  // Every shelf in the data, so one added later has to be an album before it can win the challenge.
  const shelves = albums.map((g) => g.album);
  const count = shelves.filter((a) => leader(Array(5).fill(a)).count === 5);
  assert.deepEqual(count, STUDIO_ALBUMS);
  assert.equal(count.length, 12);
});

test("the censor takes the words a radio edit would and leaves the mild ones", () => {
  const on = (t) => censorText(t, true);
  assert.equal(on("cock tits hoes thottie retarded"), "c**k t**s h**s t*****e r******d");
  for (const t of ["ready to cock back (ratchet)", "What chick you know got cock, Glocks back?", "cocky", "cockpit", "peacock", "shoes", "dumbass", "badass", "damn", "hell", "titled", "tit for tat"]) assert.equal(on(t), t);
  assert.equal(censorText("cock", false), "cock", "only with the setting on");
});

test("a backup only asks where there is a notebook to lose", () => {
  const asks = (backup, over = {}) => lift(APP, "restoreNeedsAsking", { APP_PREFIX: "swiftSongAssociation.",
    loadHistory: () => [], earnedAchievements: {}, ...over }).restoreNeedsAsking(backup);
  const file = { "swiftSongAssociation.stats": "{}" };
  assert.equal(asks(file), false);
  assert.equal(asks(file, { loadHistory: () => [{}] }), true);
  assert.equal(asks({ other: "x" }, { loadHistory: () => [{}] }), false);
  assert.equal(asks(null, { loadHistory: () => [{}] }), false);
});

test("back from the charms or Challenges finds Mastery where it was left", () => {
  for (const [open, back, target, top] of [["openAchievements", "achievementsBackBtn", "achievementsBackTarget", "achievementsBackScrollY"],
    ["openChallenges", "challengesBackBtn", "challengesBackTarget", "challengesBackScrollY"]]) {
    const window = { scrollY: 1800 }, placed = [];
    const env = { window, [target]: "start", [top]: 0, backWithoutLoop: (_, from) => from, CHALLENGE_BY_ID: {}, backToScreen: (t) => placed.push(t),
      placeWindowAfterTurn: (y) => placed.push(y) };
    const fns = lift(APP, [open, "backToPlace"], env);
    fns[open]("mastery");
    window.scrollY = 40;
    const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
    const wired = app.match(new RegExp(`\\$\\("${back}"\\)\\.addEventListener\\("click", (.+)\\);`))[1];
    new Function("env", `with (env) { (${wired})(); }`)(env);
    assert.deepEqual(placed, ["mastery", 1800]);
  }
});

test("a shelf run's ending lists the stickers it turned up", () => {
  const row = (found) => lift(APP, ["charmsThisRun", "bonusCharmRow"], { newlyUnlocked: [], ACH_BY_ID: {}, earnedAchievements: {},
    foundRecapItems: () => found, foundRecapHTML: (f) => `<found ${f.length}>` }).bonusCharmRow();
  assert.match(row([{}]), /<found 1>/);
  assert.equal(row([]), "");
});

test("the missing page wears the player's own theme", () => {
  const html = readFileSync(new URL("../404.html", import.meta.url), "utf8");
  const src = html.match(/<script>\n\/\/ The player's own theme[\s\S]*?<\/script>/)[0].replace(/<\/?script>/g, "");
  const wears = (settings, systemDark = false) => {
    const at = {};
    new Function("localStorage", "window", "document", src)({ getItem: () => settings && JSON.stringify(settings) },
      { matchMedia: () => ({ matches: systemDark }) },
      { documentElement: { setAttribute: (k, v) => { at[k] = v; } }, querySelector: () => ({ setAttribute() {} }) });
    return at["data-theme"] || "light";
  };
  assert.equal(wears({ theme: "dark" }), "dark");
  assert.equal(wears({ theme: "system" }, true), "dark");
  assert.equal(wears({ theme: "light" }, true), "light");
  assert.equal(wears(null, true), "light");
});
