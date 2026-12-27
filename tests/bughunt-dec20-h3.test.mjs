// The bonus shelf and the Ruthless mode: the deals, the judges and the endings.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as bonus from "../js/bonus.js";
import { mulberry32, normalizeLyric, normalizeTitle, stripLyricBrackets } from "../js/util.js";
import { STUDIO_ALBUMS, UNRELEASED_ALBUM } from "../js/config.js";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const json = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const songs = json("songs.json").flatMap(({ album, songs: list }) => list.map((s) => ({
  ...s, album, lyrics: s.sections.flatMap((x) => x.lines || []).join("\n") })));
const released = songs.filter((s) => s.album !== UNRELEASED_ALBUM);
const shelf = songs.filter((s) => !bonus.ruthlessBar(s));
const byTitle = (t) => songs.find((s) => s.title === t);
const lineIndex = bonus.buildLineIndex(released), freq = bonus.buildWordFreq(released);
// A line the way it is sung without its backing vocals, worked out here rather than borrowed.
const bare = (l) => normalizeLyric(stripLyricBrackets(l)) || normalizeLyric(l);

/* ---------- The deals ---------- */

test("Redacted tapes over a short title word", () => {
  const song = byTitle("Mr. Perfectly Fine");
  let sung = 0;
  for (let seed = 0; seed < 60; seed++) {
    const p = bonus.buildRedactedPuzzle([song], freq, lineIndex, mulberry32(seed));
    for (const t of p.rows.flat()) if (t.key === "mr") { sung++; assert.ok(t.hide, "Mr. is under a strip"); }
  }
  assert.ok(sung > 0, "a verse that sings Mr. was dealt");
});

test("Then What never offers the answer's own line, or the anchor's other next line, with its ad-libs changed", () => {
  for (const title of ["This Love", "Holy Ground", "Robin", "Karma", "The Fate of Ophelia"]) {
    const song = byTitle(title), flat = bonus.songLines(song).map((x) => bare(x.line));
    for (let seed = 0; seed < 60; seed++) {
      const p = bonus.buildChainPuzzle([song], mulberry32(seed), 300, null, { cross: seed % 2 === 0 });
      if (!p) continue;
      let anchor = p.anchor.text;
      for (const pick of p.picks) {
        for (const c of pick.cards.filter((x) => !x.right)) {
          assert.notEqual(bare(c.text), bare(pick.answer.text), `${title}: ${c.text}`);
          flat.forEach((k, i) => {
            if (k === bare(anchor)) assert.notEqual(flat[i + 1], bare(c.text), `${title}: ${anchor} > ${c.text}`);
          });
        }
        anchor = pick.answer.text;
      }
    }
  }
});

test("a line both Bad Bloods sing is right under either title, whatever is shouted behind it", () => {
  const pair = ["Bad Blood", "Bad Blood (Remix)"].map(byTitle);
  let seen = 0;
  for (let seed = 0; seed < 400; seed++) {
    const p = bonus.buildNamePuzzle(pair, lineIndex, mulberry32(seed));
    const other = pair.find((s) => s.title !== p.song.title);
    if (!bonus.songLines(other).some((x) => bare(x.line) === bare(p.line))) continue;
    seen++;
    assert.deepEqual(p.also, [other.title], p.line);
  }
  assert.ok(seen > 0);
});

test("a cloud of equally sung words is written at the middle of the scale, not all at its smallest", async () => {
  // Word Cloud measures real glyphs, so it is given a canvas that measures and inks nothing.
  const ctx = { canvas: {}, measureText: (w) => ({ width: w.length * 10, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w.length * 10,
    actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 2, fontBoundingBoxAscent: 12, fontBoundingBoxDescent: 4 }),
    save() {}, restore() {}, translate() {}, rotate() {}, fillText() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
  const had = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const { cloudMarkup } = await import("../js/cloud.js");
    const ink = (words) => [...cloudMarkup(words, { width: 600, rng: () => 0.5 }).html.matchAll(/opacity:([\d.]+)/g)].map((m) => +m[1]);
    // Made up rather than a song's own: which songs sing fifteen words equally often moves with the word count.
    const spare = "passenger parking sidewalk doorway pavement headlights curtain porcelain lantern harbour".split(" ")
      .map((word) => ({ word, count: 2 }));
    assert.ok(ink(spare).every((o) => o > 0.8), "the whole cloud was inked as its faintest tail");
    const mixed = ink([{ word: "a", count: 9 }, { word: "b", count: 1 }]);
    assert.deepEqual(mixed, [1, 0.74], "a cloud with a head and a tail keeps both");
  } finally { globalThis.document = had; }
});

