import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { liftSource } from "./helpers/lift.mjs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const search = read("search/search.js"), index = read("index.html");
const origin = "https://example.test/";

/* ---------- The service worker ---------- */

function worker({ timers = null } = {}) {
  const stores = new Map(), events = {}, asked = [];
  const key = (input) => new URL(input.url || input, origin).href;
  let network = async () => new Response("fresh");
  const caches = {
    keys: async () => [...stores.keys()], delete: async (name) => stores.delete(name),
    open: async (name) => {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return { match: async (r) => map.get(key(r))?.clone(), put: async (r, res) => { map.set(key(r), res); },
        delete: async (r) => map.delete(key(r)), keys: async () => [...map.keys()].map((url) => ({ url })) };
    },
  };
  const context = vm.createContext({ caches, URL, Response, setTimeout: timers || ((...a) => setTimeout(...a).unref()),
    Request: class extends Request { constructor(input, options) { super(key(input), options); } },
    location: new URL(origin), fetch: (req) => { asked.push(key(req)); return network(key(req)); },
    self: { location: new URL(origin + "sw.js"), registration: { scope: origin }, addEventListener: (n, cb) => { events[n] = cb; },
      skipWaiting: async () => {}, clients: { claim: async () => {} } } });
  vm.runInContext(read("sw.js"), context);
  return { asked, network: (fn) => { network = fn; },
    async dispatch(name, detail = {}) {
      let response;
      const pending = [];
      events[name]({ ...detail, waitUntil: (p) => pending.push(p), respondWith: (p) => { response = p; } });
      const result = await response;
      if (name !== "fetch") await Promise.all(pending);
      return result;
    } };
}

test("an install the signal cut short carries on from what it already has", async () => {
  const w = worker();
  w.network(async (url) => { if (url.endsWith("data/songs.json")) throw new TypeError("Load failed"); return new Response("ok"); });
  await assert.rejects(w.dispatch("install"));
  await new Promise((r) => setTimeout(r, 20));
  w.asked.length = 0;
  w.network(async () => new Response("ok"));
  await w.dispatch("install");
  assert.deepEqual(w.asked, [origin + "data/songs.json"]);
  w.asked.length = 0;
  await w.dispatch("install");
  assert.ok(w.asked.length > 50, "over a finished cache every file is fetched fresh");
});

test("a saved guest catalogue does not wait on a connection that hangs", async () => {
  const w = worker({ timers: (fn) => { setTimeout(fn, 5); } });
  const request = new Request(origin + "data/guests/olivia-rodrigo.json");
  await w.dispatch("fetch", { request });
  w.network(() => new Promise(() => {}));
  assert.equal(await (await w.dispatch("fetch", { request })).text(), "fresh");
});

test("the visitor counter cannot hold the game's own modules up", () => {
  const tag = index.match(/<script [^>]*umami[^>]*>/)[0];
  assert.match(tag, / async /);
  assert.doesNotMatch(tag, / defer /);
});

test("the two home-screen apps are two apps", () => {
  const id = (path) => new URL(JSON.parse(read(path)).id, origin).href;   // resolved against the origin, whatever the folder
  assert.equal(id("manifest.webmanifest"), origin);
  assert.equal(id("search/manifest.webmanifest"), origin + "search/");
});

/* ---------- Sound ---------- */

