// The Daily from its ticket to its results, the way out of any run, and what a friend's link may carry.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { strandMarks } from "../js/sentlinks.js";
import { lyingTag } from "../js/tradetag.js";
import { LAUNCH_DATE, SERIAL_DIGITS, STUDIO_ALBUMS, TOTAL_ROUNDS, DAILY_FRIEND_KEY } from "../js/config.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

/* ---------- Browser back and a run ---------- */

// A tab with a site behind it. Steps are answered later, with a popstate, as a browser answers them.
function tab({ url = "/", state = null, decided = null, quitTo = "start" } = {}) {
  const entries = [{ url: "elsewhere" }, { url, state }], later = [], asked = [], presses = new Map();
  let at = 1;
  const go = (by) => later.push(() => { if (!entries[at + by]) return; at += by; if (!env.sheetStepped()) env.pop(); });
  const history = { get state() { return entries[at].state; },
    pushState: (s, _, u = entries[at].url) => { entries.splice(at + 1); entries.push({ url: u, state: s }); at++; },
    replaceState: (s, _, u = entries[at].url) => { entries[at] = { url: u, state: s }; }, back: () => go(-1), forward: () => go(1) };
  const SCREENS = ["start", "game", "results", "bonusplay", "bonus", "challenges", "album-detail", "deal"];
  const env = { history, screen: "start", backTarget: "start", later, asked, armed: false,
    location: { get pathname() { return entries[at].url; }, search: "", hash: "" },
    PANEL_ROUTES: { bonus: "bonus", challenges: "challenges", "album-focus": "albumfocus" }, BOARD_PAGES: {}, SONGLESS_ROUTES: [], settings: { firstRunDone: true },
    screens: Object.fromEntries(SCREENS.map((name) => [name, { classList: { contains: () => env.screen === name },
      querySelector: () => ({ click: () => env.show(env.backTarget) }) }])),
    activeScreenName: () => env.screen, liveRunScreen: () => (["game", "bonusplay"].includes(env.screen) ? env.screens[env.screen] : null),
    overEnding: false, archivedDailyDate: null, sheetStep: null, steppingOff: null, routing: false, routeOwned: false, goingHome: false, leavingForRun: false, steppingBack: false, bonusEnded: false, pageUp: null, requestAnimationFrame: (f) => f(), stepOnPress: null, navigator: { userActivation: { hasBeenActive: true } },
    setTimeout: () => 0, $: (id) => (id === "runPauseOverlay" ? null : { scrollIntoView() {}, classList: { contains: () => env.armed } }), presses,
    document: { addEventListener: (on, fn) => presses.set(on, fn), removeEventListener: (on) => presses.delete(on), body: { classList: { contains: () => false } } },
    notebookStillShut: () => false, frontPageAtTop() {}, backToScreen: (name) => env.show(name), routeOpeners: {}, leaveBonusGame() {},
    closeFullSong() {}, closeCustomModal() {}, closeKeepsakes() {}, closeSettings() {}, closeFirstRun() {},
    window: { addEventListener: (_, fn) => { env.pop = fn; } } };
  const press = () => {   // armQuit and armBonusQuit, as far as history can tell
    if (decided) { env.show(decided); return; }
    if (!env.armed) { env.armed = true; asked.push(env.screen); return; }
    env.show(quitTo);
  };
  env.armQuit = env.armBonusQuit = press;
  const OVER = ["results", "bonusplay"], OWN = ["start", "game", ...OVER];
  env.show = (name) => {   // showScreen's own lines about history
    const was = env.screen;
    env.screen = name; env.armed = false;
    if (["game", "bonusplay"].includes(name)) env.clearRoute();
    if (["game", "bonusplay", "results"].includes(name)) env.takeRunStep();
    if (name === "start") env.giveRunStep();
    env.overEnding = !OWN.includes(name) && (OVER.includes(was) || env.overEnding);
  };
  lift(APP, ["stepBackToEnding", "scrollBackToAuto", "takeRunStep", "giveRunStep", "backInRun", "stepHistory", "steppedOff", "leaveSheetStep", "sheetStepped", "clearRoute", "pushRoute", "currentRouteSlug", "stepToDeal"], env);
  const from = app.indexOf('window.addEventListener("popstate"');
  new Function("env", `with (env) { ${app.slice(from, app.indexOf("\n});\n", from) + 4)} }`)(env);
  const settle = () => { let n = 0; while (later.length && n++ < 20) later.shift()(); assert.ok(n < 20, "it never stops stepping"); return [env.screen, at]; };
  return { env, entries, settle, back: () => { go(-1); return settle(); }, forward: () => { go(1); return settle(); },
    to: (name) => { env.show(name); return settle(); } };
}

