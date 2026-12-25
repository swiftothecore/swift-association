// Bugs on the Records page, the charms page, the results recap and the keepsakes, each run against
// the code lifted out of app.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const source = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const classes = (...on) => { const set = new Set(on); return {
  contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c),
  toggle: (c, f) => (f ? set.add(c) : set.delete(c)) }; };

// A stand-in control: it hears clicks, and focusing it moves the fake document's focus.
const doc = { activeElement: null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {} };
function control(name, over = {}) {
  const heard = {};
  return { name, dataset: {}, style: { setProperty() {} }, classList: classes(...(over.on || [])), disabled: false, isConnected: true,
    matches: () => false, closest: () => null, contains: () => false, setAttribute() {}, removeAttribute() {}, appendChild() {},
    querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML() {},
    addEventListener: (type, fn) => { heard[type] = fn; },
    press(detail = 0) { doc.activeElement = this; heard.click({ currentTarget: this, target: this, detail }); },
    remove() { this.isConnected = false; if (doc.activeElement === this) doc.activeElement = null; },
    focus() { if (!this.disabled) doc.activeElement = this; }, ...over, heard };
}

/* ---------- the results recap ---------- */
for (const [fn, kind, id] of [["earnSticker", "sticker", "champagne-coupe"], ["earnPolaroid", "polaroid", "paris"]]) {
  test(`a ${kind} earned on the results page joins "also found"`, () => {
    let drawn = null;
    const env = { devNoLog: false, newlyFound: [], activeScreenName: () => "results", dailySealHolding: false,
      dailyResultIsSealed: () => false, polaroidArtLoaded: true, loadStickerHolo: () => "x",
      STICKER_BY_ID: { [id]: { id } }, POLAROID_BY_ID: { [id]: { id } }, loadStickers: () => ({}), loadKeepsakes: () => ({}),
      renderResultRecap: () => { drawn = env.newlyFound.map((f) => f.id); } };
    assert.equal(lift(APP, fn, env)[fn](id), true);
    assert.deepEqual(drawn, [id]);
  });
}

function recap(press, detail) {
  const chips = ["a", "b", "c", "d", "e", "f"].map((n, i) => control("chip " + n, { on: i > 4 ? ["ach-folded"] : [] }));
  const names = ["a", "b", "c", "d", "e", "f"].map((n) => control("name " + n));
  const found = ["p", "q"].map((n) => control("found " + n, { on: ["found-folded"] }));
  const more = { ".found-chip--more": control("found more"), ".ach-chip--more": control("chip more"),
    ".ach-names-more": control("names more", { on: ["ach-names-more"] }) };
  const list = control("names", { querySelectorAll: () => names });
  const el = control("recap", {
    querySelector: (q) => more[q] || (q === ".ach-recap-names" ? list
      : q === ".ach-folded" ? chips.find((c) => c.classList.contains("ach-folded")) || null
      : q === ".found-folded" ? found.find((c) => c.classList.contains("found-folded")) || null : null),
    querySelectorAll: (q) => q === ".ach-folded" ? chips.filter((c) => c.classList.contains("ach-folded"))
      : q === ".found-folded" ? found.filter((c) => c.classList.contains("found-folded"))
      : q === ".ach-chip--more, .ach-names-more" ? [more[".ach-chip--more"], more[".ach-names-more"]] : [] });
  const ids = ["a", "b", "c", "d", "e", "f"];
  const env = { $: () => el, newlyUnlocked: ids, dailyResultIsSealed: () => false, document: doc,
    ACH_BY_ID: Object.fromEntries(ids.map((id) => [id, { id, name: id, desc: id }])),
    earnedAchievements: Object.fromEntries(ids.map((id) => [id, "2026-12-19"])),
    foundRecapItems: () => [{}], ACH_RECAP_SHOWN: 5, ACH_NAMES_SHOWN: 3 };
  lift(APP, ["renderResultRecap", "wireFoundRecap"], env).renderResultRecap();
  // the list is redrawn whole as it unfolds, which takes "3 more" with it
  Object.defineProperty(list, "innerHTML", { set() { more[".ach-names-more"].remove(); } });
  more[press].press(detail);
  return doc.activeElement?.name || null;
}
test("unfolding the recap from the keyboard moves on to what it unfolded", () => {
  assert.equal(recap(".found-chip--more", 0), "found p");
  assert.equal(recap(".ach-chip--more", 0), "chip f");
  assert.equal(recap(".ach-names-more", 0), "name d");
});
test("a tap on the same counts focuses nothing", () => {
  assert.equal(recap(".found-chip--more", 1), null);
  assert.equal(recap(".ach-names-more", 1), null);
});

