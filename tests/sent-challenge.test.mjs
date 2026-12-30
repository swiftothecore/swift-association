import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { takeSent, dareLink, dareMost, bonusLink, bonusMost } from "../js/sentlinks.js";
import { BONUS_GAMES, CHALLENGE_BY_ID, MODES } from "../js/config.js";
import { TAG_WORDS, tagFace, tagThread, lyingTag, handWords } from "../js/tradetag.js";

const APP = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
// The named functions out of js/app.js, run against `env`.
const lift = (names, env) => {
  const src = names.map((n) => APP.match(new RegExp(`^(?:async )?function ${n}\\([^]*?\\n}`, "m"))[0]).join("\n");
  return new Function("env", `with (env) { ${src}\nreturn { ${names.join(", ")} }; }`)(env);
};

test("a friend's link is taken out of the address bar, and kept for a reload until it is answered", () => {
  const kept = {};
  const open = (search, panel = null, pathname = panel ? "/" + panel : "/") => {
    const env = { URLSearchParams, takeSent, currentRouteSlug: () => panel, SENT_KEY: "k", sentRaw: "", put: null, location: { search, pathname, hash: "" },
      history: { state: { panel }, replaceState(state, _t, url) { env.put = url; env.state = state; } },
      sessionStorage: { setItem: (k, v) => { kept[k] = v; }, getItem: (k) => kept[k] ?? null, removeItem: (k) => { delete kept[k]; } } };
    const page = lift(["takeSentFromAddress", "holdSent", "heldSent"], env);
    page.takeSentFromAddress();
    return { raw: env.sentRaw, put: env.put, state: env.state, answered: () => page.holdSent(null) };
  };
  const first = open("?challenge=double-trouble&11&dev");
  assert.equal(first.put, "/?dev=");
  const again = open("");
  assert.deepEqual([again.raw, again.put], [first.raw, null], "the reload brings it back, and leaves the address alone");
  again.answered();
  assert.equal(open("").raw, "");
  assert.equal(open("?word=love").put, null, "and any other address is left alone");
  // A Ruthless link is taken off its page as well, so its sheet lies over the front page.
  const lens = open("?verse-2.16435", "ruthless");
  assert.deepEqual([lens.put, lens.state], ["/", null]);
  assert.equal(open("", "ruthless").put, null);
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
  for (const { label } of ["relaxed", "easy", "medium", "hard", "ultra", "lyricist"].map((id) => MODES[id])) said.push("on " + label);
  for (const hand of [...said, "link copied", "didn’t copy", "your turn", "see both", "here’s today’s", "not yet", "one for later", "go again"]) assert.ok(handWords.includes(hand), hand);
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
    const env = { sent: null, said: "", label: [], copyToClipboard: async (w) => { env.sent = w; return works; }, clearTimeout() {}, setTimeout(fn) { env.back = fn; },
      matchMedia: () => ({ matches: phone }), setKeepsakeLabel(_b, words, state) { env.label = [words, state]; }, keepsakeLabel: () => ({ textContent: "link" }), sayKept(words) { env.said = words; } };
    const btn = { addEventListener(_t, fn) { btn.press = fn; } };
    env.$ = (id) => (id === "shareGameBtn" ? btn : null);
    lift(["wireShareGame"], env).wireShareGame(() => "link to track-by-track");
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

test("a dare says how it went, a dark side says nothing, and one that has to be earned says so before the link", () => {
  const src = ["const dareEnd = [^\\n]*;", "function challengeInvite[^]*?\\n}", "function bonusInvite[^]*?\\n}", "const bonusGot = [^\\n]*;", "const outOf = [^\\n]*;"].map((x) => APP.match(new RegExp("^" + x, "m"))[0]).join("\n");
  const { challengeInvite, bonusInvite } = new Function("dareLink", "dareMost", "bonusLink", "bonusMost", src + "\nreturn { challengeInvite, bonusInvite };")(dareLink, dareMost, bonusLink, bonusMost);
  const c = CHALLENGE_BY_ID["vanishing-word"], url = "https://swiftassociation.com/dare/vanishing-word";
  assert.equal(challengeInvite(c), `Vanishing Word · Swift to the Song Association\n${c.desc}\n${url}`);
  assert.match(challengeInvite(c, { got: 11, won: true }), /^I beat Vanishing Word with 11 of 13 pages right\..* https:\S+\?11$/);
  assert.match(challengeInvite(c, { got: 4, won: false }), /^Vanishing Word beat me\..* https:\S+\?4$/);
  assert.equal(challengeInvite(c, { got: 0, won: false }), challengeInvite(c), "a dark side, or a score that is no count, is the plain link");
  for (const run of [null, { got: 12, won: false }]) assert.match(challengeInvite(CHALLENGE_BY_ID["thirty-one"], run), /\nYou have to earn this one\. It opens at Mastery level 6\.\nhttps:\S+$/);
  const g = BONUS_GAMES.find((x) => x.id === "spot-the-slip");
  assert.match(bonusInvite(g, { score: 8 }), /^I got 8 of 10 in Spot the Slip.*\?8$/);
  for (const run of [null, { score: 0 }, { score: 31, endless: true }]) assert.equal(bonusInvite(g, run), `${g.name} · Swift to the Song Association\n${g.blurb}\nhttps://swiftassociation.com/play/spot-the-slip`);
});
