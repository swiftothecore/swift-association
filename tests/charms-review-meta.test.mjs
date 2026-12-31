// The charms review, the page and the rules every charm shares: the two capstones and the count ladder, the ladder of
// challenges beaten, what can be pinned as a goal, what the keyboard can poke, and what the page says while Custom is shut.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift, liftSource } from "./helpers/lift.mjs";
import { ACHIEVEMENTS, ACH_BY_ID, ACH_GROUPS, ACH_GROUP_OF, ACH_GROUP_COLORS, ACH_THEME_ORDER, ACH_FAMILIES, ACH_ID_MIGRATIONS, RETIRED_ACH_IDS,
  ACH_ICONS, ACH_KEY, CHALLENGES, DARK_SIDE_IDS, MODES, MODE_ORDER, BONUS_GAMES, RANDOM_CATEGORIES, METRICS_KEY } from "../js/config.js";
import * as storage from "../js/storage.js";
import { mulberry32 } from "../js/util.js";

const APP = "../../js/app.js", read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const app = read("js/app.js"), css = read("styles.css"), html = read("index.html");
const themeOf = (id) => ACH_GROUP_OF[id] || "core";
const held = (ids) => Object.fromEntries(ids.map((id) => [id, "2026-12-31"]));

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(i) { return [...this.values.keys()][i] ?? null; }
  getItem(k) { return this.values.get(k) ?? null; }
  setItem(k, v) { this.values.set(k, String(v)); }
  removeItem(k) { this.values.delete(k); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

/* ---------- The capstones and the count ladder ---------- */
// What a notebook holding these is given as it opens, or as it wins one more.
function meta(ids) {
  const env = { earnedAchievements: held(ids), ACHIEVEMENTS, ACH_BY_ID, ACH_GROUPS, achGroupOf: themeOf, got: [], Object, Set };
  env.unlock = (id) => { if (!env.earnedAchievements[id]) env.got.push(id); };
  lift(APP, ["checkMetaAchievements", "countsAsSecret", "SECRETS_ASKED", "ONCE_SECRET", "META_ACH"], env).checkMetaAchievements();
  return env.got;
}
const WAS_SECRET = ["finish-on-5-streak-after-miss", "answer-nemesis-word", "play-all-seven-weekdays", "play-word-from-searcher",
  "name-a-joint-production", "find-every-polaroid-keepsake"];
const SECRETS = ACHIEVEMENTS.filter((a) => a.secret).map((a) => a.id), CAPSTONE = "earn-75-secret-achievements";

test("Is It Over Now? is any 75 secrets, whichever they are", () => {
  assert.ok(SECRETS.length >= 75 + 20, "with room to skip some");
  assert.ok(!meta(SECRETS.slice(0, 74)).includes(CAPSTONE));
  assert.ok(meta(SECRETS.slice(0, 75)).includes(CAPSTONE));
  assert.ok(meta(SECRETS.slice(-75)).includes(CAPSTONE));
});

test("a challenge's secret counts, revealed or not, and so does one that used to be secret", () => {
  const flourish = ACHIEVEMENTS.filter((a) => a.reveal).map((a) => a.id), rest = SECRETS.filter((id) => !flourish.includes(id));
  assert.ok(meta([...flourish, ...rest.slice(0, 75 - flourish.length)]).includes(CAPSTONE));
  for (const id of WAS_SECRET) {
    assert.equal(ACH_BY_ID[id].secret, false, `${id} is told to everybody now`);
    assert.ok(meta([...SECRETS.slice(0, 74), id]).includes(CAPSTONE), id);
  }
});

test("neither capstone is a secret, and nor is a charm that never was one", () => {
  for (const id of ["earn-every-other-achievement", "perfect-13", "earn-80-achievements"]) assert.ok(!meta([...SECRETS.slice(0, 74), id]).includes(CAPSTONE), id);
  const { countsAsSecret } = lift(APP, ["countsAsSecret", "ONCE_SECRET", "META_ACH"], {});
  for (const id of [CAPSTONE, "earn-every-other-achievement"]) assert.equal(countsAsSecret({ id, secret: true }), false, "not even if one is hidden again");
  assert.deepEqual(ACHIEVEMENTS.filter((a) => !a.secret && countsAsSecret(a)).map((a) => a.id).sort(), [...WAS_SECRET].sort());
});

test("A Diamond's Gotta Shine is the 160th charm, and one that has left the game is not one of them", () => {
  const ids = ACHIEVEMENTS.map((a) => a.id).filter((id) => id !== "earn-160-achievements");
  assert.ok(!meta(ids.slice(0, 159)).includes("earn-160-achievements"));
  assert.ok(meta(ids.slice(0, 160)).includes("earn-160-achievements"));
  assert.ok(!meta([...ids.slice(0, 159), "watch-snow-fall"]).includes("earn-160-achievements"));
});

test("whoever is there already is given them as the game opens, and nobody loses the old ones", () => {
  const init = app.slice(app.indexOf("\nasync function init("));
  for (const f of ["checkMetaAchievements();", "checkChallengeBoardCharms();", "checkTitleCharm();"]) assert.ok(init.includes(f), f);
  localStorage.setItem(ACH_KEY, JSON.stringify(held(["earn-every-hidden-achievement", "unlock-every-challenge"])));
  assert.deepEqual(Object.keys(storage.loadAchievements()).sort(), ["defeat-13-challenges", CAPSTONE]);
});

test("the id audit follows the new list, and finds nothing adrift", () => {
  const { failures } = lift("../../js/dev.js", "auditAchievementIdSources", {}).auditAchievementIdSources(read("js/config.js"), app);
  // "glide" is an animation, which the audit takes for a charm.
  assert.deepEqual(failures.filter((f) => !/: glide$/.test(f)), []);
});

/* ---------- What was taken out ---------- */
test("the cup and the leaves are out of the game, and an old notebook's are put away", () => {
  for (const id of ["tap-desk-mug-1000-times", "watch-autumn-leaves-fall"]) {
    assert.ok(RETIRED_ACH_IDS.includes(id) && !ACH_BY_ID[id] && !ACH_GROUP_OF[id]);
    assert.ok(!app.includes(id), id);
    assert.ok(!Object.values(ACH_THEME_ORDER).flat().includes(id));
  }
  localStorage.setItem(ACH_KEY, JSON.stringify(held(["tap-desk-mug-1000-times", "watch-autumn-leaves-fall", "perfect-13"])));
  assert.deepEqual(Object.keys(storage.loadAchievements()), ["perfect-13"]);
  assert.ok(Object.values(ACH_ID_MIGRATIONS).includes("watch-autumn-leaves-fall"), "the table of old ids is never cut");
  assert.ok(!ACH_ICONS.cuprings && !ACH_ICONS.leaf);
  for (const f of ["js/app.js", "js/dev.js", "js/storage.js"]) assert.doesNotMatch(read(f), /mugSips|setMug|MUG_ACHIEVEMENT/i, f);
});

test("a tap on the mug still ripples and stirs it, and writes nothing down", () => {
  const hit = { addEventListener: (_t, fn) => { hit.tap = fn; } }, did = [];
  const svg = { querySelector: (q) => (q === ".mg-hit" ? hit : null) };
  lift(APP, "wireDeskMug", { document: { querySelector: () => svg }, seedMugRaft: () => did.push("raft"), paintMugGlaze: () => did.push("glaze"),
    mugTapPoint: () => ({ x: 1, y: 2 }), rippleMug: () => did.push("ripple"), stirMugRaft: () => did.push("stir"), unlock: () => assert.fail("nothing to win") }).wireDeskMug();
  hit.tap({});
  assert.deepEqual(did, ["raft", "glaze", "ripple", "stir"]);
  assert.equal(localStorage.length, 0);
});

test("the leaves still start on their days, with nothing to win by them", () => {
  const start = liftSource(APP, "startLeaves");
  assert.match(start, /requestAnimationFrame\(leafFrame\)/);
  assert.doesNotMatch(start, /unlock/);
});

test("taps counted by an older notebook go with the next void and trouble nothing until then", () => {
  localStorage.setItem(METRICS_KEY, JSON.stringify({ roundsTotal: 5, mugSips: 700, marksTapped: { stats: true } }));
  assert.equal(storage.loadMetrics().roundsTotal, 5);
  storage.resetStatsAll();
  const m = storage.loadMetrics();
  assert.deepEqual([m.roundsTotal, m.mugSips, m.marksTapped], [0, undefined, { stats: true }]);
});

/* ---------- Challenges beaten ---------- */
const beat = (n, extra = {}) => ({ ...Object.fromEntries(CHALLENGES.slice(0, n).map((c) => [c.id, { defeated: true }])), ...extra });
function board(state) {
  const env = { CHALLENGES, DARK_SIDE_IDS, DARK_SIDE_MILESTONE: 5, challengeRecord: storage.challengeRecord, loadChallengeState: () => state, got: [] };
  env.unlock = (id) => env.got.push(id);
  lift(APP, ["checkChallengeBoardCharms", "checkDefeatLadder"], env).checkChallengeBoardCharms();
  return env.got.filter((id) => id.startsWith("defeat"));
}
test("I Like Shiny Things is 13 challenges beaten: not 12, not 13 opened, and not a dark side", () => {
  assert.deepEqual(board({}), []);
  assert.deepEqual(board(beat(12)), ["defeat-first-challenge"]);
  assert.deepEqual(board(beat(13)), ["defeat-first-challenge", "defeat-13-challenges"]);
  assert.deepEqual(board(beat(CHALLENGES.length)), ["defeat-first-challenge", "defeat-13-challenges", "defeat-every-challenge"]);
  assert.deepEqual(board(Object.fromEntries(CHALLENGES.map((c) => [c.id, { unlocked: true, attempts: 3 }]))), []);
  assert.deepEqual(board(beat(12, { [CHALLENGES[20].id]: { darkDefeated: true } })), ["defeat-first-challenge"]);
  assert.deepEqual(board(beat(12, { "a-challenge-since-shelved": { defeated: true } })), ["defeat-first-challenge"]);
});

test("it lands the moment the 13th is beaten, and beating the 12th again is not that", () => {
  const win = (state, id, dark) => {
    const env = { CHALLENGES, DARK_SIDE_IDS, DARK_SIDE_MILESTONE: 5, saved: state, got: [], lentChallenge: null, loadChallengeTokens: () => ({ balance: 0 }), saveChallengeTokens() {},
      loadChallengeState: () => structuredClone(env.saved), saveChallengeState: (s) => { env.saved = s; } };
    env.challengeRecord = (k, b = env.saved) => storage.challengeRecord(k, b);
    env.unlock = (x) => env.got.push(x);
    lift(APP, ["markChallengeDefeated", "checkDefeatLadder"], env).markChallengeDefeated(id, 9, dark, false, false);
    return env.got;
  };
  assert.ok(win(beat(12), CHALLENGES[12].id).includes("defeat-13-challenges"));
  assert.ok(!win(beat(11), CHALLENGES[11].id).includes("defeat-13-challenges"));
  assert.deepEqual(win(beat(12), CHALLENGES[11].id), []);
  assert.ok(!win(beat(12), CHALLENGES[12].id, true).includes("defeat-13-challenges"));
  // Voiding Achievements draws the Challenges page again, which must not hand its charms straight back.
  assert.doesNotMatch(liftSource(APP, "renderChallengesPage"), /checkChallengeBoardCharms/);
  assert.equal(themeOf("defeat-13-challenges"), "challenges", "or a live challenge would hold it back");
});

/* ---------- The signature ---------- */
test("Call It What You Want waits for a name", () => {
  const worn = (name, title) => {
    const got = [];
    lift(APP, "checkTitleCharm", { getPlayerName: () => name, wornTitleValue: () => title, loadMastery: () => ({}), unlock: (id) => got.push(id) }).checkTitleCharm();
    return got;
  };
  assert.deepEqual(worn("", "poet"), []);
  assert.deepEqual(worn("Corey", ""), []);
  assert.deepEqual(worn("Corey", "poet"), ["wear-prestige-title"]);
});

test("every place that takes a name asks for it there and then", () => {
  const signed = [...app.matchAll(/settings\.playerName = (?:setPlayerName\(v\)|nameField\.value)[^]{0,220}/g)].map((m) => m[0]);
  assert.equal(signed.length, 3, "Records, the results page, and Settings");
  for (const s of signed) assert.match(s, /checkPianoEgg\([^)]*(?:\)[^)]*)?\);\s+checkTitleCharm\(\);/);
});

