// The pages that open over Stats with a step of browser history of their own: a blot's Songbook, the
// graph's Records, and a punched day's Daily. Driven on a stand-in tab (helpers/tab.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { tab, source } from "./helpers/tab.mjs";

test("browser back off a blot's Songbook is Stats, and then the front page", () => {
  const t = tab();
  t.stats();
  t.env.openSongbook("stats", "evermore");
  assert.deepEqual(t.settle(), ["songbook", "/songbook"]);
  assert.deepEqual(t.back(), ["stats", "/stats"]);
  assert.deepEqual(t.back(), ["start", "/"]);
});

test("the stamp of words on Stats opens the Songbook at Words, and is where back puts the keyboard", () => {
  const t = tab();
  t.stats();
  t.env.openSongbook("stats", undefined, false, null, "words");
  assert.deepEqual([...t.settle(), t.env.songbookTab], ["songbook", "/songbook", "words"]);
  assert.deepEqual(t.back(), ["stats", "/stats"]);
  t.env.openSongbook("stats", "evermore");
  assert.equal(t.env.songbookTab, "songs", "every other door is about her songs");
  assert.match(source, /querySelector\(songbookBackTab === "words" \? "\.stp-ps-door" :/);
});

test("the Songbook's own way back leaves nothing behind for Stats' to trip on", () => {
  const t = tab();
  t.stats();
  t.env.openSongbook("stats", "evermore");
  t.env.closeSongbook();
  assert.deepEqual(t.settle(), ["stats", "/stats"]);
  assert.deepEqual(t.home(), ["start", "/"], "in one press");
});

test("forward returns to the Songbook, which still turns back to Stats", () => {
  const t = tab();
  t.stats();
  t.env.openSongbook("stats", "evermore");
  t.back();
  assert.deepEqual(t.forward(), ["songbook", "/songbook"]);
  t.env.closeSongbook();
  assert.deepEqual(t.settle(), ["stats", "/stats"]);
});

test("a panel opened out of that Songbook keeps the step beneath it", () => {
  const t = tab();
  t.stats();
  t.env.openSongbook("stats", "evermore");
  t.env.routeTo("glossary", "songbook"); t.env.flipAwayToScreen("glossary");
  t.env.backToPlace("songbook");
  assert.deepEqual(t.settle(), ["songbook", "/songbook"]);
  t.env.closeSongbook();
  assert.deepEqual(t.settle(), ["stats", "/stats"]);
  assert.deepEqual(t.home(), ["start", "/"]);
});

test("a reopened Daily goes back to the calendar, both ways, and forward opens it again", () => {
  for (const leave of ["browser", "page"]) {
    const t = tab();
    t.stats();
    t.env.openArchivedDaily("2026-12-16");
    assert.deepEqual(t.settle(), ["results", "/stats"], "it has no address of its own");
    if (leave === "browser") t.back(); else { t.env.closeArchivedDaily(); t.settle(); }
    assert.deepEqual([t.settle()[0], t.env.landed, t.env.archivedDailyDate], ["stats", "2026-12-16", null], leave);
    assert.deepEqual(t.forward(), ["results", "/stats"]);
    assert.deepEqual(t.back(), ["stats", "/stats"]);
    assert.deepEqual(t.home(), ["start", "/"], leave);
  }
});

test("the Songbook opened from the card on Charms goes back to Charms, by either way back, and forward again", () => {
  for (const leave of ["browser", "page"]) {
    const t = tab();
    t.env.routeOpeners.charms();
    t.env.openSongbook("achievements");
    assert.deepEqual(t.settle(), ["songbook", "/songbook"]);
    if (leave === "browser") t.back(); else { t.env.closeSongbook(); t.settle(); }
    assert.deepEqual(t.settle(), ["achievements", "/charms"], leave);
    assert.deepEqual(t.forward(), ["songbook", "/songbook"]);
    assert.equal(t.env.songbookBackTarget, "achievements");
    assert.deepEqual(t.back(), ["achievements", "/charms"]);
    assert.deepEqual(t.back(), ["start", "/"], leave);
  }
});

test("a Songbook opened from anywhere else is still one step of history", () => {
  const t = tab();
  t.env.routeTo("glossary", "start"); t.env.flipAwayToScreen("glossary");
  t.env.openSongbook("glossary");
  assert.equal(t.entries.length, 2);
  assert.deepEqual(t.back(), ["start", "/"]);
});

test("forward, and the way back from a page opened over it, find the Songbook at the place it was left", () => {
  const t = tab();
  t.stats();
  t.env.openSongbook("stats");
  Object.assign(t.env, { songbookTab: "words", sbLetter: "L", sbShow: "short", sbWord: "love", sbVisit: "hiding", sbOpen: new Set(["Lover"]) });
  t.env.renderSongbook();
  const place = () => [t.env.songbookTab, t.env.sbLetter, t.env.sbShow, t.env.sbWord, t.env.sbVisit, ...t.env.sbOpen];
  t.back();
  t.forward();
  assert.deepEqual(place(), ["words", "L", "short", "love", "hiding", "Lover"]);
  t.env.routeTo("glossary", "songbook"); t.env.flipAwayToScreen("glossary");
  t.env.backToPlace("songbook");
  assert.equal(t.env.history.state.at.word, "love", "and its entry says so again");
  t.back();
  t.env.openSongbook("stats", "evermore");
  assert.deepEqual([t.env.songbookTab, t.env.sbWord, t.env.sbVisit, ...t.env.sbOpen], ["songs", "", "all", "evermore"], "a door in starts afresh, and a blot shows the album whole");
});

test("the Daily a covered Songbook asks for turns back to the Songbook, and forward opens it again", () => {
  for (const leave of ["browser", "page"]) {
    const t = tab();
    t.stats();
    t.env.openSongbook("stats");
    t.env.songbookTab = "words"; t.env.renderSongbook();
    t.env.openDailyOffStats("2026-12-16", true);
    assert.deepEqual(t.settle(), ["results", "/songbook"]);
    if (leave === "browser") t.back(); else { t.env.closeArchivedDaily(); t.settle(); }
    assert.deepEqual([...t.settle(), t.env.songbookTab, t.env.archivedDailyDate], ["songbook", "/songbook", "words", null], leave);
    assert.deepEqual(t.forward(), ["results", "/songbook"]);
    assert.ok(t.env.archivedOffBook, "and its stamp still says songbook");
    assert.deepEqual(t.back(), ["songbook", "/songbook"]);
    assert.deepEqual(t.back(), ["stats", "/stats"], "with Stats still beneath it");
  }
});

test("a way home past a page left underneath steps over it", () => {
  // A reload in the Songbook forgets it was opened from Stats; its entry does not.
  const t = tab();
  t.stats();
  t.env.openSongbook("stats", "evermore");
  t.env.songbookBackTarget = "start";
  t.env.closeSongbook();
  assert.deepEqual(t.settle(), ["start", "/"]);
});

test("see the games goes to Records and back, by either way back, and forward again", () => {
  for (const leave of ["browser", "page"]) {
    const t = tab();
    t.stats();
    t.env.openRecords("stats");
    assert.deepEqual(t.settle(), ["records", "/records"]);
    if (leave === "browser") t.back(); else { t.env.closeRecords(); t.settle(); }
    assert.deepEqual(t.settle(), ["stats", "/stats"], leave);
    assert.deepEqual(t.forward(), ["records", "/records"]);
    assert.deepEqual(t.back(), ["stats", "/stats"]);
    assert.deepEqual(t.home(), ["start", "/"], leave);
  }
  const t = tab();
  t.env.openRecords("start");
  assert.equal(t.entries.length, 2, "Records from the front page is one step, as it was");
  t.env.closeRecords();
  assert.deepEqual(t.settle(), ["start", "/"]);
});

test("the stats card on a reopened Daily is the way back to its calendar, not Stats twice over", () => {
  const press = source.match(/\$\("resultsStatsBtn"\)\.addEventListener\("click", \(\) => \{([\s\S]*?)\n  \}\);/)[1];
  const t = tab();
  t.stats();
  t.env.openArchivedDaily("2026-12-16");
  Object.assign(t.env, { score: 9, statsCalendarMonth: null, statsBleedSeq: 0 });
  new Function("env", `with (env) { (() => {${press}})() }`)(t.env);
  assert.deepEqual([...t.settle(), t.env.landed], ["stats", "/stats", "2026-12-16"]);
  assert.deepEqual(t.back(), ["start", "/"], "the first press back is not a dead one");
});

test("a panel opened off a reopened Daily hands the entry back to that day", () => {
  const t = tab();
  t.stats();
  t.env.openArchivedDaily("2026-12-16");
  t.env.openRecords("results");
  assert.deepEqual(t.settle(), ["records", "/records"]);
  t.env.closeRecords();
  assert.deepEqual(t.settle(), ["results", "/stats"]);
  assert.equal(t.env.history.state.daily, "2026-12-16");
  assert.deepEqual(t.back(), ["stats", "/stats"]);
  assert.deepEqual(t.forward(), ["results", "/stats"]);
});

test("a run started off a page over Stats leaves no Stats behind for back to open", () => {
  const t = tab();
  t.stats();
  t.env.openArchivedDaily("2026-12-16");
  t.env.clearRoute();
  t.env.flipInToScreen("game");
  assert.deepEqual(t.settle(), ["game", "/"]);
  t.env.flipInToScreen("start");
  assert.deepEqual(t.stats(), ["stats", "/stats"]);
  assert.deepEqual(t.back(), ["start", "/"], "and Stats opened afterwards is one step from home");
});