test("a phone call silences what it covered, and the next tap brings the sound back", async () => {
  const had = [globalThis.window, globalThis.fetch, performance.now];
  const heard = {};
  let ctx, started = 0, clock = 1000;
  globalThis.window = {
    addEventListener: (t, fn) => { (heard[t] ||= new Set()).add(fn); }, removeEventListener: (t, fn) => { heard[t]?.delete(fn); },
    AudioContext: class {
      constructor() { ctx = this; this.state = "running"; this.currentTime = 0; }
      createGain() { return { gain: {}, connect() {}, disconnect() {} }; }
      createBufferSource() { return { playbackRate: {}, connect() {}, start() { started++; } }; }
      decodeAudioData() { return Promise.resolve({ duration: 0 }); }
      resume() { return this.wakes ? (this.state = "running", Promise.resolve()) : Promise.reject(new Error("interrupted")); }
    },
  };
  globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) });
  performance.now = () => clock;
  const settle = () => new Promise(setImmediate);
  const listening = () => Object.values(heard).reduce((n, s) => n + s.size, 0);
  try {
    const { sfx } = await import("../js/sound.js?call");
    sfx.setEnabled(true);
    for (const fn of [...heard.pointerup]) fn({});
    assert.equal(listening(), 0);
    ctx.state = "interrupted"; ctx.onstatechange();
    assert.ok(listening() > 0, "listening for a tap again");
    sfx.play("page"); sfx.play("tick"); await settle();
    clock += 5000;
    sfx.play("correct"); await settle();
    assert.equal(started, 0);
    ctx.wakes = true;
    for (const fn of [...heard.pointerup]) fn({});
    ctx.onstatechange(); await settle();
    assert.equal(started, 1, "only the sound whose moment has not passed");
    assert.equal(listening(), 0);
  } finally { [globalThis.window, globalThis.fetch] = had; performance.now = had[2]; }
});

/* ---------- The searcher ---------- */

test("a search survives the phone dropping its tab, and a new link starts clean", () => {
  const history = { state: null, replaceState(s) { this.state = JSON.parse(JSON.stringify(s)); } };
  const context = vm.createContext({ history, window: { history, scrollY: 640 }, SECTION_TYPES: ["Bridge"],
    state: { q: "rain", terms: ["love"], mode: "exact", grouped: false, section: "Bridge", pos: "end" } });
  vm.runInContext(liftSource("../../search/search.js", "keepSearch") + liftSource("../../search/search.js", "readKept"), context);
  context.keepSearch();
  Object.assign(context.state, { q: "", terms: [], mode: "stem", grouped: true, section: "any", pos: "any" });
  assert.equal(context.readKept().y, 640);
  assert.equal(JSON.stringify(context.state), JSON.stringify({ q: "rain", terms: ["love"], mode: "exact", grouped: false, section: "Bridge", pos: "end" }));
  history.state = null;
  assert.equal(context.readKept(), null);
});

test("the searcher asks for its word list without waiting for the lyrics", () => {
  const load = liftSource("../../search/search.js", "loadData");
  assert.ok(load.indexOf("words.json") < load.indexOf('await fetch("../data/songs.json")'));
});

test("the searcher preloads every module it imports", () => {
  const page = read("search/index.html");
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    for (const [, to] of read(path).matchAll(/^import [^"]*"(\.[^"]+)"/gm)) walk(new URL(to, "file:///" + path).pathname.slice(1));
    for (const [, to] of read(path).matchAll(/^\} from "(\.[^"]+)"/gm)) walk(new URL(to, "file:///" + path).pathname.slice(1));
  };
  walk("search/search.js");
  for (const path of seen) {
    const href = path.startsWith("search/") ? path.slice(7) : "../" + path;
    assert.ok(page.includes(`<link rel="modulepreload" href="${href}" />`), path);
  }
});

test("a page the phone kept whole takes on the settings changed while it was away", () => {
  for (const path of ["search/index.html", "search/search.js", "search/snow.js"])
    assert.match(read(path), /addEventListener\("pageshow", (?:function )?\(?(\w+)\)?(?: =>)? \{ if \(\1\.persisted\)/, path);
});

test("a common word's results are only drawn as they are scrolled to on a phone", () => {
  const css = read("search/search.css");
  assert.match(css, /@media \(max-width: 1279px\) \{\s*\.sx-song \{ content-visibility: auto; contain-intrinsic-size: auto/);
  assert.match(search, /class="sx-song" style="--hits:/);
});