test("So Many Signs does not open on the title's own picture while it has another row", () => {
  const signs = json("signs.json");
  for (const title of ["cardigan", "the lakes"]) for (let seed = 0; seed < 40; seed++) {
    const { first, second } = bonus.signsPair(signs.songs[title], mulberry32(seed));
    assert.equal(second.kind, "T");
    assert.ok(!second.ids.every((id) => first.ids.includes(id)), `${title} turned over into nothing new`);
  }
  for (const [title, clues] of Object.entries(signs.songs)) {
    const title_ = clues.filter((c) => c[0] === "T");
    assert.ok(!title_.length || clues.some((c) => /[LS]/.test(c[0]) && !title_.some((t) => t[1].every((id) => c[1].includes(id)))) ||
      !clues.some((c) => /[LS]/.test(c[0])), `${title} can only open on its own title`);
  }
});

test("Only Here's panel marks the card's word and not its letters inside another word", () => {
  const marked = (line, key) => bonus.onlyRuns(line, key).map((r) => r.pre + (r.core ? `[${r.core}]` : "") + r.post).join("");
  assert.equal(marked("But you'll come back, you always do, you", "you"), "But you'll come back, [you] always do, [you]");
  assert.equal(marked("Say it's fine (fine)", "fine"), "Say it's [fine] ([fine])");
  const body = liftSource("../../js/app.js", "focusOnlyCard");
  assert.ok(/onlyRuns\(line, c\.key\)/.test(body) && !/highlightWord/.test(body), "the panel is marked by the card's own key");
});

test("Track by Track takes part of a title with its own ellipsis in it", () => {
  const index = bonus.buildTrackIndex(released);
  const cands = bonus.trackCandidates(bonus.buildAlbumSheet("Red", index));
  for (const typed of ["Back...Be Here", "back…be here", "be here", "Come Back...Be Here", "come back be here"])
    assert.ok(bonus.judgeTrack(typed, cands, "Come Back...Be Here").correct, typed);
  for (const album of STUDIO_ALBUMS) {
    const sheet = bonus.buildAlbumSheet(album, index), own = bonus.trackCandidates(sheet);
    for (const s of sheet.slots.filter((x) => !x.alt)) assert.ok(bonus.judgeTrack(s.title, own, s.title).correct, s.title);
  }
});

/* ---------- The judges ---------- */

function slipPage(title, real) {
  const song = byTitle(title);
  const { map } = bonus.readSlipSwaps({ [title]: json("slips.json")[title].filter((r) => normalizeLyric(r[3]) === real) }, [song]);
  return bonus.buildSlipPuzzle([song], map, lineIndex, () => 0);
}
function fix(page, typed) {
  let settled = null;
  const env = { settingsPauseActive: false, bonusLocked: false, slipFixing: true, bonusPuzzle: page,
    $: () => ({ value: typed }), bonusIndexes: () => ({ ctx: freq }), blankExact: bonus.blankExact, judgeBlank: bonus.judgeBlank,
    escapeHtml: (s) => s, settleBonusRound: (ok) => { settled = ok; } };
  lift(APP, "judgeFix", env).judgeFix();
  return settled;
}
test("Correct the Slip takes either word when the song sings the line both ways", () => {
  // "This night is sparklin', don't you let it go", and later "This night is flawless, ...".
  const page = () => slipPage("Enchanted", "flawless");
  assert.equal(page().realWord, "flawless");
  assert.equal(fix(page(), "flawless"), true);
  const other = page();
  assert.equal(fix(other, "sparkling"), true);
  assert.match(other.realLine, /sparklin/, "and the reveal quotes the line that was written");
  assert.equal(fix(page(), page().fakeWord), false);
  assert.equal(fix(page(), "golden"), false);
});

