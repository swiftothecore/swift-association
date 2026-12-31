// The Settings menu, for the things that could cost a player something: a line erased by accident, an undo
// that puts back less than went, a backup made by somebody else, a back press that ends a run, a desk or a
// name lost to a stray key. Each drives the game's own functions on just enough of a page to hold them.
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import * as config from "../js/config.js";
import * as storage from "../js/storage.js";
import { escapeHtml } from "../js/util.js";
import { lift } from "./helpers/lift.mjs";
import { classes, ledger } from "./helpers/ledger.mjs";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const { ACH_KEY, STATS_KEY, SETTINGS_KEY, HISTORY_KEY, DEFAULT_SETTINGS, DAILY_OWNER_KEY } = config;
const P = "swiftSongAssociation.";

class MemoryStorage {
  values = new Map(); room = Infinity;
  get length() { return this.values.size; }
  key(i) { return [...this.values.keys()][i] ?? null; }
  getItem(k) { return this.values.get(k) ?? null; }
  setItem(k, v) { if (this.room-- <= 0) throw new Error("QuotaExceededError"); this.values.set(k, String(v)); }
  removeItem(k) { this.values.delete(k); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });
const put = (k, v) => localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
const everything = () => Object.fromEntries([...localStorage.values].sort());

// A notebook with something under every name the game writes, and the ledger pressed over it with the
// game's own resets.
function notebook() {
  for (const [name, key] of Object.entries(config)) if (name.endsWith("_KEY") && String(key).startsWith(P)) put(key, { held: name });
  put(ACH_KEY, { "perfect-13": "2026-11-17", "first-game-finished": "2026-11-02" });
  put(STATS_KEY, { played: 9, best: 12 }); put(`${STATS_KEY}.hard`, { played: 4, best: 7 }); put(`${STATS_KEY}.inf-3lives-easy`, { played: 6, best: 30 });
  put(`${config.RECORDS_KEY}.hard`, [{ score: 7, date: "2026-11-01" }]); put(HISTORY_KEY, [{ s: 9, m: "hard", d: "2026-11-01T10:00:00Z" }]);
  put(config.METRICS_KEY, { roundsTotal: 40, correctRunStreak: 5, marksTapped: { charms: 1 } });
  put(`${config.DAILY_KEY}.2026-11-16`, { score: 11, revealed: false }); put(config.DAILY_STREAK_KEY, { current: 3, best: 5, lastPlayed: "2026-11-16" });
  put(SETTINGS_KEY, { theme: "dark", countdownSecs: 8, playerName: "Rebekah", hideDailyScore: true, masteryTape: "gingham" });
  return ledger(["hof", "stats", "ach", "tally", "daily", "settings", "all"], {
    ...storage, DEFAULT_SETTINGS, settings: storage.loadSettings(), earnedAchievements: storage.loadAchievements(),
  });
}
const LINES = ["hof", "stats", "ach", "tally", "daily", "settings"];

/* ---------- The ledger ---------- */

test("no burst of presses on a ledger line erases anything, however it falls", () => {
  for (const which of [...LINES, "all"]) for (const gap of [0, 80, 250, 500, 599]) {
    const led = ledger([which], { performDanger: (w) => assert.fail(`${w} went, on presses ${gap}ms apart`) });
    // Two on the line: the second only shuts the slip.
    led.row(which).click(); led.wait(gap); led.row(which).click();
    assert.equal(led.slip, null);
    // And one on the line with the next on the stamp, which a short screen can scroll up under the same finger.
    led.row(which).click(); led.wait(gap); led.slip.stamp.click();
    assert.ok(led.slip, "the question is still up, and waits");
    assert.equal(led.row(which).parts[".led-act"].textContent, "keep it");
  }
});

test("the slip says what goes before the stamp can be pressed, and only one is open at a time", () => {
  const went = [], led = ledger(["hof", "all"], { undoable: (wipe) => { wipe(); return () => {}; }, performDanger: (w) => went.push(w) });
  led.row("hof").click();
  assert.match(led.slip.html, /hof goes/);
  assert.equal(led.row("hof").attrs["aria-expanded"], "true");
  led.row("all").click();
  assert.equal(led.slip.previousElementSibling, led.row("all"));
  assert.equal(led.row("hof").attrs["aria-expanded"], "false");
  assert.equal(led.row("hof").parts[".led-act"].textContent, "void", "the line let go of says what it said");
  led.wait(600); led.slip.stamp.click();
  assert.deepEqual(went, ["all"]);
  assert.equal(led.env.lastVoid, null, "Everything opens a new notebook, so it offers no undo");
});

