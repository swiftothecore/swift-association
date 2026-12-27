// What every page shares: the count and the line under it, the lead-in over the word, what a refusal
// says, the line under the masthead, and the Enter that lands just after the bell. Each is read out of
// the source as it stands.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { lift, liftSource } from "./helpers/lift.mjs";
import { CHALLENGES, STUDIO_ALBUMS, NON_ALBUM_TRACKS } from "../js/config.js";
import { buildBraceletSVG } from "../js/bracelet.js";

const APP = "../../js/app.js";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const app = read("js/app.js"), css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

test("an Enter just after the clock takes a written line is let go by, and the next one turns the page", () => {
  let now = 0;
  const ctx = vm.createContext({ performance: { now: () => now } });
  vm.runInContext(app.match(/const LATE_ENTER_MS = \d+;\nlet clockTookLineAt = -Infinity;\nfunction lateEnter\(\) \{[^\n]*\}/)[0], ctx);
  const late = (at) => { now = at; return vm.runInContext("lateEnter()", ctx); };
  assert.equal(late(5), false, "a page finished by hand turns at once");
  // As each screen ends a page: by the clock with something on the line, by the clock with nothing, and by the player.
  for (const [name, took] of [["submitAnswer", /if \(isTimeout\) (clockTookLineAt = [^;]+;)/], ["bonusTimeout", /(clockTookLineAt = [^;]+;)/]]) {
    const end = (value, isTimeout, at) => { now = at; ctx.isTimeout = isTimeout; ctx.$ = () => ({ value });
      vm.runInContext(liftSource(APP, name).match(took)[1], ctx); };
    end("love st", true, 1000);
    assert.deepEqual([late(1050), late(1690), late(1700)], [true, true, false], name);
    end("   ", true, 3000);
    assert.equal(late(3050), false, name);
  }
  // Both screens ask before they turn the page. The round screen lets a miss be seen first as well.
  assert.equal(app.match(/if \(lateEnter\(\)( \|\| missUnread\(\))?\) return;/g).length, 2);
  for (const turn of ["advanceFromFeedback();", "advanceFromBonusFeedback();"])
    assert.match(app, new RegExp(`if \\(lateEnter\\(\\)( \\|\\| missUnread\\(\\))?\\) return;[^]{0,260}e\\.preventDefault\\(\\);\\s*${turn.replace(/[()]/g, "\\$&")}`));
});

// The margin line of a run, as the page shows it.
function margin({ rule = "sea", need = 9, results = [], dark = false, wordless = false }) {
  const wrap = { dataset: {}, style: {}, offsetHeight: 71, innerHTML: "", hidden: true, classes: new Set(), classList: { toggle(c, on) { on ? wrap.classes.add(c) : wrap.classes.delete(c); } } };
  const env = { STUDIO_ALBUMS, MARGIN_BLIND: new Set(), MARGIN_ECHO: new Set(["album5", "chain"]), TOTAL_ROUNDS: 13, gameType: "challenge", challengeDark: dark,
    currentChallenge: { rule, target: need, need }, roundResults: results, roundAlbums: results.map(() => "Red"), score: results.filter(Boolean).length,
    sessionRounds: () => 13, runOver: () => results.length === 13, ensureChallMargin: () => wrap, $: () => null, tallyMarks: () => "", escapeHtml,
    beadScoredRule: () => false, comboRuleActive: () => false, commonRuleActive: () => wordless, whoseLineRuleActive: () => false, deadRunReason: () => "play on",
    targetMetAt: null, targetLostOn: null, round: results.length, roundLocked: false, motionReduced: () => false, CHALL_STAR: "", performance: { now: () => env.now }, now: 0 };
  lift(APP, ["albumInWords", "deepCutLeader", "challengeWinCheck", "challengeTally", "challengeSlips", "targetMetStamp", "renderChallengeMargin"], env);
  return { env, wrap, say: (at = 0) => { env.now = at; env.renderChallengeMargin(); return wrap.innerHTML; } };
}
const hits = (n) => Array(n).fill(true), misses = (n) => Array(n).fill(false);