test("back in a run asks, and only the second back leaves, for the front page and not the site", () => {
  const t = tab();
  assert.deepEqual(t.to("game"), ["game", 2]);
  assert.deepEqual(t.back(), ["game", 2], "still on its own step, so the next back has something to spend");
  assert.deepEqual(t.env.asked, ["game"]);
  t.env.armed = false;   // three seconds go by
  assert.deepEqual(t.back(), ["game", 2]);
  assert.deepEqual(t.back(), ["start", 1]);
  assert.deepEqual(t.forward(), ["start", 1], "forward onto a run that is over is walked back off");
});

test("a run opened by its address takes its step with the first press, or the browser walks past it", () => {
  const t = tab();
  t.env.navigator.userActivation.hasBeenActive = false;
  assert.deepEqual(t.to("game"), ["game", 1], "a step taken with no press on the page is one back does not stop at");
  assert.equal(t.env.presses.size, 2);
  t.env.presses.get("keydown")();   // Escape is a key, and not a press the browser counts
  assert.deepEqual([t.settle(), t.env.presses.size], [["game", 1], 2]);
  t.env.navigator.userActivation.hasBeenActive = true;
  t.env.presses.get("click")();
  assert.deepEqual([t.settle(), t.env.presses.size], [["game", 2], 0]);
  assert.deepEqual(t.back(), ["game", 2]);
  assert.deepEqual(t.env.asked, ["game"]);
});

test("no way home leaves a dead step behind, and runs do not pile them up", () => {
  const t = tab();
  for (let i = 0; i < 3; i++) {
    t.to("game"); t.to("results");
    assert.deepEqual(t.to("start"), ["start", 1]);
  }
  assert.ok(t.entries.length <= 3);
  // Started again before the browser has answered: the new run still gets a step of its own.
  t.to("game"); t.env.show("start"); t.env.show("game");
  assert.deepEqual(t.settle(), ["game", 2]);
  assert.deepEqual(t.entries[2].state, { spent: true });
});

test("back on a results page is the front page, a reopened Daily's too", () => {
  const t = tab();
  assert.deepEqual(t.to("results"), ["results", 2]);
  assert.deepEqual(t.back(), ["start", 1]);
});

test("back off a page opened from the results is the results, and only the next is the front page", () => {
  const t = tab();
  t.to("game"); t.to("results");
  t.env.backTarget = "results";
  t.to("bonus");
  assert.deepEqual(t.back(), ["results", 2], "and the step is taken again, for the next back to spend");
  t.to("bonus"); t.to("challenges");   // two pages deep: each back is one page
  t.env.backTarget = "bonus";
  assert.deepEqual(t.back(), ["bonus", 2]);
  t.env.backTarget = "results";
  assert.deepEqual(t.back(), ["results", 2]);
  assert.deepEqual(t.back(), ["start", 1]);
  assert.deepEqual(t.forward(), ["start", 1], "forward onto it is walked back off, as after any run");
});

test("a run from a panel or off the dice's card spends the step it was found on", () => {
  const shelf = tab({ quitTo: "bonus" });
  shelf.env.pushRoute("bonus"); shelf.env.screen = "bonus";
  assert.deepEqual(shelf.to("bonusplay"), ["bonusplay", 2]);
  assert.equal(shelf.entries[2].url, "/", "a run has no address");
  shelf.back();
  assert.deepEqual(shelf.back(), ["bonus", 2], "quit to its shelf, which keeps the step");
  assert.deepEqual(shelf.back(), ["start", 1]);
  const deal = tab();
  deal.env.stepToDeal(); deal.env.screen = "deal";
  assert.deepEqual(deal.to("game"), ["game", 2]);
  assert.deepEqual(deal.entries.length, 3);
});

test("a run already decided goes to its results on back, and stays inside the site", () => {
  const t = tab({ decided: "results" });
  t.to("game");
  assert.deepEqual(t.back(), ["results", 2]);
  assert.deepEqual(t.back(), ["start", 1]);
});

