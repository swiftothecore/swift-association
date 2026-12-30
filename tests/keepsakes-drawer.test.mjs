// The keepsakes drawer: what it says is new, how it is got into and out of, what it gives away and what it must not, and what
// it says of a set with nothing in it, something, and everything. It is drawn by the game's own functions (helpers/drawer.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GUESTS } from "../js/config.js";
import { dealPrint, deskHangerSVG } from "../js/deskprint.js";
import { POLAROIDS, POLAROID_BY_ID, POLAROID_CLUES } from "../js/polaroidlist.js";
import { loadKeepsakes, loadKeepsakesSeen, saveKeepsakes, saveKeepsakesSeen } from "../js/storage.js";
import { STICKERS } from "../js/stickers.js";
import { drawer, some, words } from "./helpers/drawer.mjs";
import { classes } from "./helpers/ledger.mjs";
import { lift } from "./helpers/lift.mjs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const DAY = 864e5, plain = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const wallet = (d) => d.body.querySelector(".keep-new");
const names = (d) => wallet(d).querySelectorAll(".keep-new-name");
const inHand = (d) => d.doc.document.querySelector(".held-print");
const key = (d, does) => inHand(d).querySelector(`button[data-held="${does}"]`);
// Everything there is to read on a thing: printed, in its bubble, and by ear.
const lines = (el) => [el, ...el.querySelectorAll(":not(html)")].flatMap((e) => [...e.attributes.filter((a) => /^(title|aria-label|data-tip)$/.test(a.name)).map((a) => a.value), ...e.childNodes.filter((n) => !n.tag).map((n) => n.textContent)]);
// A notebook with `n` new things in it, the prints first and then the stickers, each a day newer than the last.
const fresh = (n) => {
  const all = [...POLAROIDS.map((x) => ["polaroids", x]), ...STICKERS.map((x) => ["stickers", x])].slice(0, n), has = { polaroids: {}, stickers: {} };
  all.forEach(([kind, x], i) => { has[kind][x.id] = new Date(Date.parse("2026-10-01T12:00:00Z") + i * DAY).toISOString(); });
  return { has, newest: all.map(([, x]) => x.name).reverse() };
};

/* ---------- What is new ---------- */

test("what is new is read before it is marked as seen, and is dropped as the drawer closes", () => {
  const d = drawer({ polaroids: some(POLAROIDS, 3), stickers: some(STICKERS, 1) });
  saveKeepsakesSeen({ polaroids: { [POLAROIDS[0].id]: true }, stickers: {} });
  d.env.updateKeepsakesNav();
  assert.equal(words(d.$("keepsakesGear")), "3");
  d.open();
  assert.deepEqual(d.body.querySelectorAll(".is-new").map((c) => c.dataset.id).sort(), [POLAROIDS[1].id, POLAROIDS[2].id, STICKERS[0].id].sort());
  assert.equal(words(d.$("keepsakesGear")), "", "and the badge is out by the time it is up");
  assert.match(d.peg(POLAROIDS[1].id).getAttribute("aria-label"), /^New\. /);
  // The wall draws itself again under the player, when a print finishes coming up. What was new still is.
  d.env.refreshKeepsakes();
  assert.equal(d.body.querySelectorAll(".is-new").length, 3);
  assert.equal(names(d).length, 3);
  d.close().open();
  assert.equal(d.body.querySelectorAll(".is-new").length, 0);
  assert.equal(wallet(d), null);
});

test("every way out of the drawer lets go of what was new and of a print in the hand", () => {
  for (const way of ["closeKeepsakes", "closeSettings"]) {
    let dropped = 0;
    const drawerNew = new Map([["polaroid:seven", {}]]), sheet = { classList: classes("open"), setAttribute() {}, focus() {} };
    lift("../../js/app.js", way, { drawerNew, dropHeld: () => { dropped++; }, $: () => sheet, document: { body: { classList: classes() }, contains: () => true }, shelfAfterSettings: false, deskOpenOnClose: false })[way]();
    assert.deepEqual([drawerNew.size, dropped], [0, 1], way);
  }
});

test("a thing earned while the drawer is open counts as seen only if somebody is looking", () => {
  for (const [hidden, left] of [[false, ""], [true, "1"]]) {
    const d = drawer({ polaroids: some(POLAROIDS, 2) }).open();
    d.doc.document.hidden = hidden;
    saveKeepsakes({ ...loadKeepsakes(), seven: "2026-12-30T11:00:00Z" });
    d.env.updateKeepsakesNav();
    d.env.refreshKeepsakes();
    assert.ok(d.peg("seven").classList.contains("is-new"));
    assert.equal(words(d.$("keepsakesGear")), left);
  }
});

