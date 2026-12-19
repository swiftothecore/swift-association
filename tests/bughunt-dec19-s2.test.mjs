// Bugs in the keepsakes drawer and the desk print, the reward board, the Records page and the
// first half of the bonus shelf, each run against the code lifted out of app.js.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { cmpRecords } from "../js/storage.js";
import { normalizeTitle } from "../js/util.js";

const APP = "../../js/app.js";
const classes = (...on) => { const set = new Set(on); return {
  contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c),
  toggle: (c, f) => (f ? set.add(c) : set.delete(c)) }; };

/* ---------- the print on the desk ---------- */
const MIN = 60000;
function desk() {
  let now = Date.parse("2026-12-19T12:00:00Z");
  class FakeDate extends Date { static now() { return now; } }
  const timers = [];
  const print = { innerHTML: "" };
  const modal = { classList: classes(), setAttribute() {} };
  const env = {
    Date: FakeDate, POLAROID_DEVELOP_MS: 13 * MIN, POLAROIDS: [{ id: "barn" }], POLAROID_BY_ID: { barn: { id: "barn" } },
    loadKeepsakes: () => ({ barn: new Date(Date.parse("2026-12-19T12:00:00Z")).toISOString() }),
    setTimeout: (fn, ms) => { timers.push({ fn, at: now + ms }); return timers.at(-1); },
    clearTimeout: (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); },
    keepsakeDevTimer: null, deskWired: true, deskOpening: false, deskShown: "", deskRenderId: 0, deskOpenOnClose: false,
    polaroidArtLoaded: true, DAY_PRINTS: {}, deskShows: () => true, settingsKeepsakesShowing: () => false,
    document: { body: { classList: classes(), setAttribute() {}, removeAttribute() {} }, contains: () => false },
    deskNow: () => ({ phase: "out", id: "barn", face: "barn", level: 1, creased: false, dated: false }),
    keepsakePolaroidHTML: () => env.polaroidState("barn"),
    $: (id) => (id === "deskPrint" ? print : id === "keepsakesModal" ? modal : null),
    stopShelfSweepWatch() {}, lastFocusedBeforeKeepsakes: null,
  };
  const fns = lift(APP, ["polaroidDeveloped", "polaroidState", "scheduleKeepsakeDevWatch", "stopKeepsakeDevWatch",
    "refreshKeepsakes", "renderDeskPrint", "closeKeepsakes"], env);
  const pass = (ms) => { now += ms; for (const t of timers.splice(0)) (t.at <= now ? t.fn() : timers.push(t)); };
  return { env, fns, print, modal, pass, skip: (ms) => { now += ms; } };
}

test("a print still developing on the desk finishes there", async () => {
  const d = desk();
  await d.fns.renderDeskPrint();
  assert.equal(d.print.innerHTML, "developing");
  d.skip(14 * MIN);                 // a run played meanwhile, then the way home draws the desk again
  await d.fns.renderDeskPrint();
  assert.equal(d.print.innerHTML, "developed");
});

test("the desk print finishes by itself on an idle front page, and after the drawer is shut", async () => {
  const d = desk();
  await d.fns.renderDeskPrint();
  d.env.$ = ((was) => (id) => (id === "settingsModal" ? { classList: classes() } : was(id)))(d.env.$);
  d.modal.classList.add("open");
  d.fns.closeKeepsakes();
  d.pass(14 * MIN);
  await null;
  assert.equal(d.print.innerHTML, "developed");
});

/* ---------- the shelf ---------- */
test("Enter on a new page's empty line never hands in the last run's suggestion", () => {
  const settled = [];
  const env = {
    // what quitting mid-title leaves: the suggestion card's list, its top match lit
    bonusDdItems: [{ title: "Love Story", album: "Fearless" }, { title: "Lover", album: "Lover" }], bonusDdIndex: 0,
    bonusDdSteered: false, bonusEnterHeldFor: "", bonusDead: false, bonusEndless: false, bonusRound: 0, BONUS_ROUNDS: 10,
    bonusGame: { id: "name-that-song" }, bonusRecentSongs: [], bonusRunStart: 0,
    buildBonusPuzzle: () => ({ song: { title: "August", album: "folklore" }, line: "august slipped away" }),
    pageTurnAnimated: () => false, settingsPauseActive: false, bonusLocked: false, normalizeTitle,
    resolveTypedTitle: () => null, enterTieOf: () => null, bonusTimed: () => false,
    $: () => ({ value: "", style: {}, classList: classes() }),
    settleBonusRound: (correct) => settled.push(correct),
  };
  const { nextBonusRound, judgeName } = lift(APP, ["nextBonusRound", "judgeName"], env);
  nextBonusRound();
  judgeName();
  assert.deepEqual(settled, [], "an empty line is a slip of the hand, not an answer");
});

