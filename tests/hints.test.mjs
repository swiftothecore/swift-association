// The three hints: what each one says, what it does to the page, and what it must never do.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as util from "../js/util.js";
import * as config from "../js/config.js";
import { sleeveName } from "../js/sleeves.js";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const app = read("../js/app.js"), html = read("../index.html"), css = read("../styles.css").replace(/\/\*[^]*?\*\//g, "");
const HINT_SHELVES = new Function(`return ${app.match(/const HINT_SHELVES = (\{[^]*?\});/)[1]}`)();
const mainTitle = new Function(`return ${app.match(/^const mainTitle = (.*);$/m)[1]}`)();
const NAMES = ["hintSaid", "hintTitleShape", "hintAlbumInWords", "albumInWords", "titleWordCount"].filter((n) => new RegExp(`^function ${n}\\(`, "m").test(app));
const page = (env) => lift(APP, NAMES, { ...util, ...config, sleeveName, HINT_SHELVES, mainTitle, phoneViewport: () => false, countWord: (n) => ["", "one", "two", "three", "four"][n] || String(n), hintBudgetLeft: Infinity, albumHintLadder: () => false,
  songCount: (list) => list.length, currentSongs: Array(75).fill({}), roundHintSong: { title: "Cruel Summer", album: "Lover" }, ...env });

test("each hint says in plain words what it changed", () => {
  const said = (hintTier, env) => page({ hintTier, ...env }).hintSaid();
  assert.equal(said(1), "75 songs have it, and any will do. One is from Lover.");
  assert.equal(said(2), "The one from Lover starts with C and is two words long.");
  assert.equal(said(3), "That’s a line from it. The title is two words, starting with C.");
  assert.match(said(1, { roundHintSong: { title: "bad guy", album: "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?" } }), /WHERE DO WE GO\?$/);
  assert.equal(said(2, { roundHintSong: { title: "22", album: "Red" } }), "The one from Red starts with 2 and is one word long.");
});

test("a word only one song has is not one of them", () => {
  const one = (hintTier, env) => page({ hintTier, currentSongs: [{}], ...env }).hintSaid();
  assert.equal(one(1), "Only one song has it, and it’s from Lover.");
  assert.equal(one(2), "It starts with C and is two words long.");
  assert.equal(one(2, { albumHintLadder: () => true }), "Only one song here has it. It starts with C and is two words long.");
});

test("Album Focus goes straight to the title, and counts that album's songs", () => {
  assert.equal(page({ hintTier: 2, albumHintLadder: () => true, currentSongs: Array(10).fill({}) }).hintSaid(),
    "10 songs here have it, and any will do. One starts with C and is two words long.");
});

test("the hint that spends the run's budget says so, unless it was the page's last anyway", () => {
  assert.match(page({ hintTier: 1, hintBudgetLeft: 0 }).hintSaid(), / No more hints this run\.$/);
  assert.doesNotMatch(page({ hintTier: 1, hintBudgetLeft: 1 }).hintSaid(), /No more/);
  assert.doesNotMatch(page({ hintTier: 3, hintBudgetLeft: 0 }).hintSaid(), /No more/);
});

test("every album reads as a name after \"from\"", () => {
  const { hintAlbumInWords: say } = page({ hintTier: 1 });
  assert.equal(say("Taylor Swift"), "her debut album");
  assert.equal(say("Collaborations"), "the collaborations");
  assert.equal(say("Harry Styles"), "the Harry Styles album");
  assert.equal(say("The Tortured Poets Department"), "The Tortured Poets Department");
  assert.ok(say("The Tortured Poets Department", true).length < 20, "a phone's sentence has a line to fit on");
  // A shelf that is not an album has a name of its own here, in every catalogue.
  const shelves = (doc) => doc.map((a) => a.album).filter((a) => /^(Collaborations|Soundtracks|Singles|Christmas Songs|Songs From|Written for|Holiday)/.test(a));
  for (const file of ["../data/songs.json", ...config.GUESTS.map((g) => `../${g.file}`)]) {
    const doc = JSON.parse(read(file));
    for (const album of shelves(Array.isArray(doc) ? doc : doc.albums)) assert.ok(HINT_SHELVES[album], `${file}: ${album}`);
  }
});

test("the first letter is asked for by the line's prompt, and never stands on the line", () => {
  assert.match(app, /`a title starting with \$\{letter\}…`/);
  assert.match(app, /hintTier === 2 && !titleOnlyNow\(\)\s*\? [^\n]*or sing me the line/, "a sung line still counts, and is still asked for");
  assert.doesNotMatch(app + css, /data-ruled/, "and the line is never cut into a piece a word");
});

test("only the prompt's owner writes the hints into the prompt", () => {
  assert.equal(app.match(/\brenderHintPrompt\(/g).length, 2, "its own definition, and renderPromptChrome");
  assert.ok(!/hintBox|hint-tier|hint-chip/.test(app + html + css), "and no panel of clues has come back");
});

test("a page turn takes the last page's hints with it before the new word is written", () => {
  const turn = app.slice(app.indexOf("\nfunction advanceRound("));
  const reset = turn.indexOf("hintTier = 0;"), word = turn.indexOf('$("wordDisplay").textContent = printedWord(currentWord);');
  assert.ok(reset > 0 && reset < word && word < turn.indexOf("renderPromptChrome();"));
});

test("a title is counted without its brackets, and one that starts with The gives the next letter too", () => {
  const shape = (title) => page({ hintTier: 2, roundHintSong: { title } }).hintTitleShape();
  assert.deepEqual(shape("All Too Well (10 Minute Version)"), { letter: "A", words: 3 });
  assert.deepEqual(shape("The Story Of Us"), { letter: "“The\u00a0S”", words: 4 });
  assert.equal(shape("There Goes").letter, "T");
});

test("the last hint's lyric does not sing the title when another will do, and comes tidied", () => {
  const line = (title, currentWord, lyrics) => lift(APP, ["hintLine", "tidyLyric"], { mainTitle, currentWord, roundHintSong: { title, lyrics },
    effectiveStrict: () => true, wordRegex: (w) => new RegExp(`\\b${w}\\b`, "i"), censor: (t) => t,
    extractLineWithWord: (l, w) => l.split("\n").find((x) => new RegExp(`\\b${w}\\b`, "i").test(x)) }).hintLine();
  assert.equal(line("Some Name", "red", "Some name in red\nA red door"), "A red door");
  assert.equal(line("Some Name", "red", "Some name in red"), "Some name in red", "the only line there is");
  assert.equal(line("T", "red", "A red door (A door)"), "A red door");
  assert.equal(line("T", "red", "A door (Red)"), "A door (Red)", "the brackets are what sings it");
  assert.equal(line("T", "red", "Say, \"(One) red (two) door\""), "Say, \"red door\"");
  assert.equal(line("T", "red", "Red, she said\""), "Red, she said");
});