test("a phone's divider drawn again in a tab nobody is looking at leaves what is new for them", () => {
  for (const hidden of [true, false]) {
    const d = drawer({ polaroids: some(POLAROIDS, 2) }, { phoneDesk: () => true, deskShows: () => false });
    d.env.openSettings();
    d.doc.document.hidden = hidden;
    d.env.showSettingsPanel("keepsakes");
    assert.equal(d.env.newKeepsakeCount(), hidden ? 2 : 0);
    assert.equal(d.$("setKeepsakesBody").querySelectorAll(".is-new").length, 2);
  }
});

test("opened from a name on the results page, it is that one that is pointed at", () => {
  const d = drawer({ polaroids: some(POLAROIDS, 4) });
  d.env.openFound({ dataset: { found: "polaroid:paris" }, ariaLabel: "" });
  assert.deepEqual(d.body.querySelectorAll(".is-asked").map((c) => c.dataset.id), ["paris"]);
  assert.equal(d.active(), d.peg("paris"));
  d.env.refreshKeepsakes();
  assert.deepEqual(d.body.querySelectorAll(".is-asked").map((c) => c.dataset.id), ["paris"], "and still is when the wall is drawn again");
  d.close().open();
  assert.equal(d.body.querySelectorAll(".is-asked").length, 0);
});

/* ---------- The wallet ---------- */

test("the wallet names what is new, newest first, and counts the ones there is no room for", () => {
  const first = (n) => fresh(n).newest;
  const says = { 1: ([a]) => a, 2: ([a, b]) => `${a} and ${b}`, 4: ([a, b, c, e]) => `${a}, ${b}, ${c}, and ${e}`,
    5: ([a, b, c]) => `${a}, ${b}, ${c}, and 2 more`, 51: ([a, b, c]) => `${a}, ${b}, ${c}, and 48 more` };
  for (const [n, line] of Object.entries(says)) {
    const d = drawer(fresh(+n).has).open(), all = names(d);
    assert.equal(words(wallet(d).querySelector(".keep-new-names")), line(first(+n)), `${n} new`);
    // A line may break after a button, so a comma left outside one could start the next line.
    for (const text of wallet(d).querySelector(".keep-new-names").childNodes.filter((x) => !x.tag)) assert.doesNotMatch(text.textContent, /,/);
    assert.equal(all.filter((b) => b.dataset.new).length, +n > 4 ? 3 : +n);
    const pocket = wallet(d).querySelectorAll(".pw-thing");
    assert.equal(pocket.length, Math.min(+n, 9), "at most nine stand in the pocket");
    assert.equal(pocket[0].dataset.new, all[0].dataset.new, "with the newest in front");
    assert.equal(wallet(d).querySelector(".pw-things").getAttribute("aria-hidden"), "true", "and the names are what is read");
    assert.equal(d.body.querySelectorAll(".keep-new").length, 1);
  }
});

test("the ones that were tucked away unfold in their order, and a keyboard is put on the first of them", () => {
  const { has, newest } = fresh(7);
  for (const byKey of [true, false]) {
    const d = drawer(has).open(), more = names(d).at(-1);
    assert.equal(words(more), "4 more");
    more.focus();
    if (byKey) more.press("Enter"); else more.click();
    assert.deepEqual(names(d).map((b) => words(b).replace(/,$/, "")), newest);
    if (byKey) assert.equal(d.active(), names(d)[3]);
  }
});

test("the second half of a double-click on \"more\" is not a press on the name that has come up under it", () => {
  let now = 5000;
  const d = drawer(fresh(7).has, { performance: { now: () => now } }).open();
  names(d).at(-1).click();
  now += 200;
  names(d)[3].click();
  assert.deepEqual(d.doc.ran, []);
  now += 400;
  names(d)[3].click();
  assert.equal(d.doc.ran.length, 1);
});

test("a name in the wallet runs the sheet to its thing, and takes the keyboard along only if it was a key", () => {
  const { has } = fresh(26), sheet = (d) => d.body.closest(".card");
  for (const byKey of [true, false]) {
    const d = drawer(has).open(), name = names(d)[0], at = d.sticker(STICKERS[1].id);
    assert.equal(name.dataset.new, "sticker:" + STICKERS[1].id);
    name.focus();
    if (byKey) name.press("Enter"); else name.click();
    assert.deepEqual(d.doc.ran, [sheet(d)]);
    assert.equal(d.active(), byKey ? at : name);
  }
});

