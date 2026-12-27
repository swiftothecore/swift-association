// Regression tests for the desk objects, the dated surfaces and the easter eggs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

const lift = (source, head) => {
  const at = source.indexOf(head);
  assert.ok(at >= 0, `missing ${head}`);
  return source.slice(at, source.indexOf("\n}\n", at) + 3);
};

/* ---------- a tiny tree, enough for selectors made of class lists ---------- */
function makeNode(classes = [], extra = {}) {
  const node = {
    cls: new Set(classes), parent: null, children: [], scrollTop: 0, scrollLeft: 0, ...extra,
    classList: { contains: (c) => node.cls.has(c), remove: (c) => node.cls.delete(c) },
    matches(sel) {
      return sel.split(",").map((s) => s.trim()).some((s) => s === "*" || (s.startsWith(".") && node.cls.has(s.slice(1))));
    },
    closest(sel) { for (let n = node; n; n = n.parent) if (n.matches(sel)) return n; return null; },
    append(...kids) { for (const k of kids) { k.parent = node; node.children.push(k); } return node; },
    remove() { if (node.parent) node.parent.children = node.parent.children.filter((k) => k !== node); node.parent = null; },
    all() { return node.children.flatMap((k) => [k, ...k.all()]); },
    querySelectorAll(sel) { return node.all().filter((n) => n.matches(sel)); },
    querySelector(sel) { return node.querySelectorAll(sel)[0] || null; },
  };
  return node;
}
const deepCopy = (n) => makeNode([...n.cls], { name: n.name }).append(...n.children.map(deepCopy));

test("a page turn leaves the whale on the page rather than copying a second tail onto the sheet", () => {
  const context = vm.createContext({
    HTMLInputElement: class {}, HTMLTextAreaElement: class {}, HTMLSelectElement: class {},
    HTMLProgressElement: class {}, HTMLMeterElement: class {}, HTMLCanvasElement: class {},
  });
  const consts = app.slice(app.indexOf("const FLIP_STREAK_SCRAPS"), app.indexOf("function settleFlipStreak("));
  vm.runInContext(consts + lift(app, "function settleFlipStreak(") +
    lift(app, "function syncFlipAnimations(") + lift(app, "function copyFlipRuntimeState("), context);

  // The whale is appended to the play page when it surfaces, so a sparkle burst after it lands
  // later in tree order: the pairing of live nodes to copies has to skip the whale on both sides.
  const card = makeNode(["card"]).append(
    makeNode(["word"], { name: "word", scrollTop: 3 }),
    makeNode(["whale-egg", "up"], { name: "whale" }).append(makeNode(["whale-tail"], { name: "tail" })),
    makeNode(["sparkle-list"], { name: "list", scrollTop: 40 }),
  );
  const flip = deepCopy(card);
  context.settleFlipStreak(flip);
  context.copyFlipRuntimeState(card, flip);

  assert.equal(flip.querySelectorAll(".whale-egg").length, 0, "the turning sheet carries no whale");
  assert.equal(card.querySelectorAll(".whale-egg").length, 1, "the live page keeps its whale");
  assert.equal(flip.querySelector(".sparkle-list").scrollTop, 40, "nodes after the whale still pair with their own copies");
  assert.equal(flip.querySelector(".word").scrollTop, 3);
});

test("the first paint wears the same release-day ink the game does", async () => {
  const { TS_MILESTONES, MAST_INKS } = await import("../js/config.js");
  const table = html.match(/var dayInk = (\{[^}]*\})\[md\]/);
  assert.ok(table, "index.html's boot script has lost its table of release-day inks");
  const real = {};
  for (const m of TS_MILESTONES) {
    if ((m.kind === "album" || m.kind === "tv") && MAST_INKS[m.album]) real[m.md] ??= MAST_INKS[m.album].slug;
  }
  assert.deepEqual({ ...vm.runInNewContext("(" + table[1] + ")") }, real);
});

test("the results page clears a perfect run's star shower along with the rest of its shimmer", () => {
  const card = makeNode(["card", "perfect"]).append(
    makeNode(["star-shower"]), makeNode(["twinkle-layer"]), makeNode(["podium"]),
  );
  const context = vm.createContext({ $: (id) => (id === "screen-results" ? card : null) });
  vm.runInContext(lift(app, "function clearPerfectFX("), context);
  context.clearPerfectFX();
  assert.equal(card.querySelectorAll(".star-shower").length, 0);
  assert.equal(card.children.length, 1, "only the result itself is left");
  assert.equal(card.classList.contains("perfect"), false);
});

test("the spoken bracelet summary counts lyric recalls in the plural", () => {
  const summary = { textContent: "" };
  const els = { braceletSummary: summary };
  const context = vm.createContext({
    $: (id) => els[id] || null,
    document: { querySelector: () => null },
    setBraceletKeepsakeAvailable() {}, setBraceletMemoryOpen() {},
    TOTAL_ROUNDS: 13, gameType: "classic",
    braceletFinish: (r) => (r === true ? "gloss" : r === false ? "clear" : "empty"),
  });
  vm.runInContext(lift(app, "function braceletFilledCount(") + lift(app, "function renderBraceletDetails("), context);
  const results = [true, true, false, true];
  context.renderBraceletDetails(results, [], { verseTiers: ["good", "perfect", null, "verse"] });
  assert.match(summary.textContent, /3 lyric recalls\./);
  assert.match(summary.textContent, /^4 pages · 3 correct · 1 missed/);
  context.renderBraceletDetails(results, [], { verseTiers: ["good"] });
  assert.match(summary.textContent, /1 lyric recall\./);
  context.gameType = "infinite";   // one word for the songs you got, from the count in play to the saved picture
  context.renderBraceletDetails(results, [], {});
  assert.match(summary.textContent, /^4 pages · 3 named · 1 missed/);
});

