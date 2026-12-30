// Taking a picture off the page: the one road out for every copied, shared, and saved picture (offerPicture in js/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { albumLink, dareLink, dareMost, guestLink, infiniteLink } from "../js/sentlinks.js";
import { sharePicture } from "../js/share.js";
import { colorOf, plainHex, rasterisePng } from "../js/pictureframe.js";

const APP = "../../js/app.js", src = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const settled = () => new Promise(setImmediate);
const button = (word) => {
  const label = { textContent: word }, attrs = {};
  return { label, attrs, on: {}, addEventListener(type, fn) { this.on[type] = fn; }, querySelector: () => label,
    getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; } };
};
/* A page with a pair of buttons on it. `phone` can share pictures; the rest is how each way out answers. */
function page({ phone = false, copyPng = async (draw) => { await draw(); }, downloadPng, sharePicture = async () => "shared", draw = async () => "png" } = {}) {
  const got = { said: [], notes: [], laid: [], saved: [], sheet: [], kept: 0, drawn: 0, timers: [], failedNote: false };
  const nodes = { first: button(phone ? "Share" : "Copy"), save: button("Save"), other: button("Copy"), toastLayer: { querySelectorAll: () => (got.failedNote ? [{ querySelector: () => ({ textContent: "The picture wouldn’t save" }) }] : []) } };
  const env = { $: (id) => nodes[id], pictureAtWork: null, lastCopied: null, UNSAVED: "The picture wouldn’t save", console: { warn() {} }, keepsakeLabel: (btn) => btn.label,
    PICTURE_SAYS: { copied: ["Copied", "Picture copied."], shared: ["Shared", "Picture shared."], saved: ["Saved", "Picture saved."] },
    canSharePictures: () => phone, touchFirst: () => phone, fontFaceCss: async () => "", copyPng,
    downloadPng: downloadPng || (async (draw, name) => { await draw(); got.saved.push(name); }), sharePicture: (png, name, words) => { got.sheet.push([png, name, words]); return sharePicture(); },
    notifyNote: (_, what) => { got.notes.push(what); got.failedNote ||= what === "The picture wouldn’t save"; }, dropToasts: (l) => { if (l.length) got.failedNote = false; },
    sayKept: (w) => got.said.push(w), layPicture: (png, went) => got.laid.push([png, went]), setTimeout: (fn) => got.timers.push(fn) };
  let run = "one";
  const { offerPicture } = lift(APP, ["offerPicture", "takePicture", "setKeepsakeLabel"], env);
  const take = () => { if (!run) return null; const mine = run; return { noun: "bracelet", filename: mine + ".png", words: "a line and a link", draw: () => { got.drawn++; return draw(); }, kept: () => got.kept++ }; };
  offerPicture("first", "save", take);
  offerPicture("other", null, take);   // the only button of another picture on the page
  const press = (which, e = {}) => nodes[which].on.click(e), says = (which) => [nodes[which].label.textContent, nodes[which].attrs["data-state"] || ""];
  return { ...nodes, env, got, press, says, play: (next) => { run = next; } };
}

test("a copy says so in the button, aloud, and on the desk, and the button has its word back after", async () => {
  const { got, press, says } = page();
  await press("first");
  assert.deepEqual([says("first"), got.said, got.laid, got.kept, got.drawn], [["Copied", "kept"], ["Picture copied."], [["png", "copied"]], 1, 1]);
  got.timers.at(-1)();
  assert.deepEqual(says("first"), ["Copy", ""]);
});

test("a browser that will not copy saves the picture there was at the press, and a note says why", async () => {
  let refuse;
  const { got, press, says, play } = page({ copyPng: () => new Promise((_, no) => { refuse = no; }) }), pressed = press("first");
  play("two");
  refuse(new Error("denied"));
  await pressed;
  assert.deepEqual([got.saved, says("first"), got.notes, got.said], [["one.png"], ["Saved", "kept"], ["Saved as a picture instead"], []]);
});

test("a held Shift saves from the copy button, and that is no second best", async () => {
  const { got, press } = page();
  await press("first", { shiftKey: true });
  assert.deepEqual([got.saved, got.notes, got.said], [["one.png"], [], ["Picture saved."]]);
});

test("a picture that will not draw fails out loud, and the note goes as soon as one works", async () => {
  let broken = true;
  const { got, press, says, save } = page({ draw: async () => { if (broken) throw new Error("no"); return "png"; } });
  await press("save");
  assert.deepEqual([says("save"), got.failedNote, got.kept, got.laid.length], [["Couldn’t save", "failed"], true, 0, 0]);
  got.timers.at(-1)();
  assert.equal(save.attrs["aria-disabled"], "false");
  broken = false;
  await press("save");
  assert.deepEqual([says("save"), got.failedNote, got.kept], [["Saved", "kept"], false, 1]);
});

