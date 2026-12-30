import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as L from "../js/sentlinks.js";
import { BONUS_GAMES, BONUS_ROUNDS, CHALLENGES, CHALLENGE_BY_ID, GUESTS, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS } from "../js/config.js";
import { RUTHLESS_LENSES } from "../js/bonus.js";

const WORDS = JSON.parse(readFileSync(new URL("../data/words.json", import.meta.url), "utf8"));
const APP = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const GAME = { words: WORDS, tracks: () => 21 };
// What the pages at each address hand the game: the first name behind the ?, and whatever stood after it.
const DOOR = { dare: "challenge", play: "bonus", word: "sent", album: "album", guest: "guest" };
function open(link) {
  const u = new URL(link), [kind, id] = u.pathname.slice(1).split("/"), rest = u.search.replace("?", "&");
  const query = kind === "ruthless" ? rest.slice(1) : (id ? `${DOOR[kind]}=${id}` : kind) + rest;
  return L.readSent(L.takeSent(new URLSearchParams(query), kind), GAME);
}
const read = (query, panel) => L.readSent(L.takeSent(new URLSearchParams(query), panel), GAME);

test("a challenge's and a bonus game's link come back with the score they were made with", () => {
  assert.equal(L.dareLink("vanishing-word", 11), "https://swiftassociation.com/dare/vanishing-word?11");
  for (const c of CHALLENGES) {
    const of = L.dareMost(c);
    assert.deepEqual(open(L.dareLink(c.id)), { kind: "challenge", id: c.id, got: 0, of });
    assert.deepEqual(open(L.dareLink(c.id, 9)), { kind: "challenge", id: c.id, got: of && 9, of });
    assert.doesNotMatch(L.dareLink(c.id, of + 1), /\?/);
  }
  for (const g of BONUS_GAMES.filter((g) => !g.timed)) assert.deepEqual(open(L.bonusLink(g, 7)), { kind: "bonus", id: g.id, got: L.bonusMost(g) && 7, of: L.bonusMost(g) });
  assert.equal(open(L.dareLink("thirty-one", 31)).got, 31);
});

test("the most a bonus game can score is the game's own figure", () => {
  const names = ["bonusPagePoints", "bonusMaxScore", "bonusTimed", "bonusNet", "bonusOpenEnded"];
  const its = new Function("BONUS_ROUNDS", names.map((n) => APP.match(new RegExp(`^function ${n}\\(.*}$`, "m"))[0]).join("\n") + `\nreturn { ${names} };`)(BONUS_ROUNDS);
  for (const g of BONUS_GAMES) assert.equal(L.bonusMost(g), its.bonusTimed(g) || its.bonusOpenEnded(g) ? 0 : its.bonusMaxScore(g), g.id);
});

test("a time goes with its album or its section, and one nobody could have had is left off", () => {
  for (const album of STUDIO_ALBUMS) assert.deepEqual(open(L.trackLink({ album, total: 21, secs: 112.4 })), { kind: "bonus", id: "track-by-track", sheet: { album, total: 21, secs: 112.4 } });
  assert.equal(L.trackLink({ album: "1989", total: 21, secs: 112.4 }), "https://swiftassociation.com/play/track-by-track?e21.11240");
  assert.equal(open(L.trackLink({ album: "1989", total: 21, secs: 20 })).sheet.secs, 0);
  assert.equal(read("bonus=track-by-track&e19.11240").sheet.secs, 0, "an edition that has changed since");
  assert.equal(read("bonus=track-by-track&e21.1000").sheet.secs, 0);
  assert.equal(read("bonus=track-by-track&z21.11240").sheet, null);
  assert.equal(L.readSent("bonus=track-by-track&e21=", { ...GAME, tracks: () => 0 }).sheet, null);
  // Cut inside its time, a link still says which album or which section it was.
  for (const cut of ["e21.", "e21.1", "e21.112"]) assert.deepEqual(read("bonus=track-by-track&" + cut).sheet, { album: "1989", total: 21, secs: 0 }, cut);
  for (const cut of ["verse-2.", "verse-2.164"]) assert.deepEqual(read(cut, "ruthless"), { kind: "ruthless", lens: "verse-2", label: "Verse 2", secs: 0 }, cut);
  for (const { id, label } of RUTHLESS_LENSES) assert.deepEqual(open(L.lensLink(id, 164.35)), { kind: "ruthless", lens: id, label, secs: 164.35 });
  assert.equal(open(L.lensLink("chorus", 9.99)).secs, 0);
  // Ruthless has a page of its own: anywhere else those are not a link, and there a section that isn't one is that page.
  for (const [query, panel] of [["verse-2.16435", ""], ["dev", "ruthless"], ["outro.16435", "ruthless"], ["constructor", "ruthless"]]) assert.equal(L.takeSent(new URLSearchParams(query), panel), "", query);
});