test("the ink edge reads the letter text-transform paints, not the one in the markup", () => {
  const src = readFileSync(new URL("../js/inkedge.js", import.meta.url), "utf8").replace(/^export /gm, "");
  const styles = new Map();
  const context = vm.createContext({
    getComputedStyle: (el, pseudo) => (pseudo ? { content: "none" } : styles.get(el)),
    requestAnimationFrame() {}, MutationObserver: class { observe() {} },
  });
  vm.runInContext(src + "\nthis.settle = settleInkEdges; this.inkSidebearing = inkSidebearing;", context);
  const label = (text, transform) => {
    const el = { namespaceURI: "http://www.w3.org/1999/xhtml", isContentEditable: false, style: {}, dataset: {}, parentElement: null };
    el.firstChild = { nodeType: 3, data: text, parentElement: el, parentNode: el, nextSibling: null };
    styles.set(el, { fontFamily: '"Courier Prime", monospace', display: "block", textAlign: "start",
      fontSize: "16px", fontWeight: "400", fontStyle: "normal", textTransform: transform });
    context.settle(el);
    return el.style.textIndent || "";
  };
  // Courier Prime's lowercase a sits 0.066em in, its capital barely 0.005em: set in capitals,
  // a label written "all" is inked as an "A" and must not be pulled in by the lowercase's margin.
  assert.ok(context.inkSidebearing("a", "Courier Prime") * 16 > 0.4);
  assert.equal(label("all of it", "uppercase"), "", "a capital A needs no pull");
  assert.equal(label("all of it", "none"), "-0.066em", "a lowercase a still gets its own");
  assert.equal(label("All of it", "lowercase"), "-0.066em", "set in lower case, the capital is inked as an a");
});

test("the desk memory keeps the player's own ink, so the day after a release day opens in it", async () => {
  // The saver: a copy made on 27 October, while the masthead wears 1989's ink over the player's Red.
  const store = new Map();
  const body = { attrs: { "data-ink": "nineteen89", "data-gild": "leaf", "data-desk-print": "out" }, getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; } };
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  globalThis.document = { querySelector: (sel) => (sel === "body" ? body : null), querySelectorAll: () => [] };
  globalThis.window = { __deskBoot: {
    KEY: "deskMemoryTest", base: {}, view: () => "1400x900@2:light",
    parts: [["body", "attrs", "keep", "data-ink data-gild"], ["body", "attrs", "day", "data-desk-print"]],
  } };
  const { rememberDesk } = await import("../js/deskmemory.js");
  assert.equal(rememberDesk({ undated: { body: { "data-ink": "red", "data-gild": null } } }), "saved");
  const saved = JSON.parse(store.get("deskMemoryTest"));
  assert.deepEqual(saved.parts[0].attrs, { "data-ink": "nineteen89", "data-gild": "leaf" });
  assert.deepEqual(saved.parts[0].plain, { "data-ink": "red", "data-gild": null });
  assert.equal(saved.parts[1].plain, undefined, "a part laid only on its own day needs no plain copy");
  delete globalThis.window; delete globalThis.document; delete globalThis.localStorage;

  // The reader: the boot script in index.html, laying that copy on a later day and on the same day.
  const open = html.indexOf("(function () {\n  var boot = window.__deskBoot");
  const script = html.slice(open, html.indexOf("})();\n</script>", open) + 5);
  const lay = (memoDay) => {
    const attrs = new Map();
    const el = {
      setAttribute: (n, v) => attrs.set(n, String(v)), removeAttribute: (n) => attrs.delete(n),
      getAttribute: (n) => attrs.get(n) ?? null, get outerHTML() { return "<body>"; },
    };
    attrs.set("data-gild", "stale");
    // An ordinary day, whatever day this is run on: Christmas and the release days dress the
    // wordmark themselves, over the copy.
    const RealDate = Date, noon = RealDate.parse("2026-06-16T12:00:00");
    const June = class extends RealDate { constructor(...a) { super(...(a.length ? a : [noon])); } static now() { return noon; } };
    const today = new June().toLocaleDateString("en-CA");
    const memo = { v: 1, view: "1400x900@2:light", day: memoDay === "today" ? today : memoDay, parts: [] };
    memo.parts[1] = { sel: "body", attrs: { "data-ink": "nineteen89", "data-gild": "leaf" }, plain: { "data-ink": "red", "data-gild": null } };
    const ls = { getItem: (k) => (k === "swiftSongAssociation.deskMemory" ? JSON.stringify(memo) : null) };
    const context = vm.createContext({
      innerWidth: 1400, innerHeight: 900, devicePixelRatio: 2, localStorage: ls, Date: June,
      matchMedia: () => ({ matches: false }), performance: { now: () => 0 },
      document: {
        documentElement: { getAttribute: () => "light" },
        querySelector: (sel) => (sel === "body" ? el : null),
        getElementById: () => null, body: el,
      },
    });
    context.window = context;
    vm.runInContext(script, context);
    return { ink: attrs.get("data-ink") ?? null, gild: attrs.get("data-gild") ?? null };
  };
  assert.deepEqual(lay("2000-10-27"), { ink: "red", gild: null }, "a later day lays the player's own ink");
  assert.deepEqual(lay("today"), { ink: "nineteen89", gild: "leaf" }, "the same day lays the ink it was wearing");
});
