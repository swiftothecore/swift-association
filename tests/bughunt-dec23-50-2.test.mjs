// Records, keepsakes, desk and Mastery fixes, 23 December.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

test("the sessions grid tells the hours in the player's own time format", () => {
  const week = (clock) => lift(APP, "sessionsHTML", {
    settings: { clock, weekStart: "mon" }, _sessView: "wk", todayKey: () => "2026-12-23",
    localDayKeyOf: (d) => d.slice(0, 10), localHourOf: (d) => (d.length > 20 && d.startsWith("20") ? +d.slice(11, 13) : 23),
    keyMinus: (k, n) => new Date(Date.parse(k) - n * 864e5).toISOString().slice(0, 10),
    keyDiff: (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5, keyDow: (k) => new Date(k).getUTCDay(),
    WD_ABBR: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionDayLabel: (k) => k,
    sessHatch: () => "", sessLevel: () => 1, escapeHtml: String,
  }).sessionsHTML([{ d: "2026-12-22T21:10:00.000Z" }]);
  const twelve = week("12"), day = week("24");
  assert.match(twelve, />6p</);
  assert.match(twelve, /1 take · 2026-12-22, 9pm/);
  assert.match(day, />18</);
  assert.match(day, /1 take · 2026-12-22, 21:00/);
  assert.doesNotMatch(day, /\d(am|pm|a|p)</);
});

test("a touch screen can ask a sticker for its hint, and is told to tap for it", () => {
  const shelf = (touch) => lift(APP, ["stickerShelfHTML", "noHover", "drawerTip", "tapTip", "tipSaid"], {
    window: { matchMedia: () => ({ matches: touch }) }, screens: { start: { classList: { contains: () => true } } },
    loadStickers: () => ({ ufo: "2026-12-01" }), stickerCount: () => 1, stickerHintsOn: () => true, escapeHtml: String,
    STICKERS: [{ id: "ufo", name: "UFO", sub: "Down Bad", how: "Catch the bottle", hint: "drifts" },
      { id: "boots", name: "Boots", sub: "", how: "secret", hint: "A dance can be a dangerous thing." },
      { id: "vault-door", name: "Vault", sub: "", how: "secret", hint: null }],
    STICKER_TOTAL: 3, COVER_STICKER_LIMIT: 15, stickerMarkup: () => "",
  }).stickerShelfHTML();
  const phone = shelf(true), desk = shelf(false);
  assert.match(phone, /Tap one you have not earned/);
  assert.match(phone, /data-tip="A dance can be a dangerous thing\."/);
  assert.match(phone, /data-tip="Catch the bottle"/);
  assert.equal((phone.match(/data-tip=/g) || []).length, 2, "the shape with no hint has nothing to say");
  // A mouse has the same bubble, and so has a keyboard, which can only raise one on something it can stop at.
  assert.match(desk, /Point or Tab to one you have not earned/);
  assert.deepEqual([...desk.matchAll(/data-id="([^"]+)"[^>]*data-tip="[^"]*"[^>]* tabindex="0"/g)].map((m) => m[1]), ["ufo", "boots"]);
  assert.equal((desk.match(/tabindex="0"/g) || []).length, 2);
});

test("an open Records page is written again when another tab finishes a run", () => {
  const drawn = [], timers = new Map(); let id = 0, active = true, signing = "";
  const env = { RECORDS_DRAWN_FROM: ["s.history", "s.takes", "s.records", "s.daily"], _recElsewhere: null, takesShown: 40,
    setTimeout: (fn) => { timers.set(++id, fn); return id; }, clearTimeout: (n) => timers.delete(n),
    screens: { records: { classList: { contains: () => active } } }, renderRecordsPage: (n) => drawn.push(n), $: () => ({ value: signing }) };
  const { recordsChangedElsewhere } = lift(APP, "recordsChangedElsewhere", env);
  const settle = () => { for (const [n, fn] of [...timers]) { timers.delete(n); fn(); } };
  for (const key of ["s.history", "s.takes", "s.records.easy", "s.settings", "s.dailyOwner"]) recordsChangedElsewhere(key);
  settle();
  assert.deepEqual(drawn, [40], "once for the whole run, keeping the sheets already on the page");
  recordsChangedElsewhere("s.settings"); recordsChangedElsewhere("s.dailyOwner"); settle();
  assert.equal(drawn.length, 1, "nothing the page is not written from");
  signing = "Bet"; recordsChangedElsewhere("s.history"); settle(); signing = "";
  assert.equal(drawn.length, 1, "nor under a name half written on the sign line");
  active = false; recordsChangedElsewhere("s.history"); settle();
  assert.equal(drawn.length, 1, "nor while it is not the page that is up");
});

test("the keepsakes badge follows a drawer opened in another tab", () => {
  const did = [];
  const { keepsakesChangedElsewhere } = lift(APP, "keepsakesChangedElsewhere", { KEEPSAKES_KEY: "k", STICKERS_KEY: "s", KEEPSAKES_SEEN_KEY: "seen",
    updateKeepsakesNav: () => did.push("badge"), refreshKeepsakes: () => did.push("wall"), placeCoverStickers: () => did.push("cover") });
  keepsakesChangedElsewhere("settings");
  assert.deepEqual(did.splice(0), []);
  keepsakesChangedElsewhere("seen");
  assert.deepEqual(did.splice(0), ["badge"]);
  keepsakesChangedElsewhere("s");
  assert.deepEqual(did.splice(0), ["badge", "wall", "cover"]);
});
