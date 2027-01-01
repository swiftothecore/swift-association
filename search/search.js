"use strict";
// Swift to the Lyric: the lyrics searcher. Reuses the game's matching core
// (../js/match.js), helpers (../js/util.js), and album data (../js/config.js) so a
// search returns exactly the lines the game would count as a match. Loads songs.json
// itself and works off the structured `sections` (label + lines) so every hit knows
// its section and per-section line number without re-parsing strings.
import { escapeHtml, censorText, formerReading, fuzzySubstringRatio, paperTextInk, swappedNeighbours, versionFamilies } from "../js/util.js";
import "../js/credential-guard.js";
import {
  boundedWordBody,
  canonicalMatchText,
  exactWordBody,
  plainWords,
  variantBody,
} from "../js/match.js";
import { ALBUM_COLORS, CB_ALBUM_COLORS, FOUND_KEY, SEARCH_KEY, SETTINGS_KEY, UNRELEASED_ALBUM } from "../js/config.js";
import { canShare, canSharePictures, shareOrCopy, sharePicture, SITE_URL } from "../js/share.js";
import { HEART_HANDS_SVG } from "../js/hearthands.js";
import { copyPng, downloadPng, fontFaceCss } from "../js/pictureframe.js";
import { mayPrint, wordPng, wordRows, wordSays } from "./wordpicture.js";
import { addressTerm, cardSlug, cardWords, HOME_LINE, HOME_TITLE, wordLine, wordTitle } from "./cards.js";
import { dealDay, dayKeyIn, tagSVG } from "../js/lyricday.js";
import { initSnow } from "./snow.js";

let notebookSettings = readNotebookSettings();
function readNotebookSettings() {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; }
  catch (_) { return {}; }
}
function albumColor(album) {
  return (notebookSettings.colorBlindAlbums ? CB_ALBUM_COLORS : ALBUM_COLORS)[album] || "#999";
}
function displayText(text) {
  return censorText(text, notebookSettings.censorExplicit === true);
}
function reducedMotion() {
  const { reduceMotion, animSpeed } = document.documentElement.dataset;
  return reduceMotion === "on" || animSpeed === "instant";
}

const $ = (id) => document.getElementById(id);
// A finger, not a mouse. Focusing the field there brings the keyboard up over the results, so on a
// phone only a tap on the field itself does it.
const onTouch = () => !!window.matchMedia?.("(pointer: coarse)").matches;
const FUZZY_MIN = 0.78;          // token similarity needed for a fuzzy hit (0..1)
const FUZZY_FOUR_MIN = 0.75;     // one edit in a four-letter word, e.g. lobe -> love
const FUZZY_SWAP_MIN_LENGTH = 4; // adjacent swaps, e.g. lvoe -> love; shorter is too broad
const RECENT_MAX = 8;     // how many recent searches to keep
// The share button's resting wording. Decided once: whether the OS share sheet exists
// can't change under us, and #counter re-renders on every search, so this has to be
// settled while building that markup.
const SHARE_LABEL = canShare() ? "share link" : "copy link";
const SHARE_TITLE = canShare() ? "Share a link to this search" : "Copy a shareable link to this search";