test("the line under the count says how many pages there are to spare, and a phone keeps only that", () => {
  const said = (o) => text(margin(o).say());
  assert.equal(said({}), "0/9 pages cleared4 pages to spare");
  assert.equal(said({ results: misses(3) }), "0/9 pages cleared1 page to spare");
  assert.equal(said({ results: misses(4) }), "0/9 pages clearedno pages to spare · lose one and the target is out of reach");
  assert.equal(said({ rule: "album5", need: 5 }), "8 pages to spare · a song from another album uses one");
  assert.match(said({ results: misses(5) }), /out of reach now\. play on$/);
  // The clause after the dot is the part a phone drops, never the news.
  assert.match(margin({ results: misses(4) }).say(), /no pages to spare<span class="chall-margin-more"> · lose one/);
  assert.match(css, /@media \(max-width: 620px\) \{\s*\.chall-margin-more \{ display: none; \}/);
});

test("the miss that puts the target out of reach does not move the page it is on", () => {
  const run = margin({ results: misses(5) });
  run.env.roundLocked = true;
  assert.match(text(run.say()), /out of reach now\.$/, "the news alone, in the room the line had");
  assert.equal(run.wrap.dataset.state, "gone");
  // The box and its reason come with the next page, and stay through its verdict.
  for (const locked of [false, true]) {
    Object.assign(run.env, { round: 6, roundLocked: locked });
    assert.match(text(run.say()), /out of reach now\. play on$/);
    assert.equal(run.wrap.dataset.state, "lost");
  }
  // On the run's last verdict there is nothing to play on for, but the box keeps its height.
  Object.assign(run.env, { roundResults: misses(13), round: 13, roundLocked: true, runOver: () => true });
  assert.match(text(run.say()), /out of reach now\.$/);
  assert.equal(run.wrap.style.minHeight, "71px");
});

test("meeting the target presses the stamp once, and the count drops a target it has passed", () => {
  const run = margin({ results: hits(9), dark: true });
  assert.match(run.say(1000), /9\/9 pages cleared.*chall-verdict-stamp is-dark is-pressing" style="animation-delay:0ms">target met/);
  assert.match(run.say(1200), /is-pressing" style="animation-delay:-200ms"/, "written again mid-press, it carries on");
  assert.doesNotMatch(run.say(1600), /is-pressing/);
  run.env.roundResults.push(true); run.env.roundAlbums.push("Red"); run.env.score = 10;
  assert.equal(text(run.say(9000)), "10 pages clearedtarget met");
  assert.doesNotMatch(run.wrap.innerHTML, /is-pressing|to spare/);
  assert.equal(run.wrap.dataset.state, "met");
  // The next run starts unstamped, and its own win is pressed afresh.
  run.env.roundResults = []; run.env.score = 0; run.say(9500);
  assert.equal(run.env.targetMetAt, null);
  const reduced = margin({ results: hits(9) }); reduced.env.motionReduced = () => true;
  assert.doesNotMatch(reduced.say(0), /is-pressing/);
});

test("a card whose lead-in says its rule draws no banner over it", () => {
  for (const rule of ["sea", "oddone", "whoseline", "common", "flashwarp", "onesong"]) {
    let drew = 0;
    lift(APP, "renderChallengeProgress", { gameType: "challenge", currentChallenge: { rule }, RISK_RULES: new Set(), ensureChallBanner: () => { drew++; return {}; } }).renderChallengeProgress();
    assert.equal(drew, 0, rule);
  }
  const lead = (on) => {
    const label = { style: {}, classList: { toggle() {} } }, node = { style: {}, dataset: {}, removeAttribute() {} };
    const off = ["commonRuleActive", "whoseLineRuleActive", "bothRuleActive", "verseRuleActive", "inkRuleActive", "seaRuleActive", "oneSongRuleActive", "multiRuleActive", "oddOneRuleActive", "lyricModeNow", "switchRuleActive"];
    const env = { ...Object.fromEntries(off.map((n) => [n, () => n === on.is])), document: { querySelector: (s) => (s === ".word-label" ? label : node) }, $: () => ({}),
      bothWords: on.words || ["a"], wordConcealed: false, gameType: "challenge", currentChallenge: { rule: "x", need: on.need }, roundLocked: false, lastPageKnown: () => false,
      countWord: (n) => ["", "one", "two", "three", "four"][n], escapeHtml };
    lift(APP, "renderPromptChrome", env).renderPromptChrome();
    return label.textContent;
  };
  assert.equal(lead({ is: "seaRuleActive" }), "tap a song that sings");
  assert.equal(lead({ is: "oneSongRuleActive" }), "name the one song that sings");
  assert.equal(lead({ is: "multiRuleActive", need: 2 }), "write two songs with");
  assert.equal(lead({ is: "multiRuleActive", need: 4 }), "write four songs with");
  assert.equal(lead({ is: "bothRuleActive", words: ["a", "b"] }), "write one song with both");
  assert.equal(lead({ is: "" }), "write a song with");
});

test("no sentence names her first album as if it were her", () => {
  const { albumInWords } = lift(APP, "albumInWords");
  assert.equal(albumInWords("Taylor Swift"), "her debut album");
  for (const album of STUDIO_ALBUMS.slice(1)) assert.equal(albumInWords(album), album);
  const said = (name, env) => { let out = ""; lift(APP, ["albumInWords", name], { escapeHtml, softRejectFlash: (html) => { out = text(html); }, ...env })[name]({ album: "Taylor Swift" }); return out; };
  assert.equal(said("rejectTour", { round: 1, tourSetlist: ["Taylor Swift"] }), "not on tonight's setlist. name a song from her debut album");
  assert.equal(said("rejectTour", { round: 1, tourSetlist: ["evermore"] }), "not on tonight's setlist. name a song from evermore");
  assert.equal(said("rejectAlbumFocus", { focusAlbum: "Taylor Swift" }), "from her debut album only");
  assert.equal(said("rejectDevil", { devilSongRestriction: () => "album" }), "her debut album is off-limits");
  // Nothing written later goes back to printing the album's name after "from", "on" or "no".
  const bare = app.split("\n").filter((l) => /\b(?:from|on|no) (?:<b[^>]*>)?\$\{(?:escapeHtml\()?(?:album|a|focusAlbum|challengeTargetSong\.album|tourSetlist\[[^\]]*\])\)?\}/.test(l));
  assert.deepEqual(bare.filter((l) => !/"no debut album"/.test(l)), []);
});

test("Wildcard only sends a page to one of the twelve albums", () => {
  const song = (title, album) => ({ title, album, lyrics: "safe" });
  const env = { STUDIO_ALBUMS, NON_ALBUM_TRACKS, currentWord: "safe", effectiveStrict: () => false, wordRegex: () => /safe/i, shuffle: (l) => l, warpLabel: () => "" };
  lift(APP, ["albumInWords", "isAlbumAnswer", "titleWordCount", "buildWildcardConstraints"], env);
  const rule = (songs) => { env.currentSongs = songs; return env.buildWildcardConstraints().find((r) => r.id === "album"); };
  assert.equal(rule([song("Safe & Sound", "Songs From Movies"), song("Our Song", "Taylor Swift")]).label, "only from her debut album");
  assert.equal(rule([song("Safe & Sound", "Songs From Movies")]), undefined, "no album sings it, so the rule is not offered");
});

test("a refused title is told the word is in its title, and not the other way about", () => {
  let out = "";
  lift(APP, "rejectOffLimits", { escapeHtml, censor: (s) => s, softRejectFlash: (html) => { out = text(html); } }).rejectOffLimits({ title: "Love Story" });
  assert.equal(out, "“Love Story” has the word in its title. try another");
});

test("a challenge's name keeps the first row of its line, with no dot after it", () => {
  const box = (top) => ({ getBoundingClientRect: () => ({ top, bottom: top + 12 }) });
  const run = (tops, terms, heartTop) => {
    const segs = tops.map((t) => ({ ...box(t), after(br) { segs.broke = segs.indexOf(this); segs.br = br; } }));
    const row = { classes: new Set(), classList: { remove: (c) => row.classes.delete(c), toggle: (c, on) => on && row.classes.add(c) }, getClientRects: () => [1], lastElementChild: box(heartTop) };
    const el = { parentElement: row, querySelector: (s) => (s === ".tag-terms" && terms ? {} : null), querySelectorAll: () => segs };
    lift(APP, "breakTagline", { $: () => el, document: { createElement: (n) => n } }).breakTagline();
    return { two: row.classes.has("is-two"), broke: segs.broke };
  };
  assert.deepEqual(run([0, 14, 14], true, 14), { two: true, broke: undefined });
  assert.deepEqual(run([0, 0, 0], true, 0), { two: false, broke: undefined }, "a line that fits stays on one row");
  assert.deepEqual(run([0, 0, 14], false, 14), { two: false, broke: 1 }, "any other line keeps its break, and drops the dot there");
  // Which lines lead with a name: every challenge's does, and a count of pages is not one.
  const leads = (first) => !new RegExp(app.match(/leads = terms\.length > 0 && !\/(.+?)\/\.test/)[1]).test(first);
  for (const c of CHALLENGES) assert.ok(leads(c.name), c.name);
  for (const album of [...STUDIO_ALBUMS, "today's daily"]) assert.ok(leads(album), album);
  for (const pages of ["13 pages", "10 pages", "1 page", "endless pages"]) assert.ok(!leads(pages), pages);
  assert.match(css, /\.tag-seg:has\(\+ br\) \.tag-dot, \.is-two > #tagline > \.tag-seg \.tag-dot \{ display: none; \}/);
});

test("every briefing but the two that deal something says what its card says", () => {
  const names = [];
  const env = { gameType: "challenge", escapeHtml, briefCardHTML: (c, o) => o, briefWinHTML: (w) => w, fnv1a: () => 0, censor: (s) => s, STUDIO_ALBUMS,
    CHALLENGE_BY_ID: Object.fromEntries(CHALLENGES.map((c) => [c.id, c])), challengeTargetSong: { title: "Mine", album: "Speak Now" }, TOTAL_ROUNDS: 13, newSongLivesMax: 3 };
  const { challengeIntroHTML } = lift(APP, ["albumInWords", "challengeIntroHTML", "challengeBriefHTML"], env);
  for (const c of CHALLENGES) for (const side of [c, ...(c.hard ? [{ ...c, ...c.hard, dark: true }] : [])]) {
    const card = challengeIntroHTML(side);
    if (card.headline !== c.name) { names.push(c.id); continue; }
    assert.equal(card.body, escapeHtml(side.desc), c.id);
    assert.equal(card.button, c.rule === "devil" ? "make the deal" : "let's go");
  }
  assert.ok(names.every((id) => ["one-of-a-kind", "deep-cut"].includes(id)), names.join(", "));
});

test("the note on a folded strand has no shadow behind its type, and a phone keeps its first half", () => {
  const svg = buildBraceletSVG(Array(14).fill(true), 15, -1, Array(14).fill("Red"), { total: 31 });
  const at = svg.indexOf('class="b-prefix"');
  assert.ok(at > 0 && at < svg.indexOf("filter=\"url("), "the note is drawn outside the strand's shadow");
  assert.match(text(svg.slice(at - 20)), /earlier pages? already strung/);
  assert.match(css, /@media \(max-width: 560px\) \{\s*\.b-prefix \{ font-size: 18px;[^}]*\}\s*\.b-prefix-more \{ display: none; \}/);
});

test("the small red note under a verdict reads on every paper, day and night", () => {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (c) => c.map((n) => n / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)).reduce((s, n, i) => s + n * [0.2126, 0.7152, 0.0722][i], 0);
  const strength = +css.match(/\.feedback \.red-note \{[^}]*var\(--red-pen\) (\d+)%/)[1] / 100;
  const token = (from, name) => css.slice(css.indexOf(from)).match(new RegExp(`${name}: ?(#[0-9a-f]{6})`))[1];
  const papers = [...css.matchAll(/body\[data-paper="\w+"\]\s*\{ --paper:(#\w{6})/g)].map((m) => [token('body:is([data-paper="manila"]', "--red-pen"), m[1]]);
  assert.equal(papers.length, 5);
  for (const from of [":root {", ':root[data-theme="dark"] {']) papers.push([token(from, "--red-pen"), token(from, "--paper")]);
  for (const [pen, paper] of papers) {
    const [a, b] = [lum(rgb(pen).map((v, i) => v * strength + rgb(paper)[i] * (1 - strength))), lum(rgb(paper))].sort((x, y) => y - x);
    assert.ok((a + 0.05) / (b + 0.05) >= 4.5, `${pen} on ${paper} is ${((a + 0.05) / (b + 0.05)).toFixed(2)}`);
  }
});