test("the forward button cannot put an address over a live run", () => {
  const t = tab();
  t.env.pushRoute("album-focus"); t.env.screen = "albumfocus";
  t.env.pushRoute("album-focus", { over: "album-focus", page: "Red" }); t.env.screen = "album-detail";
  assert.deepEqual(t.to("game"), ["game", 2]);
  assert.deepEqual(t.forward(), ["game", 2]);
  assert.deepEqual(t.env.asked, []);
});

test("a run opened straight on a panel's address, with nothing beneath it, takes a step and does not lose the site", () => {
  const t = tab({ url: "/challenges" });
  assert.deepEqual(t.to("game"), ["game", 2]);
  assert.deepEqual(t.to("start"), ["start", 1]);
  assert.equal(t.entries[1].url, "/");
});

/* ---------- What leaving costs ---------- */

test("the quit question says what goes: a score, nothing yet, or in the Daily nothing at all", () => {
  const ask = (over) => lift(APP, "quitAsk", { gameType: "classic", roundResults: [], runCarry: null, dailyRunDate: null, infiniteCanStop: () => false, todayKey: () => "2026-12-28", ...over }).quitAsk().ask;
  assert.equal(ask({}), "give up?");
  assert.equal(ask({ roundResults: [true] }), "lose this score?");
  assert.equal(ask({ gameType: "infinite", roundResults: Array(13).fill(true), runCarry: { from: 13 } }), "give up?", "an encore's carried pages are safe already");
  assert.equal(ask({ gameType: "daily", dailyRunDate: "2026-12-28", roundResults: [true] }), "finish it later?");
  assert.equal(ask({ gameType: "daily", dailyRunDate: "2026-12-27", roundResults: [true] }), "give up?", "carried past midnight, it cannot be picked up again");
  assert.equal(ask({ gameType: "challenge", roundResults: [true] }), "give up?");
});

test("a run the page went away under is said once, and only when it was one to miss", () => {
  const said = (mark, bankedRun) => {
    const store = mark ? { "swiftSongAssociation.leftRun": mark } : {};
    const env = { LEFT_RUN_KEY: "swiftSongAssociation.leftRun", TOTAL_ROUNDS, bankedRun, sessionStorage: { getItem: (k) => store[k] ?? null, removeItem: (k) => { delete store[k]; } } };
    lift(APP, "readLeftRun", env).readLeftRun();
    assert.deepEqual(store, {});
    return env.leftRunSaid;
  };
  assert.equal(said("3", null), "It closed on page 3");
  assert.equal(said(null, { type: "infinite", page: 20 }), "It closed after page 20");
  assert.equal(said(null, { type: "classic", page: TOTAL_ROUNDS }), "", "lost on its last verdict, it was over");
  assert.equal(said(null, { type: "album", page: 4 }), "");
  assert.equal(said(null, { type: "classic" }), "", "a checkpoint from before pages were kept");
  assert.equal(said("<b>", null), "");
});

/* ---------- The ticket ---------- */

test("only a notebook with no Daily behind it, and none waiting, is shown the card first", () => {
  const press = (over) => { const went = []; lift(APP, "pressDailyTicket", { todayKey: () => "2026-12-28", TAB_ID: "t", dailyPlayedDates: () => ({}), dailyPageNext: () => 0, dailyRunHeldByOther: () => false,
    startDaily: () => went.push("page"), openDeal: (e) => went.push(e.first ? "card" : "dice"), randomToken: () => "daily", ...over }).pressDailyTicket(); return went.join(); };
  assert.equal(press({}), "card");
  assert.equal(press({ dailyPlayedDates: () => ({ "2026-12-27": 9 }) }), "page");
  assert.equal(press({ dailyPageNext: () => 4 }), "page");
  assert.equal(press({ dailyRunHeldByOther: () => true }), "page", "which says it is open in another tab");
});

test("the launch day is in every copied result, so it never moves", () => {
  assert.equal(LAUNCH_DATE, "2026-12-13");
  const share = (over) => lift(APP, ["buildShareString", "daysRunning", "dailySerial"], { LAUNCH_DATE, SERIAL_DIGITS, archivedDailyDate: null, shareDateLabel: () => "Dec 28", shareGrid: () => "♡", shareScoreLine: () => "11/13 · 1:37",
    loadDailyStreak: () => ({ current: 6, lastPlayed: "2026-12-28" }), ...over }).buildShareString("2026-12-28").split("\n");
  assert.deepEqual(share({}), ["Swift to the Song Association 🎵", "Daily No. 16 · Dec 28", "♡", "11/13 · 1:37 · 6 days running"]);
  assert.equal(share({ loadDailyStreak: () => ({ current: 2, lastPlayed: "2026-12-28" }) })[3], "11/13 · 1:37");
  assert.equal(share({ archivedDailyDate: "2026-12-28" })[3], "11/13 · 1:37");
});

