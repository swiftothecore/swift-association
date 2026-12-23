// Records, keepsakes, desk and Mastery fixes, 23 December.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

// Measured in a browser at 320px: "Chairman of the Department" takes three lines there, and in a
// card held at one height its last line and its whole description lay under the drawer front.
test("a prestige title card grows with its title instead of sliding under the drawer", () => {
  const card = css.match(/^ {2}\.tf-card \{([^}]*)\}/m)[1].replace(/\/\*[^]*?\*\//g, "");
  const box = css.match(/^ {2}\.tf-box \{([^}]*)\}/m)[1];
  assert.match(card, /(^|[; ])min-height: 176px/);
  assert.doesNotMatch(card, /(^|[; ])height: /);
  const foot = +card.match(/padding: 24px 26px (\d+)(px)?;/)[1], covered = -box.match(/margin-top: (-\d+)px/)[1];
  assert.ok(foot >= covered, `the drawer covers ${covered}px of the card and its foot keeps ${foot} clear`);
});

// The titles object is 256px wide on a 320px phone, and a tab is 24.4% of the file less its 20px
// inset. Courier Prime runs .6em a character.
test("the rank numerals fit inside their tabs on a 320px phone", () => {
  const px = (body, re) => { const m = body.match(re); return m ? +m[1] : null; };
  const wide = css.match(/^ {2}\.tf-tab \{([^}]*)\}/m)[1], text = css.match(/^ {2}\.tf-tab-tx i \{([^}]*)\}/m)[1];
  const phone = [...css.matchAll(/@container rw \(max-width: (\d+)px\) \{\n((?: {4}.*\n)+?) {2}\}/g)]
    .filter((m) => +m[1] >= 256 && m[2].includes(".tf-")).map((m) => m[2]).join("");
  const last = (re, base) => [...phone.matchAll(re)].map((m) => +m[1]).at(-1) ?? base;
  const gap = last(/\.tf-tab \{[^}]*gap: ([\d.]+)px/g, px(wide, /gap: ([\d.]+)px/));
  const pad = 2 * last(/\.tf-tab \{[^}]*padding-inline: ([\d.]+)px/g, 6.5);
  const size = last(/\.tf-tab-tx i \{[^}]*font-size: ([\d.]+)px/g, px(text, /font-size: ([\d.]+)px/));
  const track = last(/\.tf-tab-tx i \{[^}]*letter-spacing: ([\d.]+)/g, 0.14);
  const stamp = { III: 26, IV: last(/\.tf-tag\.wide \{ width: ([\d.]+)px/g, 36) };
  const room = (256 - 20) * 0.244 - 3 - pad - gap;
  for (const [numeral, tag] of Object.entries(stamp)) {
    const ink = numeral.length * size * (0.6 + track);
    assert.ok(tag + ink <= room, `${numeral} needs ${(tag + ink).toFixed(1)}px of ${room.toFixed(1)}`);
  }
});

const BOARD = { issued: true, level: 13, dates: {}, has: () => true, RANDOM: "random",
  wear: { tape: "", paper: "", trinket: "", button: "", label: "" }, albumColors: {}, brutal: [], stickersLeft: [],
  superHard: true, superHardLevel: 6, stickerHints: true, stickerLevel: 9, stickerTotal: 27, secretHints: true, secretLevel: 10,
  miniButton: () => "", nowButton: () => "", arrow: "" };

test("no two trinket names on the safety pins run into each other", async () => {
  const { rewardBoardHTML } = await import("../js/rewardboard.js");
  const html = rewardBoardHTML(BOARD);
  const names = [...html.matchAll(/class="sp-ch[^"]*" style="left:([\d.]+)%;top:([\d.]+)%"[^]*?class="sp-nm">([^<]*)</g)]
    .map(([, left, top, name]) => ({ left: +left, top: +top, name }));
  assert.equal(names.length, 9);
  // Courier Prime: .6em a character and .04em of tracking. The sizes are .sp-nm's own, at the
  // widths the pins are drawn at from the narrowest cell to the widest.
  for (const width of [225, 235, 256, 273, 320]) {
    const large = Math.min(11, Math.max(8.5, 0.033 * width + 2));
    for (const size of [9, large]) for (let i = 1; i < names.length; i++) {
      const a = names[i - 1], b = names[i];
      if (Math.abs(a.top - b.top) > 10) continue;   // the next pin down
      const gap = (b.left - a.left) / 100 * width - (a.name.length + b.name.length) / 2 * size * 0.64;
      assert.ok(gap > 0, `${a.name} and ${b.name} overlap by ${(-gap).toFixed(1)}px at ${width}px, ${size.toFixed(1)}px type`);
    }
  }
});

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
  const shelf = (touch) => lift(APP, ["stickerShelfHTML", "noHover", "tapTip"], {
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
  assert.match(desk, /Hover one you have not earned/);
  assert.doesNotMatch(desk, /data-tip=/);
});

test("a sticker sheet with every sticker stuck down does not promise a nudge for the rest", async () => {
  const { rewardBoardHTML } = await import("../js/rewardboard.js");
  const what = (board) => rewardBoardHTML({ ...BOARD, ...board }).match(/Sticker hints<\/h3><p class="rw-what">([^<]*)/)[1];
  const boots = { id: "boots", hint: "A dance", art: "<svg ></svg>" };
  for (const stickerHints of [false, true]) {
    assert.equal(what({ stickerHints, stickersLeft: [] }), "nothing left on the sheet to hint at");
    assert.match(what({ stickerHints, stickersLeft: [boots] }), /every shape still on the sheet/);
  }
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
