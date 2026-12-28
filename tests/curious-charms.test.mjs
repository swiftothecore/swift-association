// The fifteen charms for trying something odd to see whether there is a charm for it.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { curiousLine, backwardsTitle, guestTitle, guestNote, runningCount, CURIOUS_TIMES } from "../js/curious.js";
import { GUEST_TITLES } from "../js/guesttitles.js";
import { guestTitlesOf } from "./helpers/guest-titles.mjs";
import { lift } from "./helpers/lift.mjs";
import { normalizeTitle } from "../js/util.js";
import { ACH_BY_ID, ACH_GROUP_OF, FOUND_KEY, STUDIO_ALBUMS, GRAVEYARD, GUESTS } from "../js/config.js";
import { noteRead, loadMetrics, resetAchievements, resetStatsAll } from "../js/storage.js";

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const songs = JSON.parse(read("data/songs.json")).flatMap((a) => a.songs.map((s) => ({ title: s.title })));
const line = (raw, more) => curiousLine(raw, { name: "Corey", songs, albums: STUDIO_ALBUMS, ...more });

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(i) { return [...this.values.keys()][i] ?? null; }
  getItem(k) { return this.values.get(k) ?? null; }
  setItem(k, v) { this.values.set(k, String(v)); }
  removeItem(k) { this.values.delete(k); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

const IDS = ["submit-own-signature", "submit-delicate-chant", "submit-taylor-swift", "submit-title-backwards",
  "submit-guest-artist-song", "submit-only-punctuation", "submit-i-dont-know", "submit-album-that-is-no-song",
  "find-404-page", "throw-dice-13-times-without-playing", "tap-same-secret-charm-13-times", "visit-every-graveyard-plot",
  "flip-day-and-night-13-times", "search-word-she-never-sang", "read-whole-glossary"];

test("all fifteen are secret, filed, and left out of Is It Over Now?", () => {
  const app = read("js/app.js"), hidden = app.slice(app.indexOf("const HIDDEN_ACH_IDS"), app.indexOf("const META_ACH"));
  for (const id of IDS) {
    assert.ok(ACH_BY_ID[id]?.secret, id);
    assert.ok(ACH_GROUP_OF[id], id);
    assert.ok(!hidden.includes(`"${id}"`), id);
  }
});

test("each typed line earns its own charm and nothing else", () => {
  const only = (raw, id, more) => assert.deepEqual(line(raw, more), id ? [id] : [], raw);
  for (const s of ["corey", " COREY "]) only(s, "submit-own-signature");
  only("corey", null, { name: "" });
  for (const s of ["1, 2, 3, let's go bitch!", "one two three let’s go", "123 LETS GO B****"]) only(s, "submit-delicate-chant");
  only("let's go", null);
  for (const s of ["Taylor Swift", "taylor swift!"]) only(s, "submit-taylor-swift");
  for (const s of ["amrak", "der", "rebmeceD oT kcaB"]) only(s, "submit-title-backwards");
  for (const s of ["?", "...", "😭😭", "!?"]) only(s, "submit-only-punctuation");
  for (const s of ["idk", "I don't know", "no idea", "Help!"]) only(s, "submit-i-dont-know");
  for (const s of ["folklore", "Midnights", "reputation", "1989"]) only(s, "submit-album-that-is-no-song");
  for (const s of ["", "  ", "karma", "Lover", "evermore", "22", "me!", "love"]) only(s, null);
});

test("no real title sets one off, and every title but a palindrome can be turned round", () => {
  for (const { title } of songs) assert.deepEqual(line(title), [], title);
  assert.equal(backwardsTitle("22", songs), null);
  assert.equal(backwardsTitle("em", songs), null);
});

test("on a guest's page her albums are not the joke", () => {
  assert.deepEqual(line("folklore", { guest: true }), []);
});

test("a guest's title counts only when it is not one of hers, and the baked list is current", () => {
  assert.deepEqual([...GUEST_TITLES], guestTitlesOf(normalizeTitle), "run scripts/guests/bake-titles.mjs");
  assert.ok(guestTitle("Espresso", GUEST_TITLES, songs));
  assert.ok(guestTitle("deja vu", GUEST_TITLES, songs));
  assert.ok(!guestTitle("", GUEST_TITLES, songs));
  for (const { title } of songs) assert.ok(!guestTitle(title, GUEST_TITLES, songs), title);
});

test("a guest's song is named, the first line comes first, and none comes twice running", () => {
  const olivia = [{ id: "olivia-rodrigo", name: "Olivia Rodrigo" }], harry = [{ id: "harry-styles", name: "Harry Styles" }];
  const wicked = [{ id: "wicked-soundtrack", name: "Wicked" }];
  const plain = (n) => n.html.replace(/<[^>]+>/g, "");
  const all = (g, opts) => [0, 1, 2, 3, 4].flatMap((last) => [0, 0.25, 0.5, 0.75, 0.99].map((r) => guestNote(g, last, { ...opts, random: () => r })));
  assert.equal(plain(guestNote(olivia)), "Haha, nice try. That's an Olivia Rodrigo song. Name one of Taylor's.");
  assert.equal(plain(guestNote(harry)), "Haha, nice try. That's a Harry Styles song. Name one of Taylor's.");
  assert.equal(new Set(all(olivia).map(plain)).size, 5);
  assert.ok(all(harry).some((n) => plain(n) === "That's Harry Styles. Wrong guy."));
  assert.ok(!all(olivia, { line: true }).some((n) => n.at === 0), "a page that wants a line never asks for a song");
  for (let last = 0; last < 5; last++) for (const r of [0, 0.5, 0.99]) assert.notEqual(guestNote(olivia, last, { random: () => r }).at, last);
  assert.equal(plain(guestNote([...olivia, ...harry])), "Good song. Not Taylor's, though.", "a title two guests share names neither");
  for (const g of GUESTS) assert.equal(all([g]).some((n) => /Wrong (girl|guy)/.test(n.html)), g.id !== "wicked-soundtrack", g.id);
  for (const ids of GUEST_TITLES.values()) for (const id of ids) assert.ok(GUESTS.some((g) => g.id === id), id);
});

test("thirteen running means the same thing thirteen times, and a break starts again", () => {
  const c = runningCount();
  for (let i = 1; i < CURIOUS_TIMES; i++) assert.equal(c.hit("a"), i);
  assert.equal(c.hit("b"), 1);
  assert.equal(c.hit("b"), 2);
  c.clear();
  assert.equal(c.hit("b"), 1);
});

const APP = "../../js/app.js";
test("what was found off the page is handed over once, and waits when it cannot be", () => {
  const env = { FOUND_KEY, FOUND_CHARMS: { lost: "find-404-page", neverSang: "search-word-she-never-sang" }, earnedAchievements: {}, JSON, Object, localStorage };
  let open = false;
  env.unlock = (id) => { if (open) env.earnedAchievements[id] = "now"; };
  const { claimFound } = lift(APP, "claimFound", env);
  localStorage.setItem(FOUND_KEY, JSON.stringify({ lost: true, neverSang: true }));
  claimFound();
  assert.deepEqual(JSON.parse(localStorage.getItem(FOUND_KEY)), { lost: true, neverSang: true });
  open = true;
  claimFound();
  assert.deepEqual(Object.keys(env.earnedAchievements).length, 2);
  assert.equal(localStorage.getItem(FOUND_KEY), null);
  for (const junk of ["", "null", "7", "{"]) { localStorage.setItem(FOUND_KEY, junk); claimFound(); }
  assert.ok(read("404.html").includes(`'${FOUND_KEY}'`), "404.html writes the key as a literal");
});

test("only the player's own setting flips the page", () => {
  const env = { settings: { theme: "light" }, themeFlips: runningCount(), themeFlipSeen: null, CURIOUS_TIMES, got: 0 };
  env.unlock = () => { env.got++; };
  const { countThemeFlip } = lift(APP, "countThemeFlip", env);
  countThemeFlip(false);
  for (let i = 0; i < 40; i++) countThemeFlip(i % 2 === 0);          // the phone's own turning
  assert.equal(env.got, 0);
  countThemeFlip(false);
  for (let i = 1; i <= 13; i++) { env.settings.theme = i % 2 ? "dark" : "light"; countThemeFlip(!!(i % 2)); assert.equal(env.got, i === 13 ? 1 : 0); }
});

test("every plot has an id of its own, and the ledgers survive a stats void and not a charm void", () => {
  assert.equal(new Set(GRAVEYARD.map((g) => g.id)).size, GRAVEYARD.length);
  noteRead("gravesRead", "sacrifice"); noteRead("glossRead", "page");
  resetStatsAll();
  assert.deepEqual(loadMetrics().gravesRead, { sacrifice: true });
  assert.deepEqual(loadMetrics().glossRead, { page: true });
  resetAchievements();
  assert.equal(loadMetrics().gravesRead, undefined);
  assert.equal(loadMetrics().glossRead, undefined);
});

test("every counter is wired to the page it watches", () => {
  const app = read("js/app.js"), body = (name) => app.slice(app.indexOf(`function ${name}(`), app.indexOf("\n}\n", app.indexOf(`function ${name}(`)));
  assert.match(body("renderGlossary"), /watchGlossary\(\)/);
  assert.match(body("renderGraveyard"), /readGrave\(/);
  assert.match(body("applySettings"), /countThemeFlip\(dark\)/);
  assert.match(body("dealRandom"), /diceRefused\.hit\(\)/);
  assert.match(body("startDealt"), /diceRefused\.clear\(\)/);
});