/* ---------- The pass ---------- */

function pass(days, { anchor = "2026-12-28", launch = LAUNCH_DATE, stored } = {}) {
  const key = (n) => new Date(Date.parse(anchor) + n * 864e5).toISOString().slice(0, 10), shift = (k, n) => new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10);
  const host = { innerHTML: "" };
  lift(APP, ["renderDailyResultPanel", "dailySerial"], { LAUNCH_DATE: launch, SERIAL_DIGITS, $: () => host, todayKey: () => anchor, dailyRunDate: anchor, passWatch: null, TOTAL_ROUNDS, settings: {}, startPassCountdown() {}, dailyPunchSVG: () => "", dailyResultIsSealed: () => false,
    dailyPlayedDates: () => Object.fromEntries(days.map((n) => [key(n), 9])), loadDailyStreak: () => stored || { current: 0, best: 0, lastPlayed: null },
    yesterdayOf: (k) => shift(k, -1), dayShift: shift, passDate: (k) => `${+k.slice(8)} M${k.slice(5, 7)}` }).renderDailyResultPanel();
  return { flag: host.innerHTML.match(/rp-pass-flag">([^<]*)/)?.[1] || "", html: host.innerHTML };
}
const run = (n, end = 0) => Array.from({ length: n }, (_, i) => end - i);

test("LONGEST YET is for the day an older streak is passed, and four days have a mark of their own", () => {
  assert.equal(pass(run(1)).flag, "first punch");
  for (const n of [2, 3, 6, 8, 14]) assert.equal(pass(run(n)).flag, "", `day ${n} of a first streak`);
  assert.deepEqual([7, 13, 30, 100].map((n) => pass(run(n)).flag), ["one week", "lucky 13", "one month", "100 days"]);
  assert.equal(pass([...run(4), ...run(3, -6)]).flag, "longest yet");
  assert.equal(pass([...run(5), ...run(3, -6)]).flag, "", "said once");
  assert.equal(pass([...run(2), -5]).flag, "", "one finished day is no streak to beat");
});

test("a week over two months keeps its heading to one line, with the dash spaced", () => {
  const number = (html) => html.match(/class="stp-dp-kind ([^"]*)">([^<]*)/)?.slice(1);
  assert.deepEqual(number(pass(run(2)).html), ["rp-pass-no", "No. 0016"]);
  const over = pass(run(2), { anchor: "2027-01-02" }).html;
  assert.deepEqual(number(over), ["rp-pass-no is-tight", "No. 0021"], "which large text leaves off (styles.css)");
  // A Daily from before the first ticket has no number, and keeps the pass's own words where they fit.
  const early = { launch: "2027-06-01" };
  assert.match(pass(run(2), early).html, /7-day pass/);
  assert.doesNotMatch(pass(run(2), { ...early, anchor: "2027-01-02" }).html, /7-day pass|No\./);
  assert.match(over, /<span>28 <b>M12<\/b> – 3 <b>M01<\/b><\/span>/);
});

/* ---------- A friend's bracelet ---------- */

const friend = (over = {}) => lift(APP, ["dailySerial", "readFriend", "readCutFriend", "friendLink", "strandKey", "takeFriendFromAddress", "eachFriendOnce", "keptFriends", "keepFriend", "isOwnStrand", "friendsOn", "fileFriends", "friendToName", "friendTagWords"], Object.assign(over, {
  loadDailyResult: () => null, friendHere: null, friendPressed: "", friendCut: null, FRIENDS_A_DAY: 4, keyDiff: (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5), CUT_FRIEND_SHAPE: new RegExp(app.match(/const CUT_FRIEND_SHAPE = \/(.*)\/;/)[1]),
  FRIEND_SHAPE: new RegExp(app.match(/const FRIEND_SHAPE = \/(.*)\/;/)[1]), FIRST_FRIEND_SHAPE: new RegExp(app.match(/const FIRST_FRIEND_SHAPE = \/(.*)\/;/)[1]), SERIAL_DIGITS: 4, STUDIO_ALBUMS, TOTAL_ROUNDS, LAUNCH_DATE, DAILY_FRIEND_KEY, SITE_URL: "https://x", todayKey: () => "2026-12-28",
  keyPlus: (k, n) => new Date(Date.parse(k) + n * 864e5).toISOString().slice(0, 10),
  strandMarks, ...over }));
