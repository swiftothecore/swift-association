// Desk and ambience fixes, 23 December.
import { test } from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";

test("the desk memory is not written while the page still shows yesterday", () => {
  const written = [];
  const env = { deskAtRest: () => true, ownTitleInk: () => "", inkGilded: () => false, shownDayKey: "2027-04-01",
    todayKey: () => "2027-04-02", rememberDesk: () => { written.push(env.todayKey()); return "saved"; } };
  const { rememberDeskNow } = lift(APP, "rememberDeskNow", env);
  assert.equal(rememberDeskNow(), null);
  assert.deepEqual(written, [], "past midnight, not yet redrawn");
  env.shownDayKey = "2027-04-02";
  assert.equal(rememberDeskNow(), "saved", "redrawn, so the copy may be written");
});

test("a redraw of the keepsakes drawer leaves the keyboard on Look at the cover", () => {
  const doc = { activeElement: null };
  const button = () => { const b = { dataset: { closeNotebook: "" }, focus: () => { doc.activeElement = b; } };
    b.closest = (sel) => (sel.includes("[data-close-notebook]") ? b : null); return b; };
  let now = button(); doc.activeElement = now;
  const first = now;
  const body = { contains: (n) => n === first, querySelector: (sel) => (sel === "[data-close-notebook]" ? now : null) };
  lift(APP, "refreshKeepsakes", { document: doc, CSS: { escape: String }, settingsKeepsakesShowing: () => false, renderDeskPrint() {},
    $: (id) => (id === "keepsakesBody" ? body : id === "keepsakesModal" ? { classList: { contains: () => true } } : null),
    renderKeepsakesPage: () => { now = button(); doc.activeElement = null; } }).refreshKeepsakes();
  assert.equal(doc.activeElement, now);
});