/* ---------- The keyboard's way to the drawings ---------- */
const element = () => {
  const el = { attrs: {}, on: {}, isConnected: true, clicks: 0, setAttribute: (k, v) => { el.attrs[k] = v; }, addEventListener: (t, fn) => { el.on[t] = fn; }, click: () => { el.clicks++; } };
  return el;
};
const key = (k, more = {}) => ({ key: k, prevented: false, preventDefault() { this.prevented = true; }, ...more });
test("a drawing is one stop, Enter or the space bar pokes it, and a mouse is given nothing new", () => {
  const el = element();
  lift(APP, "pokeByKey", {}).pokeByKey(el);
  assert.equal(el.tabIndex, 0);
  assert.equal(el.attrs.role, "button");
  for (const k of ["Enter", " "]) { const e = key(k); el.on.keydown(e); assert.ok(e.prevented, "the page must not scroll or play a game as well"); }
  assert.equal(el.clicks, 2);
  el.on.keydown(key("Enter", { repeat: true }));
  const tab = key("Tab");
  el.on.keydown(tab);
  assert.equal(el.clicks, 2, "a held key is one poke, and Tab goes on");
  assert.equal(tab.prevented, false);
  const press = key("");
  el.on.mousedown(press);
  assert.ok(press.prevented, "a click on it takes no focus");
});

