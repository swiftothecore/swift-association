import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TAG_WORDS, tagFace, tagThread, lyingTag, handWords } from "../js/tradetag.js";

const APP = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
// The named functions out of js/app.js, run against `env`.
const lift = (names, env) => {
  const src = names.map((n) => APP.match(new RegExp(`^(?:async )?function ${n}\\([^]*?\\n}`, "m"))[0]).join("\n");
  return new Function("env", `with (env) { ${src}\nreturn { ${names.join(", ")} }; }`)(env);
};

test("a friend's link names one real challenge or bonus game and leaves the address bar", () => {
  const open = (search) => {
    const env = { URLSearchParams, Object, sentChallenge: null, sentBonus: null, BONUS_GAMES: [{ id: "redacted", ready: true }, { id: "unwritten", ready: false }], CHALLENGE_BY_ID: { "double-trouble": {} }, put: null,
      location: { search, pathname: "/", hash: "" }, history: { state: null, replaceState(_s, _t, url) { env.put = url; } } };
    lift(["takeSentFromAddress"], env).takeSentFromAddress();
    return [env.sentChallenge || env.sentBonus, env.put];
  };
  assert.deepEqual(open("?challenge=double-trouble"), ["double-trouble", "/"]);
  assert.deepEqual(open("?challenge=double-trouble&dev"), ["double-trouble", "/?dev="]);
  for (const bad of ["nope", "constructor", "__proto__", "%3Cimg%3E", ""]) assert.deepEqual(open("?challenge=" + bad), [null, "/"], bad);
  assert.deepEqual(open("?bonus=redacted"), ["redacted", "/"]);
  for (const bad of ["nope", "unwritten", "constructor"]) assert.deepEqual(open("?bonus=" + bad), [null, "/"], bad);
  assert.deepEqual(open("?word=love"), [null, null], "and any other address is left alone");
});