test("a second press on a button is dropped, and one on the other waits its turn", async () => {
  let ready;
  const { got, press } = page({ copyPng: () => new Promise((yes) => { ready = yes; }) });
  const all = [press("first"), press("first"), press("save"), press("save")];
  await settled();
  assert.deepEqual(got.saved, []);
  ready();
  await Promise.all(all);
  assert.deepEqual([got.said, got.saved], [["Picture copied.", "Picture saved."], ["one.png"]]);
});

test("a copy asks for the clipboard inside the press, whatever is still being drawn", async () => {
  let ready, asked = 0;
  const { got, press } = page({ copyPng: async (render) => { asked++; await render(); }, draw: () => (got.drawn > 1 ? "png" : new Promise((yes) => { ready = () => yes("png"); })) });
  const saving = press("save");
  await settled();
  const copying = press("first");
  assert.equal(asked, 1, "a browser may refuse one asked for any later");
  await settled();
  assert.equal(got.drawn, 1, "but two pictures are not drawn at once");
  ready();
  await Promise.all([saving, copying]);
  assert.deepEqual([got.said, got.saved, got.drawn], [["Picture saved.", "Picture copied."], ["one.png"], 2]);
});

test("a copy that a later one took the place of says nothing and saves nothing", async () => {
  let refuse;
  const write = (render) => { refuse?.(new Error("another write")); return new Promise((yes, no) => { refuse = no; render().then(yes); }); };   // as Safari does
  let ready;
  const { press, says, got } = page({ copyPng: write, draw: () => (ready ? "png" : new Promise((yes) => { ready = yes; })) });
  const one = press("first");
  await settled();
  await Promise.all([one, press("other")]);
  assert.deepEqual([got.saved, got.notes, got.said, says("first"), says("other")], [[], [], ["Picture copied."], ["Copy", ""], ["Copied", "kept"]]);
});

test("words copied while a picture is still drawing stay on the clipboard", async () => {
  let ready;
  const board = [], { env, press, says, got } = page({ copyPng: async (render) => { board.push(await render()); }, draw: () => new Promise((yes) => { ready = yes; }) });
  const { copyWords } = lift(APP, "copyWords", Object.assign(env, { copyToClipboard: async (text) => { board.push(text); return true; } }));
  const copying = press("first");
  await settled();
  assert.equal(await copyWords("the words"), true);
  ready("png");
  await copying;
  assert.deepEqual([board, says("first"), got.said, got.notes, got.saved], [["the words"], ["Copy", ""], [], [], []], "and the picture's key claims nothing");
});

test("a page with nothing to take yet does nothing", async () => {
  const { got, press, says, play } = page();
  play(null);
  await press("first");
  assert.deepEqual([says("first"), got.drawn], [["Copy", ""], 0]);
});

test("a page that cannot say what its picture is fails like a picture that will not draw", async () => {
  const { got, press, says, play } = page();
  play({ toString() { throw new Error("no"); } });
  await press("first");
  assert.deepEqual([says("first"), got.notes], [["Couldn’t save", "failed"], ["The picture wouldn’t save"]]);
});

test("a phone hands its button back before the share sheet is answered", async () => {
  const answers = [], { got, press, says, first } = page({ phone: true, sharePicture: () => new Promise((yes) => answers.push(yes)) });
  let pressed = press("first");
  await settled();
  assert.deepEqual([says("first"), first.attrs["aria-disabled"], got.sheet], [["Share", ""], "false", [["png", "one.png", "a line and a link"]]]);
  await press("save");
  assert.deepEqual(got.saved, ["one.png"], "a sheet the phone never answers for would shut every picture button on the page");
  got.said.length = got.kept = 0;
  answers[0]("shared"); await pressed;
  assert.deepEqual([says("first"), got.said, got.kept, got.laid], [["Shared", "kept"], ["Picture shared."], 1, []]);
  got.timers.at(-1)();
  pressed = press("first"); await settled(); answers[1]("cancelled"); await pressed;
  assert.deepEqual([says("first"), got.said.length, got.kept], [["Share", ""], 1, 1], "a sheet closed again says nothing and earns nothing");
});

test("a sheet that will not open saves the picture and says so, and a phone never claims a file is kept", async () => {
  const { got, press, says } = page({ phone: true, sharePicture: async () => "failed" });
  await press("first");
  assert.deepEqual([got.saved, says("first"), got.notes], [["one.png"], ["Share", ""], ["The share sheet wouldn’t open"]]);
  await press("save");
  assert.deepEqual([says("save"), got.said, got.laid], [["Save", ""], ["Your phone is saving the picture."], []]);
});

