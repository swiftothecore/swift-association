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