test("the wallet's list stays out when the wall draws itself again, and is folded again the next time the drawer is opened", () => {
  const { has, newest } = fresh(9), d = drawer(has).open();
  names(d).at(-1).click();
  assert.equal(names(d).length, 9);
  d.env.refreshKeepsakes();
  assert.deepEqual(names(d).map((b) => words(b).replace(/,$/, "")), newest);
  assert.ok(wallet(d).classList.contains("is-all"));
  // On a phone the way out is Settings' own.
  for (const shut of ["closeKeepsakes", "closeSettings"]) {
    d.env.walletOpen = true;
    d.$(shut === "closeSettings" ? "settingsModal" : "keepsakesModal").classList.add("open");
    d.env[shut]();
    assert.equal(d.env.walletOpen, false, shut);
  }
  const again = drawer(has).open();
  assert.equal(names(again).length, 4);
});

test("a keyboard on a name in the wallet keeps its place when the wall draws itself again", () => {
  const d = drawer(fresh(7).has).open(), at = names(d)[1].dataset.new;
  names(d)[1].focus();
  d.env.refreshKeepsakes();
  assert.ok(d.active() === names(d)[1]);
  assert.equal(d.active().dataset.new, at);
  // One that is tucked away by something newer still leaves the keyboard on what brings it out.
  names(d)[2].focus();
  saveKeepsakes({ ...loadKeepsakes(), [POLAROIDS[9].id]: "2026-12-30T11:00:00Z" });
  d.env.refreshKeepsakes();
  assert.ok(d.active() === names(d).at(-1));
  assert.match(words(d.active()), /more$/);
});

test("the one mark of a drawer opened on something goes along to the next thing asked for", () => {
  const d = drawer(fresh(3).has), asked = () => d.body.querySelectorAll(".is-asked").map((c) => c.dataset.id);
  d.env.openFound({ dataset: { found: `polaroid:${POLAROIDS[0].id}` }, ariaLabel: "" });
  names(d)[0].click();
  assert.deepEqual(asked(), [POLAROIDS[2].id]);
  d.env.refreshKeepsakes();
  assert.deepEqual(asked(), [POLAROIDS[2].id]);
});

test("there is no wallet when nothing is new", () => {
  assert.equal(wallet(drawer().open()), null);
  const d = drawer({ polaroids: some(POLAROIDS, 5), stickers: some(STICKERS, 5) });
  d.env.markKeepsakesSeen();
  assert.equal(wallet(d.open()), null);
});

/* ---------- In and out ---------- */

test("the drawer stands on one step of history, and a print in the hand on one more, and both are given back", () => {
  const up = { polaroids: some(POLAROIDS, 6) }, take = (d) => { d.body.querySelector(".keep-cell[role]").click(); assert.ok(inHand(d)); return d; };
  let d = drawer(up).open();
  assert.equal(d.steps(), 1);
  d.close();
  assert.equal(d.steps(), 0);

  d = take(drawer(up).open());
  assert.equal(d.steps(), 2);
  d.back();
  assert.deepEqual([d.steps(), d.isOpen(), inHand(d)], [1, true, null], "back hangs it up, and leaves the drawer");
  d.back();
  assert.deepEqual([d.steps(), d.isOpen()], [0, false]);

  // Hung up by its own key, and the drawer shut with one still in the hand.
  d = take(drawer(up).open());
  key(d, "hang").click(); d.settle();
  assert.deepEqual([d.steps(), d.isOpen(), inHand(d)], [1, true, null]);
  take(d).close();
  assert.deepEqual([d.steps(), d.isOpen(), inHand(d)], [0, false, null], "one at a time, and none left over");
});

test("the shut cover stands on the drawer's own step, and every way out of it brings the drawer back onto that step", () => {
  const strip = (d) => (d.$("keepsakesModal").classList.contains("open") ? d.body : d.$("setKeepsakesBody")).querySelector("[data-close-notebook]");
  const has = { polaroids: some(POLAROIDS, 6), stickers: some(STICKERS, 2) };
  const phone = { phoneDesk: () => true, deskShows: () => false };
  for (const onPhone of [false, true]) for (const way of ["back", "close", "forward"]) {
    const d = drawer(has, onPhone ? phone : {}), sheet = onPhone ? "settingsModal" : "keepsakesModal", said = `${way}${onPhone ? " on a phone" : ""}`;
    const up = () => d.$(sheet).classList.contains("open");
    if (onPhone) { d.env.openSettings(); d.env.showSettingsPanel("keepsakes"); } else d.open();
    strip(d).click(); d.settle();
    assert.deepEqual([d.coverUp(), up(), d.steps(), d.entry().ahead, d.entry().state.of], [true, false, 1, 0, "loading"], said);
    if (way === "forward") {   // as after a reload, which walks the step back off and leaves it ahead
      const was = d.entry().state;
      d.env.endCoverAdmire(); d.env.stepOffSheet(d.$("loading")); d.settle();
      assert.equal(d.steps(), 0);
      d.forward();
      assert.deepEqual([d.coverUp(), d.steps(), d.entry().state.of], [true, 1, was.of], "forward shuts it again");
      d.back();
    } else if (way === "back") d.back();
    else { d.env.closeCoverAdmire(); d.settle(); }
    assert.deepEqual([d.coverUp(), up(), d.steps(), d.entry().ahead, d.entry().state.of], [false, true, 1, 0, sheet], said);
    assert.equal(d.pushed(), 1, `${said}: the same step throughout, since Chrome skips one taken with no press on the page`);
    d.back();
    assert.deepEqual([up(), d.steps(), d.coverUp()], [false, 0, false], `${said}: and one more press is out of it`);
  }
});