// Divider stock ranges from midnight blue to pale ice. Choose its printed ink by contrast.
function albumTabInk(color) {
  const linear = (value) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (hex) => {
    const rgb = hex.slice(1).match(/../g).map((part) => linear(parseInt(part, 16)));
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  };
  const background = luminance(/^#[0-9a-f]{6}$/i.test(color) ? color : "#999999");
  const contrast = (hex) => {
    const ink = luminance(hex);
    return (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05);
  };
  const ink = contrast("#2b2722") >= contrast("#fff8ec") ? "#2b2722" : "#fff8ec";
  if (contrast(ink) >= 4.5) return ink;
  return contrast("#000000") >= contrast("#ffffff") ? "#000000" : "#ffffff";
}

let SONGS = [];                  // flat: { title, album, sections:[{label, lines}] }
let FAMILY = new Map();          // song -> the song its other cuts belong to (versionFamilies)
const ALBUM_INDEX = new Map();   // album name -> release order (from songs.json order)
const PROMPT_WORDS = new Set();  // words.json (lowercased): only these can "play in the game"
let dealtWords = [];             // and as they are spelled

// Section TYPES present in the data (for the structural filter), in a sensible order.
const SECTION_ORDER = ["(intro)", "Intro", "Verse", "Pre-Chorus", "Chorus", "Post-Chorus",
  "Refrain", "Hook", "Bridge", "Outro", "Interlude", "Spoken", "Breakdown", "Coda"];
let SECTION_TYPES = [];

// `terms` are committed search chips (AND-ed together); `q` is the live, not-yet-committed
// word in the input. A line must hold every active term to count as a hit.
const state = { q: "", terms: [], mode: "stem", grouped: true, section: "any", pos: "any" };

/* ---------- persistence (shared-origin localStorage) ----------
   We remember the two "how to search" preferences (match mode + layout) across visits,
   the one thing the popular competitor explicitly doesn't. The content filters
   (section/position) are deliberately NOT persisted: a sticky filter silently hiding
   results on the next visit is a trap. Both still travel in the deep-link hash. */
function loadStore() {
  try {
    const value = JSON.parse(localStorage.getItem(SEARCH_KEY));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (e) { return {}; }
}
function saveStore(o) {
  try { localStorage.setItem(SEARCH_KEY, JSON.stringify(o)); } catch (e) { /* private mode / full disk */ }
}
function applyPrefs() {
  const s = loadStore();
  if (["stem", "exact", "fuzzy", "contains"].includes(s.mode)) state.mode = s.mode;
  if (s.view === "flat") state.grouped = false;
  else if (s.view === "grouped") state.grouped = true;
}
// Only the one just chosen: a link carries a mode and a layout of its own, and saving both put
// the link's over a preference the player had not touched.
function savePrefs(chosen) {
  const s = loadStore();
  if (chosen !== "view") s.mode = state.mode;
  if (chosen !== "mode") s.view = state.grouped ? "grouped" : "flat";
  saveStore(s);
}

function getRecent() {
  const r = loadStore().recent;
  if (!Array.isArray(r)) return [];
  return r.map((entry) => {
    if (Array.isArray(entry)) return entry.map((term) => String(term).trim()).filter(Boolean);
    if (entry && Array.isArray(entry.terms)) return entry.terms.map((term) => String(term).trim()).filter(Boolean);
    // Legacy entries were one space-delimited string. Keep their old interpretation;
    // new entries are arrays, which can distinguish one phrase from several AND terms.
    return typeof entry === "string" ? entry.trim().split(/\s+/).filter(Boolean) : [];
  }).filter((terms) => terms.length);
}
// Whether the live query was last reached by deleting letters. Only that walk is the backspace
// trail below: a search typed out afresh, committed or picked from the list is a search of its
// own even when it is a prefix of the newest entry ("love" after "lover").
let trimming = false;
// Record a settled query. Collapsing entries that are a prefix of the new one folds the
// keystroke trail ("lov" → "love") into a single entry without a debounce timer.
function pushRecent(rawTerms) {
  const terms = rawTerms.map((term) => String(term).trim()).filter(Boolean);
  if (!terms.length || terms.every((term) => term.length < 2)) return;
  const lower = terms.map((term) => canonicalMatchText(term).toLowerCase());
  const s = loadStore();
  const prior = getRecent();
  // Backspacing walks the same trail the other way ("love" → "lov" → "lo"). A query that is a
  // prefix of the newest entry is that trail, not a search of its own.
  const newest = prior[0] && prior[0].map((term) => canonicalMatchText(term).toLowerCase());
  if (trimming && newest && newest.length === lower.length &&
      newest.slice(0, -1).every((term, i) => term === lower[i]) &&
      newest[newest.length - 1].startsWith(lower[lower.length - 1])) return;
  const recent = prior.filter((entry, at) => {
    const old = entry.map((term) => canonicalMatchText(term).toLowerCase());
    const same = old.length === lower.length && old.every((term, i) => term === lower[i]);
    // Only the newest entry can be the trail this query was typed along. "rain" three
    // searches back is a search of its own, and searching "rainbow" must not erase it.
    const typedPrefix = at === 0 && old.length === lower.length && old.length > 0 &&
      old.slice(0, -1).every((term, i) => term === lower[i]) &&
      lower[lower.length - 1].startsWith(old[old.length - 1]);
    return !same && !typedPrefix;
  });
  recent.unshift(terms);
  s.recent = recent.slice(0, RECENT_MAX);
  saveStore(s);
}
function clearRecent() {
  const s = loadStore();
  delete s.recent;
  saveStore(s);
}

/* ---------- data ---------- */
async function loadData() {
  // Both asked for at once: one after the other cost a slow connection a second round trip.
  const wordList = fetch("../data/words.json").then((wr) => (wr.ok ? wr.json() : [])).catch(() => []);
  const res = await fetch("../data/songs.json");
  if (!res.ok) throw new Error("Failed to load songs.json");
  const grouped = await res.json();
  grouped.forEach((g, i) => ALBUM_INDEX.set(g.album, i));
  // The prompt-word list the game plays from: gates the "play this word" link so it
  // only appears for words a round can actually start on. A miss is non-fatal: the game
  // re-validates and silently ignores an unknown ?word=, so a stale list never breaks play.
  dealtWords = await wordList;
  for (const w of dealtWords) PROMPT_WORDS.add(String(w).toLowerCase());
  SONGS = grouped.flatMap(({ album, songs }) =>
    songs.map((s) => ({ title: s.title, album, sections: Array.isArray(s.sections) ? s.sections : [], former: formerReading(s) }))
  );
  FAMILY = versionFamilies(SONGS);
  lineTokenCache.clear();
  apostrophes = null;
  lastSearch = null;
  const set = new Set();
  for (const s of SONGS) for (const sec of s.sections) set.add(sectionType(sec.label));
  SECTION_TYPES = SECTION_ORDER.filter((t) => set.has(t))
    .concat([...set].filter((t) => !SECTION_ORDER.includes(t)).sort());
}

/* ---------- search ---------- */
function sectionName(label) { return label && label.trim() ? label : "(intro)"; }
// The bare section TYPE (drop the trailing number): "Verse 1" -> "Verse", "" -> "(intro)".
function sectionType(label) {
  const t = (label || "").replace(/\s*\d+\s*$/, "").trim();
  return t || "(intro)";
}

// Per-section display labels, disambiguating repeats ("Chorus (2)") so a hit's
// location is unambiguous when a section type recurs in a song.
function sectionDisplays(song) {
  const totals = {};
  for (const sec of song.sections) { const n = sectionName(sec.label); totals[n] = (totals[n] || 0) + 1; }
  const seen = {};
  return song.sections.map((sec) => {
    const n = sectionName(sec.label);
    seen[n] = (seen[n] || 0) + 1;
    return totals[n] > 1 ? `${n} ${seen[n]}` : n;
  });
}

function makeHit(sec, si, li, label, html) {
  const lines = sec.lines || [];
  return {
    sectionLabel: label,
    sectionIndex: si,
    lineNo: li + 1,                                  // per-section, 1-based
    html,
    prev: li > 0 ? lines[li - 1] : null,
    next: li < lines.length - 1 ? lines[li + 1] : null,
  };
}

// Wrap a set of match ranges in <mark> (used by fuzzy, which locates its tokens by
// similarity rather than regex). Ranges may arrive unsorted or overlapping.
function markRanges(line, ranges) {
  // Mask the complete line before slicing so a highlight cannot split a censored word.
  // censorText preserves length, leaving every original match offset intact.
  line = displayText(line);
  // An overlap goes to the range listed first, so a caller can rank its marks.
  const kept = [];
  for (const r of ranges) {
    if (r.start < 0 || kept.some((k) => r.start < k.start + k.len && k.start < r.start + r.len)) continue;
    kept.push(r);
  }
  const sorted = kept.sort((a, b) => a.start - b.start);
  let html = "", pos = 0;
  for (const r of sorted) {
    html += escapeHtml(line.slice(pos, r.start)) + "<mark>" +
      escapeHtml(line.slice(r.start, r.start + r.len)) + "</mark>";
    pos = r.start + r.len;
  }
  return html + escapeHtml(line.slice(pos));
}

// Two terms can share a word ("love" beside "love story"), and the line is marked from the start
// of the first to the end of the last. Marked apart, one of them lost the shared word's run.
function joinOverlaps(ranges) {
  const joined = [];
  for (const { start, len } of ranges.slice().sort((a, b) => a.start - b.start)) {
    const last = joined[joined.length - 1];
    if (last && start < last.start + last.len) last.len = Math.max(last.len, start + len - last.start);
    else joined.push({ start, len });
  }
  return joined;
}

// Highlight every occurrence of every term (stem/exact). Mirrors the game's highlightWord:
// prefer the exact word when the line holds it, else the stem variants, so "babe" never
// circles "baby".
function highlightTerms(printed, query, extra = []) {
  const line = unaccented(printed);
  // Locate matches before escaping so punctuation still matches and entity names
  // such as "amp" cannot become spurious highlights inside escaped text.
  const found = query.terms.flatMap((t) => {
    const body = query.mode === "exact" || t.exactRx.test(line) ? t.exactBody : t.variantBody;
    let rx = query.highlights.get(body);
    if (!rx) {
      rx = new RegExp(boundedWordBody("(" + body + ")"), "giu");
      query.highlights.set(body, rx);
    }
    return [...line.matchAll(rx)].map((m) => ({ start: m.index, len: m[0].length }));
  });
  return markRanges(printed, joinOverlaps(extra.concat(found)));
}

// A lyric's accents folded away, so "cafe" and "patron" find café and Patrón, as an unaccented
// title names Déjà Vu in the game. One letter for one letter, so every match found in the folded
// line marks the same place in the line as printed.
const unaccented = (line) => line.replace(/[\u00c0-\u00ff]/g, (c) => c.normalize("NFD")[0]);

const WORD_TOKEN_RE = /[\p{L}\p{M}\p{N}]+(?:['’‘][\p{L}\p{M}\p{N}]+)*/gu;
const comparableToken = (text) => unaccented(canonicalMatchText(text).normalize("NFC")).toLowerCase();

// Only catalogue lines enter this cache; arbitrary queries cannot grow it.
// Original offsets and lengths stay alongside normalized text for exact highlighting.
const lineTokenCache = new Map();
function tokensForLine(line) {
  let tokens = lineTokenCache.get(line);
  if (!tokens) {
    tokens = [...line.matchAll(WORD_TOKEN_RE)].map((m) => ({
      start: m.index, len: m[0].length, text: comparableToken(m[0]),
    }));
    lineTokenCache.set(line, tokens);
  }
  return tokens;
}

// The query as fuzzy compares it: cut into words exactly the way a line is (letters and inner
// apostrophes), so "Mr." is held against "mr" and "ooh-ooh" against "ooh ooh". Kept whole, its
// punctuation sat in the comparison against lines that had none, and fuzzy found nothing for
// queries the exact mode answers. A "$" reads as the "s" it stands for, as in titles.
function fuzzyQuery(term) {
  return [...comparableToken(term).replace(/\$/g, "s").matchAll(WORD_TOKEN_RE)]
    .map((m) => m[0]).join(" ");
}

// A phrase as stem and exact look for it: a line remembered is typed without its commas and quotes
// ("baby just say yes"), so between two words any punctuation will do.
const BETWEEN_WORDS = "[^\\p{L}\\p{M}\\p{N}_]+";
function phraseBody(ql, lastBody) {
  const words = ql.split(" ");
  const last = words.pop();
  const alone = !words.length;
  const spelt = (word, body) => `(?:${[body(word), ...withApostrophes(word, alone).map(exactWordBody)].join("|")})`;
  return [...words.map((word) => spelt(word, exactWordBody)), spelt(last, lastBody)].join(BETWEEN_WORDS);
}

// "dont" and "im" are "don't" and "I'm" typed in a hurry, as the game reads them in a sung line. A
// word searched for on its own that is sung as it stands ("well", "were") means itself; inside a
// phrase ("its me hi") the words round it say which is meant, so either will do.
let apostrophes = null;   // { sung: the words sung without one, marked: "dont" -> ["don't"] }
function withApostrophes(word, alone) {
  if (!apostrophes) {
    const sung = new Set(), marked = new Map();
    for (const song of SONGS) for (const sec of song.sections) for (const line of sec.lines || []) {
      for (const [token] of line.matchAll(WORD_TOKEN_RE)) {
        const spelling = comparableToken(token), flat = spelling.replace(/'/g, "");
        if (flat === spelling) { sung.add(flat); continue; }
        if (!marked.has(flat)) marked.set(flat, new Set());
        marked.get(flat).add(spelling);
      }
    }
    apostrophes = { sung, marked };
  }
  return alone && apostrophes.sung.has(word) ? [] : [...(apostrophes.marked.get(word) || [])];
}

function prepareSearch(terms, mode) {
  return {
    mode, highlights: new Map(),
    terms: terms.map((term) => {
      // Contains reads the query the way fuzzy does, for the same reason: a line's words are
      // held with their punctuation stripped, so "mr." or "(oh)" kept whole never sat inside one.
      const ql = mode === "fuzzy" || mode === "contains" ? fuzzyQuery(term)
        : plainWords(comparableToken(term));
      if (mode === "fuzzy" || mode === "contains") {
        return { ql, minimum: ql.length === 4 ? FUZZY_FOUR_MIN : FUZZY_MIN, scores: new Map() };
      }
      const exactBody = phraseBody(ql, exactWordBody);
      const looseBody = mode === "exact" ? exactBody : phraseBody(ql, variantBody);
      return {
        rangeRx: new RegExp(boundedWordBody(looseBody), "giu"),
        exactBody, exactRx: new RegExp(boundedWordBody(exactBody), "iu"),
        variantBody: looseBody,
      };
    }),
  };
}

// Every fuzzy token range for one term in a line. Four-letter words explicitly allow
// one edit, while three-letter words keep the normal bar so fuzzy mode does not turn a
// short prompt into most of the dictionary. Adjacent swaps are handled as one typo.
// A phrase ("love story") is held against runs of as many consecutive words as it has, so a
// line only ever matches it as a phrase: one word at a time, a two-word query was never within
// two letters of any single word, and fuzzy mode found nothing for a phrase every other mode finds.
function fuzzyTermRanges(line, term) {
  const { ql, minimum, scores } = term;
  const ranges = [];
  const tokens = tokensForLine(line);
  const n = ql.split(" ").filter(Boolean).length || 1;
  for (let i = 0; i + n <= tokens.length; i++) {
    const first = tokens[i], last = tokens[i + n - 1];
    const text = n === 1 ? first.text : tokens.slice(i, i + n).map((t) => t.text).join(" ");
    if (text.length < 2 || Math.abs(text.length - ql.length) > 2) continue;
    let score = scores.get(text);
    if (score === undefined) {
      const swapped = ql.length >= FUZZY_SWAP_MIN_LENGTH && swappedNeighbours(ql, text);
      score = swapped ? 1 : fuzzySubstringRatio(ql, text, minimum);
      scores.set(text, score);
    }
    if (score >= minimum) ranges.push({ start: first.start, len: last.start + last.len - first.start, score });
  }
  return ranges;
}

// Substring ("letters inside a word") match: the query letters appearing consecutively
// anywhere inside a single word: test in pro⟨test⟩ed. This is deliberately NOT a game-valid
// match (the game only counts whole words and their forms), so it's a wordplay/curiosity
// tool and the UI labels it as such. It returns just the matched letters' range (not the
// whole word) so the mark is tight.
// A phrase is held against runs of as many consecutive words as it has, the way fuzzy holds
// one, so "ove sto" sits inside "love story". Scoped to single tokens, a query with a space in
// it could never match at all, and the loosest mode found nothing for a phrase stem and exact
// both find. A run only claims a match that starts in its first word and ends in its last, so
// each occurrence is counted by exactly one run.
function containsTermRanges(line, term) {
  const { ql } = term;
  const ranges = [];
  if (!ql) return ranges;   // all punctuation ("--"): an empty needle sits inside every word
  const tokens = tokensForLine(line);
  const n = ql.split(" ").length;
  for (let i = 0; i + n <= tokens.length; i++) {
    const first = tokens[i], last = tokens[i + n - 1];
    const text = n === 1 ? first.text : tokens.slice(i, i + n).map((t) => t.text).join(" ");
    const lastFrom = text.length - last.text.length;   // where the last word starts in `text`
    let from = 0;
    while (from <= text.length - ql.length) {
      const idx = text.indexOf(ql, from);
      if (idx < 0 || idx >= first.text.length) break;
      const end = idx + ql.length;
      if (end > lastFrom) ranges.push({ start: first.start + idx, len: last.start + end - lastFrom - (first.start + idx), score: 1 });
      from = idx + 1;
    }
  }
  return ranges;
}

// Position filter against a single range ("starts the line" / "ends the line" = only
// non-letters before / after it). With several terms it judges the first term's match.
function passesPosition(line, range) {
  if (state.pos === "start") return /^[^\p{L}\p{M}\p{N}]*$/u.test(line.slice(0, range.start));
  if (state.pos === "end") return /^[^\p{L}\p{M}\p{N}]*$/u.test(line.slice(range.start + range.len));
  return true;
}

function regexTermRanges(line, term) {
  // Asked first because matchAll copies the regex, and most lines hold no match at all.
  term.rangeRx.lastIndex = 0;
  if (!term.rangeRx.test(line)) return [];
  term.rangeRx.lastIndex = 0;
  return [...line.matchAll(term.rangeRx)].map((m) => ({ start: m.index, len: m[0].length, score: 1 }));
}

function termRanges(line, term, mode) {
  if (mode === "fuzzy") return fuzzyTermRanges(line, term);
  if (mode === "contains") return containsTermRanges(line, term);
  return regexTermRanges(line, term);
}

// Prefer the strongest match, but apply the structural position filter to all possible
// occurrences of the first term before choosing one. This lets "love is love" qualify
// for an end-of-line search even though its first occurrence is in the middle.
function chooseRange(line, candidates, enforcePosition) {
  const eligible = enforcePosition ? candidates.filter((r) => passesPosition(line, r)) : candidates;
  return eligible.reduce((best, r) => !best || r.score > best.score ? r : best, null);
}

// One song's hits for an AND-list of terms: a line counts only if EVERY term matches it
// (each per the active mode). Section filter is applied once per section; the position
// filter against the first term's match.
function searchSong(song, terms, mode, query = prepareSearch(terms, mode)) {
  const hits = [];
  const disp = sectionDisplays(song);
  const inSection = (sec) => state.section === "any" || sectionType(sec.label) === state.section;
  // The line marked up if it answers the search, or null.
  const lineHTML = (printed) => {
    const line = unaccented(printed);
    let ranges = [];
    const marks = [];
    for (let i = 0; i < terms.length; i++) {
      const candidates = termRanges(line, query.terms[i], mode);
      const range = chooseRange(line, candidates, i === 0 && state.pos !== "any");
      if (!range) { ranges = null; break; }
      ranges.push(range);
      // Every occurrence is marked, as stem and exact mark every one: "love, love, love"
      // under fuzzy "lvoe" used to light only the first. The chosen range goes first so
      // it wins an overlap with a weaker candidate.
      marks.push(range, ...candidates.filter((r) => r !== range));
    }
    if (!ranges) return null;
    return mode === "fuzzy" || mode === "contains"
      // With a position filter on, the form that passed it is marked even when the line also
      // holds the exact word elsewhere ("dream ... dreams" ending the line).
      ? markRanges(printed, joinOverlaps(ranges).concat(marks))
      : highlightTerms(printed, query, state.pos !== "any" ? [ranges[0]] : []);
  };
  song.sections.forEach((sec, si) => {
    if (!inSection(sec)) return;
    (sec.lines || []).forEach((printed, li) => {
      const html = lineHTML(printed);
      if (html !== null) hits.push(makeHit(sec, si, li, disp[si], html));
    });
  });
  // A line she has since rewritten, listed once after the ones she sings now, however often the
  // section comes round, and labelled so it can't be taken for the current lyric.
  for (const { section, line, entry } of song.former ? song.former.changed : []) {
    const sec = song.former.sections[section];
    const html = inSection(sec) ? lineHTML(sec.lines[line]) : null;
    if (html !== null) hits.push({ ...makeHit(sec, section, line, sectionName(sec.label), html), former: entry });
  }
  return hits;
}

// The terms to search: committed chips plus the live input if it's a usable (2+ char) word.
function activeTerms() {
  const live = state.q.trim();
  const terms = state.terms.slice();
  if (live.length >= 2 && !terms.some((t) => t.toLowerCase() === live.toLowerCase())) terms.push(live);
  return terms;
}

// Narrate the live match/layout combination in plain English (empty before there's a word
// to describe, so the pristine start screen stays uncluttered). Deliberately does NOT
// enumerate stem forms: the matcher over-generates non-words, so we describe, not list.
function renderExplain() {
  const el = $("explain");
  if (!el) return;
  const terms = activeTerms();
  if (!terms.length) { el.innerHTML = ""; return; }
  const layout = state.grouped ? "grouped by album" : "as one flat list";
  // "contains" surfaces lines the game would NOT count (letters buried inside other words), so
  // it carries an honest caveat that these aren't game-valid word matches.
  const caveat = state.mode === "contains" ? ` <span class="sx-explain-note">not game word matches</span>` : "";
  if (terms.length > 1) {
    const modeWord = state.mode === "exact" ? "exact words"
      : state.mode === "fuzzy" ? "typos allowed"
      : state.mode === "contains" ? "letters inside words" : "word forms included";
    el.innerHTML = `Lines holding all <b>${terms.length}</b> words (${modeWord}) &middot; ${layout}.${caveat}`;
    return;
  }
  const w = escapeHtml(terms[0]);
  const how = state.mode === "exact" ? `Matching the exact word <b>${w}</b> only`
    : state.mode === "fuzzy" ? `Matching <b>${w}</b> and close misspellings`
    : state.mode === "contains" ? `Finding the letters <b>${w}</b> anywhere inside a word`
    : `Matching <b>${w}</b> plus its word forms`;
  el.innerHTML = `${how} &middot; ${layout}.${caveat}`;
}

// Retain only the latest result. Layout changes still run the normal renderer and
// its side effects, but do not search every lyric again.
let lastSearch = null;
let searchTimer = null;   // the pause after a keystroke, before the search it asked for
function runSearch() {
  clearTimeout(neverSangTimer);
  clearTimeout(searchTimer);   // this is that search: left to run, it drew every result a second time
  keepSearch();
  wearWord();
  renderChips();
  renderExplain();
  const terms = activeTerms();
  if (!terms.length) { lastSearch = null; renderInitial(state.q.trim()); return; }
  const key = JSON.stringify([terms, state.mode, state.section, state.pos]);
  if (lastSearch && lastSearch.songs === SONGS && lastSearch.key === key) {
    render(terms, lastSearch.groups);
    return;
  }
  const query = prepareSearch(terms, state.mode);
  const groups = [];
  for (const song of SONGS) {
    const hits = searchSong(song, terms, state.mode, query);
    if (hits.length) groups.push({ song, hits });
  }
  groups.sort((a, b) =>
    (ALBUM_INDEX.get(a.song.album) - ALBUM_INDEX.get(b.song.album)) || a.song.title.localeCompare(b.song.title));
  lastSearch = { songs: SONGS, key, groups };
  render(terms, groups);
}

/* ---------- multi-term chips ---------- */
function renderChips() {
  $("chips").innerHTML = state.terms.map((t, i) =>
    `<span class="sx-chip"><span class="sx-chip-label">${escapeHtml(t)}</span><button type="button" class="sx-chip-x" data-i="${i}" aria-label="Remove ${escapeHtml(t)}">&times;</button></span>`).join("");
  $("q").placeholder = state.terms.length ? "and another word…" : "search the lyrics…";
  updateClear();
}
// Show the clear cross only when there's a live word or a committed chip to clear.
function updateClear() {
  const c = $("clear");
  if (c) c.hidden = !($("q").value || state.terms.length);
}
function commitTerm() {
  const t = state.q.trim();
  if (t.length < 2) return;
  trimming = false;
  if (!state.terms.some((x) => x.toLowerCase() === t.toLowerCase())) state.terms.push(t);
  state.q = ""; $("q").value = "";
  runSearch();
}
function removeTermAt(i) { state.terms.splice(i, 1); runSearch(); if (onTouch()) restFocus(); else $("q").focus(); }
// The button tapped went with the word it took off, and the search line would bring the keyboard up over
// what was found. The page itself holds the focus instead: on nothing at all, a screen reader starts
// again from the top. Only ever picked up off the floor, so a Backspace in the line keeps the line.
function restFocus() {
  if (document.activeElement && document.activeElement !== document.body) return;
  document.querySelector(".sx-chip-x, #counter:not(:empty), #results")?.focus({ preventScroll: true });
}
// Apply an unambiguous term array. One term stays editable even when it is a phrase;
// two or more terms become AND chips.
function applyTerms(rawTerms, syncInput = true) {
  const terms = rawTerms.map((term) => String(term).trim()).filter(Boolean);
  if (terms.length > 1) { state.terms = terms; state.q = ""; }
  else { state.terms = []; state.q = terms[0] || ""; }
  if (syncInput) $("q").value = state.q;
}
// Legacy links and stored strings used spaces as separators, so preserve that meaning.
function applyQueryString(s, syncInput = true) {
  applyTerms(String(s || "").trim().split(/\s+/).filter(Boolean), syncInput);
}

function applyRecent(raw) {
  trimming = false;
  try { applyTerms(JSON.parse(raw)); }
  catch (e) { applyQueryString(raw); }
}

/* ---------- render ---------- */
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

function renderInitial(q) {
  pinnedAlbum = null;
  clearIsolate();
  $("counter").innerHTML = "";
  $("bar").innerHTML = "";
  $("barlabel").innerHTML = "";
  $("concord").innerHTML = "";
  renderRail([]);
  LAST_COUNTS = null;
  setEraTint(null);
  const msg = q.length === 1
    ? "Keep going, type at least two letters."
    : `Type a word to search every lyric line across ${SONGS.length} songs.`;
  const recent = getRecent();
  const recentHTML = recent.length
    ? `<div class="sx-recent"><div class="sx-recent-head">recent searches` +
      `<button type="button" class="sx-recent-clear" id="recentClear">clear</button></div>` +
      `<div class="sx-recent-list">` +
      recent.map((terms) => {
        const label = terms.join(" + ");
        return `<button type="button" class="sx-recent-item" data-terms="${escapeHtml(JSON.stringify(terms))}">${escapeHtml(label)}</button>`;
      }).join("") +
      `</div></div>`
    : "";
  $("results").innerHTML = `<p class="sx-hint">${escapeHtml(msg)}</p>` + recentHTML;
}

// Lines-per-album for the current result set; drives both the rainbow bar and the
// concordance breakdown, so they always agree.
function albumLineCounts(groups) {
  const counts = new Map();
  for (const g of groups) counts.set(g.song.album, (counts.get(g.song.album) || 0) + g.hits.length);
  return counts;
}
// The album holding the most matching lines (drives the era wash + leads the concordance).
function topAlbum(counts) {
  return [...counts.entries()].sort((a, b) => (b[1] - a[1]) || (ALBUM_INDEX.get(a[0]) - ALBUM_INDEX.get(b[0])))[0];
}
// Tint the notebook's binding edge toward an album's colour for the current search (null clears it).
function setEraTint(color) { document.body.style.setProperty("--era", color || "transparent"); }

// The per-album line counts of the current result set, kept so the bar/legend hover read-out
// can name a count without recomputing. Cleared whenever there are no results.
let LAST_COUNTS = null;

// A clicked colour locks the isolation to one album, so it survives mouse-out (hovering another
// colour still previews it, then reverts to the lock on leave). Cleared by clicking that colour
// again, clicking away from the bar, or running a new search. null = nothing locked.
let pinnedAlbum = null;

// Restore isolation after a hover ends: fall back to the locked album, or clear if nothing is
// locked.
function leaveIsolate() {
  if (pinnedAlbum) isolateAlbum(pinnedAlbum);
  else clearIsolate();
}

function syncPinnedAlbumControls() {
  for (const el of document.querySelectorAll("#concord .sx-leg[data-album]")) {
    el.setAttribute("aria-pressed", String(el.dataset.album === pinnedAlbum));
  }
}

function togglePinnedAlbum(al) {
  pinnedAlbum = pinnedAlbum === al ? null : al;
  if (pinnedAlbum) isolateAlbum(pinnedAlbum);
  else clearIsolate();
  syncPinnedAlbumControls();
}

// Brushing: isolate one album across the results (grouped blocks or flat rows), fading the
// rest, and name it in the read-out under the bar. Reversed by clearIsolate on mouse-out.
// Name an album in the read-out under the bar, with its line count when known.
function barReadout(al) {
  const label = $("barlabel");
  if (!label) return;
  const c = LAST_COUNTS ? LAST_COUNTS.get(al) : null;
  label.innerHTML = `<b>${escapeHtml(al)}</b>${c != null ? " &middot; " + plural(c, "line") : ""}`;
}

// Hover preview: grey the OTHER bar colours down and name the album, but leave the results
// alone. Actually hiding the other albums is reserved for a click (isolateAlbum). A locked
// album keeps its ring while it (or nothing) is previewed.
function previewAlbum(al) {
  const bar = $("bar");
  if (bar) {
    bar.classList.add("sx-iso");
    bar.classList.toggle("sx-locked", pinnedAlbum === al);
    for (const el of bar.querySelectorAll("[data-album]")) el.classList.toggle("sx-lit", el.dataset.album === al);
  }
  barReadout(al);
}

// Full isolation (on click): the bar preview PLUS hiding every other album from the results,
// leaving only this one. Reversed by clearIsolate.
function isolateAlbum(al) {
  previewAlbum(al);
  const results = $("results");
  if (!results) return;
  results.classList.add("sx-iso");
  for (const el of results.querySelectorAll("[data-album]")) el.classList.toggle("sx-lit", el.dataset.album === al);
}
function clearIsolate() {
  const results = $("results");
  if (!results) return;
  results.classList.remove("sx-iso");
  for (const el of results.querySelectorAll(".sx-lit")) el.classList.remove("sx-lit");
  const bar = $("bar");
  if (bar) {
    bar.classList.remove("sx-iso", "sx-locked");
    for (const el of bar.querySelectorAll(".sx-lit")) el.classList.remove("sx-lit");
  }
  const label = $("barlabel");
  if (label) label.textContent = label.dataset.hint || "";
  syncPinnedAlbumControls();
}

// The index journal on the screen edge is a permanent desk prop; this only fills or empties
// its flags. A flag per album, stuck between the pages, ordered as the (grouped) results
// appear; each scrolls to its block. Flat view or a single album leaves the notebook closed.
function renderRail(albums) {
  const on = state.grouped && albums.length >= 2;
  $("rail").innerHTML = !on ? "" : albums.map((al, i) =>
    `<button type="button" data-al="${i}" style="--al:${albumColor(al)}" title="${escapeHtml(al)}">${escapeHtml(al)}</button>`).join("");
}

function albumBar(counts) {
  const albums = [...counts.keys()].sort((a, b) => ALBUM_INDEX.get(a) - ALBUM_INDEX.get(b));
  return albums.map((al) =>
    `<span data-album="${escapeHtml(al)}" style="flex:${counts.get(al)};background:${albumColor(al)}" title="${escapeHtml(al)}: ${counts.get(al)}"></span>`).join("");
}

// A plain-language rarity read, echoing the game's difficulty bands (TAYLOR_BUCKETS: common
// ≥18 songs, rare 3–9) so the searcher and the game describe a word the same way. The count is
// of SONGS the way the game counts them, one per version family, so State Of Grace and its
// acoustic cut are one song here too and a word is never read a band commoner than it plays.
// The game never counts an Unreleased song toward a word's band (they only ever ADD), so
// neither does the read here, or "black" reads common in a search and rare on the page.
const sungNow = (g) => g.hits.some((h) => !h.former);   // a rewritten line is no page's answer
function rarityCount(groups) {
  return new Set(groups.filter((g) => g.song.album !== UNRELEASED_ALBUM && sungNow(g))
    .map((g) => FAMILY.get(g.song) || g.song)).size;
}
function rarityNote(songCount) {
  if (songCount >= 18) return "a common word";
  if (songCount >= 10) return "fairly common";
  if (songCount >= 3) return "a rare word";
  return songCount === 1 ? "a one-song deep cut" : "a deep cut";
}

// The strip is a live region for its one line. The breakdown under it is a dozen buttons, and was read out
// whole after every few letters typed, over the count anyone was listening for.
// The concordance strip: which album holds this word most, a rarity read, and a labeled
// breakdown of the top albums, the readable counterpart to the rainbow bar above it.
const CONCORD_TOP = 4;
function renderConcord(groups, counts, showRarity = true) {
  const entries = [...counts.entries()]
    .sort((a, b) => (b[1] - a[1]) || (ALBUM_INDEX.get(a[0]) - ALBUM_INDEX.get(b[0])));
  if (!entries.length) { $("concord").innerHTML = ""; return; }
  const [topAlbum, topCount] = entries[0];
  const more = entries.length - CONCORD_TOP;
  // Render EVERY album (so the hover-isolate can reach it and the breakdown can expand), but
  // fold everything past the top few behind a "+N more" toggle to keep the strip compact.
  const legend = entries.map(([al, c], i) =>
    `<button type="button" class="sx-leg${i >= CONCORD_TOP ? " sx-leg-extra" : ""}" ` +
    `data-album="${escapeHtml(al)}" aria-pressed="false" aria-label="Show only ${escapeHtml(al)}, ${plural(c, "line")}">` +
    `<span class="sx-leg-dot" aria-hidden="true" style="background:${albumColor(al)}"></span>` +
    `${escapeHtml(al)} <b aria-hidden="true">${c}</b></button>`).join("");
  const moreBtn = more > 0
    ? `<button type="button" class="sx-leg-more" id="moreAlbums" data-more="${more}" aria-expanded="false">+${more} more album${more === 1 ? "" : "s"}</button>`
    : "";
  $("concord").innerHTML =
    `<div class="sx-concord-line">most in <b>${escapeHtml(topAlbum)}</b> ` +
    `(${plural(topCount, "line")})` +
    (showRarity ? ` &middot; <span class="sx-rarity">${rarityNote(rarityCount(groups))}</span>` : "") + `</div>` +
    `<div class="sx-concord-legend" aria-live="off">${legend}${moreBtn}</div>`;
}

function hitHTML(h, flatMeta, album) {
  const ctx = (l) => l ? `<div class="sx-ctx">${escapeHtml(displayText(l))}</div>` : "";
  const ann = flatMeta
    ? `<div class="sx-ann sx-ann-flat">${flatMeta}</div>`
    : `<div class="sx-ann"><span class="sx-sec">${escapeHtml(h.sectionLabel)}</span><span class="sx-ln">l.${h.lineNo}</span></div>`;
  // Flat rows carry data-album so hover-isolate can dim them individually (grouped hits are
  // dimmed by their parent .sx-album block, so they don't need it).
  const dataAl = album ? ` data-album="${escapeHtml(album)}"` : "";
  const was = h.former
    ? `<div class="sx-was"><b>The ${h.former.year} lyric.</b> Now sung: ` +
      `${escapeHtml(displayText(h.former.now.join(" / ")))}</div>` : "";
  return `<div class="sx-hit${flatMeta ? " sx-hit-flat" : ""}"${dataAl}>${ann}<div class="sx-lines">${ctx(h.prev)}<div class="sx-main">${h.html}</div>${ctx(h.next)}${was}</div></div>`;
}

// An album's song titles: its colour mixed 80/20 with the page's ink, as every studio album is
// printed. A colour close to the paper's own value (the holiday ice by day, the colour-blind
// palette's charcoal by night) came out too faint to read, so it takes more ink until it does.
function songTitleInk(color, paper, ink) {
  const rgb = (hex) => hex.slice(1).match(/../g).map((part) => parseInt(part, 16));
  const mix = (a, b, share) => "#" + rgb(a)
    .map((v, i) => Math.round(v * share + rgb(b)[i] * (1 - share)).toString(16).padStart(2, "0")).join("");
  const album = /^#[0-9a-f]{6}$/i.test(color) ? color : "#999999";
  return paperTextInk(mix(album, ink, 0.8), mix(album, paper, 0.08), ink, 4.6);   // on .sx-album-body's tint
}

/* Nobody's There, a charm in the game: a word looked up here that she has never sung. The search
   runs on every key, so the word has to rest a moment, and a word still being typed ("kar") is the
   start of one she does sing and never counts. The game hands the charm over when it is next open. */
const NEVER_SANG_MS = 1200;
let neverSangTimer = 0;
function checkNeverSang(terms) {
  const word = terms.length === 1 ? canonicalMatchText(terms[0]).toLowerCase().trim() : "";
  if (state.section !== "any" || state.pos !== "any" || !/^\p{L}{3,}$/u.test(word)) return;
  neverSangTimer = setTimeout(() => {
    const sung = SONGS.some((s) => s.sections.some((sec) => (sec.lines || []).some((l) => {
      const line = canonicalMatchText(l).toLowerCase();
      for (let at = line.indexOf(word); at >= 0; at = line.indexOf(word, at + 1))
        if (!at || !/\p{L}/u.test(line[at - 1])) return true;
      return false;
    })));
    if (sung) return;
    try {
      const found = JSON.parse(localStorage.getItem(FOUND_KEY)) || {};
      localStorage.setItem(FOUND_KEY, JSON.stringify({ ...found, neverSang: true }));
    } catch (e) { /* storage blocked */ }
  }, NEVER_SANG_MS);
}

function render(terms, groups) {
  // A new result state clears both the hidden albums and the bar's hover/lock
  // classes. Replacing only its spans would leave every new colour dimmed.
  pinnedAlbum = null;
  clearIsolate();
  const songs = groups.length;
  const lines = groups.reduce((n, g) => n + g.hits.length, 0);
  const termLabels = terms.map((t) => `<b>${escapeHtml(t)}</b>`).join(", ");
  if (!songs) {
    const where = [];
    if (state.section !== "any") where.push(state.section.toLowerCase());
    if (state.pos === "start") where.push("at line start");
    if (state.pos === "end") where.push("at line end");
    const ctx = where.length ? ` (${where.join(", ")})` : "";
    // Named the way its button is: nothing on the page is called "fuzzy".
    const tip = state.mode !== "fuzzy" && !where.length ? " Try “allow typos”." : "";
    const lead = terms.length > 1 ? "No lyric line holds all of " : "No lyrics match ";
    $("counter").innerHTML = `<span class="sx-none">${lead}${termLabels}${ctx}.${tip}</span>`;
    $("bar").innerHTML = "";
    $("barlabel").innerHTML = "";
    $("concord").innerHTML = "";
    $("results").innerHTML = "";
    renderRail([]);
    LAST_COUNTS = null;
    setEraTint(null);
    checkNeverSang(terms);
    return;
  }
  // "Play this word": only for a SINGLE term that is a real prompt word the game can
  // start a round on (gated by words.json), so the link never dead-ends.
  // The game's own drawn arrow (CTA_ARROW in js/app.js, which this page cannot import), so a
  // link that crosses over into the game points the way the game does.
  const CTA_ARROW = `<svg class="cta-arrow" viewBox="0 0 20 10" aria-hidden="true">` +
    `<path d="M1.3 5.5 Q8.6 4.6 17.4 5.1 M13.1 1.7 Q15.6 3.5 18.1 5.1 Q15.9 6.6 13.8 8.6" fill="none" ` +
    `stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const playWord = terms.length === 1 ? plainWords(canonicalMatchText(terms[0])).toLowerCase() : "";   // "don’t" is "don't"
  const play = (playWord && PROMPT_WORDS.has(playWord))
    ? ` <a class="sx-play" href="../?word=${encodeURIComponent(playWord)}" title="Start a game on this word"><span class="cta-run">play this word in the game${CTA_ARROW}</span></a>`
    : "";
  const share = ` <button type="button" class="sx-copy" id="copyLink" title="${SHARE_TITLE}">` +
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">` +
    `<path d="M9 15l6-6"/><path d="M11 6l1-1a4 4 0 0 1 6 6l-1 1"/><path d="M13 18l-1 1a4 4 0 0 1-6-6l1-1"/></svg>` +
    `<span class="sx-copy-label">${SHARE_LABEL}</span></button>`;
  wordFound = printable(terms) ? { terms, groups } : null;
  $("counter").innerHTML = `<span>found in <b>${plural(songs, "song")}</b> &middot; <b>${plural(lines, "line")}</b></span><span class="sx-result-actions">${play}${share}${wordFound ? pictureKeys() : ""}</span>`;
  const counts = albumLineCounts(groups);
  LAST_COUNTS = counts;
  $("bar").innerHTML = albumBar(counts);
  const bl = $("barlabel");
  if (bl) { bl.dataset.hint = counts.size > 1 ? "choose an album below to see its lines; choose it again to show all" : ""; bl.textContent = bl.dataset.hint; }
  // The rarity read is the game's band for ONE word, so it is only printed for a plain search
  // of one word: a section or position filter, a second chip, or letters-inside-words mode
  // counts something else, and "rain" in bridges is not a deep cut.
  // Nor is a phrase a word, "love story" included, unless the game deals it as one (New York).
  const plainWord = terms.length === 1 && (!/\s/.test(terms[0].trim()) || PROMPT_WORDS.has(playWord)) &&
    (state.mode === "stem" || state.mode === "exact") &&
    state.section === "any" && state.pos === "any";
  renderConcord(groups, counts, plainWord && groups.some(sungNow));
  const top = topAlbum(counts);
  setEraTint(top ? albumColor(top[0]) : null);
  pushRecent(terms);

  if (state.grouped) {
    // Group by album (a binder divider per album), songs within. Albums in release order.
    const byAlbum = new Map();
    for (const g of groups) {
      if (!byAlbum.has(g.song.album)) byAlbum.set(g.song.album, []);
      byAlbum.get(g.song.album).push(g);
    }
    const albums = [...byAlbum.keys()].sort((a, b) => ALBUM_INDEX.get(a) - ALBUM_INDEX.get(b));
    $("results").innerHTML = albums.map((al, i) => {
      const color = albumColor(al);
      const songs = byAlbum.get(al).map((g) => {
        const hits = g.hits.map((h) => hitHTML(h, null)).join("");
        return `<div class="sx-song" style="--hits:${g.hits.length}">
          <div class="sx-song-head">
            <span class="sx-song-title" role="heading" aria-level="3">${escapeHtml(displayText(g.song.title))}</span>
            <span class="sx-song-count">${plural(g.hits.length, "line")}</span>
          </div>${hits}</div>`;
      }).join("");
      return `<section id="sx-al-${i}" class="sx-album" data-album="${escapeHtml(al)}" style="--album:${color};--album-ink:${albumTabInk(color)};--title-day:${songTitleInk(color, "#f5efe1", "#2b2722")};--title-night:${songTitleInk(color, "#2a241b", "#ece5d6")}">
        <span class="sx-album-rule" aria-hidden="true"></span>
        <div class="sx-album-tab"><span class="sx-album-era" role="heading" aria-level="2">${escapeHtml(al)}</span></div>
        <div class="sx-album-body">${songs}</div></section>`;
    }).join("");
    renderRail(albums);
  } else {
    renderRail([]);
    const rows = [];
    for (const g of groups) {
      const color = albumColor(g.song.album);
      for (const h of g.hits) {
        const meta = `<span class="sx-dot" style="--album:${color}"></span><span class="sx-flat-title">${escapeHtml(displayText(g.song.title))}</span><span class="sx-flat-album">${escapeHtml(g.song.album)}</span><span class="sx-flat-loc">${escapeHtml(h.sectionLabel)} &middot; l.${h.lineNo}</span>`;
        rows.push(hitHTML(h, meta, g.song.album));
      }
    }
    $("results").innerHTML = `<div class="sx-flat" style="--album:#999">${rows.join("")}</div>`;
  }
}

/* ---------- deep links ---------- */
function readHash() {
  let p = new URLSearchParams(location.hash.slice(1));
  // At /search/gold the word is in the address, and anything unusual about the search comes after the ?.
  const word = addressTerm(location.pathname);
  if (word && !p.has("term") && !p.has("q")) {
    p = new URLSearchParams(location.search);
    p.set("term", word);
    if (!p.has("mode")) p.set("mode", "stem");
    if (!p.has("view")) p.set("view", "grouped");
  }
  const terms = p.getAll("term").map((term) => term.trim()).filter(Boolean);
  if (terms.length) applyTerms(terms, false);
  else if (p.get("q")) applyQueryString(p.get("q"), false); // legacy space-delimited links
  if (["stem", "exact", "fuzzy", "contains"].includes(p.get("mode"))) state.mode = p.get("mode");
  if (p.get("view") === "flat") state.grouped = false;
  else if (p.get("view") === "grouped") state.grouped = true;   // can override a saved "flat"
  if (p.get("section") && SECTION_TYPES.includes(p.get("section"))) state.section = p.get("section");
  if (["start", "end"].includes(p.get("pos"))) state.pos = p.get("pos");
  // Come from the nemesis on the Stats page, so the way back is there and says so. Not in the
  // links minted below: whoever they are sent to did not come from anywhere.
  if (p.get("from") === "stats") {
    const back = document.querySelector(".sx-back");
    if (back) { back.textContent = "← your stats"; back.href = "../stats"; }
  }
}
// Build a shareable deep-link URL for the current search. We deliberately do NOT write this
// to the address bar as you type; the URL stays clean during normal use, and a link is only
// minted on demand by the "copy link" button. Incoming deep links are still read on load.
// One word she sings, or a title, has an address and a picture of its own (cards.js): /search/gold. It says how it was
// searched only where that is not the usual way, since the page there fills the rest in.
let carded = null;
function cardAddress(terms) {
  if (terms.length !== 1 || !SONGS.length) return "";
  if (carded?.songs !== SONGS) carded = { songs: SONGS, words: cardWords(SONGS, dealtWords) };
  const slug = cardSlug(terms[0]);
  return carded.words.has(slug) ? slug : "";
}
function buildShareURL() {
  const p = new URLSearchParams();
  const terms = activeTerms(), card = cardAddress(terms);
  if (terms.length) {
    if (!card) for (const term of terms) p.append("term", term);
    // A shared link encodes mode + layout explicitly so it reproduces faithfully regardless
    // of the recipient's saved prefs.
    if (!card || state.mode !== "stem") p.set("mode", state.mode);
    if (!card || !state.grouped) p.set("view", state.grouped ? "grouped" : "flat");
  }
  if (state.section !== "any") p.set("section", state.section);
  if (state.pos !== "any") p.set("pos", state.pos);
  const said = p.toString();
  return SITE_URL + "/search/" + card + (said ? (card ? "?" : "#") + said : "");
}

// A one-line description of the current search, for the share sheet's `text`. The link
// itself is the payload; this is just what a recipient sees above the preview.
function shareBlurb() {
  const terms = activeTerms();
  if (!terms.length) return "Search Taylor Swift's lyrics";
  // The picture's own sentence, count and all. What is too long to print there, a line of a song, is not quoted here either.
  return wordFound ? `${wordPicture(wordFound).said} See where:` : "I found this in Taylor Swift’s lyrics:";
}

/* ---------- A picture of the count ----------
   Copy picture and Save picture beside the link, and on a phone that can hand one over, Share picture in place of the
   first: the game's pair (offerPicture in js/app.js), which this page cannot import, doing the same things in the same
   order. search/wordpicture.js draws it. */
let wordFound = null;      // the search on the page, where it has a picture to give
let pictureAtWork = null;  // the last press still drawing
let lastCopied = null;     // the last thing the clipboard was asked to take, a picture or the link
let allLines = null, allTitles = null;
function printable(terms) {
  allTitles ||= new Set(SONGS.map((s) => plainWords(s.title).toLowerCase()));
  return mayPrint(terms, allTitles, () => allLines ||= new Set(SONGS.flatMap((s) => s.sections.flatMap((sec) => (sec.lines || []).map((l) => plainWords(l).toLowerCase())))));
}
const PICTURE_MARKS = {   // the game's own (COPY_MARK and the rest in js/app.js)
  copy: `<path d="M9.7 7V4.3a1.8 1.8 0 0 1 1.8-1.8h7.7A1.8 1.8 0 0 1 21 4.3v10.4a1.8 1.8 0 0 1-1.8 1.8h-2.6"/><rect x="3" y="7" width="13.5" height="14" rx="1.9"/>`,
  share: `<path d="M2.8 11L21.2 3L15.6 20.6L10.6 14Z"/><path d="M10.6 14L21.2 3"/>`,
  save: `<path d="M12 3.2v12M7.6 11l4.4 4.4 4.4-4.4"/><path d="M4.2 14.8v4.6a1.4 1.4 0 0 0 1.4 1.4h12.8a1.4 1.4 0 0 0 1.4-1.4v-4.6"/>`,
};
// Out of the counter's live region: a button changing its word three times would be read out three times. #pictureSr says it once.
// Each label is one run of words, or the dashes under it start over in the middle. The last has room for only its first word
// on a narrow page, so it is written both ways and named whole.
function pictureKeys() {
  const key = (how) => `<button type="button" class="sx-copy" data-picture="${how}" aria-label="${how} picture">` +
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PICTURE_MARKS[how]}</svg>` +
    `<span class="sx-copy-label">${how === "save" ? `<span class="sx-whole">save picture</span><span class="sx-short">save</span>` : how + " picture"}</span></button>`;
  return `<span class="sx-picture-keys" role="group" aria-label="Save or share a picture of this count" aria-live="off">${key(canSharePictures() ? "share" : "copy")}${key("save")}</span>`;
}
// What the picture is drawn with (pictureLook in js/app.js), read off this page's own colors.
function searchLook() {
  const root = document.documentElement, css = getComputedStyle(root), night = root.dataset.theme === "dark", highContrast = root.dataset.contrast === "high";
  const token = (name) => css.getPropertyValue(name).trim();
  return { night, highContrast, highlighter: token("--highlighter"), tape: notebookSettings.masteryTape, signature: String(notebookSettings.playerName || "").trim(), heartHands: HEART_HANDS_SVG,
    vars: { ink: token("--ink"), inkSoft: token("--ink-soft"), paper: token("--paper"), paperEdge: token("--paper-edge"), bead: token("--ink-accent"), margin: token("--margin"), rule: token("--rule") },
    mark: { ink: highContrast ? (night ? "#fffdf6" : "#2b1a06") : night ? "#ece5d6" : "#5a3f1e", trim: token("--ink-accent") } };
}
function wordPicture({ terms, groups }) {
  const { mode, section, pos } = state, look = searchLook(), shown = terms.map((t) => displayText(t).replace(/\bi\b/g, "I"));   // typed small and printed large
  const said = wordSays({ terms: shown, mode, section, pos, songs: groups.length, lines: groups.reduce((n, g) => n + g.hits.length, 0) });
  const { bar, rows, more } = wordRows(groups.map((g) => ({ title: displayText(g.song.title), album: g.song.album, n: g.hits.length })), (al) => ALBUM_INDEX.get(al));
  const facts = { ...said, shown: shown.join(" + "), more, bar: bar.map((a) => ({ ...a, color: albumColor(a.name) })), rows: rows.map((r) => ({ ...r, color: albumColor(r.album) })) };
  const name = shown.join(" ").normalize("NFD").toLowerCase().replace(/[\u0300-\u036f’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return { said: said.words, draw: () => wordPng(look, facts), filename: `swift-to-the-lyric${name && "-" + name}.png`, words: `${said.words} See where: ${buildShareURL()}` };
}
function sayPicture(words) {
  const sr = $("pictureSr");
  sr.textContent = "";
  setTimeout(() => { sr.textContent = words; }, 60);   // written afresh, or the same words twice are only read once
}
// A button says how that went in its own words' place, and keeps its width while it does, or everything after it on the line
// would slide along and back. The one short enough to need more (a narrow page's "save") takes it from the air after it.
function sayIn(label, words) {
  const wide = () => label.getBoundingClientRect().width, held = parseFloat(label.style.minWidth) || wide();
  label.style.minWidth = held + "px";
  label.textContent = words;
  label.style.marginRight = Math.min(0, held - wide()) + "px";
}
function unsay(label, rest) {
  label.innerHTML = rest;
  label.style.minWidth = label.style.marginRight = "";
}
async function takePicture(btn, how) {
  // Never `disabled`, which drops a keyboard's focus to the page.
  if (!wordFound || btn.getAttribute("aria-disabled") === "true") return;
  const label = btn.querySelector(".sx-copy-label"), rest = label.innerHTML, before = pictureAtWork;
  const free = () => { btn.setAttribute("aria-disabled", "false"); unsay(label, rest); };
  let done, png = null, went = "", picture;
  const drawn = () => (png ||= Promise.resolve(before).then(() => picture.draw()));
  btn.setAttribute("aria-disabled", "true");
  sayIn(label, how === "copy" ? "copying…" : how !== "save" ? "drawing…" : label.innerText === "save" ? "…" : "saving…");   // the short one has no room to say more
  pictureAtWork = new Promise((resolve) => { done = resolve; });
  try {
    picture = wordPicture(wordFound);   // the search there was at the press, whatever is typed while it waits
    // NOTHING is waited for before the clipboard is asked, not even the picture before this one: the write has to start inside the press.
    if (how === "copy") {
      lastCopied = picture;
      const wanted = () => drawn().then((file) => { if (lastCopied !== picture) throw new Error("something else was copied since"); return file; });
      went = await copyPng(wanted).then(() => "copied", (e) => { console.warn("picture would not copy:", e); return ""; });
      // Overtaken, by another picture or by the link: the later one is the one that was wanted. (Safari gives up a copy it is
      // still waiting on when another is asked for, whatever this does.)
      if (!went && lastCopied !== picture) { free(); done(); return; }
    }
    if (how === "share") {
      const file = await drawn();
      free();   // itself again as the sheet comes up: a phone may never say how the sheet was left
      done();
      went = await sharePicture(file, picture.filename, picture.words);
      if (went === "cancelled") return;
      btn.setAttribute("aria-disabled", "true");
    }
    if (went !== "copied" && went !== "shared") { await downloadPng(drawn, picture.filename); went = how === "save" ? "saved" : "instead"; }
  } catch (e) { console.warn("picture would not save:", e); went = ""; }
  done();
  setTimeout(free, went === "instead" || !went ? 4000 : 1800);
  // A phone asks its owner about a download after this, and never says what they answered, so nothing is claimed there.
  const quiet = onTouch() && (went === "saved" || went === "instead");
  const says = { copied: "copied", shared: "shared", saved: quiet ? "" : "saved", instead: quiet ? "saving it" : "saved a file" }[went] ?? "failed";   // none longer than the button's own words
  if (says) sayIn(label, says);
  else unsay(label, rest);
  sayPicture({ copied: "Picture copied.", shared: "Picture shared.", saved: quiet ? "Your phone is saving the picture." : "Picture saved.",
    instead: how === "share" ? "The share sheet wouldn’t open. Saving the picture instead. Look in your downloads." : "This browser wouldn’t copy the picture, so it was saved instead. Look in your downloads." }[went]
    || "The picture wouldn’t save. Press it once more, or take a screenshot.");
}

// The search in hand, kept on this page's own history entry: with every search, since a page on its
// way out may be too late to write one, and as it is put away, for how far down it was read. A phone
// drops a tab left in the background and loads it again on the way back, which used to come up empty.
// The address stays clean, and a new visit or another link is another entry, so nothing sticks.
function keepSearch() {
  const { q, terms, mode, grouped, section, pos } = state;
  try { history.replaceState({ ...history.state, search: { q, terms, mode, grouped, section, pos, y: window.scrollY } }, ""); }
  catch (e) { /* the search is only lost, as it was */ }
  // Safari's own Share button sends the page's canonical address, which dropped the search.
  // A word's own page comes without one (wordpages.mjs).
  const link = document.querySelector('link[rel="canonical"]') || document.head.appendChild(Object.assign(document.createElement("link"), { rel: "canonical" }));
  link.href = buildShareURL();
}
// At a word's own address, /search/gold, the page is called after the word. Once the search is for anything else the address,
// the tab, and the line under the name are the searcher's own again, and the words that go with that one are put away.
let wordWorn = false;
function wearWord() {
  const word = addressTerm(location.pathname);
  if (!word) return;
  const link = new URL(buildShareURL()), here = link.pathname === location.pathname;
  if (here && wordWorn && link.search === location.search) return;
  history.replaceState(history.state, "", here ? location.pathname + link.search : new URL("./", location.href).pathname);
  const shown = here && carded.words.get(cardSlug(word));
  document.title = here ? wordTitle(shown, cardCount(word).songs) : HOME_TITLE;
  document.querySelector(".sx-tagline").textContent = here ? wordLine(shown) : HOME_LINE;
  if (!here) $("moreWords")?.remove();
  wordWorn = here;
}
function readKept() {
  const kept = window.history?.state?.search;
  if (!kept || typeof kept.q !== "string" || !Array.isArray(kept.terms)) return null;
  const { q, terms, mode, grouped, section, pos } = kept;
  Object.assign(state, { q, terms: [...terms], mode, grouped, section: SECTION_TYPES.includes(section) ? section : "any", pos });
  return kept;
}

/* ---------- wiring ---------- */
function syncToggles() {
  for (const b of document.querySelectorAll("[data-mode], [data-view]")) {
    const selected = b.dataset.mode ? b.dataset.mode === state.mode : (b.dataset.view === "flat") === !state.grouped;
    b.classList.toggle("on", selected);
    b.setAttribute("aria-pressed", String(selected));
  }
  $("section").classList.toggle("active", state.section !== "any");
  $("pos").classList.toggle("active", state.pos !== "any");
}

function init() {
  // The game writes its settings on every page it turns (the typing hints' count), and most of its
  // switches change nothing here. Only the two the results are drawn from draw them again: drawn on
  // every write, a run in the next tab kept letting go of the album the results were narrowed to.
  const drawnFrom = () => `${notebookSettings.censorExplicit === true}|${!!notebookSettings.colorBlindAlbums}`;
  let drawn = drawnFrom();
  const adoptSettings = () => {
    notebookSettings = readNotebookSettings();
    if (drawnFrom() === drawn) return;
    drawn = drawnFrom();
    lastSearch = null;   // cached hits contain display HTML, so censoring needs a fresh render
    runSearch();
  };
  window.addEventListener("storage", (event) => { if (!event.key || event.key === SETTINGS_KEY) adoptSettings(); });
  // Back from the game to a page the browser kept whole: it slept through any setting changed there.
  window.addEventListener("pageshow", (event) => { if (event.persisted) adoptSettings(); });
  applyPrefs();   // remembered mode + layout first; the deep-link hash overrides below
  readHash();
  // and this very page, come back to, over both; but never over a word already typed
  const kept = $("q").value ? null : readKept();
  // A link pasted into a tab already on /search/, and Back/Forward between two of them, only
  // change the hash: the page never reloads, so it is read again here from a clean slate.
  window.addEventListener("hashchange", () => {
    Object.assign(state, { q: "", terms: [], mode: "stem", grouped: true, section: "any", pos: "any" });
    applyPrefs();
    readHash();
    readKept();
    trimming = false;
    $("q").value = state.q;
    $("section").value = state.section;
    $("pos").value = state.pos;
    syncToggles();
    runSearch();
  });
  const input = $("q");
  // The field is live before the lyrics have loaded, so a word typed while they came in is a
  // search waiting to run. Only a link's own search takes its place.
  if (!state.q && !state.terms.length) state.q = input.value;
  input.value = state.q;
  renderChips();

  // Populate the section-type filter from the types actually present in the data.
  $("section").innerHTML = `<option value="any">any section</option>` +
    SECTION_TYPES.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t.toLowerCase())}</option>`).join("");
  $("section").value = state.section;
  $("pos").value = state.pos;
  syncToggles();

  input.addEventListener("input", (e) => {
    trimming = input.value.trim().length < state.q.trim().length;
    state.q = input.value;
    updateClear();
    clearTimeout(searchTimer);
    // A phone's keyboard hides which key was pressed, so its comma never reaches the keydown
    // below and lands in the field instead. It commits the word from here.
    if (!e.isComposing && /,\s*$/.test(input.value)) {
      state.q = input.value = input.value.replace(/[,\s]+$/, "");
      updateClear();
      commitTerm();
      return;
    }
    searchTimer = setTimeout(runSearch, state.mode === "fuzzy" ? 220 : 120);
  });
  // Clear cross: wipe the live word and every committed chip, then hand focus back.
  $("clear").addEventListener("click", () => {
    state.q = ""; state.terms = [];
    input.value = "";
    runSearch();
    input.focus();
  });
  // Enter / comma commits the live word into a chip (AND-ed with the rest); Backspace on an
  // empty input peels the last chip back off. One chip to a press: a Backspace held down to
  // erase the live word used to run on and take every committed word with it.
  input.addEventListener("keydown", (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commitTerm();
      // A phone's "search" key means show me: the keyboard goes, and stops covering what was found.
      if (e.key === "Enter" && onTouch()) input.blur();
    }
    else if (e.key === "Backspace" && !e.repeat && input.value === "" && state.terms.length) { e.preventDefault(); removeTermAt(state.terms.length - 1); }
  });
  $("chips").addEventListener("click", (e) => {
    const x = e.target.closest(".sx-chip-x");
    if (x) removeTermAt(Number(x.dataset.i));
  });
  // Album rail: scroll to the chosen album's results block.
  $("rail").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-al]");
    // A locked album hides every other block, and a hidden block cannot be scrolled to.
    if (b && pinnedAlbum) { pinnedAlbum = null; clearIsolate(); }
    if (b) document.getElementById("sx-al-" + b.dataset.al)?.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth", block: "start" });
  });

  // Rainbow bar + legend brushing. #bar and #concord are stable containers (only their
  // innerHTML changes each search), so we delegate hover once here.
  const bar = $("bar");
  bar.addEventListener("mouseover", (e) => { const s = e.target.closest("[data-album]"); if (s) previewAlbum(s.dataset.album); });
  bar.addEventListener("mouseleave", leaveIsolate);
  // Click a colour to lock the view to that album; click it again to unlock and show every album.
  bar.addEventListener("click", (e) => {
    const s = e.target.closest("[data-album]");
    if (!s) return;
    togglePinnedAlbum(s.dataset.album);
  });
  // Clicking anywhere off either album control releases a lock and shows every album. The
  // "+N more albums" toggle is part of the breakdown: unfolding it is how another album is found.
  document.addEventListener("click", (e) => {
    if (!pinnedAlbum || e.target.closest("#bar [data-album], #concord [data-album], #moreAlbums")) return;
    pinnedAlbum = null;
    clearIsolate();
  });
  const concord = $("concord");
  concord.addEventListener("mouseover", (e) => {
    const button = e.target.closest(".sx-leg[data-album]");
    if (button) previewAlbum(button.dataset.album);
  });
  concord.addEventListener("mouseleave", leaveIsolate);
  concord.addEventListener("focusin", (e) => {
    const button = e.target.closest(".sx-leg[data-album]");
    if (button) previewAlbum(button.dataset.album);
  });
  concord.addEventListener("focusout", (e) => {
    if (!e.relatedTarget?.closest?.(".sx-leg[data-album]")) leaveIsolate();
  });
  // "+N more albums" unfolds the rest of the breakdown.
  concord.addEventListener("click", (e) => {
    const album = e.target.closest(".sx-leg[data-album]");
    if (album) { togglePinnedAlbum(album.dataset.album); return; }
    const btn = e.target.closest("#moreAlbums");
    if (!btn) return;
    const expanded = btn.closest(".sx-concord-legend").classList.toggle("expanded");
    btn.setAttribute("aria-expanded", String(expanded));
    const n = btn.dataset.more;
    btn.textContent = expanded ? "show fewer" : `+${n} more album${n === "1" ? "" : "s"}`;
  });
  for (const b of document.querySelectorAll("[data-mode]")) {
    b.addEventListener("click", () => { state.mode = b.dataset.mode; savePrefs("mode"); syncToggles(); runSearch(); });
  }
  for (const b of document.querySelectorAll("[data-view]")) {
    b.addEventListener("click", () => { state.grouped = b.dataset.view !== "flat"; savePrefs("view"); syncToggles(); runSearch(); });
  }
  $("section").addEventListener("change", (e) => { state.section = e.target.value; syncToggles(); runSearch(); });
  $("pos").addEventListener("change", (e) => { state.pos = e.target.value; syncToggles(); runSearch(); });

  // Share/copy link: mints a shareable deep link on demand (the URL is otherwise kept
  // clean). Delegated since #counter is re-rendered on every search.
  $("counter").addEventListener("click", async (e) => {
    const key = e.target.closest("[data-picture]");
    // Shift, or the key a link is opened in a new tab with, saves a file from the copy button too.
    if (key) { takePicture(key, key.dataset.picture === "copy" && (e.shiftKey || e.metaKey || e.ctrlKey) ? "save" : key.dataset.picture); return; }
    const btn = e.target.closest("#copyLink");
    if (!btn) return;
    const label = btn.querySelector(".sx-copy-label") || btn;
    // The clipboard gets the bare URL, not the blurb: a pasted link should be a link.
    const url = lastCopied = buildShareURL();   // a picture still being drawn would land on top of it (takePicture)
    const outcome = await shareOrCopy({
      title: "Swift to the Lyric",
      text: shareBlurb(),
      url,
      copyText: url,
    });
    if (outcome === "cancelled") return;   // sheet dismissed. Leave the label alone
    sayIn(label, outcome === "shared" ? "shared" : outcome === "copied" ? "copied" : "failed");
    setTimeout(() => unsay(label, SHARE_LABEL), 1600);
  });

  // A phone opens its sheet only for a moment after the press, and the letters are the slow part of a picture, so they are
  // fetched as the finger lands.
  $("counter").addEventListener("pointerdown", (e) => { if (e.target.closest('[data-picture="share"]')) fontFaceCss().catch(() => {}); });

  // Recent-search list (rendered in the initial state) is wired via delegation since
  // #results is re-rendered on every search.
  $("results").addEventListener("click", (e) => {
    const item = e.target.closest(".sx-recent-item");
    if (item) { applyRecent(item.dataset.terms); runSearch(); if (onTouch()) { input.blur(); restFocus(); } else input.focus(); return; }
    if (e.target.closest("#recentClear")) { clearRecent(); renderInitial(state.q.trim()); if (onTouch()) restFocus(); else input.focus(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) keepSearch(); });
  window.addEventListener("pagehide", keepSearch);

  runSearch();
  if (!state.q) input.focus();
  if (kept?.y > 0 && !window.scrollY) window.scrollTo(0, kept.y);
}