const GOOD = "16dhegxjbaicfxl104", FIRST = "2026-12-28.dheg0jbaicf0l.104";   // the same result, as it is copied now and as it first was

test("a copied result comes back as the strand it was", () => {
  const roundAlbums = [...STUDIO_ALBUMS, "Holiday"], roundResults = roundAlbums.map((_, i) => i !== 4);
  const link = friend({ roundResults, roundAlbums, dailyShareTime: 96.6 }).friendLink("2026-12-28");
  assert.equal(link, "https://x/daily?16abcdxfghijkls97");
  assert.equal(friend({ roundResults, roundAlbums, dailyShareTime: 96.6 }).friendLink("2026-12-27"), "https://x/?15abcdxfghijkls97", "a day gone by is not today's, which is what /daily's card says");
  const got = friend().readFriend(new URL(link).search.slice(1));
  assert.deepEqual([got.day, got.score, got.time, got.results, got.albums.slice(0, 4), got.albums[12]], ["2026-12-28", 12, 97, roundResults, STUDIO_ALBUMS.slice(0, 4), null]);
  assert.equal(friend({ roundResults, roundAlbums, dailyShareTime: 96.6 }).friendLink("2026-12-01"), "https://x", "a day from before the first has no number to be found by");
  assert.equal(STUDIO_ALBUMS.length, 12, "a thirteenth album wants a letter in FRIEND_SHAPE");
});

test("anything but that exact shape, for a day that has a ticket, is no friend at all", () => {
  const { readFriend } = friend();
  assert.ok(readFriend(GOOD));
  assert.deepEqual(readFriend(FIRST), readFriend(GOOD), "a link sent before they were shortened is the same strand");
  assert.ok(readFriend("17dhegxjbaicfxl"), "a friend further east is a day ahead");
  assert.equal(readFriend("1dhegxjbaicfxl").day, LAUNCH_DATE);
  for (const bad of ["16", GOOD + "\n", " " + GOOD, GOOD.toUpperCase(), "16dhegxjbaicfx", "16dhegxjbaicfxm", "16dheg0jbaicf0l", "16dhegxjbaicfxl99999", "0dhegxjbaicfxl", "016dhegxjbaicfxl", "18dhegxjbaicfxl", "99999dhegxjbaicfxl", "dhegxjbaicfxl"]) assert.equal(readFriend(bad), null, JSON.stringify(bad));
  assert.ok(readFriend("2026-12-29.dheg0jbaicf0l"), "a friend further east is a day ahead");
  for (const bad of [null, "", "2026-12-28", FIRST + ".1", FIRST + "\n", " " + FIRST, FIRST.toUpperCase(), "2026-12-28.dheg0jbaicf0", "2026-12-28.dheg0jbaicf0m", "2026-12-28.dheg0jbaicf0l.99999", "2026-12-28.dheg0jbaicf0l.-1",
    "2027-02-30.dheg0jbaicf0l", "2026-13-45.dheg0jbaicf0l", "2026-12-12.dheg0jbaicf0l", "2026-12-30.dheg0jbaicf0l", "9999-01-01.dheg0jbaicf0l", "<img src=x onerror=alert(1)>"]) assert.equal(readFriend(bad), null, JSON.stringify(bad));
});

test("the link is taken off the address, and kept only if its day is not over", () => {
  const open = (search, storage = {}) => {
    const store = {}, env = { location: { search, pathname: "/", hash: "" }, history: { state: null, replaceState: (s, _, url) => { env.bar = url; } },
      localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { if (storage.full) throw new Error("full"); store[k] = v; } } };
    friend(env).takeFriendFromAddress();
    return [env.bar, store[DAILY_FRIEND_KEY] || null, env.friendHere?.day || null];
  };
  assert.deepEqual(open(`?${GOOD}&intro=0`), ["/?intro=0", GOOD, null]);
  assert.deepEqual(open(`?${GOOD}=&fbclid=a`), ["/?fbclid=a", GOOD, null], "as some apps hand a bare key on");
  assert.deepEqual(open("?" + GOOD, { full: true }), ["/", null, "2026-12-28"], "this visit has it all the same");
  assert.deepEqual(open("?" + GOOD.replace("16", "15")), ["/", null, "2026-12-27"]);
  assert.deepEqual(open("?friend=" + FIRST + "&intro=0"), ["/?intro=0", GOOD, null]);
  assert.deepEqual(open("?friend=" + FIRST.replace("-28", "-27")), ["/", null, "2026-12-27"]);
  assert.deepEqual(open("?friend=%3Cb%3E"), ["/", null, null]);
  assert.deepEqual(open("?word=love"), [undefined, null, null]);
});

