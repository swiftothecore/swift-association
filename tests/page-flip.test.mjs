import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const dev = readFileSync(new URL("../js/dev.js", import.meta.url), "utf8");

const occurrences = (source, needle) => source.split(needle).length - 1;

test("one animation snapshot per sheet preserves element and pseudo-element timing", () => {
  const start = app.indexOf("function syncFlipAnimations(");
  const context = vm.createContext({});
  vm.runInContext(app.slice(start, app.indexOf("\n}", start) + 2), context);
  const node = (...classes) => ({ classList: { contains: (name) => classes.includes(name) } });
  const src = node(), child = node(), flip = node("page-flip-sheet"), copy = node();
  const shade = node("flip-shade"), shadeCopy = node("flip-shade");
  const animation = (target, name, time, pseudo = null, infinite = false) => ({
    effect: { target, pseudoElement: pseudo }, animationName: name, currentTime: time,
    finished: false,
    finish() { if (infinite) throw Error("infinite animation"); this.finished = true; },
  });
  const live = [animation(src, "glint", 725, "::after"),
    animation(child, "ink", 300), animation(child, "ink", 450, "::before")];
  const turn = animation(flip, "pageFlip", 13);
  const glint = animation(flip, "glint", 0, "::after");
  const ink = animation(copy, "ink", 0), pseudo = animation(copy, "ink", 0, "::before");
  const missing = animation(copy, "spent", 0), endless = animation(copy, "loop", 17, null, true);
  const afterEndless = animation(copy, "settled", 0), shadow = animation(shadeCopy, "shade", 22);
  const cloned = [turn, glint, ink, pseudo, missing, endless, afterEndless, shadow, { effect: null }];
  let reads = 0;
  for (const [root, animations] of [[src, live], [flip, cloned]]) {
    root.getAnimations = (options) => {
      reads++;
      assert.equal(options.subtree, true, "include pseudo-elements in the snapshot");
      return animations;
    };
  }
  for (const descendant of [child, copy, shade, shadeCopy]) {
    descendant.getAnimations = () => { throw Error("queried a descendant subtree"); };
  }
  context.syncFlipAnimations([src, child, shade], [flip, copy, shadeCopy]);
  assert.equal(reads, 2);
  assert.equal(turn.currentTime, 13, "the page turn keeps its own clock");
  assert.equal(glint.currentTime, 725);
  assert.equal(ink.currentTime, 300);
  assert.equal(pseudo.currentTime, 450, "match by pseudo-element as well as animation name");
  assert.equal(missing.finished, true);
  assert.equal(endless.currentTime, 17);
  assert.equal(afterEndless.finished, true, "an unfinishable loop cannot stop later animations");
  assert.equal(shadow.finished, false, "leave the page-turn shade alone");
  assert.equal(shadow.currentTime, 22);
  assert.doesNotThrow(() => context.syncFlipAnimations([node()], [node()]));
});

test("every visual page clone is collision-free, inert, and palette-stable", () => {
  assert.match(app, /el\.setAttribute\("data-flip-id", old\)/);
  assert.equal(occurrences(app, "renameFlipIds(flip);"), 3);
  assert.equal(occurrences(app, 'flip.setAttribute("inert", "");'), 3);
  assert.equal(occurrences(app, "freezeFlipPalette(card, flip);"), 2);
  assert.equal(occurrences(app, "freezeFlipPalette(src, flip, incoming);"), 1);
  assert.equal(occurrences(app, "turn.layer.appendChild(flip);"), 3);
  assert.equal(occurrences(app, "copyFlipRuntimeState("), 3);
  assert.match(app, /copy\.scrollTop = node\.scrollTop;\s*copy\.scrollLeft = node\.scrollLeft;/);
  assert.match(app, /copy\.getContext\("2d"\)\.drawImage\(node, 0, 0\);/);
});

