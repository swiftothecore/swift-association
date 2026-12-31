// The keepsakes drawer as it is in the game: its own sheet out of index.html, drawn and wired by js/app.js's own functions
// over a notebook with `has` in it ({ polaroids: { id: iso }, stickers: { id: iso } }), with a browser's history under it, the notebook
// it can be shut from, and Settings, which is the same drawer on a phone.
import { readFileSync } from "node:fs";
import * as config from "../../js/config.js";
import * as storage from "../../js/storage.js";
import { POLAROIDS, POLAROID_BY_ID, POLAROID_CLUES } from "../../js/polaroidlist.js";
import { STICKERS, STICKER_BY_ID } from "../../js/stickers.js";
import { coverStickerSlots } from "../../js/stickerselection.js";
import { dealPrint, deskHangerSVG } from "../../js/deskprint.js";
import { escapeHtml, fnv1a, mulberry32 } from "../../js/util.js";
import { lift } from "./lift.mjs";
import { standInPage } from "./page.mjs";

const APP = "../../js/app.js";
const [app, page] = ["js/app.js", "index.html"].map((file) => readFileSync(new URL("../../" + file, import.meta.url), "utf8"));
const from = page.indexOf('<div id="keepsakesModal"'), SHEET = page.slice(from, page.indexOf("\n</div>\n", from) + 7);
const REAL = ["openKeepsakes", "closeKeepsakes", "renderKeepsakesPage", "refreshKeepsakes", "openFound", "pointOutNew", "markNew", "drawerThing", "drawerNew", "drawerAsked", "WALLET_HOLDS", "walletOpen", "standStickers", "filmWalletHTML", "layWallet", "goToNew", "roomOver", "focusThing",
  "markKeepsakesSeen", "sawKeepsakes", "newKeepsakeCount", "updateKeepsakesNav", "settingsKeepsakesShowing", "keepsakeCount", "stickerCount", "polaroidDeveloped", "polaroidState", "polaroidHang", "keepPegSVG", "keepsakePolaroidHTML", "polaroidHTML", "readyIn",
  "stickerShelfHTML", "stickerTilt", "drawerTip", "tapTip", "tipSaid", "noHover", "earnedOn", "recordDateLabel", "storedDayKey", "lastOneIn", "longDailyDay", "pictureDay", "cluePeg", "keepClueHTML", "clueTear", "pressRoll", "walkDrawer", "carryFocusTo",
  "DESK_PRINT_AT", "deskWallTap", "deskNow", "deskHangerTip", "nameStop", "takeDown", "held", "heldMoves", "heldCell", "heldLine", "heldFaceHTML", "heldKeysHTML", "drawHeld", "turnHeld", "nextHeld", "dropHeld", "hangUp", "heldFrom", "heldToDesk", "sayHowOnPeg",
  "entryNow", "stepOntoSheet", "stepOffSheet", "passStepOn", "stepOffBook", "leaveSheetStep", "stepHistory", "steppedOff", "sheetStepped",
  "openCoverAdmire", "closeCoverAdmire", "endCoverAdmire", "dropCoverAdmire", "drawerBehind", "openCoverChooser", "closeSettings", "openDressDoor", "bookplateTitleToMastery", "fillSettingsKeepsakes", "pushRoute", "currentRouteSlug",
  "scheduleKeepsakeDevWatch", "stopKeepsakeDevWatch", "writePrintWaits", "printWaitTimer"];

