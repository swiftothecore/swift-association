// The results page's keys, which spell what they do in the strand's own beads: the two that take the picture, and LINK, which a
// computer has where a phone has the red line. Then the strip that opens the list of pages and folds it back from the same place.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { wordCube, wordInks, wordStrand, wordTurn, wordWidth } from "../js/wordbeads.js";
import { lift } from "./helpers/lift.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const APP = new URL("../js/app.js", import.meta.url), app = read("js/app.js"), html = read("index.html"), css = read("styles.css");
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

test("LINK hangs on a chain, with no cord and no bead at either end", () => {
  const svg = wordStrand("LINK", { u: "t" });
  assert.equal(letters(svg), "LINK");
  assert.equal(cubes(svg), 4);
  assert.ok(!svg.includes("wk-end"));
  assert.equal(svg.match(/url\(#tsteel\)/g).length, 4, "two links lie flat on each side");
  assert.equal(svg.match(/url\(#tedge\)/g).length, 7, "two stand on edge on each side, and one shows between each two cubes");
  assert.ok(!wordStrand("COPY", { u: "t", ends: ["#a32a2a", "#70add4"] }).includes("tsteel"));
});

test("a word turns into one of its own length, whatever the press came to", () => {
  for (const word of ["COPY", "LINK", "SAVE", "SHARE"]) for (const how of ["kept", "saved", "failed"]) assert.equal([...wordTurn(word, how)].length, word.length, `${word} ${how}`);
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
function painted(results, albums, opts = {}, { linked = false, same = "" } = {}) {
  const row = Object.assign(el(), { parentElement: { classList: { toggle: (name, on) => { row[name] = on; } } } }), btn = () => { const strand = { innerHTML: "", cubes: Array.from({ length: 4 }, () => ({ innerHTML: "" })), querySelectorAll() { return this.cubes; } }, cap = { textContent: "" };
    return Object.assign(el(), { strand, cap, closest: () => row, querySelector: (q) => (q === ".wk-strand" ? strand : cap) }); };
  const node = { saveBraceletBtn: btn(), downloadBraceletBtn: btn(), linkRunBtn: btn() }, said = [], timers = [], press = { ok: true };
  node.linkRunBtn.addEventListener = (_, fn) => { press.link = fn; };
  const WORD_KEY_SAYS = new Function(`return ${app.match(/^const WORD_KEY_SAYS = (.*);$/m)[1]}`)();
  const api = lift(APP, ["paintWordKeys", "setKeepsakeLabel", "wireSend"], { hasLinkKey: () => linked, sameAddress: () => same, TOTAL_ROUNDS: 13, scrapSends: () => false,
    copyToClipboard: async (text) => { press.copied = text; return press.ok; }, sayKept: (words) => said.push(words), setTimeout: (fn) => timers.push(fn), keepsakeLabel: (b) => b.cap, $: (id) => node[id], albumPalette: () => ({ Red: "#a32a2a", Lover: "#c4649a" }), wordKeyStrings: 0,
    WORD_KEY_SAYS, WORD_TURN_MS: 240, WORD_STEP_MS: 60,
    wordCube: (_, c) => c, wordInks, wordStrand, wordTurn, wordWidth, motionReduced: () => true, animInstant: () => false, clearTimeout() {} });
  api.paintWordKeys(results, albums, opts);
  return { ...node, row, api, said, timers, press, spelled: (b) => b.strand.cubes.map((c) => c.innerHTML).join("") };
}

test("a press is spelled out on the button and said under it, and then taken back", () => {
  const { saveBraceletBtn: copy, downloadBraceletBtn: save, row, api, spelled } = painted([true, false, true, true], ["Red", "Lover", "Lover", "Lover"]);
  assert.equal(row.style.vars["--named"], "#c4649a");
  api.setKeepsakeLabel(copy, "Copying…", "busy");
  assert.deepEqual([copy.attrs["data-state"], copy.cap.textContent, spelled(copy)], ["busy", "drawing it…", ""]);
  api.setKeepsakeLabel(copy, "Copied", "kept");
  assert.deepEqual([spelled(copy), copy.cap.textContent], ["DONE", "copied, now paste it"]);
  api.setKeepsakeLabel(copy, "anything", "");
  assert.deepEqual([spelled(copy), copy.cap.textContent, copy.attrs["data-state"]], ["COPY", "the picture", undefined]);
  api.setKeepsakeLabel(copy, "Saved", "kept");
  assert.deepEqual([spelled(copy), copy.cap.textContent], ["KEPT", "in your downloads"], "a browser that would only save it never says it was copied");
  api.setKeepsakeLabel(save, "Couldn’t save", "failed");
  assert.deepEqual([spelled(save), save.cap.textContent], ["OOPS", "press it once more"]);
});

test("LINK says what it copies, how that went, and nothing more once it is over", async () => {
  const { linkRunBtn: link, row, api, spelled, said, timers, press } = painted([true], ["Red"], {}, { linked: true, same: "https://x.y/same?c" });
  assert.equal(row["has-link"], true);
  assert.deepEqual([link.cap.textContent, link.attrs["aria-label"]], ["the same 13 words", "Copy a link to the same 13 words"]);
  let kept = 0;
  api.wireSend(link, () => "the words", { copied: "Copied", failed: "Didn’t copy", kept: () => kept++ });
  await press.link();
  assert.deepEqual([press.copied, spelled(link), link.cap.textContent, said.pop(), kept], ["the words", "DONE", "copied, now paste it", "Copied. Paste it to a friend.", 1]);
  timers.pop()();
  assert.deepEqual([spelled(link), link.cap.textContent, link.attrs["data-state"]], ["LINK", "the same 13 words", undefined]);
  press.ok = false;
  await press.link();
  assert.deepEqual([spelled(link), link.cap.textContent, said.pop(), kept], ["OOPS", "it didn’t copy", "The copy didn’t work.", 1]);
  assert.equal(painted([true], ["Red"], {}, { linked: true }).linkRunBtn.cap.textContent, "words for a friend");
  const without = painted([true], ["Red"]);
  assert.deepEqual([without.row["has-link"], without.linkRunBtn.strand.innerHTML], [false, ""], "the next run takes it away");
});

// The device, the run, and whether the two of them come to LINK, by the game's own rule.
const RULE = app.slice(app.indexOf("const LINK_RUNS ="), app.indexOf("// The red line itself"));
const rule = (env) => new Function("env", `with (env) { ${RULE} return { hasLinkKey, linkWords }; }`)(env);

test("a finished run has the key or the red line, one of the two and never both", () => {
  for (const touch of [false, true]) {
    for (const gameType of ["classic", "infinite", "album", "guest"]) assert.equal(rule({ touchFirst: () => touch, gameType }).hasLinkKey(), !touch, `${gameType}, touch ${touch}`);
    for (const gameType of ["daily", "challenge", "custom", "lineup", "ruthless"]) assert.equal(rule({ touchFirst: () => touch, gameType }).hasLinkKey(), false, gameType);
  }
  assert.ok(!/canShare/.test(RULE.replace(/\/\/.*$/gm, "")), "a Mac's browser can have a share sheet, and a phone's can have none");
  assert.deepEqual(app.match(/^.*= sendLineHTML\(.*$/gm).map((l) => l.trim().slice(0, 32)), ["if (dare && !hasLinkKey()) told.", "if (dare && !hasLinkKey()) told."], "every red line asks the same rule");
});

test("LINK copies the red line's words where it stands in for it, and the run's own anywhere else", () => {
  const words = (dare) => rule({ touchFirst: () => false, gameType: "album", finishedStrand: { opts: { dare } }, runWords: () => "the run" }).linkWords();
  assert.deepEqual([words(() => "the dare"), words(null), words()], ["the dare", "the run", "the run"]);
  for (const [end, says] of [["endAlbumFocus", "albumDare(album, got, diff)"], ["endGuest", "guestDare(g, got, diff)"]]) {
    const body = app.slice(app.indexOf(`function ${end}() {`));
    assert.ok(body.slice(0, body.indexOf("\n}\n")).includes(`const got = score, dare = got ? () => ${says} : null;`), end);
    assert.match(body.slice(0, body.indexOf("\n}\n")), /renderFinishedBracelet\([^;]*, dare \}\);[^]*wireSend\(document\.querySelector\("#resultPodium \.run-send"\), dare\);/, end);
  }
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
  for (const name of ["Copy the picture", "Save the picture"]) assert.ok(html.includes(`aria-label="${name}"`), name);
  assert.match(html, /role="group" aria-label="Send this run or keep it">\s*<button id="saveBraceletBtn"[^]*?<button id="linkRunBtn" class="word-key is-link" type="button">[^]*?<button id="downloadBraceletBtn"/);
  assert.match(css, /\.token-tk, \.word-key, [^{]*:focus-visible \{ outline: 1\.5px dashed/);
  assert.match(css, /\.pages-fold:focus-visible > span::before/);
});
