// The line of toasts (js/app.js, THE LINE OF TOASTS): who shows, for how long, in what order, and what clears
// them away. Played on a clock of its own, against just enough of a page to hold a stack of slips.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const constant = (name) => Function(`return ${app.match(new RegExp(`^const ${name} = ([^;\\n]+);`, "m"))[1]}`)();
const NUMBERS = Object.fromEntries(["TOAST_BEAT_MS", "TOAST_LAND_MS", "TOAST_CHIME_MS", "TOAST_DEAL_MS", "TOAST_GLIDE_MS", "TOAST_PAUSE_MS", "TOAST_LEAVE_MS", "REST_MARKS", "TOAST_WON"].map((n) => [n, constant(n)]));
const toastRank = Function(`return ${app.match(/^const toastRank = ([^;]+);/m)[1]}`)();

// Class selectors with :not() and :is(), and [data-x]. All the line ever asks for.
function fits(el, sel) {
  const parts = []; let depth = 0, from = 0;
  [...sel].forEach((c, i) => { depth += c === "(" ? 1 : c === ")" ? -1 : 0; if (c === "," && !depth) { parts.push(sel.slice(from, i)); from = i + 1; } });
  return [...parts, sel.slice(from)].some((part) => {
    let s = part.trim(), m;
    while (s) {
      if ((m = /^:(not|is)\(/.exec(s))) {
        let d = 1, i = m[0].length; for (; d; i++) d += s[i] === "(" ? 1 : s[i] === ")" ? -1 : 0;
        if (fits(el, s.slice(m[0].length, i - 1)) === (m[1] === "not")) return false; s = s.slice(i);
      } else if ((m = /^\.([\w-]+)/.exec(s))) { if (!el.classes.has(m[1])) return false; s = s.slice(m[0].length); }
      else if ((m = /^\[data-(\w+)\]/.exec(s))) { if (!(m[1] in el.dataset)) return false; s = s.slice(m[0].length); }
      else if (s.startsWith(":hover")) { if (!el.hover) return false; s = s.slice(6); }
      else throw new Error("the stand-in cannot read " + s);
    }
    return true;
  });
}

function table({ seats = 4, touch = false } = {}) {
  let now = 1000, id = 0; const timers = new Map();
  const layer = { children: [], classes: new Set(), dataset: {}, toggleAttribute() {},
    get lastElementChild() { return this.children.at(-1); }, get firstElementChild() { return this.children[0]; },
    insertBefore(t, before) { t.remove(); this.children.splice(before ? this.children.indexOf(before) : this.children.length, 0, t); },
    append(...l) { l.forEach((t) => this.insertBefore(t, null)); },
    querySelectorAll(sel) { return this.children.filter((t) => fits(t, sel)); }, querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
  };
  const words = (n) => Array.from({ length: n }, (_, i) => "w" + i).join(" ");
  const slip = (name, kinds, n = 3) => { const el = { name, classes: new Set(["toast", ...kinds.split(" ")]), dataset: {}, words: n,
    matches: (s) => fits(el, s), remove() { const i = layer.children.indexOf(el); if (i >= 0) layer.children.splice(i, 1); },
    get isConnected() { return layer.children.includes(el); },
    classList: { add: (...c) => c.forEach((x) => el.classes.add(x)), remove: (...c) => c.forEach((x) => el.classes.delete(x)) },
    getClientRects: () => (el.classes.has("is-up") && layer.children.indexOf(el) < env.seats ? [1] : []), getBoundingClientRect: () => ({ top: 0 }), getAnimations: () => [],
    querySelector: () => ({ parentElement: { children: [{ textContent: words(n), matches: () => false }] } }), contains: () => false }; return el; };
  const screen = (on) => ({ classList: { contains: (c) => c === "active" && env.screen === on } });
  const env = { ...NUMBERS, toastRank, seats, screen: "game", locked: true, hidden: false, seen: [],
    toastClock: null, toastBeatAt: 0, toastLandAt: 0, toastLeaveAt: 0, toastTouchedAt: 0, toastThisVerdict: false, toastPrinted: null, toastList: new WeakMap(), toastAge: new WeakMap(),
    newlyUnlocked: [], bonusEnded: false, bonusGame: null, dailyResultIsSealed: () => !!env.sealed, eraCardDue: false, _tipTarget: null,
    performance: { now: () => now }, setTimeout: (fn, ms = 0) => { timers.set(++id, [now + ms, fn]); return id; },
    $: (n) => n === "toastLayer" ? layer : n === "resultAchievements" ? { getClientRects: () => (env.sealed || env.skillsOnly ? [] : [1]) } : n === "resultSkills" ? { getClientRects: () => (env.sealed || env.reopened ? [] : [1]) } : { hidden: true, classList: { contains: () => false } },
    screens: { game: screen("game"), results: screen("results"), bonusplay: screen("bonusplay") },
    document: { get hidden() { return env.hidden; } }, toastSeats: () => env.seats, touchFirst: () => touch, noHover: () => touch, motionReduced: () => false, animInstant: () => false,
    restToast: (rest) => { rest.forEach((t) => t.remove()); return slip("+" + rest.length, "toast-rest"); } };
  Object.defineProperty(env, "roundLocked", { get: () => env.locked });
  lift(APP, ["layToast", "toastBeat", "toastFits", "sweepEnding", "dropToasts", "sendToasts", "toastEnding", "layEnding", "bestFirst", "toastHold", "toastPage", "toastNeed"], env);
  const spans = new Map();   // name -> [[from, to], ...] of being seen
  const look = () => { for (const t of new Set([...spans.keys(), ...layer.children])) { const up = t.isConnected && t.getClientRects().length > 0, s = spans.get(t) || [], open = s.length && s.at(-1)[1] === null;
    if (up && !open) { s.push([now, null]); spans.set(t, s); } if (!up && open) s.at(-1)[1] = now; } };
  return Object.assign(env, { layer, slip,
    lay: (...a) => { const t = slip(...a); env.layToast(t); return t; },
    wait(ms) { const end = now + ms; while (now < end) { now += 10; for (const [k, [at, fn]] of [...timers].sort((a, b) => a[1][0] - b[1][0])) if (at <= now) { timers.delete(k); fn(); } look(); } },
    up: () => layer.children.filter((t) => t.getClientRects().length && !t.classes.has("leaving")).map((t) => t.name),
    shown: () => [...spans].map(([t, s]) => [t.name, s.map(([a, b]) => (b ?? now) - a)]), order: () => [...spans.keys()].map((t) => t.name),
  });
}

test("the first in is the first out, each is shown once, and each is up long enough to read", () => {
  for (const seats of [1, 4]) {
    const t = table({ seats }); for (const n of ["a", "b", "c", "d", "e", "f"]) t.lay(n, "toast-charm", 4);
    t.wait(40000);
    assert.deepEqual(t.order(), ["a", "b", "c", "d", "e", "f"]);
    for (const [name, spans] of t.shown()) { assert.equal(spans.length, 1, `${name} came back`); assert.ok(spans[0] >= 2800, `${name} was up ${spans[0]}ms on ${seats}`); }
    assert.equal(t.layer.children.length, 0); assert.equal(t.toastClock, null, "the clock stops with nothing to time");
  }
});

test("time spent waiting for a seat, or behind a hidden tab, is not time on the page", () => {
  const t = table({ seats: 1 }); t.lay("long", "toast-charm", 18); t.lay("next", "toast-charm", 3); t.wait(3000);
  t.hidden = true; t.wait(60000); assert.deepEqual(t.up(), ["long"]);
  t.hidden = false; t.wait(20000);
  assert.ok(Object.fromEntries(t.shown()).next[0] >= 2800);
});

test("a plain note goes ahead of what is waiting, then a Mastery level, then a metal charm, and none moves what is up", () => {
  const t = table({ seats: 1 }); t.lay("up", "toast-charm"); t.wait(700);
  t.lay("plain", "toast-charm"); t.lay("metal", "toast-charm ach--struck"); t.lay("level", "toast-mastery"); t.lay("note", "toast-note"); t.lay("metal two", "toast-charm ach--struck");
  t.wait(60000); assert.deepEqual(t.order(), ["up", "note", "level", "metal", "metal two", "plain"]);
});

test("a metal charm has six seconds", () => {
  const t = table(); t.lay("metal", "toast-charm ach--struck", 2); t.wait(20000); assert.ok(t.shown()[0][1][0] >= 6000);
});

const burst = (t) => { t.screen = "results"; t.newlyUnlocked = ["run"];
  for (const n of ["c1", "c2", "c3", "c4", "c5"]) t.lay(n, "toast-charm"); t.lay("first", "toast-charm").dataset.charm = "first-game-finished"; t.lay("print", "toast-keepsake"); t.lay("stick", "toast-sticker"); t.lay("skill", "toast-skill"); };

test("a big ending is the best few and one card for the rest", () => {
  const desk = table(); burst(desk); desk.wait(30000); assert.deepEqual(desk.order(), ["first", "print", "stick", "+6"]);
  const phone = table({ seats: 1, touch: true }); burst(phone); phone.wait(30000); assert.deepEqual(phone.order(), ["first", "print", "+7"]);
  // three and one over is four cards, not three and a card that says one more
  const four = table(); four.screen = "results"; for (const n of ["a", "b", "c", "d"]) four.lay(n, "toast-charm"); four.wait(30000); assert.deepEqual(four.order(), ["a", "b", "c", "d"]);
});

test("a Mastery level that comes a frame late still leads the ending, and is one of the few", () => {
  const t = table(); t.toastLandAt = 1660; burst(t); t.wait(120); t.lay("level", "toast-mastery"); t.wait(30000);
  assert.deepEqual(t.order(), ["level", "first", "print", "+7"]);
});

test("the last sticker has a card of its own on a phone, though a Mastery level came too", () => {
  const t = table({ seats: 1, touch: true }); burst(t); t.lay("last", "toast-sticker toast-last-sticker"); t.lay("level", "toast-mastery"); t.wait(30000);
  assert.deepEqual(t.order().slice(0, 2), ["level", "last"]);
});

test("leaving an ending takes its toasts along, the metal ones with them, and keeps what no ending printed", () => {
  const t = table({ seats: 1 }); t.screen = "results"; const ran = t.newlyUnlocked = ["run"];
  for (const n of ["a", "b"]) t.lay(n, "toast-charm"); t.lay("metal", "toast-charm ach--struck"); t.wait(900); assert.deepEqual(t.up(), ["metal"]);
  t.lay("metal two", "toast-charm ach--struck"); t.lay("note", "toast-note"); t.wait(100);
  t.screen = "game"; t.newlyUnlocked = []; t.lay("press", "toast-charm"); t.wait(30000);   // Play Again, and a charm for pressing it
  assert.deepEqual(t.order(), ["metal", "note", "press"]);
  assert.notEqual(ran, t.newlyUnlocked);
});

test("an ending that lists only skills is an ending too: put in order, and left behind", () => {
  const t = table({ seats: 1 }); t.skillsOnly = true; t.screen = "results"; t.newlyUnlocked = ["run"]; for (const n of ["a", "b", "c", "d"]) t.lay(n, "toast-skill"); t.wait(900);
  assert.deepEqual(t.layer.children.map((x) => x.name), ["a", "b", "+2"]); t.screen = "start"; t.newlyUnlocked = []; t.wait(20000); assert.deepEqual(t.order(), ["a"]);
});

test("the last card counts only what its own page lists, and what an earlier run left waiting comes after", () => {
  const t = table({ seats: 1 }); t.lay("up", "toast-charm"); t.wait(600); for (const n of ["old one", "old two", "old three"]) t.lay(n, "toast-charm");
  t.screen = "results"; t.newlyUnlocked = ["run"]; for (const n of ["a", "b", "c", "d"]) t.lay(n, "toast-charm"); t.wait(60000);
  assert.deepEqual(t.order(), ["up", "a", "b", "+2", "old one", "old two", "old three"]);
  // a Daily opened again lists no skills
  const d = table(); d.reopened = true; d.screen = "results"; d.lay("skill", "toast-skill"); for (const n of ["a", "b", "c", "d", "e"]) d.lay(n, "toast-charm"); d.wait(60000);
  assert.deepEqual(d.order(), ["a", "b", "c", "+2", "skill"]);
});

test("the charm that says it is the first is the first one down", () => {
  const t = table(); t.screen = "results"; t.lay("punched", "toast-charm ach--punched"); t.lay("own", "toast-charm").dataset.first = "1"; t.lay("other", "toast-charm");
  t.wait(30000); assert.deepEqual(t.order(), ["own", "punched", "other"]);
});

test("a window made smaller as a page comes up does not stop the line", () => {
  const t = table({ touch: true }); t.screen = "start"; for (const n of ["a", "b", "c", "d"]) t.lay(n, "toast-charm"); t.wait(700);
  t.seats = 1; t.screen = "game"; t.locked = false; t.wait(3000); assert.deepEqual(t.up(), []);
  t.screen = "start"; t.wait(60000); assert.equal(t.layer.children.length, 0); assert.equal(t.toastClock, null);
});

test("a note asked for twice leaves like any other", () => {
  const t = table(); const n = t.lay("n", "toast-note"); t.wait(700); n.classes.add("is-again"); t.sendToasts([n]); assert.ok(n.classes.has("leaving") && !n.classes.has("is-again"));
});

test("each verdict shows its own, though the last one's toast has been and gone", () => {
  const t = table({ seats: 1, touch: true }); t.lay("a", "toast-charm"); t.wait(9000); assert.equal(t.layer.children.length, 0);
  t.locked = false; t.wait(2000); assert.equal(t.toastClock, null); t.locked = true; t.lay("b", "toast-charm"); t.wait(1000); assert.deepEqual(t.up(), ["b"]);
});

test("a sealed Daily lists nothing, so leaving it loses nothing", () => {
  const t = table({ seats: 1 }); t.screen = "results"; t.sealed = true; t.newlyUnlocked = ["run"]; t.lay("a", "toast-charm"); t.lay("b", "toast-charm"); t.wait(900);
  t.screen = "start"; t.wait(20000); assert.deepEqual(t.order(), ["a", "b"]);
});

test("on a touch screen nothing is up while a page waits for its answer, and a verdict shows one", () => {
  const t = table({ seats: 1, touch: true }); t.locked = false; t.lay("a", "toast-charm"); t.lay("b", "toast-charm"); t.wait(5000); assert.deepEqual(t.up(), []);
  t.locked = true; t.wait(1500); assert.deepEqual(t.up(), ["a"]);
  t.locked = false; t.wait(400); assert.deepEqual(t.up(), [], "it lifts as the page turns");
  t.locked = true; t.wait(9000); assert.deepEqual(t.order(), ["a", "b"]); assert.deepEqual(t.up(), []);
  // One that had hardly been seen has another go, and only one.
  const quick = table({ seats: 1, touch: true }); quick.lay("a", "toast-charm");
  for (let i = 0; i < 4; i++) { quick.locked = true; quick.wait(600); quick.locked = false; quick.wait(900); }
  assert.equal(quick.shown()[0][1].length, 2);
});

test("one pressed a moment after another closes up with the rest", () => {
  const t = table(); const a = t.lay("a", "toast-charm"), b = t.lay("b", "toast-charm"); t.wait(1200); let glid = 0;
  b.getBoundingClientRect = () => ({ top: t.layer.children.indexOf(b) * 100 }); b.animate = () => { glid++; };
  t.sendToasts([a]); t.wait(150); t.sendToasts([b]); t.wait(150); assert.equal(glid, 1);
});

test("sending one away leaves the rest their time", () => {
  const t = table(); const a = t.lay("a", "toast-charm"); t.lay("b", "toast-charm"); t.wait(1200); t.sendToasts([a]); t.wait(300);
  assert.deepEqual(t.up(), ["b"]); t.wait(20000); assert.ok(Object.fromEntries(t.shown()).b[0] >= 2800);
});

test("a pointer resting on one holds the line, for eight seconds at most", () => {
  const t = table({ seats: 1 }); const a = t.lay("a", "toast-charm"); t.lay("b", "toast-charm"); t.wait(700); a.hover = true; t.toastTouchedAt = t.performance.now();
  t.wait(7800); assert.deepEqual(t.up(), ["a"]); t.wait(3500); assert.deepEqual(t.up(), ["b"]);
});

test("the stylesheet hides exactly what the script has no seat for", () => {
  const section = css.slice(css.indexOf("TOASTS: THINGS PUT DOWN ON THE DESK"));
  const seats = [...section.matchAll(/--seats: (\d)/g)].map((m) => +m[1]), hidden = [...section.matchAll(/\.toast:nth-child\(n \+ (\d)\)/g)].map((m) => +m[1] - 1);
  assert.deepEqual(hidden, seats); assert.ok(seats.length >= 3);
  assert.match(section, /\.toast:not\(\.is-up\)/);
});

test("paper does not fade on its way out", () => {
  for (const name of ["toastOutRight", "toastOutTop", "toastOutAcross"]) assert.doesNotMatch(css.match(new RegExp(`@keyframes ${name} \\{.*`))[0], /opacity/);
});

test("on a phone held upright a toast stays clear of the top of the glass", () => {
  // iPhone Safari takes the color of anything wide that comes near it for its status bar, and keeps it (seen on iOS 27.3).
  const phone = css.slice(css.indexOf("Held upright. iPhone Safari"));
  assert.match(phone, /--toast-out: toastOutAcross; --toast-drop: \dpx/); assert.doesNotMatch(css.match(/@keyframes toastOutAcross \{.*/)[0], /translateY/);
});

test("a toast leaves out which modes can earn its charm, and keeps every other bracket", () => {
  const reason = Function(`return ${app.match(/^const charmReason = ([^;]+);/m)[1]}`)();
  assert.equal(reason({ desc: "Finish a game (Classic)" }), "Finish a game"); assert.equal(reason({ desc: "Win (Classic or Daily)" }), "Win"); assert.equal(reason({ desc: "Win (on a phone)" }), "Win (on a phone)");
});

test("a sealed Daily opened later prints what it did for the skills, less any level passed since", () => {
  const open = (now, fold = { delta: { tempo: 9 }, res: { mastery: null, levelUps: [{ id: "tempo", to: 4 }, { id: "range", to: 2 }], masteryUp: { from: 3, to: 4 }, masteryJustUnlocked: false } }) => {
    const env = { saved: { score: 13, fold }, lastSkillFold: null, loadDailyResult: () => env.saved, saveDailyResult: (_, r) => { env.saved = r; }, loadMastery: () => now, masteryLevelFromXp: (x) => x, skillLevelFromXp: (x) => x };
    lift(APP, "openSealedSkills", env).openSealedSkills("2026-12-18"); return env; };
  const same = open({ masteryXp: 4, skills: { tempo: 4, range: 2 } });
  assert.deepEqual(same.saved, { score: 13 }, "it is spent once"); assert.equal(same.lastSkillFold.res.masteryUp.to, 4); assert.equal(same.lastSkillFold.res.levelUps.length, 2);
  const later = open({ masteryXp: 5, skills: { tempo: 6, range: 2 } }).lastSkillFold.res;
  assert.equal(later.masteryUp, null); assert.deepEqual(later.levelUps, [{ id: "range", to: 2 }]);
});

test("a skill that went up on a sealed Daily waits with the seal, and is told when it is torn", () => {
  const held = [], told = []; const env = { SKILL_BY_ID: { tempo: { id: "tempo" } }, HELD_SKILL: "skill:", holdSealedCharm: (h) => held.push(h), emitSkillToast: (s, l) => told.push([s.id, l]), sealed: true, xp: 4, loadMastery: () => ({ skills: { tempo: env.xp } }), skillLevelFromXp: (x) => x };
  env.dailyResultIsSealed = () => env.sealed; const f = lift(APP, ["announceSkillProgress", "emitHeldSkill"], env);
  f.announceSkillProgress({ levelUps: [{ id: "tempo", to: 4 }] }); assert.deepEqual([held, told], [["skill:tempo:4"], []]);
  f.emitHeldSkill(held[0]); assert.deepEqual(told, [["tempo", 4]]);
  env.xp = 7; f.emitHeldSkill(held[0]); assert.equal(told.length, 1, "it has gone past that level since, and said so");
});

test("a picture is cut to the room under the corner buttons, and waits where that is too little to see it by", () => {
  const { PICTURE_LEAST, TOAST_CLEAR } = { PICTURE_LEAST: 110, TOAST_CLEAR: 18 };
  assert.match(app, /^const PICTURE_LEAST = 110, TOAST_CLEAR = 18;/m);
  // A stack `others` px tall in a window `high` px tall, with the buttons ending at 58.
  const set = (high, others, natural = 300) => {
    const on = new Set(["toast", "toast-picture"]), img = { style: { maxHeight: "" }, get offsetHeight() { return Math.min(natural, parseFloat(this.style.maxHeight) || 1e9); } };
    const print = { matches: (q) => fits({ classes: on, dataset: {} }, q), querySelector: () => img, classList: { add: (c) => on.add(c), remove: (c) => on.delete(c) } };
    const card = { up: false, matches: (q) => fits({ classes: new Set(["toast", ...(card.up ? ["is-up"] : [])]), dataset: {} }, q), querySelector: () => null, classList: { add: () => { card.up = true; }, remove: () => { card.up = false; } } };
    const layer = { querySelector: () => (on.has("is-up") ? print : null), get offsetTop() { return high - 16 - others - (on.has("is-up") ? img.offsetHeight + 17 : 0) - (card.up ? 100 : 0); } };
    const { toastFits } = lift(APP, "toastFits", { PICTURE_LEAST, TOAST_CLEAR, $: () => ({ getBoundingClientRect: () => ({ bottom: 58 }) }) });
    return { print, card, img, layer, on, ask: (t) => toastFits(layer, t) };
  };
  const tall = set(1000, 300); assert.ok(tall.ask(tall.print)); assert.equal(tall.img.style.maxHeight, "", "there is room for all of it");
  const short = set(625, 300); assert.ok(short.ask(short.print)); assert.equal(short.img.style.maxHeight, "216px");
  assert.ok(!short.on.has("is-up"), "asking seats nobody");
  short.on.add("is-up"); assert.ok(short.layer.offsetTop >= 58 + TOAST_CLEAR); assert.ok(!short.ask(short.card), "no card lands on top of it over the buttons");
  const full = set(560, 300 + 100); assert.ok(!full.ask(full.print));
  const plain = set(560, 480); assert.ok(plain.ask(plain.card), "with no picture up it is the seats that count");
});