test("an album, a guest, and an Infinite run come back with their difficulty", () => {
  for (const level of ["relaxed", "easy", "medium", "hard", "ultra", "lyricist"]) {
    for (const album of STUDIO_ALBUMS) assert.deepEqual(open(L.albumLink(album, 11, level)), { kind: "album", album, got: 11, level });
    for (const g of GUESTS) assert.deepEqual(open(L.guestLink(g.id, 0, level)), { kind: "guest", guest: g.id, got: 0, level });
    assert.deepEqual(open(L.infiniteLink(60, level, false)), { kind: "infinite", got: 60, level, variant: "3lives" });
    assert.deepEqual(open(L.infiniteLink(8, level, true)), { kind: "infinite", got: 8, level, variant: "sudden" });
    assert.equal(L.albumLink("Lover", 11, level).split("-")[1], MODES[level].label.toLowerCase(), "as the game says it today");
  }
  for (const bad of ["14-hard", "11-medium", "11-hard-sudden", "11", "-1-hard", "11-HARD", "eleven-hard"]) assert.deepEqual(read("album=lover&" + bad), { kind: "album", album: "Lover", got: null, level: null }, bad);
  assert.equal(read("infinite&0-easy").got, null);
});

test("every word the game deals has an address of its own", () => {
  const links = WORDS.map((w) => L.wordLink(w, WORDS));
  assert.equal(new Set(links).size, WORDS.length);
  for (const [i, link] of links.entries()) {
    assert.match(link, /\/word\/[a-z0-9-]+$/);
    assert.deepEqual(open(link), { kind: "word", word: WORDS[i] });
  }
  assert.equal(L.wordLink("refrigerator", WORDS), "https://swiftassociation.com");
  assert.equal(read("sent=refrigerator"), null);
});

test("a run's own thirteen words come back whole, or not at all", () => {
  const words = WORDS.slice(40, 53), marks = "jafxgbjxldxax", link = L.sameLink({ level: "medium", words, marks, secs: 52 }, WORDS);
  assert.match(link, /\/same\?c-[0-9a-z]{52}-jafxgbjxldxax52$/);
  const run = open(link);
  assert.deepEqual([run.kind, run.level, run.words, run.marks, run.score, run.time], ["same", "medium", words, marks, 9, 52]);
  assert.equal(L.strandMarks(run.results, run.albums), marks);
  assert.equal(open(L.sameLink({ level: "relaxed", words, marks, secs: 0 }, WORDS)).time, null);
  // No two words may share a code, or a friend is dealt a word nobody had.
  assert.equal(new Set(WORDS.map((w) => L.sameLink({ level: "easy", words: [w, ...WORDS.filter((x) => x !== w).slice(0, 12)], marks, secs: 0 }, WORDS).slice(36, 40))).size, WORDS.length);
  for (const none of [{ words: words.slice(1) }, { words: [...words.slice(1), words[1]] }, { words: ["refrigerator", ...words.slice(1)] }, { level: "custom" }]) assert.equal(L.sameLink({ level: "medium", words, marks, secs: 1, ...none }, WORDS), "");
  const raw = link.split("?")[1];
  for (const bad of [raw.slice(0, -4), raw.replace("c-", "g-"), raw.replace(/-..../, "-zzzz"), raw.replace(/-(....)..../, "-$1$1"), raw.toUpperCase(), ""]) assert.equal(read("same&" + bad), null, bad);
});

test("what an app or a chat adds to a link is left where it was, and nothing else is", () => {
  const params = new URLSearchParams("challenge=vanishing-word&11&fbclid=abc&dev");
  assert.deepEqual(L.readSent(L.takeSent(params), GAME), { kind: "challenge", id: "vanishing-word", got: 11, of: TOTAL_ROUNDS });
  assert.equal(params.toString(), "fbclid=abc&dev=");
  assert.equal(read("infinite=&60-easy=").got, 60, "some put an = on the end of a bare name");
  const short = new URLSearchParams("same&c-ocw3cmtvubwz0r3ohbd&fbclid=abc");
  assert.equal(L.readSent(L.takeSent(short), GAME), null);
  assert.equal(short.toString(), "fbclid=abc", "one that lost its end does not leave the rest in the bar");
  for (const cut of ["album=lover&11-har", "guest=beyonce&9-", "infinite&600", "infinite&60-easy-sud", "bonus=track-by-track&e2", "same&c-", "challenge=vanishing-word&113"]) {
    const params = new URLSearchParams(cut + "&fbclid=abc&dev");
    assert.ok(L.readSent(L.takeSent(params), GAME) || cut.startsWith("same"), cut);
    assert.equal(params.toString(), "fbclid=abc&dev=", cut);
  }
  const other = new URLSearchParams("word=love&11");
  assert.equal(L.takeSent(other), "");
  assert.equal(other.toString(), "word=love&11=", "and an address that is nobody's link is not touched");
});

test("nothing an address says is ever handed back", () => {
  for (const door of ["challenge", "bonus", "sent", "album", "guest"]) for (const bad of ["nope", "constructor", "__proto__", "%3Cimg%20onerror%3E", ""]) assert.equal(read(`${door}=${bad}`), null, `${door}=${bad}`);
  for (const bad of ["99", "0", "011", "1e1", "-3", "<b>", "14"]) assert.equal(read("challenge=vanishing-word&" + bad).got, 0, bad);
  assert.equal(L.readSent("", GAME), null);
  assert.equal(L.readSent("a", GAME), null, "a sheet held by an older version of the game");
  assert.equal(CHALLENGE_BY_ID["vanishing-word"].name, "Vanishing Word");
});