test("a drawer opened over a book already shut has a step of its own, and a page opened over it leaves none behind", () => {
  const d = drawer({ polaroids: some(POLAROIDS, 6) }).open(), strip = () => d.body.querySelector("[data-close-notebook]");
  strip().click(); d.settle();
  d.open();
  assert.deepEqual([d.steps(), d.isOpen(), d.coverUp()], [2, true, true]);
  d.back();
  assert.deepEqual([d.steps(), d.isOpen(), d.coverUp()], [1, false, true], "back puts the drawer away and leaves the book shut");
  d.forward();
  assert.deepEqual([d.steps(), d.isOpen(), d.coverUp()], [2, true, true]);
  // Back past the book to the first drawer, and forward from there is onto the step the second one left.
  d.back(); d.back();
  assert.deepEqual([d.steps(), d.isOpen(), d.coverUp()], [1, true, false]);
  d.forward();
  assert.deepEqual([d.steps(), d.isOpen(), d.coverUp()], [1, true, false], "forward leaves the drawer as it was, on its own step");
  strip().click(); d.settle();
  assert.deepEqual([d.steps(), d.isOpen(), d.coverUp()], [1, false, true]);
  d.env.openMastery(); d.settle();
  assert.deepEqual([d.steps(), d.entry().url, d.entry().ahead, d.coverUp()], [1, "/mastery", 0, false]);
  assert.ok(!d.env.sheetStep);
});

test("closing the list of cover stickers comes back to the drawer, and a door on to another page does not", () => {
  const chooser = () => { const d = drawer({ polaroids: some(POLAROIDS, 6) }).open(); d.env.openCoverChooser(false); d.settle(); assert.deepEqual([d.steps(), d.isOpen()], [1, false]); return d; };
  for (const way of ["close", "back"]) {
    const d = chooser();
    if (way === "back") d.back(); else { d.env.closeSettings(); d.settle(); }
    assert.deepEqual([d.steps(), d.entry().ahead, d.entry().state.of, d.isOpen()], [1, 0, "keepsakesModal", true], way);
  }
  for (const door of [(d) => d.env.openDressDoor("mastery"), (d) => d.env.bookplateTitleToMastery()]) {
    const d = chooser();
    door(d); d.settle();
    assert.deepEqual([d.isOpen(), d.steps(), d.entry().url, d.entry().state.sheet], [false, 1, "/mastery", undefined]);
  }
  // Credits is pressed inside a long list of the menu's own buttons.
  const app = read("js/app.js"), at = app.indexOf('b.dataset.action === "credits") {');
  assert.match(app.slice(at, app.indexOf("openCredits(", at)), /shelfAfterSettings = false;[^\n]*\n\s*closeSettings\(\)/);
});

test("the second half of a double-click does not hang a print straight back up, or turn it over", () => {
  let now = 0;
  const d = drawer({ polaroids: some(POLAROIDS, 3) }, { performance: { now: () => now } }).open(), dark = () => inHand(d).querySelector(".held-scrim");
  d.peg(POLAROIDS[0].id).click();
  now = 150; dark().click(); inHand(d).querySelector(".held-card").click();
  assert.ok(!words(inHand(d)).includes(POLAROIDS[0].how));
  now = 600; dark().click(); d.settle();
  assert.equal(inHand(d), null, "and a press on the dark still does");
  d.peg(POLAROIDS[0].id).click();
  key(d, "hang").click(); d.settle();
  assert.equal(inHand(d), null, "its keys are never held back");
});