test("every page's drawing is a stop with a name, and counts the same as a tap", () => {
  const kinds = [...html.matchAll(/class="page-mark mark-([a-z]+)"/g)].map((m) => m[1]);
  const marks = kinds.map((k) => Object.assign(element(), { classList: { contains: (c) => c === "mark-" + k, add() {}, remove() {} }, removeAttribute: (a) => { delete marks.find((x) => x.k === k).attrs[a]; }, k, closest: () => null }));
  marks.forEach((m) => { m.attrs["aria-hidden"] = "true"; m.click = () => m.on.click(); });
  const tapped = {}, got = [];
  const PAGE_MARK_KINDS = ["stats", "records", "charms", "mastery", "challenges", "bonus", "album", "ruthless", "guests", "songbook", "howto", "glossary", "keepsakes", "settings"];
  lift(APP, ["wirePageMarks", "markPoked", "pokeByKey"], { document: { querySelectorAll: () => marks }, PAGE_MARK_KINDS, tapPageMark: (k) => { tapped[k] = true; return tapped; },
    pageMarksTapped: () => tapped, unlock: (id) => got.push(id), markPokeTimers: new Map(), setTimeout: () => 0, clearTimeout() {} }).wirePageMarks();
  assert.ok(marks.every((m) => m.tabIndex === 0 && m.attrs.role === "button" && m.attrs["aria-label"]));
  const first = marks.filter((m, i) => kinds.indexOf(m.k) === i && PAGE_MARK_KINDS.includes(m.k));
  first.slice(0, -1).forEach((m) => m.on.keydown(key("Enter")));
  assert.deepEqual(got, []);
  first.at(-1).on.keydown(key("Enter"));
  assert.deepEqual(got, ["tap-every-page-mark"]);
});