test("undo puts back exactly what a line took, and nothing it did not", () => {
  for (const which of LINES) {
    globalThis.localStorage = new MemoryStorage();
    const led = notebook(), before = everything(), wore = storage.loadSettings();
    led.void(which);
    const after = everything();
    assert.notDeepEqual(after, before, `${which} took nothing`);
    assert.equal(led.env.lastVoid.which, which);
    // Whatever is written while the menu is still open is not the undo's to take back.
    put(`${P}writtenSince`, "1");
    led.row(which).click();
    const back = everything();
    assert.equal(back[`${P}writtenSince`], "1");
    delete back[`${P}writtenSince`];
    if (which === "settings") {   // written out again with every default beside it, so read as the game reads it
      assert.deepEqual(storage.loadSettings(), wore);
      assert.deepEqual(JSON.parse(JSON.stringify(led.env.settings)), wore, "and the open page wears them");
      delete back[SETTINGS_KEY]; delete before[SETTINGS_KEY];
    }
    assert.deepEqual(back, before, which);
    assert.deepEqual(led.env.earnedAchievements, storage.loadAchievements(), "the page in memory agrees with what is kept");
    assert.equal(led.env.lastVoid, null, "and the line asks again the next time");
  }
});

test("the marks a void leaves behind come off with its undo", () => {
  const led = notebook();
  led.void("hof");
  assert.ok(storage.runLogVoided());
  led.row("hof").click();
  assert.ok(!storage.runLogVoided(), "a log still called voided keeps its old bests from ever coming back");
  led.void("stats");
  assert.ok(storage.statsVoidedAt());
  led.row("stats").click();
  assert.equal(storage.statsVoidedAt(), "", "or the charts skip every run before the undo");
});

test("a second line erased takes the first one's undo, and gives back only its own", () => {
  const led = notebook(), before = everything();
  led.void("stats");   // these two share the metrics entry
  const between = everything();
  led.void("ach");
  assert.equal(led.env.lastVoid.which, "ach");
  led.row("stats").click();
  assert.ok(led.slip, "the first line asks again and undoes nothing");
  assert.deepEqual(localStorage.getItem(STATS_KEY), null);
  led.row("ach").click();
  assert.deepEqual(everything(), between, "back to how it stood between the two");
  assert.notDeepEqual(everything(), before);
  assert.deepEqual(JSON.parse(localStorage.getItem(config.METRICS_KEY)).marksTapped, { charms: 1 }, "the pokes toward a charm are the charms' and come back with them");
});

test("closing the menu is what makes a void final", () => {
  const env = { lastVoid: { which: "hof" }, pendingRestore: {}, $: () => ({ classList: classes("open"), setAttribute() {}, focus() {} }),
    document: { body: { classList: classes("modal-open") }, contains: () => true }, lastFocusedBeforeSettings: null, shelfAfterSettings: false };
  lift(APP, "closeSettings", env).closeSettings();
  assert.equal(env.lastVoid, null);
  assert.equal(env.pendingRestore, null, "and a backup nobody answered for is let go with it");
  // Turning to another divider is not closing it: the question shuts, the undo stays.
  assert.doesNotMatch(app.match(/\nfunction showSettingsPanel\(id\)[^]*?\n\}\n/)[0], /lastVoid/);
});

test("a voided line reads as its own undo, and a dead one cannot be pressed", () => {
  const env = { lastVoid: null, escapeHtml, dangerSpoken: (k, n, c) => `Erase ${n}: ${c}` };
  const { dangerRowHTML } = lift(APP, "dangerRowHTML", env);
  const live = dangerRowHTML("hof", "Records", "3 scores", { asks: "Your 3 top scores go." });
  assert.match(live, /aria-label="Erase Records: 3 scores" aria-expanded="false">/);
  assert.match(live, /data-asks="Your 3 top scores go\."/);
  assert.match(dangerRowHTML("hof", "Records", "0 scores", { dead: true }), / disabled>.*nothing to lose/);
  env.lastVoid = { which: "hof", cost: "3 scores" };
  const gone = dangerRowHTML("hof", "Records", "0 scores", { dead: true });
  assert.match(gone, /aria-label="Undo\. Records, 3 scores: voided"/);
  assert.match(gone, /<span class="led-act">undo<\/span>/);
  assert.doesNotMatch(gone, / disabled/);
});