test("a shelf game opened off a guest run's results still writes to the session ledger", () => {
  const env = { devNoLog: false, sessionSongs: new Map(), sessionAlbums: new Set(), checkSessionStickers() {},
    gameType: "guest", activeCorpus: "taylor", bonusGame: { id: "name-that-song" } };
  const { noteSessionSong } = lift(APP, ["noteSessionSong", "catalogueCharmsLive"], env);
  noteSessionSong({ title: "Enchanted", album: "Speak Now" });
  assert.deepEqual([...env.sessionSongs], [["Enchanted", "Speak Now"]]);
  // the guest's own run stays off it
  env.bonusGame = null; env.activeCorpus = "ariana-grande";
  noteSessionSong({ title: "thank u, next", album: "thank u, next" });
  assert.equal(env.sessionSongs.size, 1);
});

async function cloudPaints(ready) {
  let paints = 0;
  const box = { clientWidth: 600, style: {}, isConnected: true };
  const env = {
    $: () => box, bonusPuzzle: { words: [{ word: "rain", count: 3 }] }, censor: (w) => w, cloudWidthWatch: null,
    cloudRepaintQueued: false, cloudLaidWidth: -1, document: { fonts: { ready: Promise.resolve() } },
    // The old loop never yields, so it is let out after fifty turns rather than hanging the suite.
    cloudFontReady: () => ready(paints) || paints > 50,
    cloudMarkup: () => { paints++; return { html: "", height: 10 }; },
  };
  lift(APP, "paintCloud", env).paintCloud();
  await new Promise((done) => setTimeout(done, 5));
  return paints;
}
test("a Word Cloud whose font failed to load is laid once, not for ever", async () => {
  assert.equal(await cloudPaints(() => false), 1);
});
test("a Word Cloud is still laid again when its font arrives late", async () => {
  let asked = 0;
  assert.equal(await cloudPaints(() => ++asked > 1), 2);
});

/* ---------- the Records page ---------- */
// A best set at 11:30 pm in New York, read back in London, where the same take is the next morning.
const inLondon = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(iso));
const row = (s, d, tm) => ({ s, c: s, n: 13, m: "medium", t: "classic", d, tm });
const moved = [row(13, "2026-12-10T04:30:00.000Z", 60), row(9, "2026-12-05T20:00:00.000Z", 80)];   // newest first
const board = [{ score: 13, date: "2026-12-09", time: 60 }, { score: 9, date: "2026-12-05", time: 80 }];

test("a record keeps its circle after the player moves time zone", () => {
  const env = { MODES: { medium: { seconds: 10 } }, isInfiniteToken: () => false, loadRecords: () => board,
    localDayKeyOf: inLondon, dailyBest: () => 0, RUTHLESS_RUNNING_ORDER: [] };
  const { recordHolderRows } = lift(APP, "recordHolderRows", env);
  assert.deepEqual([...recordHolderRows(moved)], [moved[0]]);
});

test("a record keeps its take and its history after the player moves time zone", () => {
  const env = { MODES: { medium: { seconds: 10 } }, loadRecords: () => board, localDayKeyOf: inLondon, cmpRecords };
  const { recordMoves } = lift(APP, ["storedDayKey", "recordMoves"], env);
  assert.deepEqual(recordMoves("medium", moved, { n: 2 }).map((m) => [m.score, m.take]), [[9, 1], [13, 2]]);
});

test("a same-day match still beats one a day away", () => {
  const hist = [row(13, "2026-12-09T20:00:00.000Z", null), row(13, "2026-12-08T20:00:00.000Z", null)];
  const env = { MODES: { medium: { seconds: 0 } }, isInfiniteToken: () => false,
    loadRecords: () => [{ score: 13, date: "2026-12-09" }], localDayKeyOf: inLondon, dailyBest: () => 0, RUTHLESS_RUNNING_ORDER: [] };
  const { recordHolderRows } = lift(APP, "recordHolderRows", env);
  assert.deepEqual([...recordHolderRows(hist)], [hist[0]]);
});

/* ---------- keyboard focus through a redraw ----------
   A stand-in host whose controls are replaced, and focus dropped, each time its markup is written,
   which is what the browser does. A control is found by the attribute or class selectors used here. */
