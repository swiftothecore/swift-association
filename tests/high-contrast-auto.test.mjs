// High contrast is a setting of three words now, "auto", "on" and "off", and a notebook from before
// that holds true or false. Every page that reads it for itself has to agree, or the one that was
// missed treats the word "off" as a yes: the 404 page did, before this shipped.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const boot = (f) => read(f).split("<script>").slice(1).map((s) => s.split("</script>")[0]).find((s) => s.includes("highContrast"));

function contrastOf(file, stored, systemWants) {
  const attrs = {}, root = { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; }, toggleAttribute() {}, style: { setProperty() {} }, classList: { add() {}, toggle() {} } };
  const matchMedia = (q) => ({ matches: q.includes("contrast") && systemWants, addEventListener() {} });
  const window = { matchMedia, addEventListener() {} };
  vm.runInNewContext(boot(file), { window, matchMedia, location: { pathname: "/", search: "" }, setTimeout() {}, console,
    localStorage: { getItem: (k) => (k.endsWith("settings") ? JSON.stringify({ highContrast: stored }) : null) },
    document: { documentElement: root, body: root, querySelector: () => root, addEventListener() {} } });
  return attrs["data-contrast"] === "high";
}

for (const systemWants of [false, true]) {
  test(`every page reads high contrast the same way, system asking: ${systemWants}`, () => {
    for (const stored of [true, false, "auto", "on", "off", undefined]) {
      const want = stored === "on" || stored === true || (stored !== "off" && systemWants);
      for (const file of ["404.html", "search/index.html"]) assert.equal(contrastOf(file, stored, systemWants), want, `${file}, ${stored}`);
      if (typeof stored === "boolean") continue;   // loadSettings has turned these into words by now
      const env = { settings: { highContrast: stored }, window: { matchMedia: () => ({ matches: systemWants }) } };
      assert.equal(lift("../../js/app.js", "highContrastOn", env).highContrastOn(), want, `the game, ${stored}`);
    }
  });
}

test("a notebook that had high contrast on keeps it, and one that had it off asks the system", async () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } };
  const { loadSettings } = await import("../js/storage.js");
  const { SETTINGS_KEY } = await import("../js/config.js");
  for (const [was, is] of [[true, "on"], [false, "auto"], ["off", "off"], ["on", "on"]]) {
    store[SETTINGS_KEY] = JSON.stringify({ highContrast: was });
    assert.equal(loadSettings().highContrast, is);
  }
  delete store[SETTINGS_KEY];
  assert.equal(loadSettings().highContrast, "auto");
});

test("voiding charms or stats redraws the counts on the front page's cards", () => {
  for (const which of ["ach", "stats", "all-but"]) {
    let drawn = 0;
    const env = { updateCardLines: () => { drawn++; }, settingsOverRun: () => false, settings: {}, screens: {} };
    const none = { classList: { contains: () => false } };
    env.screens = new Proxy({}, { get: () => none });
    lift("../../js/app.js", "performDanger", env).performDanger(which);
    assert.equal(drawn, 1, which);
  }
});
