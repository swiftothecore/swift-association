import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function harness(extra = {}) {
  const context = vm.createContext({
    TOTAL_ROUNDS: 13, MODE_ORDER: ["medium"], MODES: { medium: { label: "Normal" }, hard: { label: "Hard" } }, currentMode: { id: "medium" }, gameType: "classic", CTA_ARROW: "NEXT",
    STATS_MONTHS: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"], window: { innerWidth: 1440 },
    localDayKeyOf: (d) => String(d).slice(0, 10), todayKey: () => "2026-12-24", fmtN: String, tapTip: () => "", loadSongTally: () => ({ misses: { love: 3 } }), nemesisWord: () => ({ key: "love", count: 3, again: false }),
    settings: { hideDailyScore: false, textSize: "standard" }, STATS_TREND: { up: "UP", down: "DOWN" },
    loadHistory: () => [], statsTape: () => "", statsTicketHTML: () => "TICKET",
    statsBestSetDate: () => null, pad3: String, statsStaffSVG: () => "STAFF",
    statsGraphSVG: (_, score) => score == null ? "GRAPH" : `THIS GAME ${score}`,
    statsClippingHTML: () => "NEMESIS",
    dailyPlayedDates: () => ({}), loadDailyResult: () => null, statsVoidedAt: () => null,
    ...extra,
  });
  for (const name of ["statsHistory", "recentGames", "statsMostlyRange", "topTallyEntry", "statsNote", "statsGistHTML", "statsNemesis", "statsNemesisHTML", "statsStripDates", "statsLatelyLine",
    "statsGameHTML", "statsSealedDailyDates", "statsLifetimeHTML", "statsDailyPassHTML", "shiftMonthKey", "statsBlotterHTML"]) {
    const match = source.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`));
    assert.ok(match, name);
    vm.runInContext(match[0], context);
  }
  return context;
}
const stats = { played: 5, totalScore: 30, best: 13, bestInRow: 13,
  scoreCounts: Array.from({ length: 14 }, (_, n) => n === 0 ? 2 : [7, 10, 13].includes(n) ? 1 : 0) };

test("unfinished-only notebooks have a distribution but no empty recent-score strip", () => {
  const c = harness();
  const html = c.statsGameHTML(stats, "all", true, null, 572);
  assert.match(html, /GRAPH/);
  assert.doesNotMatch(html, /stp-staff|last 0|lately/);
});

test("finishing three games after partial runs does not invent an improving trend", () => {
  const c = harness({ loadHistory: () => [7, 13, 10].map((s) => ({ s, t: "classic", m: "medium", d: "2026-12-20" })) });
  const html = c.statsGameHTML(stats, "all", true, null, 572);
  assert.match(html, /Last 3 finished Classic scores, 20 DEC, oldest first: 10, 13, 7/);
  assert.doesNotMatch(html, /lately|stp-up/);
});

test("a run on a friend's thirteen words is on none of the charts, as it is not on the board", () => {
  const c = harness({ loadHistory: () => [{ s: 13, sw: 1 }, { s: 7 }, { s: 9 }].map((h) => ({ ...h, t: "classic", m: "medium", d: "2026-12-20" })) });
  assert.deepEqual(Array.from(c.recentGames("all"), (h) => h.s), [9, 7]);
});

test("a trend compares completed scores even when abandoned runs lower the lifetime average", () => {
  const c = harness({ loadHistory: () => Array.from({ length: 15 }, () => ({ s: 10, t: "classic", m: "medium", d: "2026-12-20" })) });
  const html = c.statsGameHTML({ ...stats, played: 30 }, "all", true, null, 572);
  assert.match(html, /lately <b>10.0/);
  assert.doesNotMatch(html, /stp-up|stp-down/);
});

test("the trend never points away from the average the card prints", () => {
  const log = (recent, before) => () => [...Array(12).fill(recent), ...Array(12).fill(before)].map((s) => ({ s, t: "classic", m: "medium", d: "2026-12-20" }));
  // Lately 9 is down on the log's own 10.5 and still up on a lifetime average of 6 dragged down by old quits.
  const card = (recent, before, avg) => harness({ loadHistory: log(recent, before) })
    .statsGameHTML({ ...stats, played: 10, totalScore: avg * 10 }, "all", true, null, 572);
  assert.doesNotMatch(card(9, 12, 6), /stp-up|stp-down/);
  assert.match(card(9, 6, 7), /stp-up/);
  assert.match(card(6, 9, 8), /stp-down/);
});

test("each Classic piece says whose games it counts", () => {
  const c = harness({ loadHistory: () => [7, 13].map((s) => ({ s, t: "classic", m: "hard", d: "2026-12-20" })) });
  assert.match(c.statsGameHTML(stats, "all", true, null, 572), /the Classic gist[\s\S]*last 2 Classic games, <span>20 DEC[\s\S]*every Classic game, by score/);
  assert.match(c.statsGameHTML(stats, "hard", false, null, 572), /the Hard gist[\s\S]*last 2 Hard games[\s\S]*every Hard game, by score/);
});

test("the strip dates its games, with a year only on a first day from another one", () => {
  const c = harness(), games = (...days) => days.map((d) => ({ s: 9, d }));
  assert.equal(c.statsStripDates(games("2026-12-06", "2026-12-23")), "6 DEC to 23 DEC");
  assert.equal(c.statsStripDates(games("2025-12-06", "2026-01-02")), "6 DEC 2025 to 2 JAN");
  assert.equal(c.statsStripDates(games("2026-12-23", "2026-12-23")), "23 DEC");
  assert.equal(c.statsStripDates(games("2026-12-23")), "");
});

test("one game draws no line graph, and only a clean sheet averages 13", () => {
  const c = harness({ loadHistory: () => [{ s: 9, t: "classic", m: "medium", d: "2026-12-20" }] });
  assert.doesNotMatch(c.statsGameHTML(stats, "all", true, null, 572), /stp-staff/);
  const counts = (twelves, perfect) => Array.from({ length: 14 }, (_, n) => n === 12 ? twelves : n === 13 ? perfect : 0);
  const avg = (twelves, perfect) => c.statsGameHTML({ played: twelves + perfect, totalScore: twelves * 12 + perfect * 13, best: 13, bestInRow: 13,
    scoreCounts: counts(twelves, perfect) }, "all", true, null, 572).match(/avg <b>([\d.]+)/)[1];
  assert.equal(avg(1, 40), "12.9");
  assert.equal(avg(0, 41), "13.0");
});

test("Daily, Infinite and sandbox results never mark a Classic histogram bar", () => {
  const c = harness();
  for (const type of ["daily", "infinite", "challenge", "custom", "album", "guest", "ruthless", "lineup"]) {
    c.gameType = type;
    assert.doesNotMatch(c.statsGameHTML(stats, "all", true, 13, 572), /THIS GAME/, type);
  }
  c.gameType = "classic";
  assert.match(c.statsGameHTML(stats, "all", true, 13, 572), /THIS GAME 13/);
  assert.doesNotMatch(c.statsGameHTML(stats, "hard", false, 13, 572), /THIS GAME/);
});

test("sealed Daily detection covers earlier unrevealed days until each has been opened", () => {
  const saved = { "2026-11-03": { revealed: true }, "2026-11-04": {} };
  const c = harness({ settings: { hideDailyScore: true }, dailyPlayedDates: () => ({ "2026-11-03": 13, "2026-11-04": 7 }),
    loadDailyResult: (key) => saved[key] });
  assert.equal(JSON.stringify(c.statsSealedDailyDates()), '["2026-11-04"]');
  saved["2026-11-04"].revealed = true;
  assert.equal(c.statsSealedDailyDates().length, 0);
});

test("sealed lifetime figures and nemesis cannot reveal a Daily by their changes", () => {
  const c = harness({ loadMetrics: () => ({}), effectiveDailyStreak: () => ({}), todayKey: () => "2026-11-04" });
  c.statsDailyPassHTML = (_, dates) => `PASS ${dates.length}`;
  const html = c.statsLifetimeHTML(572, ["2026-11-04"]);
  assert.match(html, /Albums, stamps, and songs found stay covered/);
  assert.match(html, /data-daily-date="2026-11-04"/);
  assert.match(html, /PASS 1/);
  assert.doesNotMatch(c.statsGameHTML(stats, "all", true, null, 572, true), /NEMESIS/);
});

test("a sealed perfect Daily keeps both its punch and its lifetime star total covered", () => {
  const c = harness({ todayKey: () => "2026-11-04", statsCalendarMonth: null,
    MONTH_NAMES: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    settings: { hideDailyScore: true }, dailyPlayedDates: () => ({ "2026-11-04": 13 }),
    dailyTotals: () => ({ played: 1, perfect: 1 }), earliestPlayedMonth: () => "2026-11",
    dailyPunchSVG: (star) => star ? "STAR" : "ROUND", monthPunched: () => null, CTA_ARROW: "NEXT", BACK_ARROW: "PREV" });
  const streak = { current: 1, best: 1, lastPlayed: "2026-11-04" };
  const hidden = c.statsDailyPassHTML(streak, ["2026-11-04"]);
  assert.match(hidden, /November 4, sealed, reopen/);
  assert.match(hidden, /stars<\/dt><dd[^>]*>\?/);
  assert.doesNotMatch(hidden, /STAR/);
  c.loadDailyResult = () => ({ revealed: true });
  const opened = c.statsDailyPassHTML(streak, []);
  assert.match(opened, /STAR/);
  assert.match(opened, /stars<\/dt><dd>1/);
});

test("album discoveries expose named keyboard controls and give Large text room", () => {
  const c = harness({ statsBlotUid: 0, fnv1a: () => 1, mulberry32: () => () => 0.5,
    blotF: (n) => n.toFixed(1), blotPencilRing: () => "", albumColor: () => "#abc",
    escapeHtml: (s) => s, STATS_ALBUM_SHORT: {} });
  const order = ["Taylor Swift", "Fearless", "Speak Now", "Red"];
  const total = Object.fromEntries(order.map((a) => [a, 17]));
  const standard = c.statsBlotterHTML(order, {}, total, 326, true);
  assert.equal((standard.match(/role="button" tabindex="0"/g) || []).length, 4);
  assert.match(standard, /aria-label="Taylor Swift: 0 of 17 songs found. Open album in songbook"/);
  assert.match(standard, /data-columns="4"/);
  c.settings.textSize = "large";
  assert.match(c.statsBlotterHTML(order, {}, total, 256, true), /data-columns="3"/);
  assert.match(c.statsBlotterHTML(order, {}, total, 326, true), /data-columns="4"/, "at three across the sixteenth album sat alone");
});

test("resizing redraws the current view once and restores the focused album", () => {
  const focused = { dataset: { songbookAlbum: "Fearless" } };
  let focusRestored = false;
  const replacement = { dataset: { songbookAlbum: "Fearless" }, focus: () => { focusRestored = true; } };
  const el = { clientWidth: 326, contains: (e) => e === focused, querySelectorAll: () => [replacement] };
  const calls = [];
  const c = vm.createContext({ $: () => el, screens: { stats: { classList: { contains: () => true } } },
    statsView: { lastScore: 7, viewMode: "all" }, statsLayoutWidth: 572,
    document: { activeElement: focused }, renderStats: (...args) => { calls.push(args); c.statsLayoutWidth = el.clientWidth; } });
  vm.runInContext(source.match(/function refreshStatsLayout\([\s\S]*?\n}/)[0], c);
  c.refreshStatsLayout();
  c.refreshStatsLayout();
  assert.deepEqual(calls, [[7, "all"]]);
  assert.equal(focusRestored, true);
  c.refreshStatsLayout(true);
  assert.equal(calls.length, 2, "settings changes can redraw even at the same width");
});

test("a tie for home album goes to the one with more songs found, then to release order, never to a name that looks like a number", () => {
  const catalogue = [["Style", "1989"], ["Love Story", "Fearless"], ["Fifteen", "Fearless"], ["22", "Red"], ["Red", "Red"]].map(([title, album]) => ({ title, album }));
  const c = vm.createContext({ releasedSongs: () => [catalogue[1], catalogue[2], catalogue[3], catalogue[4], catalogue[0]] });
  vm.runInContext(source.match(/function statsFavourites\([\s\S]*?\n}/)[0], c);
  const of = (songs, albums) => { const f = c.statsFavourites({ songs, albums }); return [f.album?.key ?? null, ...f.songs.map((s) => s.key)]; };
  assert.deepEqual(of({ 22: 1, Style: 1, Fifteen: 1 }, { 1989: 1, Red: 1, Fearless: 1 }), ["Fearless"], "named once, no song is a top song yet");
  assert.deepEqual(of({ 22: 1, Red: 1, "Love Story": 2 }, { Red: 2, Fearless: 2 }), ["Red", "Love Story"], "two songs found beats one named twice");
  assert.deepEqual(of({ 22: 3, Fifteen: 3, Style: 4 }, { Fearless: 9, Red: 3, 1989: 4 }), ["Fearless", "Style", "Fifteen", "22"], "between songs, one off the home album");
  assert.deepEqual(of({ "Gone Title": 2 }, {}), [null, "Gone Title"]);
});

test("the graph has no door once Records has been cleared, and a lone graph on the spread is drawn taller", () => {
  const log = [{ s: 9, t: "classic", m: "medium", d: "2026-12-20" }];
  const card = (history, spread) => harness({ loadHistory: () => history, statsGraphSVG: (_, __, ___, tall) => `TALL ${tall}` }).statsGameHTML(stats, "all", true, null, 572, false, spread);
  assert.match(card(log, false), /data-open-records/);
  assert.doesNotMatch(card([], false), /data-open-records/, "its take sheet would say there are none");
  assert.match(card(log, true), /TALL 70/);
  assert.match(card(log, false), /TALL 0/);
  assert.match(card(log, false), /NEMESIS$/);
  assert.doesNotMatch(card(log, true), /NEMESIS/, "beside the stamps it is written after them, so Tab reaches it after them");
});

test("a word missed once is nobody's nemesis", () => {
  const at = (count) => harness({ nemesisWord: () => ({ key: "rain", count, again: false }) });
  assert.equal(at(1).statsNemesis(), null);
  assert.equal(at(2).statsNemesis().key, "rain");
  assert.match(source, /runNemesis = statsNemesis\(\);/, "the note on a page and the clipping answer to one rule");
});
