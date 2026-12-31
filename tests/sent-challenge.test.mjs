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
    const env = { URLSearchParams, takeSent, CHALLENGE_BY_ID, currentRouteSlug: () => panel, SENT_KEY: "k", sentRaw: "", put: null, location: { search, pathname, hash: "" },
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
  // A sheet that was up when the game was updated is held by an id alone, and what it could not read is still in the bar.
  for (const [old, bar, raw] of [["vanishing-word", "?11=", "challenge=vanishing-word&11="], ["spot-the-slip", "", "bonus=spot-the-slip"]]) {
    kept.k = old;
    assert.deepEqual([open(bar).raw, kept.k], [raw, raw]);
  }
  kept.k = "vanishing-word";
  assert.equal(open("?bonus=spot-the-slip&8").raw, "bonus=spot-the-slip&8=", "and a new link comes before it");
});

test("the Daily's reader has nothing left to take off a link to anything else", () => {
  // A dare's ?11 is also the front of a Daily's link with its end cut off, so this one has to be asked first.
  assert.match(APP, /^  takeSentFromAddress\(\);.*\n  takeFriendFromAddress\(\);$/m);
  const cut = new Function("return " + APP.match(/const CUT_FRIEND_SHAPE = (.*);/)[1])();
  assert.ok(cut.test("11"), "or this test can go");
  for (const link of [dareLink("vanishing-word", 11), bonusLink(BONUS_GAMES[0], 8)]) {
    const params = new URLSearchParams("challenge=vanishing-word&" + link.split("?")[1]);
    takeSent(params);
    assert.equal(params.toString(), "");
  }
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
    lift(["markChallengeDefeated", "checkDefeatLadder"], env).markChallengeDefeated("a", 9, false);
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
    const env = { _tipPut: null, _tipTarget: null, said: "", sent: null, scrapSends: () => !!went, scrapFace: () => "chain", shareOrCopy: async ({ text }) => { env.sent = text; return went; }, shareScrapMark: (x) => x, $: () => null, clearTimeout() {}, setTimeout(fn) { env.back = fn; },
      bonusInvite: (g) => "link to " + g.id, copyWords: async (words) => { env.sent = words; return works; },
      showTip(b) { env._tipTarget = b; env.shown = b.dataset.tip; }, hideTip() { env._tipTarget = null; }, sayAfresh(_el, words) { env.said = words; } };
    const btn = { dataset: { tip: "Copy a link for a friend" }, innerHTML: "chain", style: {}, offsetWidth: 62, isConnected: connected, addEventListener(_t, fn) { btn.press = fn; } };
    lift(["wireShareScrap"], env).wireShareScrap(btn, { id: "redacted" });
    await btn.press();
    return { env, btn };
  };
  const { env, btn } = await run(true);
  assert.equal(env.sent, "link to redacted");
  assert.deepEqual([btn.dataset.state, btn.style.minWidth], ["kept", "62px"], "the tick takes the word's room, so nothing beside it moves");
  assert.match(env.shown, /^Link copied/);
  assert.match(env.said, /^Link copied/);
  env.back();
  assert.deepEqual([btn.innerHTML, btn.dataset.state, btn.dataset.tip, btn.style.minWidth, env._tipTarget], ["chain", undefined, "Copy a link for a friend", "", null]);
  assert.match((await run(false)).env.shown, /didn’t work/);
  assert.equal((await run(true, false)).env.shown, undefined, "and nothing over a zine that has been put away");
  // On a phone it is the phone's own sheet, which says for itself how that went.
  for (const went of ["shared", "cancelled"]) { const sheet = await run(true, true, went); assert.deepEqual([sheet.env.sent, sheet.btn.dataset.state], ["link to redacted", undefined], went); }
  assert.match((await run(true, true, "copied")).env.shown, /^Link copied/, "and a phone that would not open it copies");
});

test("every zine's share scrap has a tear of its own", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const cfg = readFileSync(new URL("../js/config.js", import.meta.url), "utf8");
  const tears = (row) => [...css.matchAll(new RegExp(`^  ${row}\\.bonus-play\\.is-share\\[data-tear="([^"]+)"\\] \\{\\s*--tear-face: ([^;]+);`, "gm"))], torn = tears("").map((m) => m[1]), wide = tears("\\.has-word ");
  assert.equal(new Set(torn).size, 14);
  assert.deepEqual(wide.map((m) => m[1]), torn, "and another for the wide one with a word on it");
  assert.equal(new Set(wide.map((m) => m[2])).size, 14);
  for (const id of torn) assert.ok(cfg.includes(`id: "${id}"`), id);
});