export function drawer(has = {}, over = {}) {
  const values = new Map();
  let now = Date.parse(over.now || "2026-12-30T12:00:00Z"), timers = [];
  globalThis.localStorage = { get length() { return values.size; }, key: (i) => [...values.keys()][i], getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: (k) => values.delete(k) };
  storage.saveKeepsakes(has.polaroids || {});
  storage.saveSettings({ favouriteAlbum: "Red" });   // or the era's sticker, in a full set, would be put away
  storage.saveStickers(has.stickers || {});
  const doc = standInPage(`<button id="keepsakesGear"><span class="js-keepsakes-count"></span></button><button id="settingsGear"></button><div id="settingsModal"><div class="card settings-card"><div class="settings-nav"></div><div id="setKeepsakesBody"></div></div></div>` +
    `<div id="loading"><button id="coverOpenTab"></button></div><div id="deskPrint"></div><p id="keptSr"></p>${SHEET}`), $ = (id) => doc.document.getElementById(id);
  const entries = [{ url: "/", state: null }], later = [];
  let at = 0, pushed = 0, clock = 0;   // a second between one press and the next
  const write = (to, state, url = entries[at].url) => { entries[to] = { url: url.replace(/^https:\/\/[^/]+/, ""), state: structuredClone(state) }; at = to; };
  const history = { get state() { return entries[at].state; }, pushState: (state, _, url) => { pushed++; entries.splice(at + 1); write(at + 1, state, url); }, replaceState: (state, _, url) => write(at, state, url), back: () => later.push(-1), forward: () => later.push(1) };
  const env = {
    ...config, ...storage, POLAROIDS, POLAROID_BY_ID, POLAROID_CLUES, STICKERS, STICKER_BY_ID, coverStickerSlots, dealPrint, deskHangerSVG, escapeHtml, fnv1a, mulberry32,
    $, document: doc.document, window: { matchMedia: () => ({ matches: false }), scrollTo() {}, CSS: null }, CSS: { escape: String }, history, location: { get href() { return entries[at].url; }, get pathname() { return entries[at].url; }, search: "", hash: "" }, performance: { now: () => (clock += 1000) }, requestAnimationFrame: (fn) => fn(), setTimeout: (fn, ms) => { timers.push({ fn, due: now + ms }); return timers.at(-1); }, clearTimeout: (t) => { timers = timers.filter((x) => x !== t); },
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } },
    todayKey: () => new Date(now).toISOString().slice(0, 10), localDayKeyOf: (iso) => new Date(iso).toISOString().slice(0, 10),
    screens: Object.fromEntries(["start", "game", "bonusplay", "mastery"].map((name) => [name, { classList: { contains: () => name === "start" } }])), settings: { coverStickerSlots: null }, activeScreenName: () => "start", onIPhone: () => false, notebookStillShut: () => false, admiringCover: () => $("loading").classList.contains("is-admiring"), stickerHintsOn: () => false,
    // Nothing moves, and the art is nobody's business here.
    motionReduced: () => true, animInstant: () => true, polaroidArtLoaded: false, polaroidArt: () => "", stickerMarkup: () => "", smallCoverHTML: () => "", CTA_ARROW: "", _tipPut: null, WALL_FROM: +/\bWALL_FROM = (\d+)/.exec(app)[1], DAY_PRINTS: null, dayPrintOn: () => null, pictureButtons: (a, b) => `<button id="${a}"></button><button id="${b}"></button>`,
    deskShows: () => true, deskSwapMoves: () => false, deskOpenOnClose: false, sheetStep: null, steppingOff: null, lastFocusedBeforeKeepsakes: null, lastFocusedBeforeSettings: null, settingsPanel: "", phoneDesk: () => false, keepsakeDevTimer: null,
    // The turns of the cover are over as soon as they are asked for. A page that is opened puts its address in the bar.
    coverAdmireBack: null, shutNotebook: (done) => done(), revealNotebook: (done) => done(), shelfAfterSettings: false, ballWatch: null, bpTitleBtn: () => ({ classList: { contains: () => false } }), backWithoutLoop: (to, from) => from,
    openSettings: () => { const m = $("settingsModal"); m.classList.add("open"); env.stepOntoSheet(m, env.closeSettings); }, showSettingsPanel: (id) => { env.settingsPanel = id; if (id === "keepsakes") env.fillSettingsKeepsakes(); },
    routing: false, routeOwned: false, openMastery: () => { env.pushRoute("mastery"); env.dropCoverAdmire(); },
    deskWired: true, deskOpening: false, deskShown: "", deskRenderId: 0, anniversaryNote: () => null, guestDayNote: () => null, sayKept: (words) => { $("keptSr").textContent = words; },
    ...over,
  };
  lift(APP, REAL, env);
  const move = (by) => { if (entries[at + by]) { at += by; env.sheetStepped(); } };
  const settle = () => { while (later.length) move(later.shift()); };
  return {
    env, doc, $, body: $("keepsakesBody"), settle, steps: () => at, active: () => doc.document.activeElement,
    isOpen: () => $("keepsakesModal").classList.contains("open"),
    open() { env.openKeepsakes(); return this; }, close() { env.closeKeepsakes(); settle(); return this; },
    back() { move(-1); settle(); return this; }, forward() { move(1); settle(); return this; },
    entry: () => ({ ...entries[at], ahead: entries.length - 1 - at }), pushed: () => pushed, coverUp: () => env.admiringCover(),
    // Time goes by, and whatever was waiting for it is done.
    wait(ms) { now += ms; for (const t of timers.filter((x) => x.due <= now)) { env.clearTimeout(t); t.fn(); } return this; },
    peg: (id) => $("keepsakesBody").querySelector(`.keep-cell[data-id="${id}"]`), sticker: (id) => $("keepsakesBody").querySelector(`.stick-cell[data-id="${id}"]`),
  };
}
export const words = (el) => el.textContent.replace(/\s+/g, " ").trim();
// `n` of a set, each earned a day after the one before it, the last of them on `last`.
export const some = (set, n, last = "2026-12-20") => Object.fromEntries(set.slice(0, n).map((x, i) => [x.id, new Date(Date.parse(last + "T12:00:00Z") - (n - 1 - i) * 864e5).toISOString()]));
