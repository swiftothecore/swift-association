import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import * as C from "../js/config.js";
import { DAY_WORDS, printed } from "../.github/build/links.mjs";
import { wordSlug } from "../js/sentlinks.js";

const file = (path) => readFileSync(new URL(`../${path}`, import.meta.url));

test("each link's picture still says what its challenge or bonus game says", () => {
  // Off? The game's words moved on. Draw them again: scripts/ui/picture-review/og/bake.mjs.
  assert.deepEqual(JSON.parse(file(".github/build/drawn.json")), printed(C));
});

test("the pictures are the size and weight an app will draw, and no player ever downloads one", () => {
  const pictures = ["links/daily.jpg", "links/infinite.jpg", ...["dare", "play", "album", "guest", "word"].flatMap((dir) => readdirSync(new URL(`../links/${dir}`, import.meta.url)).map((name) => `links/${dir}/${name}`))];
  // A word with none? Draw it: scripts/ui/picture-review/og/bake.mjs <checkout> words.
  assert.deepEqual(pictures.slice(2).map((p) => p.slice(6, -4)).sort(), [...Object.keys(printed(C)), ...JSON.parse(file("data/words.json")).map((w) => `word/${wordSlug(w)}`)].sort(), "one each, and none left over");
  for (const path of pictures) {
    const jpg = file(path);
    assert.ok(jpg.length < 150 * 1024, `${path} is ${jpg.length} bytes`);
    // The frame header of a progressive JPEG: its height, then its width.
    const at = jpg.indexOf(Buffer.from([0xff, 0xc2]));
    assert.deepEqual([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], [1200, 630], path);
  }
  const worker = file("sw.js").toString(), saved = worker.slice(worker.indexOf("const ASSETS"), worker.indexOf("];", worker.indexOf("const ASSETS")));
  assert.doesNotMatch(saved, /links\/|og-image-play/);
});

test("the front page's picture only ever asks for a word the game deals", () => {
  const words = JSON.parse(file("data/words.json"));
  assert.deepEqual(DAY_WORDS.filter((w) => !words.includes(w)), []);
});

test("the addresses said out loud carry their own words, and lead where they always did", () => {
  for (const stub of ["lyric", "lyrics", "feedback"]) {
    const html = file(`${stub}/index.html`).toString();
    assert.doesNotMatch(html, /Redirecting|http-equiv="refresh"/, stub);
    const image = html.match(/property="og:image" content="https:\/\/swiftassociation\.com\/([^"]+)"/)[1];
    assert.ok(file(image).length, stub);
    assert.match(html, stub === "feedback" ? /location\.replace\('https:\/\/forms\.gle\// : /location\.replace\('\/search\/' \+ location\.search \+ location\.hash\)/);
  }
});