test("the words go with a picture wherever the phone takes the two together, and never cost it the picture", async (t) => {
  const real = Object.getOwnPropertyDescriptor(globalThis, "navigator"), sent = [];
  t.after(() => Object.defineProperty(globalThis, "navigator", real));
  const phone = (canShare, share = async () => {}) => Object.defineProperty(globalThis, "navigator", { configurable: true, value: { canShare, share: async (d) => { await share(d); sent.push([d.files[0].name, d.text]); } } });
  const send = () => sharePicture("png", "a.png", "words");
  phone(() => true); assert.equal(await send(), "shared");
  phone((d) => !d.text); assert.equal(await send(), "shared");
  phone(() => true, async (d) => { if (d.text) throw new TypeError("not both"); }); assert.equal(await send(), "shared");
  assert.deepEqual(sent, [["a.png", "words"], ["a.png", undefined], ["a.png", undefined]]);
  for (const [name, went] of [["AbortError", "cancelled"], ["InvalidStateError", "cancelled"], ["NotAllowedError", "failed"]]) { phone(() => true, async () => { throw new DOMException("", name); }); assert.equal(await send(), went, name); }
});

test("a saved picture is named for what was played, in small letters, digits, and hyphens", () => {
  const { pictureFile, timeInFile } = new Function(src.match(/^const pictureFile = [^]*?^const timeInFile = .*$/m)[0] + "\nreturn { pictureFile, timeInFile };")();
  assert.equal(pictureFile("Beyoncé", "Hard", "9 of 13", "2026-11-17"), "swift-beyonce-hard-9-of-13-2026-11-17.png");
  assert.equal(pictureFile("I’m The Problem & Co.", "", false, null, "won"), "swift-im-the-problem-and-co-won.png");
  assert.deepEqual(["3:13.35", "0:08.06", "7"].map(timeInFile), ["3m13", "0m08", "7"]);
});