test("putting Settings back to defaults keeps everything picked outside the menu", () => {
  const picked = { playerName: "Rebekah", avatar: "data:image/jpeg;base64,AAAA", favouriteAlbum: "Red", masteryTape: "gingham", masteryPaper: "kraft",
    masteryTrinket: "moon", masteryTitle: "archivist", masteryButton: "winter", masteryLabel: "begin", titleInk: "Lover", coverStickerSlots: ["a", "b"] };
  const env = { ...storage, DEFAULT_SETTINGS, settings: { ...DEFAULT_SETTINGS, ...picked, theme: "dark", textSize: "large", autoAdvance: false, deskDensity: "custom", deskHidden: ["mug"] },
    settingsOverRun: () => false, screens: new Proxy({}, { get: () => ({ classList: classes() }) }) };
  lift(APP, "performDanger", env).performDanger("settings");
  for (const [k, v] of Object.entries(picked)) assert.deepEqual(env.settings[k], v, k);
  for (const k of ["theme", "textSize", "autoAdvance", "deskDensity", "deskHidden"]) assert.deepEqual(env.settings[k], DEFAULT_SETTINGS[k], k);
  // Every look a player can have picked is on that list, so a new kind of reward cannot be forgotten.
  for (const k of Object.keys(DEFAULT_SETTINGS).filter((x) => x.startsWith("mastery"))) assert.ok(k in picked, `${k} would be taken off`);
});

/* ---------- Backups ---------- */

const EVIL = `"'></span><img src=x onerror="alert(1)">`;
const canRun = (s) => /<[a-z/!?]/i.test(s) || /["'`][^]*\bon[a-z]+\s*=/i.test(s);

test("a backup's photo is a picture or it is nothing", () => {
  const good = "data:image/jpeg;base64,/9j/4AAQSkZJRg+on9=="; // base64 can spell anything
  for (const bad of [EVIL, `${good}${EVIL}`, `${good}');background:url('//x.test`, "https://x.test/me.jpg", "javascript:alert(1)", "data:text/html;base64,AAAA", { toString: 1 }, 7]) {
    put(SETTINGS_KEY, { playerName: "R", avatar: bad });
    assert.equal(storage.getAvatar(), "", JSON.stringify(bad));
    assert.equal(storage.loadSettings().playerName, "R");
  }
  storage.importData({ [SETTINGS_KEY]: JSON.stringify({ avatar: good }) });
  assert.equal(storage.getAvatar(), good, "one the game made comes back to the byte");
  // And where it is printed it is escaped like anything else.
  const { polaroidHTML } = lift(APP, "polaroidHTML", { escapeHtml });
  assert.ok(!polaroidHTML(EVIL, "R").includes("<img"));
});

test("no field of a backup can carry markup into the page, whatever kind of thing it should have been", () => {
  const hidden = JSON.stringify({ best: EVIL }).replace("<", "\\u003c");   // spelled the other way JSON allows
  storage.importData({
    [`${config.RECORDS_KEY}.hard`]: JSON.stringify([{ score: `7${EVIL}`, date: "2026-11-01", hints: [`1${EVIL}`] }]),
    [config.ALBUM_FOCUS_KEY]: hidden,
    [config.METRICS_KEY]: JSON.stringify({ deep: { er: [{ [EVIL]: 1 }] } }),
    [config.DIFF_KEY]: EVIL,
    [config.GUEST_KEY]: JSON.stringify({ a: { best: `5" onmouseover="alert(1)` }, b: { best: `5"/onclick = alert(1)//` }, c: "ends on a <" }),
    [`${P}records.${EVIL}`]: "[]",
  });
  const texts = [], walk = (v) => { if (typeof v === "string") texts.push(v); else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => { texts.push(k); walk(x); }); };
  for (const [k, v] of localStorage.values) { texts.push(k); try { walk(JSON.parse(v)); } catch (e) { texts.push(v); } }
  assert.ok(texts.length > 15);
  for (const t of texts) assert.ok(!canRun(t) && !/<$/.test(t), `this would run: ${t}`);
});

test("a backup of the game's own comes back to the byte", () => {
  notebook();
  put(SETTINGS_KEY, `{"playerName":"I <3 you","avatar":"data:image/png;base64,iVBORw0KGgo=" ,"timezone":"auto"}`);
  put(config.TALLY_KEY, { songs: { "u + me = ˂3": 4, "\"Slut!\" (Taylor's Version) [From The Vault]": 2, "I'm Only Me When I'm With You": 1 } });
  const kept = everything(), file = JSON.parse(JSON.stringify(storage.exportData()));
  assert.ok(!(DAILY_OWNER_KEY in file), "this tab's claim on the Daily stays home");
  globalThis.localStorage = new MemoryStorage();
  assert.equal(storage.importData(file), Object.keys(file).length);
  delete kept[DAILY_OWNER_KEY]; delete kept[config.DAILY_STREAK_KEY];
  const back = everything(); delete back[config.DAILY_STREAK_KEY];   // carried on through the days saved, as it always was
  assert.deepEqual(back, kept);
});

