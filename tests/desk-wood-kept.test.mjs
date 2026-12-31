import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const sw = read("sw.js");
const list = (name) => new Function(`return ${new RegExp(`const ${name} = (\\[[^]*?\\]);`).exec(sw)[1]}`)();

test("a new worker fetches no wood and no link picture, and keeps a wood once it is asked for", () => {
  const assets = list("ASSETS"), woods = list("WOODS");
  assert.deepEqual(assets.filter((path) => /textures\/|og-image/.test(path)), []);
  const worn = new Set([...(read("styles.css") + read("search/search.css")).matchAll(/textures\/oak-[a-z]+\.(?:webp|svg)/g)].map((m) => m[0]));
  assert.deepEqual([...woods].sort(), [...worn].sort());
  for (const path of woods) assert.ok(existsSync(new URL("../" + path, import.meta.url)), path);
  assert.match(sw, /PRECACHED = new Set\(\[\.\.\.ASSETS, \.\.\.WOODS\]/);
});

for (const page of ["index.html", "search/index.html"]) test(`${page} asks for the wood it wears, once a worker can keep it`, () => {
  const body = /const keepWood = \(\) => (\{[^]*?\n    \});/.exec(read(page))[1];
  const ask = (backgroundImage, controller) => {
    const asked = [];
    new Function("getComputedStyle", "document", "navigator", "fetch", body)(() => ({ backgroundImage }), {},
      { serviceWorker: { controller } }, (url) => { asked.push(url); return Promise.resolve({ blob() {} }); });
    return asked;
  };
  const phone = "https://swiftassociation.com/textures/oak-phone.webp";
  assert.deepEqual(ask(`url("${phone}")`, {}), [phone]);
  assert.deepEqual(ask(`linear-gradient(rgba(17, 8, 2, 0.91), rgba(17, 8, 2, 0.91)), url("${phone}")`, {}), [phone]);
  assert.deepEqual(ask(`url("${phone}")`, null), []);
  assert.deepEqual(ask("none", {}), []);
  assert.match(read(page), /addEventListener\("controllerchange", keepWood\)/);
});