test("a print in the hand is a print that is up, turns over to what earned it, and goes back to its own peg", () => {
  const d = drawer({ polaroids: some(POLAROIDS, 3) }).open(), [a, b, c] = POLAROIDS;
  for (const p of POLAROIDS.slice(3)) d.peg(p.id).click();
  assert.equal(inHand(d), null, "an empty peg has nothing to take down");
  d.peg(a.id).focus(); d.peg(a.id).press("Enter");
  assert.ok(d.peg(a.id).classList.contains("is-held"));
  assert.ok(words(inHand(d)).includes(a.name) && !words(inHand(d)).includes(a.how));
  key(d, "turn").click();
  assert.ok(words(inHand(d)).includes(a.how) && words(inHand(d)).includes("December 18, 2026"));
  inHand(d).press("ArrowRight");
  assert.ok(words(inHand(d)).includes(b.name) && !words(inHand(d)).includes(b.how), "the next one comes face up");
  inHand(d).press("ArrowLeft"); inHand(d).press("ArrowLeft");
  assert.ok(words(inHand(d)).includes(c.name), "and the line goes round");
  inHand(d).press("Escape"); d.settle();
  assert.equal(d.active(), d.peg(c.id));
  assert.equal(d.body.querySelectorAll(".is-held").length, 0);
  assert.ok(d.isOpen());
});

/* ---------- What it gives away ---------- */

test("every polaroid has a clue, and none of them says its name or the whole of how", () => {
  assert.deepEqual(Object.keys(POLAROID_CLUES).sort(), POLAROIDS.map((p) => p.id).sort());
  for (const p of POLAROIDS) {
    const clue = plain(POLAROID_CLUES[p.id]);
    assert.ok(clue.length > 12, p.id);
    // "seven" is a number in other people's clues, and "stars" a word, so a name is looked for in its own.
    for (const name of [p.name, p.name.replace(/^the /, ""), p.sub, p.how]) assert.ok(!` ${clue} `.includes(` ${plain(name)} `), `${p.id}: ${POLAROID_CLUES[p.id]}`);
    for (const [, title] of p.how.matchAll(/“([^”]+)”/g)) if (title.includes(" ")) assert.ok(!clue.includes(plain(title)), `${p.id} names ${title}`);
  }
  assert.equal(new Set(Object.values(POLAROID_CLUES)).size, POLAROIDS.length);
});

test("today's clue hangs on one peg that is not earned, all day, whatever is earned meanwhile", () => {
  const dealt = new Set();
  for (let k = 0; k < 60; k++) {
    const day = new Date(Date.parse("2026-12-30") + k * DAY).toISOString().slice(0, 10), up = k % POLAROIDS.length;
    // A different set is up each day, so not always the first ones on the wall.
    const had = Object.fromEntries(POLAROIDS.filter((_, i) => (i * 7 + k) % POLAROIDS.length < up).map((p) => [p.id, "2026-11-05T12:00:00Z"]));
    const { cluePeg } = lift("../../js/app.js", "cluePeg", { todayKey: () => day, localDayKeyOf: (iso) => iso.slice(0, 10), POLAROIDS, dealPrint });
    const id = cluePeg(had);
    assert.ok(POLAROID_BY_ID[id] && !had[id], `${day}, with ${up} up`);
    const other = POLAROIDS.find((p) => !had[p.id] && p.id !== id)?.id;
    if (other) assert.equal(cluePeg({ ...had, [other]: day + "T09:00:00Z" }), up ? id : "paris", "another one earned today moves nothing");
    assert.equal(cluePeg({ ...had, [id]: day + "T09:00:00Z" }), "", "and once it is earned there is no more until tomorrow");
    dealt.add(id);
  }
  assert.ok(dealt.size > 12, "and it goes about the wall");
});

test("there is one scrap on the wall, on an empty peg, and none when nothing is missing", () => {
  for (const up of [0, 1, 12, 23, 24]) {
    const d = drawer({ polaroids: some(POLAROIDS, up) }).open(), scraps = d.body.querySelectorAll(".keep-clue");
    assert.equal(scraps.length, up < 24 ? 1 : 0, `${up} up`);
    if (!scraps.length) continue;
    const peg = scraps[0].closest(".keep-cell"), p = POLAROID_BY_ID[peg.dataset.id];
    assert.equal(peg.dataset.state, "locked");
    assert.ok(words(scraps[0]).includes(POLAROID_CLUES[p.id]));
    if (!up) assert.equal(p.id, "paris", "the easiest there is, for somebody with nothing yet");
  }
});