test("importData refuses what is not a backup, and leaves the notebook as it was when the browser runs out of room", () => {
  put(STATS_KEY, { played: 9 }); put(SETTINGS_KEY, { theme: "dark" });
  const before = everything();
  for (const not of [null, 7, "words", [], {}, { "someoneElse.key": "1" }, { [STATS_KEY]: { played: 1 } }, { [DAILY_OWNER_KEY]: "{}" }]) assert.equal(storage.importData(not), 0);
  assert.deepEqual(everything(), before);
  localStorage.room = 1;
  const file = { [STATS_KEY]: `{"played":1}`, [SETTINGS_KEY]: `{"theme":"light"}` };
  localStorage.setItem = function (k, v) { if (this.room-- === 0) throw new Error("QuotaExceededError"); this.values.set(k, String(v)); };
  assert.throws(() => storage.importData(file), /Quota/);
  assert.deepEqual(everything(), before, "half a backup is not a restore");
});

test("both sides of a restore are counted the same way", () => {
  const charm = config.ACHIEVEMENTS[0].id, other = config.ACHIEVEMENTS[1].id;
  const [old, now] = Object.entries(config.ACH_ID_MIGRATIONS).find(([, to]) => config.ACHIEVEMENTS.some((a) => a.id === to) && to !== charm && to !== other);
  const file = {
    [STATS_KEY]: `{"played":9}`, [`${STATS_KEY}.hard`]: `{"played":4}`, [`${STATS_KEY}.inf-3lives-easy`]: `{"played":"6"}`,
    [`${STATS_KEY}-voidedAt`]: "2026-11-01T00:00:00Z", [`${STATS_KEY}.ultra`]: "not json", [`${STATS_KEY}.easy`]: `{"played":"<b>"}`,
    [ACH_KEY]: JSON.stringify({ [charm]: "2026-11-01", [other]: "2026-11-01", [old]: "2026-10-01", [now]: "2026-11-02", "cut-long-ago": "2026-01-01" }),
  };
  assert.deepEqual(storage.notebookFigures(file), { games: 19, charms: 3 });
  for (const [k, v] of Object.entries(file)) put(k, v);
  assert.deepEqual(storage.notebookFigures(storage.exportData()), { games: 19, charms: 3 }, "the notebook here, by its own snapshot");
  assert.deepEqual(storage.notebookFigures({}), { games: 0, charms: 0 });
  assert.equal(storage.notebookFigures({ [`${P}daily.2026-12-01`]: `{"score":9}`, [`${P}daily.2026-12-02`]: `{"score":0}` }).games, 2, "a Daily is a game, though it has no stats board");
  assert.deepEqual(storage.notebookFigures({ [ACH_KEY]: "null", [STATS_KEY]: "[1]" }), { games: 0, charms: 0 });
});

test("a restore asks before it covers anything a player has done, and not on a new notebook", () => {
  const asks = (over = {}) => lift(APP, "restoreNeedsAsking", { APP_PREFIX: P, loadHistory: () => [], earnedAchievements: {}, loadBonus: () => ({}), loadTracks: () => ({}),
    loadKeepsakes: () => ({}), loadStickers: () => ({}), ...over }).restoreNeedsAsking({ [STATS_KEY]: "{}" });
  assert.equal(asks(), false);
  assert.equal(asks({ earnedAchievements: { "open-settings-menu": "2026-12-27" } }), false, "every notebook that has got as far as Import has that one");
  assert.equal(asks({ earnedAchievements: { "open-settings-menu": "2026-12-27", "perfect-13": "2026-12-27" } }), true);
  assert.equal(asks({ loadHistory: () => [{}] }), true);
  for (const kept of ["loadBonus", "loadTracks", "loadKeepsakes", "loadStickers"]) assert.equal(asks({ [kept]: () => ({ a: 1 }) }), true, kept);
});

test("the day of the last backup goes into the file, and a file cannot make it say anything else", () => {
  put(config.TAKES_KEY, { n: 42, since: "2026-11-01T00:00:00Z" });
  assert.equal(storage.loadLastBackup(), null);
  storage.saveLastBackup("2026-12-27");
  assert.deepEqual(JSON.parse(storage.exportData()[config.LAST_BACKUP_KEY]), { day: "2026-12-27", takes: 42 });
  put(config.LAST_BACKUP_KEY, { day: `2026-12-27${EVIL}`, takes: EVIL });
  assert.equal(storage.loadLastBackup(), null);
});

