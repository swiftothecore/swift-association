// One charm as a picture (js/charmcard.js), and the button between the arrows at the head of the Charms page that takes it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACHIEVEMENTS, ACH_ICONS } from "../js/config.js";
import { charmBlob } from "../js/util.js";
import { lift } from "./helpers/lift.mjs";

globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
  return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
} }) }) };
const { buildCharmSVG, blobPath } = await import("../js/charmcard.js"), { TYPE, R } = await import("../js/pictureframe.js");

const PAPER = { vars: { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" }, footer: "January 1, 2027", signature: "Betty" };
const draw = (a, look = {}) => buildCharmSVG({ ...PAPER, ...look, name: a.name, says: a.desc, secret: !!a.secret, tier: a.tier || 1, bead: "#7a4b76", metal: "#9a86a0", blob: charmBlob(a.id), art: ACH_ICONS[a.icon] }, "");
const texts = (svg) => [...svg.matchAll(/<text x="([\d.]+)"([^>]*)>(.*?)<\/text>/g)].map(([, x, at, words]) => ({ x: +x, words, size: +/font-size="([\d.]+)"/.exec(at)[1], at }));

test("every charm there is draws whole, in every light, with none of its words cut or off the page", () => {
  for (const a of ACHIEVEMENTS) {
    const svg = draw(a), said = texts(svg.replace(/<svg x="0".*?<\/svg>/s, "")), plain = (s) => s.replace(/&[^;]+;|[^\p{L}\p{N}]/gu, "");
    assert.doesNotMatch(svg, /undefined|NaN/, a.id);
    const all = plain(said.map((t) => t.words).join(""));
    for (const words of [a.name, a.desc]) assert.ok(all.includes(plain(words.replace(/[&<>]/g, ""))), `${a.id}: ${words}`);
    for (const t of said) {
      assert.ok(t.size >= TYPE, `${a.id}: ${t.words}`);
      if (/Courier/.test(t.at) && !/text-anchor/.test(t.at)) assert.ok(t.x + t.words.replace(/&[^;]+;/g, "x").length * t.size * 0.6 <= R + 12, `${a.id}: ${t.words}`);
    }
  }
  for (const look of [{ night: true }, { highContrast: true }]) for (const tier of [1, 2, 3]) assert.doesNotMatch(draw({ ...ACHIEVEMENTS[0], tier }, look), /undefined|NaN/);
});

test("a charm keeps the ground it was earned on", () => {
  const on = (tier) => draw({ ...ACHIEVEMENTS[0], tier });
  assert.ok(!on(1).includes("charmCast") && !on(1).includes("charmMetal"));
  assert.ok(on(2).includes("charmCast") && !on(2).includes("charmMetal"));
  assert.ok(on(3).includes("charmMetal"));
  assert.match(blobPath("50% 50% 50% 50% / 50% 50% 50% 50%", 100), /^M0\.00 -50\.00H0\.00A50\.00 50\.00/);
});

test("a name that nearly fits goes on one line, and one that does not keeps its size on two", () => {
  const named = (name) => texts(draw({ ...ACHIEVEMENTS[0], name })).filter((t) => /Caveat/.test(t.at) && name.includes(t.words)).map((t) => t.size);
  assert.deepEqual(named("Short One"), [54]);
  const near = named("Nineteen Letter Nam");   // 431 wide at 54 by the ruler above, in 396
  assert.ok(near.length === 1 && near[0] < 54 && near[0] >= 44, String(near));
  assert.deepEqual(named("Everything And Nothing At Once"), [54, 54]);
});

test("the button is on the card of anybody with a charm, and takes the one on show", () => {
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(app, /data-ach-latest-prev[^\n]*\n\s*charmShareButton\(\) \+\n[^\n]*data-ach-latest-next/);
  assert.match(app, /offerPicture\("charmShareBtn", null, ofNotebook\(\(\) => charmPicture\(earnedAsc\[latestIndex\]\)\)\)/);
  assert.equal(lift("../../js/app.js", ["charmPicture"], { earnedAchievements: {} }).charmPicture({ id: "x" }), null);
});
