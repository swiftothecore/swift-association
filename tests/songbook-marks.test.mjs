// The key on a song's lyrics that inks the game's words in it: which words, where each is marked, and when there is no key.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { lift } from "./helpers/lift.mjs";
import { escapeHtml } from "../js/util.js";
import { plainLetters, plainWordRegex, wordRegex } from "../js/match.js";

const APP = "../../js/app.js";
// A sheet of four plain lines, on a book with two words in play.
function sheet({ lines = ["we tried & tried", "trying again", "a red light", "red red"], words = ["try", "red", "ocean"], found = {}, named = {}, title = "Red", unreleased = false, tab = "songs", stored = null } = {}) {
  const els = lines.map((textContent) => ({ textContent, innerHTML: "" })), body = { on: null, html: "", querySelectorAll: () => els, insertAdjacentHTML: (_, html) => { body.html = html; }, classList: { toggle: (_, on) => { body.on = on; } } };
  const key = { classList: { toggle() {} }, setAttribute: (k, v) => { key[k] = v; }, addEventListener: (_, f) => { key.press = f; } }, song = { title }, store = { value: stored };
  const env = { songbookTab: tab, songAgain: () => {}, allSongs: [song], playableWords: words, escapeHtml, plainLetters, plainWordRegex, printedWord: String, sbBox: () => "", sbMarks: null, SB_MARKS_KEY: "k",
    localStorage: { getItem: () => store.value, setItem: (_, v) => { store.value = v; } }, loadSongTally: () => ({ songs: found }), loadWordSongs: () => named,
    songsContainingWord: (w, strict) => { assert.equal(strict, false); return lines.some((l) => wordRegex(w, false).test(l)) ? [song] : []; }, titleSongsForWord: (w, strict) => { assert.equal(strict, false); return w === title.toLowerCase() ? [song] : []; },
    $: (id) => (id === "bookMarksKey" ? key : body) };
  lift(APP, ["layBookMarks", "showBookMarks", "bookMarksOn", "markFirstSung", "seatBookMarks"], env);
  const button = { dataset: { sbSong: title }, isConnected: true, closest: () => (unreleased ? {} : null) };
  env.layBookMarks(button);
  return { env, body, key, store, lines: els.map((e) => e.innerHTML), says: body.html.replace(/<span class="sr-only">.*?<\/span>/, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() };
}

test("a song still hiding shows the words it would answer, each once, and never one in its title", () => {
  const s = sheet();
  assert.match(s.says, /show the word it answers/);
  assert.match(s.lines[0], /^we <span class="bk-word">tried<\/span> &amp; tried$/, "the first time it is sung, with the line left as it was");
  assert.deepEqual(s.lines.slice(1), ["", "", ""]);
  assert.match(sheet({ title: "Other" }).says, /show the 2 words it answers/);
});

test("the quicker match finds what the game's own does, in the same places, on every sheet of hers", () => {
  const json = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8")), words = json("words");
  const text = json("songs").flatMap((a) => a.songs.flatMap((s) => s.sections.flatMap((sec) => sec.lines))).join("\n") + "\nMáry's fiancée, star’s café red\u0301 red";
  const plain = plainLetters(text), found = (from, rx) => [...from.matchAll(new RegExp(rx.source, rx.flags + "g"))].map((m) => [m.index, m[0].length]);
  assert.equal(plain.length, text.length);
  assert.deepEqual(words.filter((w) => /[^\x00-\x7f]/.test(w)), [], "a word with an accent in it needs the game's own");
  // every ninth word, and those with a rule of their own: all 858 agree, and take four seconds to say so
  for (const word of words.filter((w, i) => i % 9 === 0 || /\W/.test(w) || ["star", "red", "two", "gray", "mama"].includes(w)))
    assert.deepEqual(found(plain, plainWordRegex(word)), found(text, wordRegex(word, false)), word);
});

test("a found song shows only the words it was named for", () => {
  const s = sheet({ title: "Other", found: { Other: 3 }, named: { red: { Other: 2 }, try: { Someone: 1 } } });
  assert.match(s.says, /show your word You have named this song for this word\./);
  assert.equal(s.lines[0], "");
  assert.match(s.lines[2], /<span class="bk-word">red<\/span>/);
});

test("there is no key where there is nothing to mark", () => {
  assert.equal(sheet({ title: "Other", found: { Other: 1 } }).body.html, "", "found before the words were kept");
  assert.equal(sheet({ unreleased: true }).body.html, "", "no page is dealt from one");
  assert.equal(sheet({ tab: "guests" }).body.html, "");
});

test("the marks are a dark pen where the browser can't do the sum, and plain ink in high contrast day and night", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  // A pale album's own color, unmixed, all but took the words off the page.
  assert.match(css, /\n  \.song-card \{ --bk-ink: color-mix\(in oklab, var\(--album-color\) 46%, var\(--ink\)\); \}/);
  assert.match(css, /:root body\[data-contrast="high"\] \.song-card \{ --bk-ink: var\(--ink\); \}/, "over the night page's own rule");
});

test("the key starts up, stays the way it was left, and comes back with the browser's forward button", () => {
  const s = sheet();
  assert.deepEqual([s.body.on, s.key["aria-pressed"]], [false, false]);
  s.key.press();
  assert.deepEqual([s.body.on, s.key["aria-pressed"], s.store.value], [true, true, "1"]);
  s.body.html = "";
  s.env.songAgain();
  assert.match(s.body.html, /bookMarksKey/);
  assert.equal(sheet({ stored: "1" }).body.on, true);
});