/* ---------- the charms page ---------- */
test("leafing to the first or the newest charm keeps the keyboard on the card", () => {
  const prev = control("prev"), next = control("next"), view = control("view", { closest: () => control("card") });
  const parts = { "[data-ach-latest-view]": view, "[data-ach-latest-prev]": prev, "[data-ach-latest-next]": next };
  const body = control("body", { querySelector: (q) => parts[q] || null });
  const env = { $: () => body, document: doc, ResizeObserver: undefined, ACHIEVEMENTS: [{ id: "a" }, { id: "b" }],
    earnedAchievements: { a: "2026-01-01", b: "2026-01-02" }, achFamilies: () => [], secretCharmsLeft: () => [],
    loadCharmFolds: () => [], escapeHtml: String };
  lift(APP, "renderAchievementsPage", env).renderAchievementsPage();
  prev.press();
  assert.equal(doc.activeElement.name, "next");
  next.press();
  assert.equal(doc.activeElement.name, "prev");
});

test("a finished notebook is not told there is more to find", () => {
  const ACHIEVEMENTS = [{ id: "answer-every-catalogue-song", name: "I Knew Everything", desc: "" }, { id: "earn-every-other-achievement", name: "s", desc: "" }];
  const env = { ACHIEVEMENTS, ACH_BY_ID: { "answer-every-catalogue-song": ACHIEVEMENTS[0], "earn-every-other-achievement": ACHIEVEMENTS[1] }, currentGoal: () => null,
    earnedAchievements: { "answer-every-catalogue-song": "x", "earn-every-other-achievement": "x" }, escapeHtml: String, CTA_ARROW: "",
    loadSongTally: () => ({ songs: { Mine: 1 } }), releasedSongs: () => [{ title: "Mine" }], statsSealedDailyDates: () => [] };
  const { goalCardHTML, questCardHTML } = lift(APP, ["goalCardHTML", "questCardHTML"], env);
  assert.doesNotMatch(goalCardHTML(), /What's left|Nothing left to pin/);
  assert.match(goalCardHTML(), /The whole collection/);
  assert.doesNotMatch(questCardHTML(), /see what's missing/);
  delete env.earnedAchievements["earn-every-other-achievement"];
  env.loadSongTally = () => ({ songs: {} });
  assert.match(goalCardHTML(), /What's left/);
  assert.match(questCardHTML(), /see what's missing/);
});

/* ---------- the sessions grid ---------- */
const at = (key) => Date.parse(key + "T00:00:00Z");
const keyPlus = (key, n) => new Date(at(key) + n * 864e5).toISOString().slice(0, 10);
let sessEnv = null;
function sessions(today, view) {
  sessEnv ||= sessionsEnv();
  Object.assign(sessEnv, { _sessView: view, todayKey: () => today });
  const html = sessEnv.sessionsHTML([{ d: "2020-01-01T00:00:00Z" }]);
  return { html, months: [...html.matchAll(/<span style="left:([\d.]+)%">/g)].map((m) => +m[1]) };
}
function sessionsEnv() {
  const env = { settings: { weekStart: "mon" }, keyPlus, keyMinus: (k, n) => keyPlus(k, -n),
    keyDiff: (a, b) => (at(a) - at(b)) / 864e5, keyDow: (k) => new Date(at(k)).getUTCDay(), keyMonth: (k) => new Date(at(k)).getUTCMonth(),
    MON_ABBR: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"],
    localDayKeyOf: (d) => d.slice(0, 10), sessHatch: () => "", sessLevel: () => 0, escapeHtml: String,
    sessionDayLabel: String };
  lift(APP, "sessionsHTML", env);
  return env;
}
test("no two month names are printed on top of each other", () => {
  // A name is about 16px wide, which is 5.7% of the grid on a phone.
  for (let i = 0; i < 366; i += 5) for (const view of ["y1", "m1", "ytd"]) {
    const { months } = sessions(keyPlus("2026-01-01", i), view);
    for (let k = 1; k < months.length; k++) {
      assert.ok(months[k] - months[k - 1] > 5.7, `${view} on ${keyPlus("2026-01-01", i)}: ${months}`);
    }
  }
});
test("the first days of January draw the year's boxes at their own size", () => {
  // one week is a column of seven boxes, about 11 units wide in the drawing, so 15px of it is full size
  const { html } = sessions("2027-01-02", "ytd");
  assert.equal(+html.match(/max-width:(\d+)px/)[1], 15);
  assert.match(html, /Nothing so far this year\./);
});

/* ---------- the Records page redrawn under the player ---------- */
function records({ hist = 45, sheets = 1 } = {}) {
  const log = Array.from({ length: hist }, () => ({}));
  const rows = [];
  const next = control("next", { id: "recNextSheet" });
  next.closest = (q) => (q === "#recNextSheet" ? next : null);
  const ids = {
    recSignInput: control("sign line", { id: "recSignInput", value: "" }),
    recSignSave: control("sign", { id: "recSignSave" }),
    recPolBtn: control("photo", { id: "recPolBtn" }), recNextSheet: next,
    recTakes: control("takes", { querySelectorAll: () => rows }),
  };
  const body = control("body", { contains: (n) => !!n && n !== body });
  ids.recordsBody = body;
  ids.settingsModal = control("settings");
  // every redraw lays a fresh signature line, or none once it is signed
  Object.defineProperty(body, "innerHTML", { set() {
    rows.length = 0;
    ids.recSignInput = env.getPlayerName() ? null : control("sign line", { id: "recSignInput", value: "" });
  } });
  const env = { document: doc, window: { addEventListener() {} }, _recWired: false, _recOpen: null, _sessView: "y1", takesShown: 0,
    TAKES_PER_SHEET: 20, screens: { records: control("records", { on: ["active"] }) }, $: (id) => ids[id] || null,
    loadHistory: () => log, loadTakes: () => ({ n: hist }), getPlayerName: () => "", getAvatar: () => "",
    MODE_ORDER: [], settings: {}, setAvatar: (u) => u, setPlayerName: (n) => n, wornTitleName: () => "", escapeHtml: String,
    appendTakes: () => {
      const to = Math.min(hist, env.takesShown + 20);
      while (rows.length < to) rows.push(control("take " + rows.length));
      env.takesShown = to;
      if (to >= hist) next.remove();
    } };
  const fns = lift(APP, ["renderRecordsPage", "applyAvatar"], env);
  fns.renderRecordsPage(sheets * 20);
  return { env, fns, ids, rows, body, next };
}
test("adding a photo keeps the sheets that were open and the name half written", () => {
  const r = records({ sheets: 2 });
  r.env.takesShown = 40;
  r.ids.recSignInput.value = "Tay"; r.ids.recSignInput.focus();
  r.fns.applyAvatar("data:,");
  assert.equal(r.env.takesShown, 40);
  assert.equal(r.ids.recSignInput.value, "Tay");
  assert.equal(doc.activeElement, r.ids.recSignInput, "and the keyboard is still on the line");
});
test("signing the notebook leaves the keyboard on the signature", () => {
  const r = records();
  r.ids.recSignInput.focus();
  r.env.getPlayerName = () => "Taylor";
  r.fns.renderRecordsPage(20);
  assert.equal(doc.activeElement.name, "photo");
});
test("the last sheet's button hands the keyboard to the first take it laid", () => {
  const r = records({ hist: 33 });
  doc.activeElement = r.next;
  r.body.heard.click({ target: r.next });
  assert.equal(doc.activeElement?.name, "take 20");
});

/* ---------- the day turning, and the calendar's polaroids ---------- */
test("a new day redraws an open Records page, a pinned Daily goal and the open drawer", () => {
  const calls = [];
  const env = { screens: { records: { classList: classes("active") }, achievements: { classList: classes("active") } },
    takesShown: 40, renderRecordsPage: (n) => calls.push("records " + n), refreshKeepsakes: () => calls.push("keepsakes"),
    renderAchievementsPage: () => calls.push("charms"), redrawKeepingFocus: (a, b, c, draw) => draw(), document: doc,
    loadGoal: () => ({ id: "perfect-daily" }), ACH_BY_ID: { "perfect-daily": { earn: { cat: "daily" } } },
    isDecember: () => false, shownDecember: false, window: {} };
  lift(APP, "refreshDateSurfaces", env).refreshDateSurfaces();
  assert.deepEqual(calls.sort(), ["charms", "keepsakes", "records 40"]);
});

test("every kind of run finished in December, or on the 22nd, earns that day's polaroid", () => {
  const earned = [];
  let day = "2026-12-03";
  const env = { devNoLog: false, todayKey: () => day, activeClock: () => ({ hour: 9 }), TS_MILESTONES: [],
    hasPlayedEveryWeekday: () => false, dayStreakEnding: () => 1, distinctDaysPlayed: () => 1, hasPlayedEveryMonth: () => false,
    earnPolaroid: (id) => earned.push(id) };
  const { markRunBreadth } = lift(APP, "markRunBreadth", env);
  markRunBreadth(null, "album");
  day = "2026-06-22"; markRunBreadth("custom", "custom");
  day = "2026-06-23"; markRunBreadth(null, "guest");
  assert.deepEqual(earned, ["christmas-tree-farm", "not-a-lot"]);
});

/* ---------- the session ledger ---------- */
test("the first song named on a two-song page reaches the session ledger and the vault door", () => {
  const noted = [], stickers = [];
  const song = { title: "Enchanted", _family: 1, vault: true, lyrics: "" };
  const from = source.indexOf('  if (song && !isTimeout && currentChallenge && currentChallenge.rule === "multi"');
  const block = source.slice(from, source.indexOf("\n  }\n", from) + 4);
  const env = { song, isTimeout: false, currentChallenge: { rule: "multi", need: 2 }, roundTakesSong: () => true,
    roundNamed: [], currentSongs: [song], renderMultiBanner() {}, softRejectFlash() {}, verdictMark: () => "", countWord: String,
    catalogueCharmsLive: () => true, noteSessionSong: (s) => noted.push(s.title), earnSticker: (id) => stickers.push(id) };
  new Function(...Object.keys(env), block)(...Object.values(env));
  assert.deepEqual(noted, ["Enchanted"]);
  assert.deepEqual(stickers, ["vault-door"]);
});

/* ---------- the passport ---------- */
test("a level that opens a rank of titles does not call it one title", async () => {
  const { MASTERY_TITLES } = await import("../js/config.js");
  const labels = source.match(/const MASTERY_LEVEL_LABEL = \{([\s\S]*?)\};/)[1];
  for (const level of new Set(MASTERY_TITLES.map((t) => t.level))) {
    assert.ok(MASTERY_TITLES.filter((t) => t.level === level).length > 1);
    assert.match(labels.match(new RegExp(`\\b${level}: "([^"]*)"`))[1], /titles/);
  }
});
