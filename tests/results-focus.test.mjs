// The keyboard's marks on what a results page has of its own. A control that is only words wears the flat marker,
// a key or a ticket is stitched round, and none is left to the browser's blue box or an outline of its own.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, sel, body]) => ({ sel: sel.trim(), body }));
const marker = rules.find((r) => /:focus-visible::before/.test(r.sel) && /--kb-ink: var\(--highlighter\)/.test(r.body));

test("words that can be pressed are marked with the one marker", () => {
  for (const c of [".ach-names-more", ".ach-recap-name", ".found-recap-name", ".bg-tracks-arrow"]) assert.ok(marker.sel.includes(`${c},`), c);
  assert.match(marker.sel, /\.recap-fold:focus-visible > span::before/, "the fold is marked on its words, not across its whole width");
  assert.match(html, /class="recap-fold"[^>]*><span>fold the pages<\/span>/);
});

test("a song in the list is marked line by line, and the marker stays off the line under it", () => {
  const song = rules.find((r) => r.sel === ":is(.recap-song, .sb-line-song):focus-visible");
  assert.match(song.body, /outline: 2px solid transparent/);
  assert.match(song.body, /var\(--highlighter\)/);
  assert.match(rules.find((r) => r.sel === ".recap-song").body, /box-decoration-break: clone/);
});

test("none of them has a second mark of its own", () => {
  for (const c of ["ach-recap-name", "found-recap-name", "recap-fold", "recap-song", "ach-names-more"]) {
    const own = rules.filter((r) => new RegExp(`\\.${c}\\b[^,]*:focus-visible`).test(r.sel) && /outline:(?! 2px solid transparent)/.test(r.body));
    assert.deepEqual(own.map((r) => r.sel), [], c);
  }
  assert.ok(!/\.fr-era:focus-visible \.fr-era-name/.test(css), "an era's chip is inked round and underlined, and not marked as well");
});

test("the Daily's stub is filled where it is a word, and stitched on a phone, where it is the whole stub", () => {
  assert.match(css, /\.rp-pass \.rp-pass-stats:focus-visible \{ background: none; color: inherit; box-shadow: none; outline: 1\.5px dashed/);
});