// The lyric of the day, on the square tag low on the desk's left (js/lyricday.js). The game's
// desk deals the same line from the same file onto its slip, on the day the game's own time-zone
// setting says it is, so the two pages agree. Fetched apart from the lyrics: nothing waits on it,
// and a missing file only leaves the tag off the desk. The day can turn under an open page, so it
// is re-asked when the tab comes back and once a minute, and redrawn only when it has moved.
let lyricDays = null, lyricKey = "";
function layLyricDay() {
  const host = document.querySelector(".dx-lyric");
  if (!host || !lyricDays) return;
  lyricKey = dayKeyIn(notebookSettings.timezone);
  const dealt = dealDay(lyricDays, lyricKey);
  if (!dealt) { host.innerHTML = ""; return; }
  const { svg, W } = tagSVG(dealt.pick, lyricKey);
  host.style.width = W + "px";
  host.innerHTML = svg;
}
async function loadLyricDay() {
  try {
    const res = await fetch("../data/lyric-days.json");
    if (!res.ok) throw new Error("HTTP " + res.status);
    lyricDays = await res.json();
  } catch (e) { console.warn("lyric of the day failed to load", e); return; }
  layLyricDay();
  const turn = () => { if (dayKeyIn(notebookSettings.timezone) !== lyricKey) layLyricDay(); };
  // A time zone changed in the game's tab moves its slip to the new day at once; the tag
  // follows at once too, rather than showing the other day's line until the minute check.
  window.addEventListener("storage", (e) => {
    if (e.key && e.key !== SETTINGS_KEY) return;
    notebookSettings = readNotebookSettings();
    turn();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) turn(); });
  window.addEventListener("focus", turn);
  setInterval(turn, 60000);
}
// Only a window wide enough to show the desk (.sx-desk in search.css) has a tag to print.
const deskWide = window.matchMedia("(min-width: 1280px)");
if (deskWide.matches) loadLyricDay();
else deskWide.addEventListener("change", loadLyricDay, { once: true });
// December: snow falling past the desk and settling on it, as on the game's (search/snow.js)
initSnow();