test("a row of seals is one named stop, and so is the first written-out secret of each theme", () => {
  const drawer = lift(APP, "achDrawerHTML", { ACH_GROUPS, ACH_GROUP_COLORS, achFamilies: () => ACH_FAMILIES, achSealedInTheme: (id) => (id === "clock" ? 3 : 0),
    drawerSeal: () => "<seal>", achThemeMarkHTML: () => "", escapeHtml: String, Array }).achDrawerHTML();
  assert.match(drawer, /class="ach-seals-wax" aria-label="a wax seal from Against the clock"><seal><seal><seal><\/span>/);
  const hints = lift(APP, ["achHintsHTML", "achTile"], { ACH_GROUPS, ACH_GROUP_COLORS, achFamilies: () => ACH_FAMILIES, achGroupOf: themeOf, secretCharmsLeft: () => ACHIEVEMENTS.filter((a) => a.secret),
    achMasked: () => true, earnedAchievements: {}, NEEDS_CUSTOM: new Set(), charmDesc: String, escapeHtml: String, achThemeMarkHTML: () => "" }).achHintsHTML();
  const themes = new Set(SECRETS.map(themeOf));
  assert.equal([...hints.matchAll(/<\/p><div class="ach locked secret hinted">/g)].length, themes.size, ".ach-hints + .hinted is one tile to a theme");
  const page = liftSource(APP, "renderAchievementsPage");
  assert.match(page, /\.ach-hints \+ \.hinted/);
  assert.match(page, /e\.target === row && !e\.detail/, "a click between two seals is still no poke");
});

