// The buttons that take a picture, on the pages they stand on: what they say when the notebook cannot be read, and that the page
// never loses them or the focus on them.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const app = read("js/app.js"), css = read("styles.css");

test("a page's picture that finds nothing to draw is one that failed, and not a press nobody answers", () => {
  const ofNotebook = Function(`return ${app.match(/^const ofNotebook = ([\s\S]+?\n\});/m)[1]}`)();
  const picture = { noun: "quilt" };
  assert.equal(ofNotebook(() => picture)(), picture);
  assert.throws(ofNotebook(() => null), /could not be read/);
  for (const id of ["home", "clip", "pass", "shelf", "seals", "quilt"]) assert.match(app, new RegExp(`offerPicture\\("${id}CopyBtn", "${id}SaveBtn", ofNotebook\\(`), id);
});

test("every picture button on Stats is found again when the page is drawn again", () => {
  const lone = app.match(/const lone = \[([\s\S]+?)\];/)[1];
  for (const pair of ["clip", "home", "pass"]) for (const id of [`#${pair}CopyBtn`, `#${pair}SaveBtn`]) assert.ok(lone.includes(`"${id}"`), id);
});

test("the two rows of buttons on Stats have a name each, and say what they take", () => {
  assert.doesNotMatch(app + css, /stp-keep\b/);
  assert.match(app, /stp-home-keep"><p>Your home album[^<]+in one picture\.<\/p>/);
  assert.match(app, /stp-pass-keep"><p>Your \$\{MONTH_NAMES\[mm - 1\]\} Dailies, in one picture\.<\/p>/);
  assert.match(app, /\$\{full \? "All" : "Your"\} \$\{defeated\} seals, in one picture\./);
});

test("no window or text size takes the Ruthless page's picture buttons away", () => {
  const hides = css.split("\n").filter((line) => line.includes(".rl-foot") && /display: none/.test(line));
  assert.ok(hides.length);
  for (const line of hides) assert.match(line.slice(0, line.indexOf("display: none")), /:not\((:has\()?\.picture-keys/, line.trim());
});
