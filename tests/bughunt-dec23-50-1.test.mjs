import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const source = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

test("How to play opened from the corner turns back to the page it was opened on", () => {
  const press = (screen, back = {}) => {
    const env = { activeScreenName: () => screen, howToBackTarget: "start", glossaryBackTarget: "start", ...back };
    lift(APP, ["openHowTo", "backWithoutLoop", ...(source.includes("\nfunction openHowToFromCorner(") ? ["openHowToFromCorner"] : [])], env);
    const wired = source.match(/\$\("howToPlayLink"\)\.addEventListener\("click", (.+)\);/)[1];
    new Function("env", `with (env) { (${wired})(); }`)(env);
    return env.howToBackTarget;
  };
  assert.equal(press("results"), "results", "a finished run's results are one press away and cannot be reopened");
  assert.equal(press("records"), "records");
  assert.equal(press("start"), "start");
  assert.equal(press("howto", { howToBackTarget: "results" }), "results", "pressed again, it keeps its way back");
  assert.equal(press("glossary", { howToBackTarget: "results", glossaryBackTarget: "howto" }), "results", "and never backs onto a page that backs onto it");
});

test("a jump down the charms, the songbook or the glossary takes the keyboard with it", () => {
  const spot = () => ({ focused: 0, focus() { this.focused++; }, classList: { add() {}, remove() {} }, scrollIntoView() {}, dataset: {} });
  const button = (dataset) => ({ dataset, on: {}, addEventListener(t, fn) { this.on[t] = fn; }, querySelector: () => null, closest: () => null });
  const has = (n) => source.includes(`\nfunction ${n}(`);
  // The charms page, its jumps wired the way it wires them.
  const theme = button({ achTheme: "core" }), stub = button({ achSealed: "core" }), seg = button({ sbJump: "Red" });
  const core = spot(), drawer = spot(), band = spot();
  const album = { ...spot(), dataset: { album: "Red" }, querySelector: () => band };
  const body = (sets) => ({ innerHTML: "", querySelector: () => null, querySelectorAll: (q) => sets[q] || [] });
  const document = {
    getElementById: (id) => ({ "achTheme-core": core, achSecretSection: drawer })[id],
    querySelectorAll: () => [album], activeElement: null,
  };
  const env = { document, earnedAchievements: {}, ACHIEVEMENTS: [], ACH_GROUPS: [], achFamilies: () => [], loadCharmFolds: () => [], secretCharmsLeft: () => [],
    releasedSongs: () => [], allSongs: [], statsSealedDailyDates: () => [], loadSongTally: () => ({ songs: {} }), sbHideFound: () => false,
    $: (id) => id === "achievementsBody" ? body({ "[data-ach-theme]": [theme], "[data-ach-sealed]": [stub] }) : id === "songbookBody" ? body({ "[data-sb-jump]": [seg] }) : null };
  lift(APP, ["renderAchievementsPage", "renderSongbook", "songbookJump", ...(has("carryFocusTo") ? ["carryFocusTo"] : [])], env);
  env.renderAchievementsPage();
  env.renderSongbook();
  for (const [press, land] of [[theme, core], [stub, drawer], [seg, band]]) {
    press.on.click({ detail: 1 });
    assert.equal(land.focused, 0, "a pointer leaves the focus alone");
    press.on.click({ detail: 0 });
    assert.equal(land.focused, 1, "the next Tab carries on from where the jump landed");
  }
});