// Match the game's desk margin: leave more room after a genuinely long page.
// Measure the sheet itself so the margin cannot affect the decision.
const page = document.querySelector(".sx-page");
function updateDeskTail() {
  const overflow = page.offsetTop + page.offsetHeight - window.innerHeight;
  page.classList.toggle("has-long-tail", overflow > 160);
}
if ("ResizeObserver" in window) {
  const observer = new ResizeObserver(updateDeskTail);
  observer.observe(page);
  observer.observe(document.querySelector(".sx-top"));
}
window.addEventListener("resize", updateDeskTail);
updateDeskTail();

function open() {
  loadData()
    .then(init)
    .catch((err) => {
      console.error(err);
      $("results").innerHTML = `<p class="sx-hint">Couldn't load the lyrics. ${escapeHtml(err.message)}</p>`;
      // Lyrics that never arrived are asked for again once there is a connection to bring them.
      if (!SONGS.length) window.addEventListener("online", open, { once: true });
    });
}
open();

/* What the picture under a link to one word says (.github/build/searchcards.mjs, which opens this page to ask): the songs and
   lines a plain search finds, so the picture and the page it opens cannot count differently. Null until the songs are in. */
export const cardList = () => SONGS.length ? [...cardWords(SONGS, dealtWords)] : null;
export function cardCount(term) {
  const query = prepareSearch([term], "stem"), albums = new Map();
  const found = [];
  let songs = 0, title = "";
  for (const song of SONGS) {
    const n = searchSong(song, [term], "stem", query).length;
    if (!n) continue;
    songs += 1;
    title = song.title;
    found.push({ title, album: song.album, n });
    albums.set(song.album, (albums.get(song.album) || 0) + n);
  }
  return { songs, title, found, albums: [...albums].sort((a, b) => ALBUM_INDEX.get(a[0]) - ALBUM_INDEX.get(b[0])).map(([name, n]) => ({ name, n, color: ALBUM_COLORS[name] || "#999" })) };
}