test("a lent challenge starts while it is locked, and only that one", () => {
  const guard = APP.match(/function startChallenge\(id, opts\) \{[^]*?if \((!base [^\n]*)\) return;/)[1];
  const stops = (id, lentChallenge, open) => new Function("base", "id", "lentChallenge", "challengeUnlocked", `return ${guard}`)({}, id, lentChallenge, () => open);
  assert.equal(stops("a", "a", false), false);
  assert.equal(stops("b", "a", false), true);
  assert.equal(stops("a", null, false), true);
  assert.equal(stops("a", null, true), false);
});

test("beating a lent challenge keeps it, and losing or beating any other opens nothing", () => {
  const beat = (lentChallenge) => {
    const st = {};
    const record = (id, from = st) => ({ unlocked: false, defeated: false, best: 0, ...from[id] });
    const env = { lentChallenge, loadChallengeState: () => st, saveChallengeState() {}, challengeRecord: record, DARK_SIDE_IDS: [], DARK_SIDE_MILESTONE: 5,
      CHALLENGES: [{ id: "a" }, { id: "b" }], loadChallengeTokens: () => ({ balance: 0 }), saveChallengeTokens() {}, unlock() {}, Object };
    lift(["markChallengeDefeated"], env).markChallengeDefeated("a", 9, false);
    return record("a").unlocked;
  };
  assert.equal(beat("a"), true);
  assert.equal(beat("b"), false);
});

test("every line the tags are given has its place on the leather", () => {
  for (const words of Object.keys(TAG_WORDS)) assert.doesNotMatch(tagFace("front", words), /NaN|undefined/, words);
  assert.equal(tagThread(9, 5).length, 2);
  assert.doesNotMatch(tagThread(9, 5).join(""), /NaN|undefined/);
  for (const hand of handWords) assert.doesNotMatch(lyingTag("FROM A FRIEND", hand), /NaN|undefined/, hand);
  // Every hand a tag on its side is given in the game is one that was measured.
  const said = [...APP.matchAll(/lyingTag\([^,]+, ([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])).filter((x) => !x.includes(","));
  assert.ok(said.length);
  for (const hand of [...said, "link copied", "didn’t copy", "your turn", "see both", "here’s today’s", "not yet", "one for later"]) assert.ok(handWords.includes(hand), hand);
});

test("a reload with the sheet still up brings it back, and an answered one is gone", () => {
  const kept = {};
  const env = { SENT_KEY: "k", sentChallenge: null, sentBonus: null, Object, CHALLENGE_BY_ID: { a: {} }, BONUS_GAMES: [{ id: "z", ready: true }],
    sessionStorage: { setItem: (k, v) => { kept[k] = v; }, getItem: (k) => kept[k] ?? null, removeItem: (k) => { delete kept[k]; } } };
  const { holdSent, heldSent } = lift(["holdSent", "heldSent"], env);
  holdSent("a"); heldSent();
  assert.equal(env.sentChallenge, "a");
  holdSent("z"); heldSent();
  assert.equal(env.sentBonus, "z");
  env.sentChallenge = env.sentBonus = null;
  holdSent(null); heldSent();
  assert.deepEqual([env.sentChallenge, env.sentBonus], [null, null]);
});

test("the tag to copy a link is one width whatever it says", () => {
  const width = (hand) => lyingTag("DARE A FRIEND", hand, "", "copy the link").match(/viewBox="0 0 (\d+)/)[1];
  assert.equal(new Set(["copy the link", "link copied", "didn’t copy"].map(width)).size, 1);
});

test("an open zine copies its own game's link, and says so where a phone can see it", async () => {
  const run = async (works, connected = true, went = null) => {
    const env = { _tipPut: null, _tipTarget: null, said: "", sent: null, scrapSends: () => !!went, scrapMark: () => "chain", shareOrCopy: async ({ text }) => { env.sent = text; return went; }, shareScrapMark: (x) => x, $: () => null, clearTimeout() {}, setTimeout(fn) { env.back = fn; },
      bonusInvite: (g) => "link to " + g.id, copyToClipboard: async (words) => { env.sent = words; return works; },
      showTip(b) { env._tipTarget = b; env.shown = b.dataset.tip; }, hideTip() { env._tipTarget = null; }, sayAfresh(_el, words) { env.said = words; } };
    const btn = { dataset: { tip: "Copy a link for a friend" }, innerHTML: "chain", isConnected: connected, addEventListener(_t, fn) { btn.press = fn; } };
    lift(["wireShareScrap"], env).wireShareScrap(btn, { id: "redacted" });
    await btn.press();
    return { env, btn };
  };
  const { env, btn } = await run(true);
  assert.equal(env.sent, "link to redacted");
  assert.equal(btn.dataset.state, "kept");
  assert.match(env.shown, /^Link copied/);
  assert.match(env.said, /^Link copied/);
  env.back();
  assert.deepEqual([btn.innerHTML, btn.dataset.state, btn.dataset.tip, env._tipTarget], ["chain", undefined, "Copy a link for a friend", null]);
  assert.match((await run(false)).env.shown, /didn’t work/);
  assert.equal((await run(true, false)).env.shown, undefined, "and nothing over a zine that has been put away");
  // On a phone it is the phone's own sheet, which says for itself how that went.
  for (const went of ["shared", "cancelled"]) { const sheet = await run(true, true, went); assert.deepEqual([sheet.env.sent, sheet.btn.dataset.state], ["link to redacted", undefined], went); }
  assert.match((await run(true, true, "copied")).env.shown, /^Link copied/, "and a phone that would not open it copies");
});

test("every zine's share scrap has a tear of its own", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const cfg = readFileSync(new URL("../js/config.js", import.meta.url), "utf8");
  const torn = [...css.matchAll(/\.is-share\[data-tear="([^"]+)"\]/g)].map((m) => m[1]);
  assert.equal(new Set(torn).size, 14);
  for (const id of torn) assert.ok(cfg.includes(`id: "${id}"`), id);
});

test("a bonus run's ending copies the game it was a run of, and gives the button its word back", async () => {
  const press = async (works, phone) => {
    const env = { sent: null, said: "", label: [], bonusInvite: (g) => "link to " + g.id, copyToClipboard: async (w) => { env.sent = w; return works; }, clearTimeout() {}, setTimeout(fn) { env.back = fn; },
      matchMedia: () => ({ matches: phone }), setKeepsakeLabel(_b, words, state) { env.label = [words, state]; }, keepsakeLabel: () => ({ textContent: "link" }), sayKept(words) { env.said = words; } };
    const btn = { addEventListener(_t, fn) { btn.press = fn; } };
    env.$ = (id) => (id === "shareGameBtn" ? btn : null);
    lift(["wireShareGame"], env).wireShareGame({ id: "track-by-track" });
    await btn.press();
    return env;
  };
  const env = await press(true, false);
  assert.equal(env.sent, "link to track-by-track");
  assert.deepEqual(env.label, ["Link copied", "kept"]);
  assert.match(env.said, /^Link copied/);
  env.back();
  assert.deepEqual(env.label, ["link", ""]);
  assert.deepEqual((await press(true, true)).label, ["Copied", "kept"]);
  assert.equal((await press(false, true)).label[1], "failed");
});