test("page clones do not replay one-shot streak effects", () => {
  assert.match(app, /function settleFlipStreak\(flip\)[\s\S]*?classList\.remove\("is-kick"\)/);
  assert.match(app, /const FLIP_STREAK_SCRAPS = "\.streak-bit, \.streak-fall";/);
  assert.match(app, /const FLIP_LEFT_BEHIND = `\$\{FLIP_STREAK_SCRAPS\}, \.whale-egg`;/);
  assert.match(app, /flip\.querySelectorAll\(FLIP_LEFT_BEHIND\)[\s\S]*?el\.remove\(\)/);
  // The clone has fewer nodes than the page once the scraps are gone, so the runtime-state copy
  // must leave them out of the source list too, or every later node pairs with the wrong copy.
  assert.match(app, /function copyFlipRuntimeState\(src, flip\) \{\s*const sources = \[src, \.\.\.\[\.\.\.src\.querySelectorAll\("\*"\)\]\.filter\(\(n\) => !n\.closest\(FLIP_LEFT_BEHIND\)\)\];/);
  assert.equal(occurrences(app, "settleFlipStreak(flip);"), 2);
  assert.match(app, /function makeFlipSheet[\s\S]*?const flip = src\.cloneNode\(true\);\s*settleFlipStreak\(flip\);/);
  assert.match(app, /function turnPageSheet[\s\S]*?const flip = card\.cloneNode\(true\);\s*settleFlipStreak\(flip\);/);
});

test("the turn runs in a fixed, clipped interaction layer with locked geometry", () => {
  assert.match(css, /\.page-flip-layer\s*\{[\s\S]*?position:\s*fixed;[\s\S]*?overflow:\s*clip;[\s\S]*?pointer-events:\s*auto;/);
  assert.match(app, /app\.style\.height = appRect\.height \+ "px";/);
  assert.match(app, /app\.style\.maxHeight = appRect\.height \+ "px";/);
  assert.match(app, /widthSentinel\.style\.cssText = `position:absolute;[\s\S]*?width:\$\{documentWidth\}px/);
  assert.match(app, /holdAttribute\(app, "aria-busy", "true"\);/);
  assert.match(app, /window\.addEventListener\("resize", finishActivePageTurn\);/);
  assert.match(app, /const scrollX = window\.scrollX;\s*let scrollY = window\.scrollY;/);
  // Only an ending moves it, and by turning the held place with the page: left behind, holdScrollPosition put the page back down.
  assert.equal(occurrences(app, "goTop() { scrollY = 0; window.scrollTo({ top: 0, behavior: \"instant\" }); },"), 1);
  assert.match(app, /holdScrollPosition\(\) \{[\s\S]*?window\.scrollTo\(scrollX, scrollY\);/);
  assert.match(app, /window\.addEventListener\("scroll", holdActivePageTurnScroll/);
  assert.doesNotMatch(app, /window\.addEventListener\("scroll", finishActivePageTurn/);
  assert.match(app, /function applySettings\(\) \{[\s\S]*?if \(activePageTurn\) finishActivePageTurn\(\);/);
  assert.match(app, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.addEventListener\("change"/);
});

test("the exposed challenge bookmark stays in the turn layer beneath the sheet", () => {
  assert.match(app, /function mirrorChallengeTabForTurn\(layer, app, appRect\)/);
  assert.match(app, /const mirror = tab\.cloneNode\(true\);\s*renameFlipIds\(mirror\);/);
  assert.match(app, /mirror\.setAttribute\("aria-hidden", "true"\);\s*mirror\.setAttribute\("inert", ""\);/);
  assert.match(app, /mirror\.classList\.add\("page-flip-challenge-tab"\);/);
  assert.doesNotMatch(app, /mirror\.style\.(?:width|height)\s*=/);
  assert.match(app, /mirrorChallengeTabForTurn\(layer, app, appRect\);/);
  assert.match(css, /\.page-flip-challenge-tab\s*\{[^}]*z-index:\s*0;[^}]*clip-path:\s*inset\([^)]* 0\);/);
  assert.match(css, /\.page-flip-sheet\s*\{[\s\S]*?z-index:\s*1;/);
});

// The notebook used to grow into a longer destination during the turn; 014b9bc removed that
// (a height transition relayouts the whole notebook every frame). It stays locked instead.
test("long destination pages never animate the notebook's height", () => {
  assert.match(app, /app\.style\.height = appRect\.height \+ "px";/);
  assert.doesNotMatch(app, /app\.style\.height = natural \+ "px";/);
  assert.doesNotMatch(app, /const animatedHeight = /);
});

test("renamed clone ids retain every id-based presentation rule", () => {
  const aliasedIds = [
    "screen-bonusplay",
    "bonusShelfBtn",
    "bonusAgainBtn",
    "backToChallenges",
    "replayChallenge",
    "backToAlbumFocus",
    "replayAlbumFocus",
    "backToCustom",
    "replayCustom",
    "againBtn",
    "ruthlessBody",
    "albumDetailBody",
    "guestDetailBody",
    "histMore",
    "screen-results",
    "saveNameBtn",
    "screen-start",
    "screen-stats",
    "screen-game",
    "lineupGoals",
  ];
  // Only an id a rule actually targets needs the alias: the end-of-run buttons are styled by
  // class now (the tape deck), so they have nothing to lose on the clone.
  const comment = /\/\*[\s\S]*?\*\//g;
  const rules = css.replace(comment, "");
  for (const id of aliasedIds) {
    const targeted = new RegExp(`#${id}(?![\\w-])`).test(rules);
    if (!targeted) continue;
    assert.ok(rules.includes(`[data-flip-id="${id}"]`), `${id} has no clone styling alias`);
  }
  // A rule that HIDES part of a page by id is the one that shows: the Ruthless ending folds the
  // results page away, and its clone flashed it all back for the length of a turn.
  assert.match(rules, /:is\(#screen-results, \[data-flip-id="screen-results"\]\)\.rl-end > \.word-label/);
  assert.match(css, /\.page-flip-sheet\[data-flip-id="screen-ruthless"\]\s*\{\s*display:\s*flex;/);
});

test("side destinations stay inert and unfocused until the shared completion", () => {
  assert.equal(occurrences(app, "turn.holdInert(dest);"), 2);
  assert.match(app, /function revealNotebook[\s\S]*?const turn = beginPageTurn\(card\);\s*turn\.holdInert\(card\);/);
  assert.match(app, /if \(card\.classList\.contains\("active"\)\) focusScreen\("start"\);\s*done\(\);/);
  assert.equal(occurrences(app, "showScreen(name, { deferFocus: true, deferPresentation: true"), 2);
  assert.equal(occurrences(app, "commitScreenPresentation(name, false);"), 2);
  assert.equal(occurrences(app, 'if (dest.classList.contains("active")) focusScreen(name);'), 2);
});

// The snow is a canvas beside the page. Coming home it showed above the turning sheet at once and
// below the page's edge only when the turn ended, so it arrived in two pieces.
test("the front page's snow turns with the page", () => {
  const turnIn = app.slice(app.indexOf("function flipInToScreen("), app.indexOf("const HOME_LINK_OFF"));
  const order = ["showScreen(name", "if (snowLaid) layDeskSnow();", "const incoming = makeFlipSheet(", 'classList.add("is-turning-in")', 'classList.remove("is-turning-in")']
    .map((s) => turnIn.indexOf(s));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), order.join());
  assert.match(app, /putSnowOnSheet\(flip, src\);/);
  assert.match(app, /copy\.className = "sheet-snow";/);   // clearSnowCaps would take a .snowcap off mid-turn
  assert.match(css, /#screen-start\.is-turning-in \+ \.snowcap \{ visibility: hidden; \}/);
});

test("with no page turn the front page's snow makes the page's own entrance", () => {
  const fn = app.slice(app.indexOf("function snowInWithPage("), app.indexOf("function putSnowOnSheet("));
  // laid with the entrance held off, since the fade starts the page 8px low
  const order = ['animation = "none"', "layDeskSnow();", 'animation = ""', "cv.style.animation = getComputedStyle(page).animation"].map((x) => fn.indexOf(x));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), order.join());
  assert.match(app, /if \(startArriving && [^\n]*snowInWithPage\(\);\s*else refreshSnowCaps\(\);/);
});

test("main-game early input is timed and submitted at the reveal boundary", () => {
  assert.match(app, /advanceRound\(\{ clockPending: true \}\);/);
  assert.match(app, /if \(roundClockPending\) showTimerFull\(\);/);
  assert.match(app, /value: input \? input\.value : "",\s*activeIndex,/);
  assert.match(app, /if \(input\) input\.disabled = true;/);
  assert.match(app, /if \(queued && queued\.value != null\)[\s\S]*?input\.value = queued\.value;[\s\S]*?activeIndex = queued\.activeIndex;/);
  assert.match(app, /!roundClockPending\s*&& input\.value && roundFirstKeyLeft/);
  assert.match(app, /startTimer\(\);[\s\S]*?if \(input\.value && roundFirstKeyLeft\[round - 1\] == null\)/);
});

test("bonus and Ruthless clocks wait for a fully interactive page", () => {
  assert.match(app, /nextBonusRound\(\{ entering: true \}\);/);
  assert.match(app, /bonusRunStart = 0;/);
  assert.match(app, /if \(!\(bonusRunStart > 0\)\) bonusRunStart = performance\.now\(\);/);
  assert.match(app, /turnPageSheet\(\$\("screen-bonusplay"\), lay, begin, \{ inert: true \}\);/);
  assert.match(app, /renderBonusRound\(\);\s*showBonusClockReady\(\);/);
  assert.match(app, /function showBonusClockReady\(\)[\s\S]*?label\.textContent = bonusSeconds\(\)\.toFixed\(2\);/);
  assert.equal(occurrences(app, "bonusPageStart = performance.now();"), 1);
  assert.doesNotMatch(app, /answer given during the flip/);
});

test("the held-turn diagnostic checks the full transaction", () => {
  assert.match(dev, /attr\.value\.matchAll\(\/url/);
  assert.match(dev, /idRefAttrs\.has\(attr\.name\)/);
  assert.match(dev, /duplicate ids:/);
  assert.match(dev, /clone hidden\/inert:/);
  assert.match(dev, /geometry stable:/);
  assert.match(dev, /fixed clipped layer:/);
  assert.match(dev, /destination held:/);
});
