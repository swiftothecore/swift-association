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

test("a Songbook opened from anywhere else is still one step of history", () => {
  const t = tab();
  t.env.routeTo("charms", "start"); t.env.flipAwayToScreen("achievements");
  t.env.openSongbook("achievements");
  assert.equal(t.entries.length, 2);
  assert.deepEqual(t.back(), ["start", "/"]);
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