test("Export says nothing on the desk when the page says it, and says so when there was nothing to save", () => {
  const run = (keep) => {
    const said = [], line = { innerHTML: "" };
    const env = { ...storage, todayKey: () => "2026-12-27", notifyNote: (...a) => said.push(a), lastBackupHTML: (when) => `Last backup: ${when}`,
      URL: { createObjectURL: () => "blob:", revokeObjectURL() {} }, document: { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} }, querySelector: () => line } };
    if (keep) put(STATS_KEY, { played: 1 });
    return { made: lift(APP, "exportBackup", env).exportBackup(), said, line };
  };
  const none = run(false);
  assert.equal(none.made, undefined);
  assert.equal(none.said.length, 1);
  assert.equal(storage.loadLastBackup(), null, "and no backup is written down that was never made");
  const one = run(true);
  assert.equal(one.made, true);
  assert.deepEqual(one.said, []);
  assert.equal(one.line.innerHTML, "Last backup: just now");
});

/* ---------- The back button ---------- */

// A tab's history as a browser keeps it: back() is answered later, with a popstate, and the page's own
// listener hears only what the sheet's does not keep.
function tab(at = "/", { screen = "start", android = false, iphone = false, state = null } = {}) {
  const entries = [{ url: "/before", state: null }, { url: at, state }], page = [];
  let i = 1, later = [];
  const location = { get href() { return entries[i].url; }, get pathname() { return entries[i].url; }, search: "", hash: "" };
  const history = { get state() { return entries[i].state; },
    pushState: (s, _, url) => { entries.splice(i + 1); entries.push({ url: url || entries[i].url, state: structuredClone(s) }); i++; },
    replaceState: (s, _, url) => { entries[i] = { url: url || entries[i].url, state: structuredClone(s) }; },
    back: () => later.push(-1) };
  const modal = { classList: classes() };
  const env = { location, history, sheetStep: null, steppingOff: null, routing: false, goingHome: false, leavingForRun: false, routeOwned: false,
    PANEL_ROUTES: { stats: "stats", mastery: "mastery", challenges: "challenges" }, window: android || iphone ? { CloseWatcher: class {} } : {}, noHover: () => android || iphone, onIPhone: () => iphone,
    activeScreenName: () => env.screen, screen, setTimeout: () => 0, held: null, dispatchEvent: () => page.push("again"), PopStateEvent: class {}, document: { body: modal },
    notebookStillShut: () => false, openSettings: () => { modal.classList.add("open", "modal-open"); env.stepOntoSheet(modal, env.closeSettings); },
    closeSettings: () => { if (!modal.classList.contains("open")) return; modal.classList.remove("open", "modal-open"); env.stepOffSheet(modal); } };
  lift(APP, ["stepOntoSheet", "stepOffSheet", "leaveSheetStep", "stepHistory", "steppedOff", "sheetStepped", "entryNow", "pushRoute", "currentRouteSlug"], env);
  const land = (by) => { i += by; if (!env.sheetStepped()) page.push(location.pathname); };
  const settle = () => { while (later.length) land(later.shift()); };
  return { env, page, entries, isOpen: () => modal.classList.contains("open"), settle, where: () => [i, location.pathname],
    press: (by = -1) => { land(by); settle(); } };
}

test("a sheet's own marks on a step do not make it another page, and anything else does", () => {
  const on = (state, href = "/stats") => lift(APP, "entryNow", { location: { href }, history: { state } }).entryNow();
  const under = on({ panel: "stats" });
  for (const marks of [{ sheet: "stats" }, { sheet: "stats", of: "settingsModal" }, { sheet: "stats", of: "keepsakesModal", held: 1 }]) assert.equal(on({ panel: "stats", ...marks }), under);
  assert.notEqual(on({ panel: "records" }), under);
  assert.notEqual(on({ panel: "stats", deal: true }), under);
  assert.notEqual(on({ panel: "stats" }, "/"), under);
});

test("back closes the menu and does nothing else, over any page and over a run", () => {
  for (const [at, screen, state] of [["/", "start", null], ["/stats", "stats", { panel: "stats" }], ["/", "game", { spent: true }], ["/", "bonusplay", { spent: true }], ["/", "deal", { deal: true }]]) {
    const t = tab(at, { screen, state });
    t.env.openSettings();
    assert.equal(t.where()[0], 2, "the open sheet stands on a step of its own");
    t.press();
    assert.equal(t.isOpen(), false);
    assert.deepEqual(t.page, [], `the page under it heard of the press: over ${screen} that ${screen === "game" ? "ends the run" : "turns it"}`);
    assert.deepEqual(t.where(), [1, at]);
    assert.deepEqual(t.env.history.state, state);
    // The next press is the page's own again.
    t.press();
    assert.deepEqual(t.page, ["/before"]);
  }
});