// judgeName over the real ranking, with the round screen's and the shelf's title lists.
function name(raw, { pool = shelf, answer = "Red", items = null, over = {} } = {}) {
  const titleIndex = new Map();
  for (const s of songs) { s._norm = normalizeTitle(s.title); s._aliasNorms = []; titleIndex.set(s._norm, s); }
  let detail = null;
  const el = { value: raw, classList: { add() {}, remove() {} } };
  const env = { settingsPauseActive: false, bonusLocked: false, bonusDdSteered: false, bonusEnterHeldFor: "", bonusGame: { id: "the-capitals" },
    bonusPuzzle: { song: byTitle(answer), album: byTitle(answer).album }, $: () => el, normalizeTitle, typedTitleKey: normalizeTitle, normalizeLyric, sungKey: bonus.sungKey,
    resolveTypedTitle: (r) => titleIndex.get(normalizeTitle(r)) || null, typedTitleSong: (k) => titleIndex.get(k) || null,
    allSongs: songs, bonusSuggestPool: () => pool, hideBonusDropdown() {}, renderBonusDropdown() {}, noteSessionSong() {}, unlock() {}, bonusTimed: () => false,
    baseTitleOf: (t) => t, secondCutCounts: () => false, otherCut: () => false, acronymSongs: () => [], escapeHtml: (s) => s, censor: (s) => s, signsTurned: false,
    settleBonusRound: (ok, d) => { detail = { ok, d }; }, ...over };
  const f = lift(APP, ["judgeName", "bonusRankMatches", "bonusDdMost", "bonusAllMatches", "songMatchScore", "titleMatchScore", "isSlipList", "enterTieOf"], env);
  env.bonusDdItems = items ? items.map(byTitle) : f.bonusRankMatches(raw);
  env.bonusDdIndex = env.bonusDdItems.length ? 0 : -1;
  f.judgeName();
  return { ...detail, env };
}
test("a whole title the suggestion list leaves off is the title handed in", () => {
  const records = new Set(Object.keys(json("secret-messages.json")));
  const pool = shelf.filter((s) => records.has(s.album));
  assert.match(name("Lover", { pool }).d, /wrote <b>Lover</);
  assert.match(name("us.").d, /wrote <b>us\.</, "a song off the shelf, over august");
  assert.equal(name("red").ok, true);
});

test("the version named on a Ruthless page is barred from coming round as a later one", () => {
  const [dealt, named] = ["All Too Well", "All Too Well (10 Minute Version)"].map(byTitle);
  const page = bonus.buildRuthlessPuzzle([dealt, named], () => 0, 1);
  const recent = [dealt.title];
  let settled = false;
  name(named.title, { over: { bonusGame: { id: "ruthless-game", timed: true }, bonusTimed: () => true, isRuthlessRun: () => true,
    bonusPuzzle: page, ruthlessShared: bonus.ruthlessShared, ruthlessShown: 1, bonusRecentSongs: recent,
    settleRuthless: () => { settled = true; } } });
  assert.ok(settled, "the twin counted");
  assert.equal(page.song, named);
  assert.deepEqual(recent, [dealt.title, named.title]);
});

test("Escape closes the suggestions, keeps the title, and Enter still takes the top match", () => {
  let hidden = 0, stopped = 0;
  const env = { bonusDdItems: [byTitle("cardigan")], bonusDdIndex: 0, isSlipList: () => false, hideBonusDropdown: () => { hidden++; } };
  const { bonusDropdownKey } = lift(APP, "bonusDropdownKey", env);
  // The browser empties a search field on Escape unless the key is stopped.
  assert.equal(bonusDropdownKey({ key: "Escape", preventDefault: () => { stopped++; } }), true);
  assert.deepEqual([hidden, stopped], [1, 1]);
  assert.match(name("cardig", { items: [] }).d, /wrote <b>cardigan</);
});

