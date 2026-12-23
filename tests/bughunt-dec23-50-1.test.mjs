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
