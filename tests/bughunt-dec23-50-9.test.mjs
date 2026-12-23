import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const APP = "../../js/app.js";

test("the glossary's copy of the masthead leaves December's snow on the desk", () => {
  // Just enough of an element to be cloned, searched by class and printed.
  const element = (className, children = []) => ({
    className, children, dataset: {}, removeAttribute() {},
    cloneNode() { return element(className, children.map((c) => c.cloneNode())); },
    querySelectorAll(list) {
      const wanted = list.split(",").map((s) => s.trim().slice(1));
      return this.children.filter((c) => wanted.includes(c.className))
        .map((c) => ({ remove: () => this.children.splice(this.children.indexOf(c), 1) }));
    },
    get outerHTML() { return `<i class="${className}">${this.children.map((c) => c.outerHTML).join("")}</i>`; },
  });
  const masthead = element("mast", [element("mast-line"), element("snowcap"), element("nav-tape")]);
  const { glossLifted } = lift(APP, "glossLifted", { document: { querySelector: () => masthead }, glossLiftSeq: 0 });
  assert.equal(glossLifted("masthead"), '<i class="mast"><i class="mast-line"></i></i>');
  assert.equal(masthead.children.length, 3);   // the live one keeps its own
});

test("a phone's section column holds the word Breakdown at every text size", () => {
  // Widths of "Breakdown" as .sx-sec prints it, measured in the browser: 51.6px at the standard
  // size and 59px at the large one. The column was 42px, so the word ran on into the lyric.
  const [, base, step] = read("search/search.css")
    .match(/\.sx-hit \{ grid-template-columns: calc\((\d+)px \+ (\d+) \* var\(--text-size-adjust\)\)/) || [];
  assert.ok(+base >= 51.6, `standard ${base}`);
  assert.ok(+base + 2 * step >= 59, `large ${+base + 2 * step}`);
});

// The layout below was measured in the browser; these pin the rule each measurement led to.
const css = read("styles.css");

test("the buttons sewn onto the finishes card keep their words clear of the stitches", () => {
  // Drawn at half scale in a fixed 214px, so the words may not grow with the page's text.
  assert.match(css, /\.bc-btn \{ --text-size-adjust: 0px; \}/);
});

test("the glossary's suggestion card shrinks to fit a phone instead of wrapping its count", () => {
  // "suggestions 3 of 8" needs a 232px card with large text. A 360px phone leaves it 203.
  const plate = read("js/app.js").match(/id: "answer", num: "iii", title: "Answering"(?:, minArt: (\d+))?/);
  assert.ok(+plate[1] >= 232, `minArt ${plate[1]}`);
});

test("art that runs past the paper cannot lay a phone's page out wider than the phone", () => {
  assert.match(css, /\n  body \{\n    position: relative; flex-direction: column;[^}]*\n    overflow-x: clip;/);
});

test("Lyricist's divider goes when Lyricist wraps onto a line of its own", () => {
  const item = (cls, offsetTop) => {
    const on = new Set([cls]);
    return { offsetTop, offsetHeight: 30, classList: { contains: (c) => on.has(c), toggle: (c, want) => on[want ? "add" : "delete"](c) } };
  };
  const row = (lyricistTop) => {
    const kids = [item("mode-tab", 0), item("mode-tab", 0), item("mode-tab-sep", 0), item("mode-tab", lyricistTop)];
    kids.forEach((k, i) => { k.previousElementSibling = kids[i - 1]; });
    return { id: "", kids, querySelectorAll: (sel) => kids.filter((k) => k.classList.contains(sel.slice(1))) };
  };
  const { rankTabs } = lift(APP, "rankTabs");
  for (const [top, back] of [[0, false], [40, true], [0, false]]) {
    const r = row(top);
    rankTabs(r);
    assert.equal(r.kids[2].classList.contains("is-back"), back);
  }
  assert.match(css, /\.mode-tab-sep\.is-back \{ border-left-color: transparent; \}/);
  // The album and guest pages print the same row, and measure it the same way.
  assert.equal(read("js/app.js").match(/standTabs\(el2?\.querySelector\("\.af-diffs"\)\);/g).length, 2);
});

test("a bonus game's name wraps under itself, not under its cover", () => {
  // The cover's 40px button takes 34px of the line once its margins are counted.
  const pad = +css.match(/\.stats-title:has\(> \.bonus-cover-play\) \{ padding-left: (\d+)px; \}/)?.[1];
  const pull = +css.match(/\.stats-title > \.bonus-cover-play \{ margin-left: -(\d+)px; \}/)?.[1];
  assert.equal(pad, 34);
  assert.equal(pull, pad + 8);   // 8px of it was already the button's own
});

test("a page's points hold their width beside a long title on the back cover", () => {
  const app = read("js/app.js");
  const start = app.indexOf("const trackRow = (t) =>") + "const trackRow = ".length;
  const body = app.slice(start, app.indexOf("</li>`;", start) + 6);
  const noteClass = (id, note) => {
    const same = (s) => s;
    const row = new Function("listGame", "escapeHtml", "censor", "BG_TICK", "BG_DASH", "BG_HALF", "BG_CROSS", `return ${body}`)({ id }, same, same);
    return row({ n: 1, ok: true, title: "The Tortured Poets Department", note }).match(/class="(bg-track-note[^"]*)"/)[1];
  };
  assert.equal(noteClass("redacted", "4 pts"), "bg-track-note is-count");
  assert.equal(noteClass("redacted", "1 pt"), "bg-track-note is-count");
  assert.equal(noteClass("running-order", "10.0s"), "bg-track-note is-time");
  assert.equal(noteClass("sing-it-back", "remember"), "bg-track-note");   // a word still gives way
  assert.match(css, /\.bg-track-note\.is-count \{ flex: none; \}/);
});

test("the locked Showgirl tab is written in the page's ink, not gold on cream", () => {
  // The cascade for one tab's --tf-ink: every matching rule, by specificity and then by order.
  const inkOf = (classes) => {
    const has = (c) => classes.includes(c);
    let best = { weight: -1 };
    for (const [, list, body] of css.matchAll(/^ *(\.tf-tab[^{\n]*) \{([^}]*)\}/gm)) {
      const value = body.match(/--tf-ink: ([^;]+);/)?.[1];
      if (!value) continue;
      for (const sel of list.split(/, (?=\.)(?![^(]*\))/)) {
        const nots = [...sel.matchAll(/:not\(([^)]*)\)/g)].map((m) => m[1].split(", ").map((c) => c.slice(1)));
        const needs = [...sel.replace(/:not\([^)]*\)/g, "").matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
        const weight = needs.length + nots.length;
        if (needs.every(has) && !nots.flat().some(has) && weight >= best.weight) best = { weight, value };
      }
    }
    return best.value;
  };
  assert.equal(inkOf(["tf-tab", "tier3"]), "var(--ink)");                  // locked
  assert.equal(inkOf(["tf-tab", "tier2"]), "var(--ink)");                  // as the other locked tabs are
  assert.equal(inkOf(["tf-tab", "tier3", "on"]), "#e8c46a");               // held: gold on its dark stock
  assert.equal(inkOf(["tf-tab", "tier3", "here"]), "#e8c46a");             // open, on the same stock
});