test("a thing not earned gives nothing away, whoever or whatever reads the page", () => {
  const said = (el) => lines(el).join(" ");
  for (const hinting of [false, true]) {
    const d = drawer({}, { stickerHintsOn: () => hinting }).open();
    for (const p of POLAROIDS) for (const secret of [p.name, p.how, p.sub]) assert.ok(!said(d.peg(p.id)).includes(secret), p.id);
    for (const s of STICKERS) {
      const all = said(d.sticker(s.id));
      for (const secret of [s.name, s.sub, s.how]) assert.ok(!all.includes(secret), `${s.id}: ${secret}`);
      assert.equal(all.includes(s.hint), hinting, s.id);
      assert.equal(d.sticker(s.id).hasAttribute("tabindex"), hinting, "a shape with nothing to say is no stop");
    }
  }
});

test("every sticker has a hint, and every guest's is that guest's own", () => {
  for (const s of STICKERS) {
    assert.ok(s.hint && s.hint.length > 12, s.id);
    assert.notEqual(s.hint, s.how);
    for (const secret of [s.name, s.how]) assert.ok(!plain(s.hint).includes(plain(secret)), `${s.id}: ${s.hint}`);
  }
  assert.equal(new Set(STICKERS.map((s) => s.hint)).size, STICKERS.length, "no two alike");
  const guests = STICKERS.filter((s) => s.id.startsWith("guest-"));
  assert.ok(guests.length);
  for (const s of guests) {
    const guest = GUESTS.find((g) => "guest-" + g.id === s.id);
    assert.ok(guest, s.id);
    for (const part of guest.name.split(" ")) assert.ok(!` ${plain(s.hint)} `.includes(` ${plain(part)} `), `${guest.name} is named in "${s.hint}"`);
  }
});

/* ---------- What it says ---------- */

const counts = (d) => d.body.querySelectorAll(".keep-head .keep-counter").map((c) => c.getAttribute("aria-label"));
const leads = (d) => words(d.body.querySelector(".keep-leads"));
const shelf = (d) => words(d.body.querySelector(".stick-head .keep-lead"));
const cover = (d) => words(d.body.querySelector(".stick-cover-line"));
const P = POLAROIDS.length, S = STICKERS.length;

test("the counts and the words are true with nothing in the drawer, with something, and with everything", () => {
  const at = (p, s, over) => drawer({ polaroids: some(POLAROIDS, p), stickers: some(STICKERS, s) }, over).open();
  const none = at(0, 0), all = at(P, S);
  assert.deepEqual(counts(none), [`0 of ${P} polaroids`, `0 of ${S} stickers. Go down to them`]);
  assert.match(leads(none), /Every empty peg is one you have not earned\./);
  assert.doesNotMatch(leads(none), /Tap a print/, "there is no print to tap");
  assert.equal(cover(none), "Nothing is on the front of the notebook yet.");

  for (const [p, s] of [[1, 0], [0, 1], [9, 11], [P - 1, S - 1]]) {
    const d = at(p, s);
    assert.deepEqual(counts(d), [`${p} of ${P} polaroids`, `${s} of ${S} stickers. Go down to them`]);
    assert.deepEqual(d.body.querySelectorAll(".keep-head .keep-counter-n").map(words), [String(p), String(s)]);
    assert.equal(words(d.body.querySelector(".stick-head .keep-counter-n")), String(s));
    assert.equal(/Tap a print to take it down/.test(leads(d)), p > 0);
    assert.doesNotMatch(leads(d) + shelf(d), /The last one was|are up\.|All \d+ are in/, "nothing is finished yet");
    assert.equal(d.body.closest(".card").querySelector(".keep-roll"), null);
  }
  assert.deepEqual(counts(all), [`${P} of ${P} polaroids`, `${S} of ${S} stickers. Go down to them`]);

  for (const [n, line] of [[1, "Your first sticker is"], [2, "Both of your stickers are"], [15, "All 15 of your stickers are"], [16, "15 of your 16 stickers are"]]) assert.equal(cover(at(0, n)), `${line} on the front of your notebook.`);
  assert.equal(at(0, 15).body.querySelector("[data-choose-cover]"), null);
  assert.ok(at(0, 16).body.querySelector("[data-choose-cover]"), "past what the cover holds, there is a choosing to do");
});

test("the wait is mentioned only while a print is coming up", () => {
  const five = { seven: "2026-12-30T11:55:00Z" };
  assert.match(leads(drawer({ polaroids: five }).open()), /A new print develops in thirteen minutes\./);
  assert.match(words(drawer({ polaroids: five }).open().peg("seven")), /ready in 8 minutes/);
  assert.doesNotMatch(leads(drawer({ polaroids: { seven: "2026-12-30T11:40:00Z" } }).open()), /minutes/);
});