test("naming the other Bad Blood puts that version's own line and section on the page", () => {
  const remix = byTitle("Bad Blood (Remix)"), plain = byTitle("Bad Blood");
  const line = "So take a look what you've done (Hey)";
  assert.ok(bonus.songLines(remix).some((x) => x.line === line) && !bonus.songLines(plain).some((x) => x.line === line));
  const { ok, env } = name("Bad Blood", { answer: remix.title,
    over: { bonusGame: { id: "name-that-song" }, bonusPuzzle: { song: remix, line, label: "x", also: [plain.title] } } });
  assert.equal(ok, true);
  assert.equal(env.bonusPuzzle.song, plain);
  const at = bonus.songLines(plain).find((x) => x.line === env.bonusPuzzle.line);
  assert.ok(at, "the line is one the named version really has");
  assert.equal(env.bonusPuzzle.label, at.label);
});

/* ---------- The page and the endings ---------- */

test("quitting a Ruthless run with its last verdict up files the run", () => {
  const went = [];
  const run = (over) => lift(APP, ["armBonusQuit", "quitBonusGame", "bonusRunDecided", "bonusCanStop"], {
    $: () => ({ classList: { contains: () => true } }), settings: {}, BONUS_ROUNDS: 10, bonusTimed: (g) => !!g.timed,
    bonusGame: { id: "ruthless-game", timed: true }, bonusEnded: false, bonusLocked: true, bonusEndless: false, bonusDead: false,
    bonusRound: 10, bonusLog: Array(10).fill({}), leaveBonusGame: () => went.push("left"), nextBonusRound: () => went.push("results"), trackUnderWay: () => false, ...over,
  }).armBonusQuit();
  run({});
  run({ bonusRound: 4, bonusLog: Array(4).fill({}) });
  run({ bonusGame: { id: "track-by-track", timed: true }, bonusRound: 0, bonusLog: [] });
  assert.deepEqual(went, ["results", "left", "left"]);
});

test("a peeled strip is read out as its word", () => {
  const strip = () => { const attrs = { "aria-label": "peel a strip" }, on = new Set();
    return { attrs, dataset: {}, classList: { contains: (c) => on.has(c), add: (...c) => c.forEach((x) => on.add(x)) },
      querySelector: () => null, removeAttribute: (a) => { delete attrs[a]; } }; };
  const one = strip(), two = strip();
  const body = { querySelectorAll: () => [one, two], querySelector: () => null };
  const fns = lift(APP, ["peelTape", "liftTape", "revealRedacted"], { bonusLocked: false, redactPeeled: 0, bonusPuzzle: {},
    $: (id) => (id === "bonusPlayBody" ? body : null), REDACT_MIN_POINTS: 1, bonusPagePoints: () => 6 });
  fns.peelTape(one);
  assert.equal(one.attrs["aria-label"], undefined);
  assert.equal(two.attrs["aria-label"], "peel a strip");
  fns.revealRedacted();
  assert.equal(two.attrs["aria-label"], undefined);
});

test("a Then What pick is read out by its place and no price, since every one pays the same", () => {
  const label = (chainStep) => {
    let said = "";
    lift(APP, "renderChainPips", { $: () => ({ setAttribute: (_, v) => { said = v; } }), bonusPuzzle: {}, CHAIN_PICKS: 4,
      chainTaken: [], chainStep }).renderChainPips();
    return said;
  };
  assert.equal(label(1), "pick 2 of 4");
  assert.equal(label(4), "all 4 picks made");
});

test("the one-page slice of a long endless run is called one page", () => {
  const src = liftSource(APP, "endBonusRun");
  const at = src.indexOf("const sliceLabel = "), code = src.slice(at, src.indexOf("let shown = ", at));
  const label = new Function("slices", "bonusLog", "list", `${code}; return sliceLabel(list);`);
  const log = Array.from({ length: 21 }, (_, i) => ({ n: i + 1 }));
  assert.equal(label(3, log, log.slice(0, 1)), "page 1 of 21");
  assert.equal(label(3, log, log.slice(11)), "pages 12–21 of 21");
  assert.equal(label(1, log.slice(0, 10), log.slice(0, 10)), "the run, page by page");
});