test("the stops wear the game's own stitches", () => {
  assert.match(css, /:is\(\.page-mark, \.ach-seals-wax, \.ach\.hinted\):focus-visible \{ outline: 1\.5px dashed var\(--ink-soft\)/);
});

/* ---------- Custom is shut ---------- */
test("the two that need Custom say it is closed, only while it is and only until they are won", () => {
  const tile = (id, open, earned = {}) => lift(APP, ["achTile", "charmDesc", "NEEDS_CUSTOM"], { earnedAchievements: earned, typeOpen: () => open, achMasked: () => false, escapeHtml: String,
    achFinish: () => "", achColor: () => "", charmMarkup: () => "", Set }).achTile(ACH_BY_ID[id]);
  for (const id of ["earn-charm-in-every-theme", "finish-run-in-every-game-type"]) {
    assert.match(tile(id, false), /\.\sCustom\sis\sclosed\sfor\snow</, id);
    assert.doesNotMatch(tile(id, true), /closed/, id);
    assert.doesNotMatch(tile(id, false, held([id])), /closed/, id);
  }
  for (const id of ["perfect-13", "play-every-required-mode"]) assert.doesNotMatch(tile(id, false), /closed/);   // neither asks for a Custom game
});

/* ---------- Goals ---------- */
const pinnable = () => lift(APP, "goalPool", { ACHIEVEMENTS, earnedAchievements: {}, missedWords: () => ["rain"], achGroupOf: themeOf, typeOpen: () => true }).goalPool().map((a) => a.id);
test("nothing newly in plain view can be pinned, nor a charm that wants pages missed", () => {
  const pins = pinnable();
  for (const id of [...WAS_SECRET, CAPSTONE, "earn-every-other-achievement", "recover-after-miss-3-times-one-game", "make-10-fuzzy-matches-one-lyricist-game", "earn-160-achievements"])
    assert.ok(!pins.includes(id), id);
  assert.ok(pins.includes("streak-5"));
});

test("the capstones are in plain view, after the count ladder", () => {
  const at = (id) => ACH_THEME_ORDER.core.indexOf(id);
  const ladder = ["earn-13-achievements", "earn-40-achievements", "earn-80-achievements", "earn-160-achievements", CAPSTONE, "earn-every-other-achievement"].map(at);
  assert.ok(ladder.every((n) => n >= 0));
  assert.deepEqual(ladder, [...ladder].sort((a, b) => a - b));
});

const pinned = (have, pool, random = () => 0) => lift(APP, ["pickGoal", "FIRST_GOAL", "GOALS_FOR_LATER"], { goalPool: () => pool.map((id) => ACH_BY_ID[id]), buildRandomPool: () => [], goalOpen: () => true,
  earnedAchievements: held(ACHIEVEMENTS.slice(-have).map((a) => a.id)), Object, Set, Math: { floor: Math.floor, random } }).pickGoal("some-other-goal");
const LATER = ["perfect-13", "perfect-13-no-hints-used", "perfect-album-focus", "admit-guest", "reach-round-22-infinite"];
test("a new goal fits how far along the notebook is", () => {
  const pool = pinnable(), seen = (have) => {
    const random = mulberry32(have);
    return new Set(Array.from({ length: 1500 }, () => pinned(have, pool, random)));
  };
  const tiers = (have) => Math.max(...[...seen(have)].map((id) => ACH_BY_ID[id].tier || 1));
  assert.deepEqual([3, 12, 13, 39, 40].map(tiers), [1, 1, 2, 2, 3]);
  for (const id of LATER) {
    assert.ok(!seen(12).has(id), `${id} is no goal for somebody on their second game`);
    assert.equal(ACH_BY_ID[id].tier || 1, 1);
  }
  assert.equal(pinned(3, LATER.slice(0, 1)), "perfect-13", "with nothing easier left it goes up one");
  assert.equal(pinned(3, ["perfect-13-ultra"]), "perfect-13-ultra");
});

const POOL = [...MODE_ORDER.map((mode) => ({ cat: "difficulty", mode })), ...["infinite", "daily", "album", "challenge", "guest"].map((cat) => ({ cat }))];
const door = (id, { mode = "medium", pool = POOL, ever = {}, today = {}, missed = {} } = {}) => lift(APP, ["goalDoor", "goalEarn", "GOAL_KINDS", "goalDestLabel", "goalEntries", "goalDoors", "missedWords"], {
  MODES, MODE_ORDER, BONUS_GAMES, RANDOM_CATEGORIES, CUSTOM_GOAL_LEVERS: {}, Math, Object, loadMode: () => MODES[mode], buildRandomPool: () => pool, todayKey: () => "2026-12-31",
  loadTypesPlayed: () => ever, loadDayTypes: () => today, loadSongTally: () => ({ misses: missed }), poolOf: (m) => m.pool,
  wordBuckets: { easy: ["love"], medium: ["love", "rain"], hard: ["rain", "ivy"], ultra: ["ivy"] }, playableWords: ["love", "rain", "ivy"],
}).goalDoor(ACH_BY_ID[id]);
test("the three goals that were almost out of reach have a door they can be won through", () => {
  for (const id of ["perfect-13-all-one-album", "answer-song-saying-word-20-times"]) assert.equal(door(id, { mode: "hard" }).label, "play Easy", id);
  const back = door("answer-word-missed-in-earlier-game", { mode: "hard", missed: { love: 2 } });
  assert.equal(back.label, "play a word you missed");
  assert.equal(MODES[back.entry.mode].pool === "hard", false, "Hard never deals that word");
  const pool = (misses) => lift(APP, "goalPool", { ACHIEVEMENTS, earnedAchievements: {}, missedWords: () => misses, achGroupOf: themeOf, typeOpen: () => true }).goalPool().map((a) => a.id);
  assert.ok(!pool([]).includes("answer-word-missed-in-earlier-game"), "never pinned on a notebook that has missed nothing");
});

test("its button puts a word that was missed on page 1", async () => {
  const dealt = [];
  const env = { Math, currentGoal: () => ACH_BY_ID["answer-word-missed-in-earlier-game"], goalEarn: (a) => a.earn, goalDoor: () => ({ entry: { cat: "difficulty", mode: "medium" } }),
    missedWords: () => ["rain"], resolveRandomDifficulty() {}, dispatchRandom: (e) => { dealt.push(e); }, randomDiff: (list) => list[0] };
  await lift(APP, "playGoal", env).playGoal();
  assert.equal(dealt[0].word, "rain");
});

test("a goal made of kinds of game opens the kind still missing", () => {
  assert.equal(door("play-all-three-game-types", { ever: { classic: 1 } }).label, "play " + RANDOM_CATEGORIES.find((c) => c.id === "infinite").label);
  assert.equal(door("play-all-three-game-types", { ever: { classic: 1, infinite: 1 } }).entries[0].cat, "daily");
  assert.equal(door("finish-3-game-types-one-day", { ever: { classic: 1, infinite: 1 }, today: { infinite: 1 }, mode: "easy" }).label, "play Easy", "today is what counts for this one");
  assert.deepEqual(door("play-first-dice-pick"), { label: "roll the dice", dice: true });
  assert.equal(door("save-first-bracelet-keepsake", { mode: "ultra" }).label, "play Ultra");
});

/* ---------- Toasts, tiles, and the list of what was won ---------- */
test("a toast leaves off the note about which games count, and keeps one that is part of the feat", () => {
  const { charmReason } = lift(APP, "charmReason", {});
  for (const a of ACHIEVEMENTS) {
    const note = a.desc.match(/ \([^()]*\)$/)?.[0];
    if (!note) assert.equal(charmReason(a), a.desc);
    else assert.equal(charmReason(a), /\d/.test(note) ? a.desc : a.desc.slice(0, -note.length), a.id);
  }
});

test("a note at the end of a charm's words is one piece, so it goes down whole", () => {
  const { charmDesc } = lift(APP, "charmDesc", { escapeHtml: String });
  assert.equal(charmDesc("Score 12/13 (Classic or Daily)"), 'Score 12/13 <span class="ach-note">(Classic or Daily)</span>');
  assert.equal(charmDesc("Get 5 right in a row"), "Get 5 right in a row");
  assert.match(css, /\.ach-note \{ display: inline-block; \}/);
});

test("a metal charm lands ahead of the keepsakes, and the first game's own charm leads the list", () => {
  const toast = (name, ...cls) => ({ name, dataset: { charm: name }, matches: (q) => q.split(", ").some((s) => cls.includes(s)) });
  const won = [toast("first-game-finished", ".toast-charm"), toast("photo", ".toast-keepsake"), toast("sticker", ".toast-sticker"), toast("card", ".toast-charm", ".ach--punched"), toast("metal", ".toast-charm", ".ach--struck"), toast("metal2", ".toast-charm", ".ach--struck")];
  assert.deepEqual(lift(APP, "bestFirst", { Set }).bestFirst(won).map((t) => t.name), ["first-game-finished", "metal", "metal2", "photo", "sticker", "card"]);
  const ids = ["streak-5", "perfect-13-ultra", "first-game-finished", "streak-10"];
  assert.deepEqual(lift(APP, "charmsThisRun", { newlyUnlocked: ids, ACH_BY_ID, earnedAchievements: held(ids), Set }).charmsThisRun(), ["first-game-finished", "perfect-13-ultra", "streak-10", "streak-5"]);
});

test("In Screaming Color says when an answer matched, and stops once it is won", () => {
  const note = (eraMatchRun, more = {}) => lift(APP, "pageColorNote", { eraMatchRun, challengeRunActive: false, earnedAchievements: {}, ...more }).pageColorNote();
  assert.equal(note(0), "");
  assert.match(note(1), />matches the page's color</);
  assert.match(note(2), />matches the page's color, two in a row</);
  assert.equal(note(2, { challengeRunActive: true }), "");
  assert.equal(note(1, { earnedAchievements: held(["answer-page-era-colour-3-in-a-row"]) }), "");
  assert.match(app, /const SAID_ALOUD = \["[^"]*\.part-note/);
});

/* ---------- The themes ---------- */
test("The words has the charms about a word, and the strays are home", () => {
  assert.equal(ACH_GROUPS.find((g) => g.id === "nemesis").label, "The words");
  for (const id of ["answer-word-with-every-song-that-sings-it", "answer-20-words-with-every-song-that-sings-them", "answer-page-with-every-song-that-sings-it",
    "answer-word-with-other-song-after-same-song-5-times-running", "answer-song-titled-the-prompt-word", "answer-5-songs-titled-the-prompt-word", "answer-nemesis-word"]) assert.equal(themeOf(id), "nemesis", id);
  assert.equal(themeOf("miss-1000-rounds-lifetime"), "misfires");
  assert.equal(themeOf("answer-begin-again-for-wednesday-on-a-wednesday"), "margins");
  assert.equal(themeOf("answer-only-me-for-friday-on-a-friday-night"), "margins");
  assert.equal(themeOf("play-all-seven-weekdays"), "longhaul");
  // Every theme has a family, a color, and a mark, and every charm a theme that is drawn.
  const themes = ACH_GROUPS.map((g) => g.id);
  assert.deepEqual(ACH_FAMILIES.flatMap((f) => f.themes).sort(), [...themes].sort());
  for (const id of themes) { assert.ok(ACH_GROUP_COLORS[id], id); assert.ok(html.includes(`id="theme-${id}"`), id); }
  for (const a of ACHIEVEMENTS) assert.ok(themes.includes(themeOf(a.id)), a.id);
  for (const g of ACH_GROUPS) assert.doesNotMatch(g.label + g.short, /Nemesis|Core|Perfect/);
});