test("the line with a shared run says what was done, for somebody who has never seen the game", () => {
  const { yourTurn, outOf, withA, sameWords } = new Function("SITE_URL", "TOTAL_ROUNDS", "namedWords", "roundResults", "noteOwnLink", "sameAddress",
    ["yourTurn", "outOf", "withA", "sameWords"].map((name) => src.match(new RegExp(`^const ${name} = .*$`, "m"))[0]).join("\n") + "\nreturn { yourTurn, outOf, withA, sameWords };")("https://x.y", 13, (got) => `named ${got}.`, [true, false], String, () => "https://x.y/same?c");
  const pages = (right, all = 13) => Array.from({ length: all }, (_, i) => i < right);
  const line = (over) => lift(APP, ["runWords", "infiniteWords", "namedWords", "onHard", "herAlbum", "albumInWords"], { albumLink, guestLink, infiniteLink, plural: (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`, sameAddress: () => "", focusDifficulty: "medium", guestRunId: "olivia-rodrigo",
    currentMode: { id: "medium", label: "Normal" }, yourTurn, outOf, withA, SITE_URL: "https://x.y", roundResults: pages(9), todayKey: () => "2026-12-28", dailyRunDate: null, focusAlbum: null,
    dailyShareText: (d) => `what the tag copies for ${d}`, guestName: () => "Olivia Rodrigo", infiniteVariant: "3lives", ...over }).runWords();
  assert.equal(line({ gameType: "classic" }), "I named a Taylor Swift song for 9 of 13 words. Your turn: https://x.y");
  assert.equal(line({ gameType: "classic", roundResults: pages(13), currentMode: { id: "hard", label: "Hard" } }), "I named a Taylor Swift song for all 13 words, on Hard. Your turn: https://x.y");
  assert.equal(line({ gameType: "classic", roundResults: pages(0), currentMode: { id: "ultra", label: "Ultra" } }), "13 words on Ultra, and I couldn’t name one Taylor Swift song. Your turn: https://x.y");
  assert.match(line({ gameType: "classic", currentMode: { id: "lyricist", lyricOnly: true } }), /^I remembered a Taylor Swift lyric for 9 of 13 words\./);
  for (const [right, says] of [[1, "I named a Taylor Swift song for 1 word."], [0, "1 word, and I couldn’t name a Taylor Swift song for it."]]) assert.ok(line({ gameType: "custom", roundResults: pages(right, 1) }).startsWith(says), "a Custom run can be one page long");
  assert.equal(line({ gameType: "album", focusAlbum: "Taylor Swift" }), "I named a song from Taylor Swift’s debut album for 9 of 13 words. Your turn: https://swiftassociation.com/album/taylor-swift?9-normal");
  assert.match(line({ gameType: "album", focusAlbum: "Lover", roundResults: pages(0) }), /^13 words, and I couldn’t name one song from Taylor Swift’s Lover\./);
  assert.equal(line({ gameType: "guest" }), "I named an Olivia Rodrigo song for 9 of 13 words. Your turn: https://swiftassociation.com/guest/olivia-rodrigo?9-normal");
  assert.equal(line({ gameType: "lineup" }), "I named a song for 9 of 13 words. Your turn: https://x.y", "a lineup is not all hers");
  assert.equal(line({ gameType: "daily" }), "what the tag copies for 2026-12-28", "one text for the tag and the picture");
  assert.equal(line({ gameType: "infinite", infiniteVariant: "sudden" }), "One miss and it’s over. I got to page 13, naming Taylor Swift songs from one word each. See if you can get past it: https://swiftassociation.com/infinite?13-normal-sudden");
  assert.equal(line({ gameType: "infinite", currentMode: { id: "ultra", label: "Ultra" } }), "I got to page 13 on Ultra, naming Taylor Swift songs from one word each. See if you can get past it: https://swiftassociation.com/infinite?13-ultra");
  assert.match(line({ gameType: "infinite", roundResults: pages(0, 3) }), /^3 words, and I couldn’t name one Taylor Swift song\. Your turn: \S+infinite\?3-normal$/);
  assert.match(line({ gameType: "infinite", infiniteVariant: "sudden", roundResults: pages(0, 1), currentMode: { id: "lyricist", lyricOnly: true } }), /I couldn’t remember a Taylor Swift lyric for the first word\..*\/infinite\?1-lyricist-sudden$/);
  assert.equal(line({ gameType: "classic", sameAddress: () => "x", sameWords: () => "its own thirteen" }), "its own thirteen");
  assert.equal(sameWords(), "named 1. Same 13 words, your turn: https://x.y/same?c");
  assert.equal(line({ gameType: "challenge", challengeCard: "the run", currentChallenge: { id: "the-1" }, CHALLENGE_BY_ID: { "the-1": "The 1" }, challengeInvite: (...a) => `a dare: ${a}` }), "a dare: The 1,the run", "the tag's own words");
});

test("a color is read off its own words, and a canvas is asked only about the rest", (t) => {
  assert.deepEqual(["#b23a3a", "#abc", "rgb(1, 2, 3)", "rgba(1, 2, 3, 0.5)", "color(srgb 1 0.5 0 / 0.25)"].map(colorOf), [[178, 58, 58, 1], [170, 187, 204, 1], [1, 2, 3, 1], [1, 2, 3, 0.5], [255, 128, 0, 0.25]]);
  assert.equal(plainHex("color(srgb 0.2 0.4 0.6)", "#000000"), "#336699");
  let pixel = [9, 8, 7, 255];
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, getImageData: () => ({ data: pixel }) }) }) };
  t.after(() => { delete globalThis.document; });
  assert.equal(plainHex("oklch(0.5 0.1 20)", "#43301a"), "#090807");
  pixel = [0, 0, 0, 0];
  assert.deepEqual([plainHex("oklch(0.5 0.1 20)", "#43301a"), plainHex("", "#43301a")], ["#43301a", "#43301a"], "a canvas that says nothing is not black ink");
});

test("a picture that comes out empty is drawn once more, and then fails", async (t) => {
  const file = (w, h) => { const b = new DataView(new ArrayBuffer(33)); b.setUint32(16, w); b.setUint32(20, h); return new Blob([b]); };
  let files, drawn = 0;
  globalThis.Image = class { set src(_) { this.naturalWidth = 20; this.naturalHeight = 10; queueMicrotask(() => this.onload()); } };
  globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage() { drawn++; } }), toBlob(done) { done(files.shift()); } }) };
  t.after(() => { delete globalThis.Image; delete globalThis.document; });
  const good = file(20, 10), svg = '<svg width="10" height="5"></svg>';
  files = [good]; assert.equal(await rasterisePng(svg), good);
  files = [file(1, 1), good]; assert.equal(await rasterisePng(svg), good);
  assert.equal(drawn, 3);
  files = [null, file(1, 1)]; await assert.rejects(rasterisePng(svg), /came out empty/);
});

test("a page from the version before still finishes what it was doing", () => {
  const said = [], env = { resultsSayTimer: 0, $: () => null, sayAfresh: (el) => said.push(el) };
  lift(APP, "sayKept", env).sayKept("Picture copied.");
  assert.deepEqual(said, []);
});

test("what is said about a picture has a line of its own on every page, that an open sheet does not shut", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.indexOf('<p id="keptSr" class="sr-only" role="status">') > html.indexOf("</main>"), "after main, since ink.css counts what stands before it");
  assert.match(src, /el\.matches\("#importFile, #toastLayer, #keptSr"\)/);
});
