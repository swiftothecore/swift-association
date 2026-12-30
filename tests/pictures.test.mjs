// Taking a picture off the page: the one road out for every copied, shared, and saved picture (offerPicture in js/app.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { sharePicture } from "../js/share.js";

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
  const nodes = { first: button(phone ? "Share" : "Copy"), save: button("Save"), toastLayer: { querySelectorAll: () => (got.failedNote ? [{ querySelector: () => ({ textContent: "The picture wouldn’t save" }) }] : []) } };
  const env = { $: (id) => nodes[id], pictureAtWork: null, UNSAVED: "The picture wouldn’t save", console: { warn() {} }, keepsakeLabel: (btn) => btn.label,
    PICTURE_SAYS: { copied: ["Copied", "Picture copied."], shared: ["Shared", "Picture shared."], saved: ["Saved", "Picture saved."] },
    canSharePictures: () => phone, touchFirst: () => phone, fontFaceCss: async () => "", copyPng,
    downloadPng: downloadPng || (async (draw, name) => { await draw(); got.saved.push(name); }), sharePicture: (png, name, words) => { got.sheet.push([png, name, words]); return sharePicture(); },
    notifyNote: (_, what) => { got.notes.push(what); got.failedNote ||= what === "The picture wouldn’t save"; }, dropToasts: (l) => { if (l.length) got.failedNote = false; },
    sayKept: (w) => got.said.push(w), layPicture: (png, went) => got.laid.push([png, went]), setTimeout: (fn) => got.timers.push(fn) };
  let run = "one";
  const { offerPicture } = lift(APP, ["offerPicture", "takePicture", "setKeepsakeLabel"], env);
  offerPicture("first", "save", () => { if (!run) return null; const mine = run; return { noun: "bracelet", filename: mine + ".png", words: "a line and a link", draw: () => { got.drawn++; return draw(); }, kept: () => got.kept++ }; });
  const press = (which, e = {}) => nodes[which].on.click(e), says = (which) => [nodes[which].label.textContent, nodes[which].attrs["data-state"] || ""];
  return { ...nodes, got, press, says, play: (next) => { run = next; } };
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

test("the line with a shared run says how it went and links to the same thing", () => {
  const { yourTurn, outOf } = new Function("SITE_URL", src.match(/^const yourTurn = [^]*?^const outOf = .*$/m)[0] + "\nreturn { yourTurn, outOf };")("https://x.y");
  const line = (over) => lift(APP, "runWords", { yourTurn, outOf, SITE_URL: "https://x.y", TOTAL_ROUNDS: 13, roundResults: [true, false, true], todayKey: () => "2026-12-28", dailyRunDate: null, focusAlbum: null,
    albumInWords: (a) => (a === "Taylor Swift" ? "her debut album" : a), fmtTimeFine: () => "3:13.35", buildShareString: (d) => `the day ${d}`, friendLink: () => "the friend link", ruthlessCard: null, challengeCard: null,
    CHALLENGE_BY_ID: { "vanishing-word": { id: "vanishing-word", name: "Vanishing Word" } }, currentChallenge: { id: "vanishing-word" }, infiniteVariant: "3lives", ...over }).runWords();
  const game = "Swift to the Song Association";
  assert.equal(line({ gameType: "classic" }), `I got 2 of 13 in ${game}. Your turn: https://x.y`);
  assert.equal(line({ gameType: "classic", roundResults: Array(13).fill(true) }), `I got all 13 in ${game}. Your turn: https://x.y`);
  assert.equal(line({ gameType: "album", focusAlbum: "Taylor Swift" }), `I got 2 of 13 on her debut album in ${game}. Your turn: https://x.y`);
  assert.equal(line({ gameType: "daily" }), "the day 2026-12-28\nthe friend link");
  assert.equal(line({ gameType: "infinite", infiniteVariant: "sudden" }), `I reached page 3 of a Sudden Death run in ${game}. Your turn: https://x.y`);
  assert.equal(line({ gameType: "challenge", challengeCard: { won: false, dark: true } }), `The dark side of Vanishing Word beat me in ${game}. Your turn: https://x.y/dare/vanishing-word`);
  assert.equal(line({ gameType: "ruthless", ruthlessCard: { named: 7, pages: 10, secs: 1, lens: "Chorus" } }), "I named 7 of 10 songs in 3:13.35 in the Ruthless Game, chorus only. Your turn: https://x.y/ruthless");
});

test("what is said about a picture has a line of its own on every page, that an open sheet does not shut", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.indexOf('<p id="keptSr" class="sr-only" role="status">') > html.indexOf("</main>"), "after main, since ink.css counts what stands before it");
  assert.match(src, /el\.matches\("#importFile, #toastLayer, #keptSr"\)/);
});