test("any other way out of the menu leaves the history as it was found", () => {
  const t = tab("/stats", { screen: "stats", state: { panel: "stats" } });
  for (let k = 0; k < 3; k++) {
    t.env.openSettings();
    t.env.closeSettings();
    if (k === 1) { t.env.openSettings(); assert.ok(t.isOpen()); t.settle(); t.env.closeSettings(); }   // opened again before the browser has answered
    t.settle();
    assert.deepEqual(t.where(), [1, "/stats"]);
  }
  assert.deepEqual(t.page, []);
  assert.equal(t.entries.length, 3, "one step beyond, and never a pile of them");
});

test("back closes a song's lyrics and nothing else, and forward opens the same song and not the menu", () => {
  for (const [at, screen, state] of [["/stats", "stats", { panel: "stats" }], ["/", "game", { spent: true }]]) {
    const t = tab(at, { screen, state }), sheet = { id: "songModal", open: false, classList: { contains: () => sheet.open } };
    Object.assign(t.env, { songAgain: null, liveRunScreen: () => (screen === "game" ? {} : null) });
    lift(APP, ["lyricsStep", "openFullSong", "closeFullSong"], Object.assign(t.env, { $: (id) => (id === "songModal" ? { ...sheet, style: { setProperty() {} }, setAttribute() {},
      classList: { add: () => { sheet.open = true; }, remove: () => { sheet.open = false; }, contains: () => sheet.open } } : { classList: { contains: () => false }, querySelector: () => null, focus() {} }),
      allSongs: [{ title: "Lover", album: "Lover" }], pauseAutoAdvanceForReading() {}, containDialogBackground() {}, releaseDialogBackground() {}, openSheetAtTop() {}, watchSheetBack() {},
      stepOffSheet: () => { if (t.env.sheetStep) { t.env.sheetStep = null; t.env.leaveSheetStep(); } } }));
    t.env.document = { body: { classList: { add() {}, remove() {}, contains: () => sheet.open } }, contains: () => false };
    t.env.openFullSong("Lover");
    assert.equal(t.where()[0], 2);
    // The list keeps up behind the sheet, and the browser put it back where the first song had been pressed.
    assert.equal(t.env.history.scrollRestoration, "manual");
    t.press();
    assert.deepEqual([sheet.open, t.page, t.where()], [false, [], [1, at]], "the page under it heard nothing");
    t.press(1);
    // Over a run it may be a later page by now, with that song still an answer to it.
    assert.deepEqual([sheet.open, t.isOpen(), t.where()[0]], screen === "game" ? [false, false, 1] : [true, false, 2]);
    assert.deepEqual(t.page, []);
  }
});

test("forward opens the menu again where it was, and is walked back off anywhere else", () => {
  const t = tab();
  t.env.openSettings(); t.press();
  t.press(1);
  assert.equal(t.isOpen(), true);
  t.press();
  assert.equal(t.isOpen(), false);
  t.env.screen = "game";   // a run since: the menu was never open over it
  t.press(1);
  assert.equal(t.isOpen(), false);
  assert.deepEqual(t.where(), [1, "/"]);
  assert.deepEqual(t.page, [], "and the run is left alone");
});

test("a jump of two steps forward, over a page and onto its sheet, opens the page that was jumped over", () => {
  const slugs = { stats: "stats", mastery: "mastery", challenges: "challenges" };
  for (const [screen, heard] of [["mastery", ["again"]], ["start", ["again"]], ["stats", []], ["guestdetail", []]]) {
    const t = tab("/stats", { screen: "stats", state: { panel: "stats" } });
    Object.assign(t.env, { ROUTE_SLUGS: slugs, lyricsStep: () => "lyrics " + t.env.screen, liveRunScreen: () => null, songAgain: null });
    t.env.history.pushState({ panel: "stats", sheet: "lyrics stats" }, "");   // a song's lyrics, over Stats
    t.env.history.back(); t.settle(); t.page.length = 0;
    t.env.screen = screen;   // where the jump was made from
    t.press(1);
    assert.deepEqual([t.page, t.where()], [heard, [1, "/stats"]], screen);
  }
});

test("a page opened from inside the menu puts its address where the page beneath had it", () => {
  const t = tab("/stats", { screen: "stats", state: { panel: "stats" } });
  t.env.openSettings();
  t.env.closeSettings(); t.env.pushRoute("mastery");   // as the bookplate's door does, in one breath
  assert.equal(t.where()[1], "/stats", "not on the step that is about to go");
  t.settle();
  assert.deepEqual(t.where(), [1, "/mastery"]);
  assert.equal(t.env.history.state.panel, "mastery");
});

test("Settings opened over the shut cover takes no step until the notebook is open", () => {
  const t = tab();
  t.env.notebookStillShut = () => true;
  t.env.openSettings();
  assert.deepEqual(t.where(), [1, "/"]);
  t.env.closeSettings(); t.settle();
  assert.deepEqual(t.where(), [1, "/"], "closing it does not walk off the site");
});

