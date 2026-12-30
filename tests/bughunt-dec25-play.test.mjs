import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Playing the main game on a phone.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, ""), app = read("js/app.js");
const fn = (name) => { const at = app.indexOf(`function ${name}(`); assert.ok(at > 0, name); return app.slice(at, app.indexOf("\n}", at) + 2); };
// A phone on its side: 844 by 390, touched.
const side = (query) => query.split(",").some((q) => {
  const wide = q.match(/max-width: (\d+)px/), tall = q.match(/max-height: (\d+)px/);
  return (!wide || 844 <= +wide[1]) && (!tall || 390 <= +tall[1]);
});

test("a phone on its side is still a phone, for the keyboard and for the way off a verdict", () => {
  const context = vm.createContext({ window: { matchMedia: (q) => ({ matches: side(q) }) }, matchMedia: (q) => ({ matches: side(q) }), gameType: "classic" });
  vm.runInContext(`let plain = false; const plainRun = () => plain;\n${fn("phoneViewport")}\n${fn("verdictMarkup")}`, context);
  assert.equal(vm.runInContext("phoneViewport()", context), true);
  assert.match(vm.runInContext(`verdictMarkup("HEAD", "CARDS", "NEXT")`, context), /^HEAD.*NEXT.*CARDS$/);
});

