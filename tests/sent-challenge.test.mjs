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