test("a finished set says which was the last one in, and the day, with the year only when it is another", () => {
  // Earned in an order of their own, so the last one in is not the last on the wall.
  const done = (set, last, day) => ({ ...some(set, set.length, "2026-11-30"), [last]: `${day}T12:00:00Z` });
  const d = drawer({ polaroids: done(POLAROIDS, "seven", "2026-12-08"), stickers: done(STICKERS, "ufo", "2026-12-13") }).open();
  assert.match(leads(d), new RegExp(`All ${P} are up\\. The last one was seven, on December 8\\.`));
  assert.match(shelf(d), new RegExp(`All ${S} are in.* The last one was UFO, on December 13\\.`));
  assert.doesNotMatch(leads(d) + shelf(d), /not one you have found|earned by playing/);
  const later = drawer({ polaroids: done(POLAROIDS, "seven", "2026-12-08") }, { now: "2027-02-01T12:00:00Z" }).open();
  assert.match(leads(later), /on December 8, 2026\./);
});

test("the stamp waits for the last print to come up, is pressed once, and there is only ever one of it", () => {
  const all = some(POLAROIDS, P), stamps = (d) => d.body.closest(".card").querySelectorAll(".keep-roll");
  assert.equal(stamps(drawer({ polaroids: { ...all, seven: "2026-12-30T11:55:00Z" } }).open()).length, 0);
  const d = drawer({ polaroids: all }).open();
  assert.equal(words(stamps(d)[0]), "Full setdeveloped Dec 20, 2026");
  assert.ok(!stamps(d)[0].querySelector(".is-down"), "pressed the first time it is seen");
  assert.ok(loadKeepsakesSeen().roll);
  d.close().open();
  assert.equal(stamps(d).length, 1);
  assert.ok(stamps(d)[0].querySelector(".is-down"), "and simply there after that");
});

/* ---------- The hanger ---------- */

// Caveat at 600, an em at a hundred, off the game's own font file. The letters of a name add up to within a pixel of the
// whole of it as the browser sets it.
const CAVEAT = { a: 44.3, b: 44.1, c: 36.1, d: 39.9, e: 33.1, f: 29.7, g: 36.1, h: 47, i: 19.3, j: 21, k: 37.1, l: 17.5, m: 56.6, n: 45.6, o: 35.9, p: 37.8, q: 37.7, r: 36, s: 34.7, t: 33.1, u: 37, v: 33.1, w: 51.7, x: 34.3, y: 34.1, z: 31.5,
  " ": 24.2, ",": 19.8, ".": 19.8, "!": 21, "?": 37.4, "&": 56.4, "'": 11.7, "’": 11.7, "-": 32.6, 0: 45, 1: 45, 2: 45, 3: 45, 4: 45, 5: 43.9, 6: 46.4, 7: 44.7, 8: 45, 9: 44.2 };

test("a hanger names its print, and every name fits the line it is written on", () => {
  for (const kept of [true, false]) for (const p of POLAROIDS) {
    const svg = deskHangerSVG(kept, p.name), [, size, name] = /<text class="[^"]*kh-name[^"]*"[^>]* font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/.exec(svg);
    assert.equal(name, p.name);
    const [, from, to] = /<path d="M([\d.]+) [\d.]+ L([\d.]+)/.exec(svg);
    const wide = [...name].reduce((sum, c) => { assert.ok(CAVEAT[c], `measure "${c}" for ${name}`); return sum + CAVEAT[c]; }, 0) * size / 100;
    assert.ok(wide <= to - from + 1, `${name} is ${wide.toFixed(1)} on a line of ${to - from}`);
  }
});

test("the print out on the desk leaves a hanger on its own peg, and it says so by ear", () => {
  const d = drawer({ polaroids: some(POLAROIDS, 8) });
  d.env.saveDeskPrint({ opened: "2026-12-01", kept: "yes-whale" });
  d.open();
  const out = d.body.querySelectorAll(".keep-cell.is-out");
  assert.deepEqual(out.map((c) => c.dataset.id), ["yes-whale"]);
  assert.match(words(out[0]), /yes, whale!/);
  assert.equal(out[0].getAttribute("aria-label").replace(/^New\. /, ""), "Staying on the desk: yes, whale! Tap to hang it back up.");
  out[0].click();
  assert.equal(inHand(d), null, "its print is not on the wall to be taken down");
  // No desk, no hanger: every print is on the wall.
  const bare = drawer({ polaroids: some(POLAROIDS, 8) }, { deskShows: () => false });
  bare.env.saveDeskPrint({ opened: "2026-12-01", kept: "yes-whale" });
  assert.equal(bare.open().body.querySelectorAll(".keep-hanger").length, 0);
});