test("a bonus run's ending copies the game it was a run of, and gives the button its word back", async () => {
  const press = async (works, phone) => {
    const env = { sent: null, said: "", label: [], copyWords: async (w) => { env.sent = w; return works; }, clearTimeout() {}, setTimeout(fn) { env.back = fn; },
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

test("a dare is one line of what happened, true of every challenge, and one that has to be earned says so before the link", () => {
  const { outOf } = new Function(APP.match(/^const outOf = .*$/m)[0] + "\nreturn { outOf };")();
  let beaten = false;
  const { challengeInvite } = lift(["challengeInvite", "sentenceEnd", "dareSaid"], { dareLink, dareMost, outOf, challengeRecord: () => ({ defeated: beaten }) });
  const said = (id, run) => challengeInvite(CHALLENGE_BY_ID[id], run && { got: 0, stop: 0, dark: false, ...run }).replace("https://swiftassociation.com", "");
  assert.equal(said("vanishing-word", { won: true, got: 11 }), "I beat Vanishing Word with 11 of 13 pages right. I dare you: /dare/vanishing-word?11");
  assert.equal(said("vanishing-word", { won: true, got: 13 }), "I beat Vanishing Word with all 13 pages right. I dare you: /dare/vanishing-word?13");
  assert.equal(said("vanishing-word", { won: false, got: 1 }), "Vanishing Word beat me. I got 1 of 13 pages right. I dare you to do better: /dare/vanishing-word?1");
  assert.equal(said("vanishing-word", { won: false }), "Vanishing Word beat me. I didn’t get one page right. I dare you to do better: /dare/vanishing-word");
  assert.equal(said("its-a-clock", { won: false, got: 3, stop: 5 }), "It’s A Clock! beat me on page 5. I dare you to do better: /dare/its-a-clock?3");
  assert.equal(said("press-your-luck", { won: false }), "Press Your Luck beat me. I dare you to do better: /dare/press-your-luck", "beads are no score to somebody new");
  assert.equal(said("whose-line", { won: true, dark: true }), "I beat the dark side of Whose Line? I dare you to get that far: /dare/whose-line");
  assert.equal(said("vanishing-word", { won: false, dark: true }), "The dark side of Vanishing Word beat me. I dare you to get that far: /dare/vanishing-word");
  assert.equal(said("vanishing-word"), "I dare you to try Vanishing Word: /dare/vanishing-word");
  assert.equal(said("whose-line"), "I dare you to try Whose Line? /dare/whose-line");
  const earn = "\nYou have to earn this one. It opens at Mastery level 6.\n/dare/thirty-one";
  assert.equal(said("thirty-one"), "I dare you to try Thirty-One." + earn);
  assert.equal(said("thirty-one", { won: false, got: 12, stop: 13 }), `Thirty-One beat me on page 13. I dare you to do better.${earn}?12`);
  assert.equal(said("thirty-one", { won: true, got: 31 }), `I beat Thirty-One. I dare you.${earn}?31`);
  beaten = true;
  assert.equal(said("whose-line"), "I beat Whose Line? I dare you: /dare/whose-line");
});

test("a bonus game's link says how the run went, whatever its score is out of", () => {
  const { outOf, bonusGot } = new Function("bonusMost", APP.match(/^const outOf = .*$/m)[0] + "\n" + APP.match(/^const bonusGot = .*$/m)[0] + "\nreturn { outOf, bonusGot };")(bonusMost);
  const { bonusInvite } = lift(["bonusInvite", "bonusSaid"], { bonusLink, bonusGot, outOf, plural: (n, w) => `${n} ${w}${n === 1 ? "" : "s"}` });
  const said = (id, score, scoreSub = "/10", more = {}) => bonusInvite(BONUS_GAMES.find((x) => x.id === id), score == null ? null : { score: String(score), scoreSub, ...more }).replace("https://swiftassociation.com", "");
  const row = " in a row", endless = { endless: true, out: true };
  assert.equal(said("spot-the-slip"), "Try this one: Spot the Slip, a small Taylor Swift game. /play/spot-the-slip");
  assert.equal(said("spot-the-slip", 7), "I got 7 of 10 in Spot the Slip, a Taylor Swift game. Your turn: /play/spot-the-slip?7");
  assert.equal(said("spot-the-slip", 10), "I got all 10 in Spot the Slip, a Taylor Swift game. Your turn: /play/spot-the-slip?10");
  assert.equal(said("spot-the-slip", 0), "I didn’t get one page right in Spot the Slip, a Taylor Swift game. Your turn: /play/spot-the-slip");
  assert.match(said("redacted", 37, "/100"), /^I got 37 of 100 points in Redacted, .*\/play\/redacted\?37$/);
  assert.match(said("only-here", 23, "/37"), /^I got 23 of 37 points in Only Here, .*\/play\/only-here$/, "out of what its own run held, which a link can't say");
  assert.match(said("spot-the-slip", 1, row, endless), /^I lasted 1 page of Spot the Slip, .*spot-the-slip$/);
  assert.match(said("spot-the-slip", 0, row, endless), /^I went out on the first page of Spot the Slip/);
  assert.match(said("spot-the-slip", 0, row, { endless: true, out: false }), /^Try this one/, "stopped before it began");
  assert.match(said("nashville", -1, " point"), /^I came out 1 point down in Nashville/);
  assert.match(said("nashville", 14, " points"), /^I came out 14 points up in Nashville/);
  assert.match(said("nashville", 0, " points"), /^I broke even in Nashville/);
});
