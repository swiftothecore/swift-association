// The run that finishes the quilt: the whole of it is shown, in the shape its page has room for.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { ALBUM_FOCUS_TARGET, MAST_INKS, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS } from "../js/config.js";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const LAST = "The Tortured Poets Department";

// The page of the run that sewed in the twelfth album, on paper `room` wide.
function finished(room, textSize = "standard") {
  const parts = {}, drawn = [];
  let asked = 0;
  const rec = { diffs: {}, get beaten() { return asked++ > 0; } };   // not sewn in as the run walked in, and sewn in after it
  const env = {
    ALBUM_FOCUS_TARGET, MAST_INKS, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS, MAST_SHUFFLE: "shuffle",
    $: (id) => (parts[id] ??= { style: {}, addEventListener() {} }), document: { querySelector: () => ({}) },
    focusAlbum: LAST, focusDifficulty: "medium", currentMode: { ...MODES.medium }, score: ALBUM_FOCUS_TARGET, hintsUsed: 0, devNoLog: true, roundResults: [],
    loadAlbumFocus: () => Object.fromEntries(STUDIO_ALBUMS.map((a) => [a, { beaten: true }])), albumFocusRecord: () => rec,
    escapeHtml: String, clauseSpans: String, quiltEntry: () => ({}), endInkHTML: () => "", settings: { textSize },
    paperWidth: () => room, quiltPicture: (list, slim) => { drawn.push(slim); return ""; },
  };
  lift("../../js/app.js", ["endAlbumFocus", "runEndHTML", "metaClauses"], env).endAlbumFocus();
  return { html: parts.resultPodium.innerHTML, slim: drawn[0] };
}
const shape = (...a) => { const { html, slim } = finished(...a); return [html.match(/run-end-quilt af-quilt( is-\w+)?/)[1]?.trim() ?? "beside", slim]; };

test("the finished quilt stands beside the words, or over them where the paper is too narrow for both", () => {
  assert.deepEqual(shape(560), ["beside", false], "a computer");
  assert.deepEqual(shape(326), ["is-slim", true], "a phone 390 wide");
  assert.deepEqual(shape(256), ["is-over", false], "a phone 320 wide: the square one, across the page");
  assert.deepEqual(shape(311), ["is-slim", true], "a phone 375 wide");
  assert.deepEqual(shape(311, "large"), ["is-over", false], "and the same phone with large text");
  assert.match(css, /\.run-end:has\(> \.run-end-quilt\.is-over\) \{ flex-direction: column;/);
});

test("an album's long name starts both its lines on one edge", () => {
  assert.match(finished(326).html, new RegExp(`class="podium-title is-long" style="--letters:${LAST.length}">`));
  assert.match(css, /\.run-end \.podium-title\.is-long \{ margin-left: -0\.1em; text-indent: -0\.063em !important; \}/, "over what js/inkedge.js writes on the first line alone");
});

test("a skill and its numbers keep to one line beside a new Mastery level", () => {
  // Three to a row on a computer, each was 180px wide, and the last skill's level went under its number.
  assert.match(css, /\.sr-grid \{ display: grid; grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, calc\(196px \+ 12 \* var\(--text-size-adjust\)\)\), 1fr\)\);/);
});
