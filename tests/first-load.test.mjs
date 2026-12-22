import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { posix } from "node:path";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const page = read("index.html");

// Everything app.js pulls in before it can run, however many files deep.
function staticImports(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, to] of read(file).matchAll(/^(?:import|export)\b[^;"']*?["'](\.[^"']+)["'];/gm))
    staticImports(posix.join(posix.dirname(file), to), seen);
  return seen;
}

test("the page asks for app.js and everything it imports in one go", () => {
  const listed = [...page.matchAll(/import "\.\/(js\/[^"]+)";/g)].map((m) => m[1]);
  assert.equal(listed[0], "js/app.js", "app.js runs first");
  assert.deepEqual([...listed].sort(), [...staticImports("js/app.js")].sort());
});

test("app.js never competes with the stylesheet for the first paint", () => {
  assert.doesNotMatch(page, /src="js\/app\.js"|<link rel="modulepreload"/);
});

test("the data init() waits for is already on its way", () => {
  const app = read("js/app.js");
  const load = app.slice(app.indexOf('fetch("data/words.json")'), app.indexOf('fetch("data/slips.json")') + 30);
  const list = page.match(/\["songs", [^\]]*\]/)[0];
  for (const [, name] of load.matchAll(/fetch\("data\/([\w-]+)\.json"\)/g)) assert.ok(list.includes(`"${name}"`), name);
});
