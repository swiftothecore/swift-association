// What kept a phone's main thread busy, found by tracing every screen (2026-12-25). Each of these is a
// line anyone could write back in without seeing anything wrong on a desktop.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const app = read("js/app.js"), html = read("index.html");
const css = ["styles.css", "ink.css", "search/search.css"].map((p) => [p, read(p).replace(/\/\*[\s\S]*?\*\//g, "")]);
const fn = (src, name) => src.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`))[0];

test("nothing asks :has() of the body, the root, or the page in play", () => {
  for (const [file, src] of css) {
    // `body[...]:has(` and `:not(:has(` on the body count too; a :has() further in is a smaller matter.
    const bad = src.match(/(^|[\s,}])(body|html|:root|#screen-game)(\[[^\]]*\]|\.[\w-]+|:not\((?!:has))*:(not\()?:?has\([^{]*/gm) || [];
    assert.deepEqual(bad.map((s) => s.trim()), [], `${file} restyles everything under it on every change`);
  }
});

test("the screen's name, the caret and what covers the page are written down for the stylesheet", () => {
  assert.match(html, /<body [^>]*data-screen="start"/);
  assert.match(fn(app, "showScreen"), /document\.body\.dataset\.screen = name/);
  assert.match(fn(app, "noteTyping"), /classList\.toggle\("is-typing"/);
  assert.match(app, /toggleAttribute\("data-covered"/);
  assert.match(app, /toggleAttribute\("data-turf"/);
});

test("a running clock changes its figures in place and slides its bar", () => {
  const set = new Function(`${fn(app, "setClockText")}; return setClockText;`)();
  let swaps = 0;
  const node = { nodeType: 3, nextSibling: null, data: "9.9" };
  const el = { firstChild: node, set textContent(v) { swaps++; } };
  set(el, "9.8");
  assert.deepEqual([node.data, swaps], ["9.8", 0]);
  set({ firstChild: null, set textContent(v) { swaps++; } }, "9.8");
  assert.equal(swaps, 1, "an empty label is still filled");
  for (const name of ["startBonusClock", "startRuthlessClock", "paintTrackProgress", "showBonusClockReady"])
    assert.doesNotMatch(fn(app, name), /style\.width/, name);
});

test("no drawing asks the page its size on every frame", () => {
  assert.doesNotMatch(fn(read("js/snowfall.js"), "frame"), /inner(Width|Height)|getBoundingClientRect/);
  assert.doesNotMatch(fn(app, "leafFrame"), /inner(Width|Height)|getBoundingClientRect/);
  assert.match(app, /if \(look && fill\) \{\s*const cr = canvas\.getBoundingClientRect/);
});

test("the ink edge reads every block before it writes any", () => {
  const src = fn(read("js/inkedge.js"), "settleAll");
  assert.equal(src.match(/write\(/g).length, 1);
  assert.ok(src.lastIndexOf("read(") < src.indexOf("write("));
  assert.doesNotMatch(fn(read("js/inkedge.js"), "measure"), /\.style\.|dataset\.\w+ =/);
});

test("a phone asks for its own picture of the desk and no other", () => {
  assert.doesNotMatch(html, /<link[^>]+oak-/, "a media query on a preload is read as a 980px page");
  const script = html.match(/<script>\s*(\(function \(\) \{\s*var w = innerWidth[\s\S]*?\}\)\(\);)/)[1];
  const ask = (innerWidth, width, coarse) => {
    let href;
    new Function("innerWidth", "screen", "matchMedia", "document", script)(innerWidth, { width }, () => ({ matches: coarse }),
      { createElement: () => ({}), head: { appendChild: (l) => { href = l.href; } } });
    return href;
  };
  assert.equal(ask(390, 390, true), "textures/oak-phone.webp");
  assert.equal(ask(980, 412, true), "textures/oak-phone.webp");
  assert.equal(ask(844, 390, true), "textures/oak-tablet.webp");
  assert.equal(ask(1440, 1440, false), "textures/oak-figure.svg");
});
