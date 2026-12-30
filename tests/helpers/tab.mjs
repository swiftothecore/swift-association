// A stand-in tab for the pages that take a step of browser history, whose history fires popstate as a browser's does.
// The page's own listener and every function that moves through history are the real ones, lifted out of js/app.js.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./lift.mjs";

const APP = "../../js/app.js";
export const source = readFileSync(new URL("../../js/app.js", import.meta.url), "utf8");
const PANEL_ROUTES = { stats: "stats", songbook: "songbook", records: "records", glossary: "glossary", charms: "achievements" };

export function tab() {
  const entries = [{ url: "/", state: null }], queue = [];
  let at = 0, pop = null;
  const go = (by) => queue.push(() => { if (entries[at + by]) { at += by; if (env.steppingOff) env.steppedOff(); else pop(); if ("scroll" in entries[at]) env.window.scrollY = entries[at].scroll; } });   // a place the browser kept comes back after its popstate
  const history = {
    get state() { return entries[at].state; },
    pushState: (state, _, url = entries[at].url) => { entries.splice(at + 1); entries.push({ url, state }); at++; },
    replaceState: (state, _, url = entries[at].url) => { entries[at] = { url, state }; },
    back: () => go(-1), forward: () => go(1),
  };
  let shown = "start";
  // The way back every page has, as its own button would press it.
  const ways = { songbook: () => env.closeSongbook(), records: () => env.closeRecords(), stats: () => env.backToPlace(env.statsBackTarget), glossary: () => env.backToPlace(env.under), achievements: () => env.backToPlace(env.under) };
  const screens = new Proxy({}, { get: (_, name) => ({ classList: { contains: () => shown === name }, querySelector: () => ({ click: () => ways[name]() }) }) });
  const OVER = ["results", "bonusplay"], OWN = ["start", "game", ...OVER];
  const show = (name, done) => { env.overEnding = !OWN.includes(name) && (OVER.includes(shown) || env.overEnding); shown = name; if (name === "results") env.takeRunStep(); done?.(); };   // showScreen's own lines about history
  const env = {
    history, screens, PANEL_ROUTES, ROUTE_SLUGS: Object.fromEntries(Object.entries(PANEL_ROUTES).map(([a, b]) => [b, a])), routeUnder: {},
    location: { get pathname() { return entries[at].url; }, search: "", hash: "" }, window: { scrollY: 0, scrollTo: ({ top }) => { env.window.scrollY = top; }, addEventListener: (_, f) => { pop = f; } }, activePageTurn: null, requestAnimationFrame: (f) => f(),
    BOARD_PAGES: {}, activeScreenName: () => shown, liveRunScreen: () => null, giveRunStep() {}, frontPageAtTop() {}, scrollBackToAuto() {}, steppingBack: false, overEnding: false, steppingOff: null, setTimeout: () => 0, under: "start",
    navigator: {}, modal: false, document: { body: { classList: { contains: () => env.modal } } },
    routing: false, routeOwned: false, goingHome: false, leavingForRun: false, bonusEnded: false, settings: { firstRunDone: true }, SONGLESS_ROUTES: [],
    notebookStillShut: () => false, flipInToScreen: show, flipAwayToScreen: show, renderStartPickers() {}, placeWindowAfterTurn() {},
    songbookBackTarget: "start", songbookBackScrollY: 0, songbookBackAlbum: null, recordsBackTarget: "start", doorScrollY: {}, backWithoutLoop: (_, from) => from, noteDoor() {}, renderRecordsPage() {}, statsView: {}, renderSongbook: () => env.keepSbPlace(), revealAfterFlip() {},
    songbookTab: "songs", sbLetter: "", sbShow: "answered", sbWord: "", sbVisit: "", sbOpen: new Set(), sbGuest: null, sbGuestListed: false,
    archivedDailyDate: null, archivedOverRun: false, archivedOffBook: false, statsBackTarget: "start", loadDailyResult: (d) => (d === "2026-12-16" ? {} : null),
    showDailyResult: () => show("results"), applyAgainBtnLabel() {}, refreshStatsLayout() {}, landOnStatsCalendar: (d) => { env.landed = d; }, renderStats() {},
    closeFullSong() {}, closeCustomModal() {}, closeKeepsakes() { env.modal = false; }, closeSettings() {}, closeFirstRun() {}, leaveBonusGame() {},
    $: () => ({ style: {}, querySelectorAll: () => [], querySelector: () => null }),
  };
  lift(APP, ["nameEntry", "keepStep", "stepBackToEnding", "stepHistory", "steppedOff", "takeRunStep", "currentRouteSlug", "pushRoute", "overPage", "steppedBackOver", "routeTo", "backToScreen", "backToPlace", "openSongbook", "closeSongbook", "underSongbook", "keepSbPlace", "takeSbPlace", "openRecords", "closeRecords",
    "openArchivedDaily", "openDailyOffStats", "closeArchivedDaily", "clearRoute"], env);
  env.routeOpeners = { stats: () => { env.routeTo("stats", "start"); show("stats"); }, songbook: () => env.openSongbook(env.underSongbook() || "start"),
    charms: () => { env.routeTo("charms", "start"); show("achievements"); },
    records: () => env.openRecords(history.state?.over === "stats" ? "stats" : "start") };
  const from = source.indexOf('window.addEventListener("popstate"');
  new Function("env", `with (env) { ${source.slice(from, source.indexOf("\n});\n", from) + 4)} }`)(env);
  const settle = () => { let n = 0; while (queue.length && n++ < 20) queue.shift()(); assert.ok(n < 20, "it never stops stepping"); return [shown, entries[at].url]; };
  return { env, entries, settle, back: () => { history.back(); return settle(); }, forward: () => { history.forward(); return settle(); },
    stats: () => { env.routeOpeners.stats(); return settle(); }, home: () => { env.backToPlace("start"); return settle(); } };
}