test("a player's own link does not come back as a friend", () => {
  const { readFriend } = friend(), f = readFriend(GOOD);
  const own = { roundResults: f.results, roundAlbums: f.albums, tm: 103.7 };
  assert.equal(friend({ loadDailyResult: () => own }).isOwnStrand(f), true);
  assert.equal(friend({ loadDailyResult: () => ({ ...own, tm: 88 }) }).isOwnStrand(f), false);
  assert.equal(friend({ loadDailyResult: () => null }).isOwnStrand(f), false);
});

// A notebook to keep friends in: its storage, and the days finished in it.
const notebook = (days = {}, today = "2026-12-28") => {
  const store = {}, env = { todayKey: () => today, loadDailyResult: (d) => days[d] || null, saveDailyResult: (d, v) => { days[d] = v; }, history: { state: null, replaceState() {} },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } };
  const f = friend(env);
  return { ...f, env, store, days, kept: () => store[DAILY_FRIEND_KEY], press: (key) => { env.location = { search: "?" + key, pathname: "/", hash: "" }; f.takeFriendFromAddress(); } };
};
const A = "16aaaaaaaaaaaaa10", B = "16bbbbbbbbbbbbx20", C = "16cccccccccccxx30", D = "16dddddddddxxxx40", E = "16eeeeeeeeexxxx50", EAST = "17fffffffffffff60";

test("four friends are kept for a day, in the order their links were opened", () => {
  const n = notebook();
  n.store[DAILY_FRIEND_KEY] = A;   // the one friend a notebook from before this kept
  for (const link of [B, A, EAST, C]) n.press(link);
  assert.deepEqual(n.friendsOn("2026-12-28").map((f) => f.score), [13, 12, 11], "and the same link again changes nothing");
  assert.equal(n.friendsOn("2026-12-29").length, 1, "tomorrow's stands apart");
  n.press(D); n.press(E);
  assert.equal(n.kept(), [B, C, D, E, EAST].join(" "), "a fifth takes the oldest one's place");
  n.env.todayKey = () => "2026-12-29";
  assert.deepEqual(n.keptFriends().map(n.strandKey), [EAST], "until their day is over");
});

test("a first link as it once was, and rubbish beside a good one, still read", () => {
  const n = notebook();
  n.store[DAILY_FRIEND_KEY] = FIRST;
  assert.deepEqual(n.keptFriends().map(n.strandKey), [GOOD]);
  n.store[DAILY_FRIEND_KEY] = `nope ${A}  <b>`;
  assert.deepEqual(n.keptFriends().map(n.strandKey), [A]);
});

const mine = (f) => ({ score: f.score, roundResults: f.results, roundAlbums: f.albums, tm: f.time });
test("a player's own link leaves whoever is kept where they were", () => {
  const n = notebook({ "2026-12-28": mine(friend().readFriend(B)) });
  n.press(A); n.press(B);
  assert.equal(n.kept(), A);
  assert.equal(n.env.friendHere, null);
});

test("a day finished beside friends keeps them", () => {
  const n = notebook({ "2026-12-28": mine(friend().readFriend(C)) });
  n.press(A); n.press(B); n.fileFriends("2026-12-28");
  assert.deepEqual(n.days["2026-12-28"].friends, [A, B]);
  delete n.store[DAILY_FRIEND_KEY];   // as the front page does once their day is over
  n.env.todayKey = () => "2027-03-01";
  assert.deepEqual(n.friendsOn("2026-12-28").map(n.strandKey), [A, B], "long after they are forgotten");
  n.fileFriends("2026-12-27");
  assert.equal(n.days["2026-12-27"], undefined, "a day not played files nobody");
  for (const bad of [7, "x", [null, {}, 4], [EAST]]) { n.days["2026-12-28"].friends = bad; assert.deepEqual(n.friendsOn("2026-12-28"), [], "a restored backup can hold anything"); }
});

