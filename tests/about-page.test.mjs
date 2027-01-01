import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { aboutHTML, ABOUT_DESC, ABOUT_TITLE } from "../js/about.js";
import { MODES, PANEL_ROUTES, STUDIO_ALBUMS } from "../js/config.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const html = aboutHTML("play");

test("the About page lists every difficulty, and what it says about the songs is so", () => {
  for (const { label } of Object.values(MODES)) assert.ok(html.includes(`<dt>${label}</dt>`), label);
  assert.ok(!/undefined|NaN/.test(html + ABOUT_DESC));
  assert.equal(STUDIO_ALBUMS.length, 12, "the page says all twelve studio albums");
  const songs = JSON.parse(read("data/songs.json")).reduce((n, album) => n + album.songs.length, 0);
  assert.ok(songs > 280 && songs < 300, `${songs} songs is not "nearly 300"`);
  for (const [id, { noTitle }] of Object.entries(MODES)) if (id !== "lyricist") assert.equal(!!noTitle, ["medium", "hard", "ultra"].includes(id), `${id} and the word in a title`);
  const daylight = JSON.parse(read("data/songs.json")).flatMap((album) => album.songs).find((song) => song.title === "Daylight");
  assert.match(JSON.stringify(daylight), /\bgolden\b/i, "the example is a right answer");
});

test("a search engine can find the About page and list it", () => {
  assert.equal(PANEL_ROUTES.about, "about");
  assert.ok(ABOUT_TITLE.length <= 60 && ABOUT_DESC.length <= 160, "a search engine cuts a longer one");
  assert.match(read("index.html"), /<details class="foot-about"[^]*?<a href="about">[^]*?<\/details>/);
  assert.ok(read("sitemap.xml").includes("<loc>https://swiftassociation.com/about</loc>"));
});