const doc = () => ({ body: { id: "body" }, activeElement: null, querySelectorAll: () => [] });
function host(document, controls) {
  let live = [];
  const el = {
    hidden: false, classList: classes(), addEventListener: (type, fn) => { el["on" + type] = fn; },
    contains: (c) => live.includes(c), querySelectorAll: () => [],
    querySelector: (sel) => live.find((c) => c.matches(sel)) || null,
    set innerHTML(_) {
      if (live.includes(document.activeElement)) document.activeElement = document.body;
      live = controls().map((attrs) => control(document, attrs));
    },
  };
  el.innerHTML = "";
  return el;
}
function control(document, { cls = "", tray = null, ...attrs }) {
  const names = cls.split(" ").filter(Boolean);
  const c = {
    attrs, cls, classList: classes(...names), dataset: { sess: attrs["data-sess"], mode: undefined },
    hasAttribute: (n) => n in attrs, getAttribute: (n) => attrs[n] ?? null,
    matches: (sel) => [...sel.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]|\.([\w-]+)/g)]
      .every(([, n, v, k]) => (k ? names.includes(k) : n in attrs && (v === undefined || attrs[n] === v))),
    closest: (sel) => (sel === ".set-picker" ? (tray ? { id: tray } : null)
      : c.matches(sel.replace(/^button|^#\S+ /, "")) ? c : null),
    focus: () => { document.activeElement = c; },
  };
  return c;
}
const CSS = { escape: (s) => s };

test("a pick on the reward board keeps keyboard focus on the control that was pressed", () => {
  const document = doc();
  const body = host(document, () => [{ "data-reward": "tape-dots" }, { "data-reward-reset": "tape" }, { "data-reward-random": "button" },
    { "data-open-set-picker": "setPicker-btn-pride", "aria-controls": "setPicker-btn-pride" },
    { "data-reward": "btn-pride", "data-variant": "pride-bi", tray: "setPicker-btn-pride" }]);
  const { renderMasteryPage } = lift(APP, ["masteryFocusSelector", "renderMasteryPage"],
    { document, CSS, $: (id) => (id === "masteryBody" ? body : null) });
  for (const sel of ['[data-reward="tape-dots"]', '[data-reward-reset="tape"]', '[data-reward-random="button"]']) {
    body.querySelector(sel).focus();
    renderMasteryPage();
    assert.ok(document.activeElement.matches?.(sel), sel);
  }
  // a pick inside a tray the redraw shuts goes back to the tray's door
  body.querySelector('[data-variant="pride-bi"]').focus();
  renderMasteryPage();
  assert.equal(document.activeElement.attrs?.["aria-controls"], "setPicker-btn-pride");
});

test("stepping the title file keeps keyboard focus in the file", () => {
  const document = doc();
  const titles = ["a", "b", "c"].map((title) => ({ payload: { title } }));
  const env = { document, MASTERY_TITLES: titles, _titleView: 0, wornTitleValue: () => "a", settings: {} };
  const file = host(document, () => [0, 1, 2].flatMap((i) => [
    { cls: "tf-tab" + (i === env._titleView ? " here" : ""), "data-title-view": String(i) },
    { cls: "tf-hold" + (i === env._titleView ? " here" : ""), "data-title-view": String(i) }]));
  env.$ = () => file;
  const { renderTitleStepper } = lift(APP, "renderTitleStepper", env);
  for (const cls of ["tf-tab", "tf-hold"]) {
    file.querySelector(`.${cls}[data-title-view="2"]`).focus();
    env._titleView = 2;
    renderTitleStepper();
    assert.ok(document.activeElement.matches?.(`.${cls}[data-title-view="2"]`), cls);
  }
});

test("changing the sessions range keeps keyboard focus on the range", () => {
  const document = doc();
  const range = host(document, () => ["y1", "m1"].map((v) => ({ "data-sess": v })));
  const page = host(document, () => []);
  const { renderRecordsPage } = lift(APP, "renderRecordsPage", {
    document, _sessView: "y1", _recWired: false, takesShown: 0, loadHistory: () => [], loadTakes: () => ({ n: 0, since: null }),
    MODE_ORDER: [], window: { addEventListener() {} },
    $: (id) => (id === "recordsBody" ? page : id === "recSessions" ? range : null),
  });
  renderRecordsPage();
  const pressed = range.querySelector('[data-sess="m1"]');
  pressed.focus();
  page.onclick({ target: { closest: (sel) => (sel === "[data-sess]" ? pressed : null) } });
  assert.equal(document.activeElement.dataset?.sess, "m1");
});

test("taking a zine off the shelf keeps keyboard focus on its tile", () => {
  const document = doc();
  const env = { document, BONUS_GAMES: [{ id: "redacted" }, { id: "nashville" }], bonusPick: "redacted" };
  const shelf = host(document, () => env.BONUS_GAMES.map((g) => ({ cls: "zine-tile" + (g.id === env.bonusPick ? " is-on" : ""), "data-id": g.id })));
  env.$ = () => shelf;
  env.renderBonusPage = () => { shelf.innerHTML = ""; };
  const { selectBonusGame } = lift(APP, "selectBonusGame", env);
  shelf.querySelector('[data-id="nashville"]').focus();
  selectBonusGame("nashville");
  assert.equal(document.activeElement.attrs?.["data-id"], "nashville");
});
