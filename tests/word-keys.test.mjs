// The results page's two picture buttons, which spell what they do in the strand's own beads, and the strip that opens
// the list of pages and folds it back from the same place.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wordCube, wordInks, wordStrand, wordTurn, wordWidth } from "../js/wordbeads.js";
import { lift } from "./helpers/lift.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const APP = new URL("../js/app.js", import.meta.url), html = read("index.html"), css = read("styles.css");
const cubes = (svg) => svg.match(/class="wk-cube"/g).length;
const letters = (svg) => [...svg.matchAll(/fill="#2b2722" class="b-cube-text">(.)<\/text>/g)].map((m) => m[1]).join("");

test("each word is strung a letter to a cube, between two beads", () => {
  for (const word of ["COPY", "SAVE", "SHARE"]) {
    const svg = wordStrand(word, { u: "t", ends: ["#a32a2a", "#70add4"] });
    assert.equal(letters(svg), word);
    assert.equal(cubes(svg), word.length);
    assert.equal(svg.match(/class="wk-end"/g).length, 2);
    assert.match(svg, new RegExp(`viewBox="0 0 ${wordWidth(word).toFixed(2)} `));
  }
});

test("a word turns into one of its own length, whatever the press came to", () => {
  for (const word of ["COPY", "SAVE", "SHARE"]) for (const how of ["kept", "saved", "failed"]) assert.equal([...wordTurn(word, how)].length, word.length, `${word} ${how}`);
  assert.match(wordCube("t", "♥"), /fill="#b3262e"/);
  assert.ok(!/<text[^>]*>♥/.test(wordCube("t", "♥")), "the heart is drawn: the lettering's font has none");
});

test("the card is the colour there was most of, and the end beads are the others", () => {
  assert.deepEqual(wordInks(["#1", "#2", "#2", "#3"]), { card: "#2", first: ["#1", "#3"], second: ["#1", "#3"] });
  assert.equal(wordInks(["#1", "#2"]).card, "#1", "the first to get there, on a tie");
  assert.deepEqual(wordInks(["#1", "#1"]), { card: "#1", first: ["#1", "#1"], second: ["#1", "#1"] });
  assert.equal(wordInks([]).card, null);
});

const el = () => ({ dataset: {}, style: { vars: {}, setProperty(k, v) { this.vars[k] = v; }, removeProperty(k) { delete this.vars[k]; } }, attrs: {},
  setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } });
function painted(results, albums, opts = {}) {
  const row = el(), btn = () => { const strand = { innerHTML: "", cubes: Array.from({ length: 4 }, () => ({ innerHTML: "" })), querySelectorAll() { return this.cubes; } }, cap = { textContent: "" };
    return Object.assign(el(), { strand, cap, closest: () => row, querySelector: (q) => (q === ".wk-strand" ? strand : cap) }); };
  const node = { saveBraceletBtn: btn(), downloadBraceletBtn: btn() };
  const api = lift(APP, ["paintWordKeys", "setKeepsakeLabel"], { keepsakeLabel: (b) => b.cap, $: (id) => node[id], albumPalette: () => ({ Red: "#a32a2a", Lover: "#c4649a" }), wordKeyStrings: 0,
    WORD_KEY_SAYS: { Copied: ["kept", "copied, now paste it"], Saved: ["saved", "in your downloads"], Shared: ["kept", "shared"] }, WORD_TURN_MS: 240, WORD_STEP_MS: 60,
    wordCube: (_, c) => c, wordInks, wordStrand, wordTurn, wordWidth, motionReduced: () => true, animInstant: () => false, clearTimeout() {} });
  api.paintWordKeys(results, albums, opts);
  return { ...node, row, api, spelled: (b) => b.strand.cubes.map((c) => c.innerHTML).join("") };
}

test("a press is spelled out on the button and said under it, and then taken back", () => {
  const { saveBraceletBtn: copy, downloadBraceletBtn: save, row, api, spelled } = painted([true, false, true, true], ["Red", "Lover", "Lover", "Lover"]);
  assert.equal(row.style.vars["--named"], "#c4649a");
  api.setKeepsakeLabel(copy, "Copying…", "busy");
  assert.deepEqual([copy.attrs["data-state"], copy.cap.textContent, spelled(copy)], ["busy", "drawing it…", ""]);
  api.setKeepsakeLabel(copy, "Copied", "kept");
  assert.deepEqual([spelled(copy), copy.cap.textContent], ["DONE", "copied, now paste it"]);
  api.setKeepsakeLabel(copy, "anything", "");
  assert.deepEqual([spelled(copy), copy.cap.textContent, copy.attrs["data-state"]], ["COPY", "picture for a friend", undefined]);
  api.setKeepsakeLabel(copy, "Saved", "kept");
  assert.deepEqual([spelled(copy), copy.cap.textContent], ["KEPT", "in your downloads"], "a browser that would only save it never says it was copied");
  api.setKeepsakeLabel(save, "Couldn’t save", "failed");
  assert.deepEqual([spelled(save), save.cap.textContent], ["OOPS", "press it once more"]);
});

test("a run that named nothing takes the colours of the pages it missed", () => {
  assert.equal(painted([false, false], ["Red", "Red"]).row.style.vars["--named"], "#a32a2a");
  assert.equal(painted([false], [null]).row.style.vars["--named"], undefined);
});

test("the strip over the list opens it and folds it back from the top", () => {
  const span = { textContent: "" }, guide = Object.assign(el(), { querySelector: () => span }), sheet = { hidden: true };
  const { setBraceletMemoryOpen } = lift(APP, "setBraceletMemoryOpen", { $: (id) => (id === "braceletGuide" ? guide : sheet) });
  guide.dataset.pages = "13";
  setBraceletMemoryOpen(false); assert.equal(span.textContent, "look back at the 13 pages");
  setBraceletMemoryOpen(true); assert.deepEqual([span.textContent, sheet.hidden, guide.attrs["aria-expanded"]], ["fold the pages", false, "true"]);
  guide.dataset.pages = "1";
  setBraceletMemoryOpen(false); assert.equal(span.textContent, "look back at the page");
  assert.ok(html.indexOf('id="braceletGuide"') < html.indexOf('id="braceletMemory"'), "it stands over the sheet");
  assert.ok(!/\.pages-fold\[aria-expanded="true"\][^{]*\{[^}]*display: none/.test(css), "and stays there while the sheet is open");
});

test("the buttons are read aloud by what they do, and the keyboard marks each for what it is", () => {
  for (const name of ["Copy picture for a friend", "Save picture to keep"]) assert.ok(html.includes(`aria-label="${name}"`), name);
  assert.match(css, /\.token-tk, \.word-key, [^{]*:focus-visible \{ outline: 1\.5px dashed/);
  assert.match(css, /\.pages-fold:focus-visible > span::before/);
});