test("Android's back is the close watcher's, so the menu takes no step there", () => {
  const t = tab("/", { android: true });
  t.env.openSettings();
  assert.deepEqual(t.where(), [1, "/"]);
});

test("an iPhone has a close watcher too, and its swipe back still closes the menu and nothing else", () => {
  const t = tab("/", { iphone: true });
  t.env.openSettings();
  assert.deepEqual(t.where(), [2, "/"]);
  t.press();
  assert.equal(t.isOpen(), false);
  assert.deepEqual(t.where(), [1, "/"]);
  assert.deepEqual(t.page, []);
});

/* ---------- The desk ---------- */

function pick(settings, choice, val) {
  let fire = null;
  const b = { dataset: { choice, val }, addEventListener: (type, fn) => { fire = fn; } };
  const env = { settings, DEFAULT_SETTINGS, DESK_PROPS: config.DESK_PROPS, DESK_PRESET_HIDDEN: config.DESK_PRESET_HIDDEN, settingsOverRun: () => false, opensOnUsual: () => false,
    pickedGameType: "infinite", pickedMode: { id: "hard" }, turnLights: (draw) => draw(),
    $: (id) => (id === "settingsBody" ? { querySelectorAll: (s) => (s === "[data-choice]" ? [b] : []), querySelector: () => null } : null) };
  lift(APP, ["wireSettingsBody", "deskHiddenIds"], env);
  env.wireSettingsBody(); fire();
  return settings;
}

test("a look at Full, Quiet, or Bare leaves the Custom desk as it was set up", () => {
  const s = { deskDensity: "custom", deskHidden: ["mug", "lyric"] };
  for (const other of ["full", "quiet", "bare", "full"]) assert.deepEqual(pick(s, "deskDensity", other).deskHidden, ["mug", "lyric"], other);
  assert.deepEqual(pick(s, "deskDensity", "custom"), { deskDensity: "custom", deskHidden: ["mug", "lyric"] });
  // The first time there is nothing to come back to, so it opens on the desk as it stands.
  assert.deepEqual(pick({ deskDensity: "quiet" }, "deskDensity", "custom").deskHidden, config.DESK_PRESET_HIDDEN.quiet);
});

test("a thing put away on the picture of the desk starts from the desk on show", () => {
  const tap = (settings, id, print = "out") => {
    const env = { settings, DESK_PROPS: config.DESK_PROPS, DESK_PRESET_HIDDEN: config.DESK_PRESET_HIDDEN, document: { body: { dataset: { deskPrint: print } } } };
    lift(APP, ["moveDeskThing", "deskAwayIds", "deskHiddenIds"], env).moveDeskThing(id);
    return settings;
  };
  assert.deepEqual(tap({ deskDensity: "full" }, "mug"), { deskDensity: "custom", deskHidden: ["mug"] });
  assert.deepEqual(tap({ deskDensity: "custom", deskHidden: ["mug"] }, "mug"), { deskDensity: "full", deskHidden: [] }, "the last one back is Full again");
  // Quiet puts the ball of paper away too, by the stylesheet, so bringing the mug back must not bring it as well.
  assert.deepEqual(tap({ deskDensity: "quiet" }, "mug", "ball").deskHidden.sort(), ["cassette", "glasses", "print"]);
});

test("an answer kept as yes or no is saved as one, and \"My usual\" starts from the front page", () => {
  assert.equal(pick({ reducedFlashing: false }, "reducedFlashing", "true").reducedFlashing, true);
  assert.equal(pick({ reducedFlashing: true }, "reducedFlashing", "false").reducedFlashing, false, "the word \"false\" would have been a yes");
  assert.deepEqual(pick({ defaultGameType: "last", defaultDifficulty: "last" }, "opens", "usual"), { defaultGameType: "infinite", defaultDifficulty: "hard" });
});

/* ---------- Keys ---------- */

test("Escape shuts the menu once and is spent", () => {
  const at = app.indexOf('  document.addEventListener("keydown", (e) => {\n    if (e.key !== "Escape") return;\n    const shut = $("settingsModal")');
  assert.ok(at > 0);
  const open = new Set(["settingsModal", "keepsakesModal"]), shut = [];
  let press;
  new Function("document", "$", "closeSettings", "closeCustomModal", "closeKeepsakes", app.slice(at, app.indexOf("\n  });\n", at) + 7))(
    { addEventListener: (type, fn) => { press = fn; } }, (id) => ({ classList: { contains: () => open.has(id) } }),
    () => { shut.push("settings"); open.delete("settingsModal"); }, () => shut.push("custom"), () => { shut.push("keepsakes"); open.delete("keepsakesModal"); });
  let spent = 0;
  const e = { key: "Escape", preventDefault: () => spent++ };
  press(e);
  assert.deepEqual(shut, ["settings"], "one press shuts one thing");
  assert.equal(spent, 1);
  press(e); press(e);
  assert.deepEqual(shut, ["settings", "keepsakes"]);
  assert.equal(spent, 2, "with nothing open the key is the page's");
});