test("results, the front page after them, and a run open at the top", () => {
  const show = fn("showScreen"), top = show.match(/if \(!deferFocus && from !== name && ([\s\S]*?)\) window\.scrollTo\(\{ top: 0/);
  assert.ok(top);
  const goes = (from, name) => vm.runInNewContext(top[1], { from, name });
  for (const [from, name] of [["game", "results"], ["start", "results"], ["results", "start"], ["game", "start"], ["results", "game"]]) assert.ok(goes(from, name), `${from} to ${name}`);
  // Back from a panel is somebody else's place to keep.
  for (const [from, name] of [["achievements", "results"], ["stats", "start"]]) assert.ok(!goes(from, name), `${from} to ${name}`);
  // `from` is read before the old page is put away.
  assert.ok(show.indexOf("from = activeScreenName()") < show.indexOf('classList.remove("active")'));
  // A run opens at the top as well, and every later page where the last answer lay (pageRest).
  assert.match(fn("nextRound"), /const rest = round && !held \? pageRest\(\) : 0;\s*advanceRound\(\);\s*if \(touchFirst\(\)\) \{\s*if \(!whoseLineRuleActive\(\)\) deskUnder\(screens\.game, rest\);\s*if \(!held\) window\.scrollTo\(\{ top: rest, behavior: "instant" \}\);/);
});

test("the name line does not take a phone's focus off the result", () => {
  assert.match(fn("promptSignOnce"), /if \(!touchFirst\(\)\) setTimeout\(\(\) => \$\("nameInput"\)\.focus\(\)/);
});

// A page in play 844 tall, scrolled to `y`, with `seen` of the screen left above the keyboard.
function pageWith(over = {}) {
  const at = { rule: 187, count: 215, label: 260, word: 280, line: 446, ...over.at };
  const shown = (y) => ({ getClientRects: () => (y == null ? [] : [1]), getBoundingClientRect: () => ({ top: y - page.y, bottom: y - page.y }) });
  const input = { disabled: false, parentElement: shown(at.line) };
  const way = shown(at.way ?? null);
  const els = { feedback: { ...shown(at.verdict ?? null), querySelector: () => (at.way ? way : null) }, songInput: input, challBanner: shown(at.rule), challMargin: shown(at.count), wordDisplay: { ...shown(at.word), parentNode: shown(at.lyric ?? null) },
    bonusInput: input, bonusDropdown: over.shelf?.list ? {} : null, bonusHud: shown(120), bonusTimer: shown(150),
    bonusPlayBody: { children: Object.entries(over.shelf?.body || {}).map(([name, y]) => ({ ...shown(y), matches: (sel) => sel.split(", ").includes("." + name) })) } };
  const page = { y: 0, seen: 411, scale: 1, touch: true, desk: "", ...over };
  const context = vm.createContext({ Math, roundLocked: false, circleRevealTimer: null, isTrackRun: () => false, commonRuleActive: () => false, motionReduced: () => true, activePageTurn: null, requestAnimationFrame: (f) => f(),
    screens: { bonusplay: { classList: { contains: () => !!over.shelf }, style: {} },
      game: { ...shown(99), classList: { contains: () => true }, hasAttribute: () => !!page.slim, style: { set marginBottom(v) { page.desk = v; } } } },
    phoneViewport: () => !!page.phone, shownCoachmarkId: null, effectiveDropdown: () => true, getComputedStyle: () => ({ paddingBottom: "64px" }),
    $: (id) => els[id], wordActBtn: () => page.act || null, hintLineUp: () => at.lyric != null, touchFirst: () => page.touch, setTimeout: (f) => f(),
    document: { get activeElement() { return page.blurred ? null : input; }, querySelector: () => shown(at.label), documentElement: { clientHeight: 844 } },
    window: { get visualViewport() { return { offsetTop: 0, pageTop: page.y, height: page.seen, scale: page.scale }; }, get scrollY() { return page.y; }, innerHeight: 844,
      scrollBy: ({ top }) => { page.y += top; }, scrollTo: ({ top }) => { page.y = top; } } });
  vm.runInContext(`const CARD_ROOM = 144; let pageUp = null, pageHome = 0, pageMoved = false;
    ${app.match(/const DESK_ROOM = \d+;/)[0]} ${app.match(/const REST_DESK = \d+;/)[0]}
    ${["bringPageUp", "letPageDown", "forgetPageUp", "seatBy", "seatShortWindow", "pageRest", "deskUnder", "verdictSpan"].map(fn).join("\n")}`, context);
  page.bring = (opening = false) => { vm.runInContext(`bringPageUp(${opening})`, context); return page.y; };
  page.run = (code) => vm.runInContext(code, context);
  return page;
}

test("the page comes up with the keyboard as far as its rule, or as much of the way down to the word as the list needs", () => {
  assert.equal(pageWith().bring(), 179, "the rule at the top, a hair under the edge");
  assert.equal(pageWith({ seen: 390 }).bring(), 207, "no room for the rule, so the count");
  assert.equal(pageWith({ seen: 330 }).bring(), 272, "nor for that, so the word");
  assert.equal(pageWith({ at: { rule: null, count: null } }).bring(), 252, "an ordinary page has the line over the word");
  assert.equal(pageWith({ seen: 844 }).bring(), 0, "no keyboard, no move");
  assert.equal(pageWith({ touch: false }).bring(), 0, "not with a mouse");
  assert.equal(pageWith({ scale: 1.6 }).bring(), 0, "a page pinched larger is not a page with a keyboard up");
});

test("a bonus game's page never goes up past the question", () => {
  // The words, what they are worth, and the line's own box, in the order the page has them.
  const body = { "bg-doc": 200, "bg-worth": 370, "bg-write": 400 };
  assert.equal(pageWith({ shelf: { body, list: true }, seen: 500 }).bring(), 112, "room for the count and the clock too");
  assert.equal(pageWith({ shelf: { body, list: true }, seen: 380 }).bring(), 192, "with no room for them and a list, still the words and not the line");
  assert.equal(pageWith({ shelf: { body, list: false }, seen: 300 }).bring(), 192, "a game with no list keeps no room for one");
  assert.equal(pageWith({ shelf: { body, list: true }, seen: 200 }).bring(), 260, "but the line clears the keyboard on a phone on its side");
});

test("the page goes back when the keyboard does, and takes the desk it borrowed with it", () => {
  const page = pageWith();
  page.bring();
  assert.match(page.desk, /^\d+px$/);
  page.blurred = true; page.seen = 844;
  assert.equal(page.bring(), 0);
  assert.equal(page.desk, "");
  // A briefing left the page part way down, with room of a sort: it still comes up to its rule, and goes back there.
  const read = pageWith({ y: 60, seen: 540 });
  read.run("pageHome = 60");
  assert.equal(read.bring(), 179);
  read.blurred = true; read.seen = 844;
  assert.equal(read.bring(), 60);
  // With an answer on it, it stops where the way on is in view (a phone on its side: 340 tall).
  const said = pageWith({ phone: true, at: { verdict: 300, way: 420 } });
  said.bring(); said.blurred = true; said.seen = 844; said.run("window.innerHeight = 340");
  assert.equal(said.bring(), 94, "420 and the 14 under it, less the 340");
  const tall = pageWith({ phone: true, at: { verdict: 300, way: 420 } });
  tall.bring(); tall.blurred = true; tall.seen = 844;
  assert.equal(tall.bring(), 91, "and where it already is, the paper lies at the top");
  // An Android back button shuts the keyboard and leaves the line its focus.
  const kept = pageWith();
  kept.bring(); kept.seen = 844;
  assert.equal(kept.bring(), 0);
});

test("a page moved by hand is left there until its list has no room, and never goes back down to a word off the top", () => {
  const page = pageWith();
  page.bring();
  page.run("pageMoved = true"); page.y = 120;
  assert.equal(page.bring(), 120, "a toolbar slid away under the finger");
  assert.equal(page.bring(true), 179, "the list has no room, so it comes up");
  page.y = 260;
  assert.equal(page.bring(true), 260, "room enough");
  // One stopped on its way up by a letter, and not by a hand, goes the rest of the way.
  const stopped = pageWith();
  stopped.bring(); stopped.y = 100; stopped.seen = 500;
  assert.equal(stopped.bring(true), 179);
  const short = pageWith({ seen: 200, y: 330 });
  assert.equal(short.bring(), 330);
  assert.equal(short.bring(true), 330);
});

test("a button level with the word's label stays in sight until the list needs its room", () => {
  // An iPhone SE leaves about 330 above its keyboard: enough for the word and the list, not the row over it.
  const flagged = pageWith({ seen: 330, act: {} }), plain = pageWith({ seen: 330 });
  assert.equal(plain.bring(), 272);
  assert.equal(flagged.bring(), 252);
  assert.equal(flagged.bring(true), 272);
});

test("the clock starting does not scroll a page that came up with the keyboard", () => {
  const seat = fn("seatChallengePage");
  assert.ok(seat.indexOf("if (!taps && pageUp) return;") > 0 && seat.indexOf("if (!taps && pageUp) return;") < seat.indexOf("seatOnPhone("));
  assert.match(fn("nextRound"), /forgetPageUp\(\);[^]*?advanceRound\(\);[^]*?window\.scrollTo\(\{ top: rest/);
  // The page is asked about as a card opens, never on a scroll.
  assert.match(fn("renderDropdown"), /bringPageUp\(true\);\s*fitAnswerDropdown\(dd, input\);/);
  assert.match(fn("renderBonusDropdown"), /bringPageUp\(true\);\s*fitAnswerDropdown\(dd, input\);/);
  assert.doesNotMatch(app.match(/window\.addEventListener\("scroll", \(\) => \{\s*refitCoachmark[\s\S]*?\}, /)[0], /bringPageUp/);
});

test("an open list is fitted again as the page scrolls, and stays where the finger left it", () => {
  assert.match(app, /window\.addEventListener\("scroll", \(\) => \{\s*refitCoachmark\(\);\s*fitAnswerDropdown\(\$\("dropdown"\), \$\("songInput"\), false\);/);
  assert.match(fn("refreshAnswerViewport"), /const follow = e\?\.type !== "scroll";/);
  assert.match(fn("fitAnswerDropdown"), /const selected = follow && /);
});

test("carrying on from the pause card focuses the line inside the tap", () => {
  const resume = fn("resumeInterruptedRun");
  assert.ok(resume.indexOf("focusUnderPauseSheet(overlay, screen)") < resume.indexOf("setTimeout("));
  const calls = [];
  const line = { disabled: false, focus: () => calls.push("focus") };
  const game = { classList: { remove: (c) => calls.push(c) } };
  const context = vm.createContext({ screens: { game }, roundLocked: false, settings: {}, phoneViewport: () => true, briefingHoldsKeyboard: () => false,
    $: (id) => id === "settingsModal" ? { classList: { contains: () => false } } : line, releaseDialogBackground: () => calls.push("release"), game });
  vm.runInContext(fn("focusUnderPauseSheet"), context);
  // An inert or hidden line takes no focus, so the page is uncovered first.
  assert.equal(vm.runInContext("focusUnderPauseSheet({}, game)", context), true);
  assert.deepEqual(calls, ["release", "is-put-away", "focus"]);
  context.settings.openKeyboard = false;
  assert.equal(vm.runInContext("focusUnderPauseSheet({}, game)", context), false);
});

test("a phone's dated tape and rare pens keep off the writing", () => {
  assert.match(css, /@media \(max-width: 520px\) \{\s*\.bracelet-meta-left \{ position: relative; \}\s*\.day-tape \{ position: absolute;[^}]*bottom: 100%/);
  assert.match(css, /\[data-flip-id="screen-game"\]\) \.pen-glyph \{ top: calc\([^}]*bottom: auto;/);
});

test("a downloaded picture outlives an iPhone's question about it", () => {
  assert.ok(+read("js/pictureframe.js").match(/revokeObjectURL\(url\), (\d+)\)/)[1] >= 40000);
});