test("a finger's tap on the hanger has what earned the print read out, once", () => {
  const touch = { window: { matchMedia: (q) => ({ matches: q === "(hover: none)" }) } }, d = drawer({ polaroids: some(POLAROIDS, 8) }, touch);
  d.env.saveDeskPrint({ opened: "2026-12-01", kept: null });
  const said = [];
  d.env.sayKept = (line) => said.push(line);
  d.open();
  const out = d.body.querySelector(".keep-cell.is-out");
  out.click();
  assert.deepEqual(said, [POLAROID_BY_ID[out.dataset.id].how]);
});

test("a print coming up on the desk counts its minutes down", () => {
  const d = drawer({ polaroids: { ...some(POLAROIDS, 6), seven: "2026-12-30T12:00:00Z" } }, { polaroidArtLoaded: true, DAY_PRINTS: {} });
  d.env.saveDeskPrint({ opened: "2026-12-01", kept: "seven" });
  lift("../../js/app.js", "renderDeskPrint", d.env).renderDeskPrint();
  const wait = () => words(d.$("deskPrint").querySelector(".pol-lip-wait"));
  assert.equal(wait(), "ready in 13 minutes");
  d.wait(60050);
  assert.equal(wait(), "ready in 12 minutes");
  d.wait(60050);
  assert.equal(wait(), "ready in 11 minutes");
});

/* ---------- The picture of the wall ---------- */

test("the picture of the wall has every place on it, and says nothing of a print not earned", async () => {
  globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
    const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * 0.42;
    return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
  } }) }) };
  const { buildWallSVG } = await import("../js/wallcard.js");
  const vars = { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" };
  for (const night of [false, true]) for (const up of [5, 13, P]) {
    const prints = POLAROIDS.map((p, i) => ({ no: i + 1, name: p.name, px: 1, swing: 1, lean: 1, peg: '<svg viewBox="0 0 20 60"><path class="kp-face" d="M0 0"/></svg>', art: i < up ? '<svg viewBox="0 0 9 9"></svg>' : "", murk: i === up - 1 ? "0.5" : "" }));
    const svg = buildWallSVG({ vars, night, footer: "December 30, 2026", signature: "", says: ["Each one is earned."], every: up === P, prints }, "");
    assert.doesNotMatch(svg, /undefined|NaN/);
    assert.equal(svg.match(/class="kp-face"/g).length, P);
    const said = plain([...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]*>/g, "")).join(" "));
    POLAROIDS.forEach((p, i) => {
      assert.equal(` ${said} `.includes(` ${plain(p.name)} `), i < up, `${p.name}, with ${up} up`);
      assert.equal(` ${said} `.includes(` no ${i + 1} `), i >= up);
      assert.ok(!said.includes(plain(p.how)));
    });
    assert.equal(/full set/.test(said), up === P);
  }
});

test("the picture's module is kept for offline and asked for with the rest", () => {
  const assets = new Function(`return ${/const ASSETS = (\[[^]*?\]);/.exec(read("sw.js"))[1]}`)();
  assert.ok(assets.some((a) => a.replace(/^\.?\//, "") === "js/wallcard.js"));
  assert.match(read("index.html"), /import "\.\/js\/wallcard\.js";/);
});

/* ---------- Left lying about ---------- */

test("no note from the drawing board is left in the stylesheet", () => {
  assert.doesNotMatch(read("styles.css"), /\/\*\s*proposal/i);
});

test("nothing written in the drawer has an em dash in it, or calls a page a round", () => {
  const heard = [];
  const hear = (el) => heard.push(...lines(el));
  for (const touch of [true, false]) for (const n of [0, 3, 51]) {
    const has = fresh(n).has, d = drawer(has, { stickerHintsOn: () => true, window: { matchMedia: () => ({ matches: touch }) } });
    if (n > 24) d.env.saveDeskPrint({ opened: "2026-12-01" });
    hear(d.open().$("keepsakesModal"));
    if (!n) continue;
    d.body.querySelector(".keep-cell[role]:not(.is-out)").click();
    hear(inHand(d));
    key(d, "turn").click();
    hear(inHand(d));
  }
  heard.push(...Object.values(POLAROID_CLUES), ...POLAROIDS.flatMap((p) => [p.name, p.sub, p.how]), ...STICKERS.flatMap((s) => [s.name, s.sub, s.how, s.hint]));
  assert.ok(heard.length > 400);
  for (const line of heard) assert.doesNotMatch(line, /—|\brounds?\b/i);
});