test("a Daily finished after midnight still has the friends it was begun beside", () => {
  const n = notebook();
  n.press(A);
  n.env.todayKey = () => "2026-12-29";
  n.days["2026-12-28"] = mine(friend().readFriend(C));
  n.fileFriends("2026-12-28");
  assert.deepEqual(n.days["2026-12-28"].friends, [A]);
  assert.deepEqual(n.keptFriends(), [], "and the front page has moved on");
  assert.match(app, /if \(!keptFriends\(dailyRunDate \|\| todayKey\(\)\)\.length\) \{ try \{ localStorage\.removeItem/, "the ticket is drawn again at midnight, and does not forget them");
});

test("the tag says one thing for each friend, late, early, many, or cut", () => {
  const says = (n, o) => { const w = n.friendTagWords(n.friendToName() || n.env.friendCut, o); return [w.type, w.hand, w.said, w.opens]; };
  const after = (links, days, o, today) => { const n = notebook(days, today); links.forEach(n.press); return says(n, o); };
  assert.deepEqual(after([B]), ["A FRIEND GOT 12 OF 13", "your turn", "A friend got 12 of 13, your turn", ""]);
  assert.deepEqual(after([B], {}, { done: true }).slice(0, 2), ["A FRIEND GOT 12 OF 13", "see both"]);
  assert.deepEqual(after([A, B, C]).slice(0, 2), ["3 FRIENDS HAVE PLAYED", "your turn"]);
  assert.deepEqual(after([A, B, C], {}, { done: true }).slice(0, 2), ["3 FRIENDS HAVE PLAYED", "see them all"]);
  assert.deepEqual(after([A, EAST]).slice(0, 2), ["THAT ONE IS TUESDAY’S", "not yet"], "the link just pressed is the one asked about");
  assert.deepEqual(after([A, EAST], {}, { sheet: true }).slice(0, 2), ["THAT ONE IS TUESDAY’S", "here’s today’s"]);
  const SUN = "15abcxxxxxxxxxx90";
  assert.deepEqual(after([A, SUN]), ["A FRIEND GOT 3 ON SUN", "here’s today’s", "A friend got 3 on Sunday, here’s today’s", ""]);
  assert.deepEqual(after([A, SUN], { "2026-12-27": { score: 5, roundResults: [], roundAlbums: [] } }), ["A FRIEND GOT 3 ON SUN", "see both", "A friend got 3 on Sunday, see both", "2026-12-27"]);
  assert.deepEqual(after(["8jafghxxldsxcx126"]).slice(0, 2), ["A FRIEND GOT 9 ON DEC 20", "here’s today’s"]);
  assert.deepEqual(after(["16jafghxjl"]).slice(0, 2), ["FROM A FRIEND", "your turn"]);
  assert.deepEqual(after(["15jafghxjl"]).slice(0, 2), ["THAT ONE WAS SUNDAY’S", "here’s today’s"]);
  for (const [type, hand] of [after([A, B]), after([A], {}, { done: true }), after([SUN])]) assert.doesNotMatch(lyingTag(type, hand, "", hand, true), /NaN|undefined/);
});

test("a link that lost its end is known by its front, and its day where the number is whole", () => {
  const cut = (key) => { const n = notebook(); n.press(key); return n.env.friendCut?.day ?? null; };
  assert.deepEqual(["16jafghxjldsac", "15j", "16", "1", "99999j", "friend=%3Cb%3E"].map(cut), ["2026-12-28", "2026-12-27", "", "", "", ""]);
  for (const other of [GOOD, "word=love", "16jafghxjldsac=1", "dev", "16JAF", "016a", "18dhegxjbaicfxl"]) assert.equal(cut(other), null, other);
});

test("the copied hearts break seven over six, and a miss is no heart", () => {
  const src = app.slice(app.indexOf("const SHARE_HEARTS = "), app.indexOf("// Active solving time (sum"));
  const grid = new Function("roundResults", "roundAlbums", src + "return shareGrid();")(Array.from({ length: 13 }, (_, i) => i !== 2), Array(13).fill("Red"));
  assert.equal(grid, "❤️❤️🔸❤️❤️❤️❤️\n❤️❤️❤️❤️❤️❤️");
});