test("a key that is choosing a word on the name line goes no further than that line", () => {
  const listeners = [];
  const env = { document: { addEventListener: (type, fn, capture) => { if (type === "keydown" && capture === true) listeners.push(fn); }, fonts: { ready: { then() {} } } },
    window: { addEventListener() {} }, ResizeObserver: class { observe() {} }, settingsPauseActive: true };
  lift(APP, "wireInput", env).wireInput();
  const name = { matches: (s) => s.split(",").some((x) => x.trim() === "#set-playerName"), closest: () => null };
  for (const key of ["Enter", "Escape", "ArrowDown"]) for (const composing of [{ isComposing: true }, { keyCode: 229 }, {}]) {
    let stopped = false;
    for (const fn of listeners) if (!stopped) fn({ key, target: name, ...composing, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stopped = true; } });
    assert.equal(stopped, "isComposing" in composing || "keyCode" in composing, `${key} ${JSON.stringify(composing)}`);
  }
  // The dividers listen before that one does, so they look for themselves.
  const turned = [], arrow = lift(APP, "handleSettingsPageArrow", { $: () => ({ classList: classes("open") }), stepSettingsPanel: (n) => turned.push(n) }).handleSettingsPageArrow;
  const e = (over) => ({ key: "ArrowDown", preventDefault() {}, stopPropagation() {}, ...over });
  arrow(e({ isComposing: true })); arrow(e({ keyCode: 229 }));
  assert.deepEqual(turned, []);
  arrow(e({}));
  assert.deepEqual(turned, [1]);
});

test("Return puts a phone's keyboard away, and never in the middle of a word", () => {
  const press = (touch, e) => {
    const on = {}; let away = 0;
    const field = { value: "Rebekah", addEventListener: (type, fn) => { on[type] = fn; }, blur: () => away++ };
    const env = { settings: {}, touchFirst: () => touch, ResizeObserver: undefined,
      $: (id) => (id === "set-playerName" ? field : { querySelectorAll: () => [], querySelector: () => null }) };
    lift(APP, "wireSettingsBody", env).wireSettingsBody();
    on.keydown({ key: "Enter", isComposing: false, ...e });
    return away;
  };
  assert.equal(press(true, {}), 1);
  assert.equal(press(true, { isComposing: true }), 0);
  assert.equal(press(false, {}), 0, "on a computer the next Tab would start from the top of the sheet");
});

/* ---------- What a resting setting says ---------- */

test("a setting another one has switched off says which, and a working one says nothing", () => {
  const says = (key, over = {}, reduced = false) => {
    const settings = { ...DEFAULT_SETTINGS, sound: true, ...over };
    return lift(APP, "settingWaits", { settings, motionReduced: () => reduced, animInstant: () => settings.animSpeed === "instant" }).settingWaits(key);
  };
  for (const key of Object.keys(DEFAULT_SETTINGS)) assert.equal(says(key), null, key);
  for (const key of ["pageTurn", "penCircle", "sparkles", "seasonalEffects"]) assert.equal(says(key, {}, true), "off while motion is reduced", key);
  assert.equal(says("sparkles", { reducedFlashing: true }), "off while flashing is reduced");
  assert.equal(says("sparkles", { reducedFlashing: true }, true), "off while motion is reduced", "motion speaks first");
  for (const key of ["pageTurn", "penCircle"]) assert.equal(says(key, { animSpeed: "instant" }), "off at Instant speed", key);
  assert.equal(says("sparkles", { animSpeed: "instant" }), null);
  assert.equal(says("soundTimer", { timerTension: false }), "off while Timer tension is off");
  // Under the switch for all of it they rest with no words, because the line they hang from says it.
  for (const key of ["soundFeedback", "soundPaper", "soundTimer", "soundUnlocks"]) assert.equal(says(key, { sound: false, timerTension: false }), "", key);
  assert.equal(says("sound", { sound: false }), null, "and that switch itself never rests");
  // Named as its own row names it, or a player cannot find it.
  const waits = says("countdownSecs", { autoAdvance: false }), name = app.match(/setCheckHTML\("autoAdvance", "([^"]+)"/)[1];
  assert.equal(waits, `not used while “${name}” is off`);
});
