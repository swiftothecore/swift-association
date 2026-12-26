// Small pure helpers shared across modules.
export const $ = (id) => document.getElementById(id);

export function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

export function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// The same escaping for a value that may be missing or not a string: nothing prints as nothing.
export const escapeValue = (s) => escapeHtml(String(s ?? ""));
// Tags only, for SVG text, where a quote needs no escaping.
export function escapeTags(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function prefersReducedMotion() {
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function chance(p) { return Math.random() < p; }

// Keep an album hue as close to its original as the paper allows. Only text uses this;
// beads and other coloured objects keep their own palette. The caller supplies the live
// paper and ink, so alternate stocks, night and high contrast all use the same rule.
export function paperTextInk(color, paper, ink, minimum = 4.5) {
  const rgb = (hex) => /^#[\da-f]{6}$/i.test(hex || "")
    ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null;
  const source = rgb(color), stock = rgb(paper), pen = rgb(ink);
  if (!source || !stock || !pen) return ink;
  const light = (channels) => channels.reduce((sum, channel, i) => {
    const n = channel / 255;
    return sum + (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i];
  }, 0);
  const background = light(stock);
  const readable = (channels) => {
    const foreground = light(channels);
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05) >= minimum;
  };
  if (readable(source)) return color;
  let lo = 0, hi = 1, best = pen;
  for (let i = 0; i < 12; i++) {
    const mix = (lo + hi) / 2;
    const candidate = source.map((n, j) => Math.round(n + (pen[j] - n) * mix));
    if (readable(candidate)) { hi = mix; best = candidate; } else lo = mix;
  }
  return "#" + best.map((n) => n.toString(16).padStart(2, "0")).join("");
}

// True when one prompt word is the other's plural (hand/hands, fence/fences, lady/ladies). The
// pools hold both halves of a dozen such pairs, and a run that deals "hands" on page 2 and
// "hand" on page 12 reads as a game that has run out of words, so a run treats them as one.
// Only ever compared word against word, never used to strip a suffix, so "bus" is safe.
export function pluralPair(a, b) {
  if (a.length > b.length) [a, b] = [b, a];
  return b === a + "s" || b === a + "es" || (a.endsWith("y") && b === a.slice(0, -1) + "ies");
}
// Has this word, or its singular/plural, already been dealt in `used`?
export function wordTaken(used, w) {
  return used.some((u) => u === w || pluralPair(u, w));
}

// Punctuation with a word hard against both sides of it ("Come Back...Be Here", or a comma typed
// in a hurry: "ever been mine,you are") is standing in for the space as well. Dropped like any
// other mark it ran the two words into one that nothing sings. A single dot is left to be
// dropped, since "L.A" and "D.R.E.A.M." are one word each.
const GLUED_WORDS = /([a-z])(?:[,;:!?…]|\.{2,})+(?=[a-z])/g;
// Canonical comparison key for a song title (or a typed answer). Lets a player's
// answer match regardless of punctuation, & vs "and", the $ stylisation, bracket
// tags, or numerals-vs-words. Display titles stay canonical — this only feeds the
// match. Verified to produce zero collisions across the catalog. NOTE: the order
// matters (twenty-two before the single-word folds).
export function normalizeTitle(s) {
  const key = s
    .toLowerCase()
    // Accents fold away, so "deja vu" names Déjà Vu, and the decorative stars in a title
    // (***Flawless, SWEET ★ HONEY ★ BUCKIIN') are spacing, not letters anyone types.
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[*★☆]/g, " ")
    .replace(/[’‘]/g, "'")                 // curly apostrophe -> straight
    .replace(/\$/g, "s")                     // Wi$h Li$t -> wish list
    .replace(/[&+]/g, "and")                 // & / + -> and
    .replace(GLUED_WORDS, "$1 ")             // "Back...Be" is two words, not one
    .replace(/[()[\]#.!?,:;"“”'…]/g, "")   // drop punctuation + bracket chars (keep content)
    .replace(/[-–—/]/g, " ")        // dashes & slashes -> space
    .replace(/\b(?:ft|featu[a-z]*)\b/g, "feat")   // "ft." and "featuring", whole or half typed
    .replace(/\btwenty[\s-]?two\b/g, "22")
    .replace(/\bten\b/g, "10")
    .replace(/\bone\b/g, "1")
    .replace(/\s+/g, " ")
    .trim();
  // A title that is nothing but punctuation (Billie Eilish's "!!!!!!!") folds to an empty key
  // above, and every lookup treats an empty key as nothing typed, so the song could never be
  // named. Such a title keys as itself instead, whitespace folded; a blank line stays blank.
  return key || s.toLowerCase().replace(/\s+/g, " ").trim();
}

/* The other ways a title's numbers get written, as keys: "15" for Fifteen, "seven rings" for 7 rings,
   "death by 1000 cuts". Each spelled way comes twice, once through normalizeTitle, which is how it
   reads typed out in full ("1 step forward three steps back"), and once left in words, which is how
   it reads half typed or run together. `inWords` turns a number into words (numberInWords). */
export function titleNumberKeys(key, inWords) {
  const words = new Map(Array.from({ length: 100 }, (_, n) => [inWords(n), n]).filter(([w]) => w));
  // "34+35" is keyed as "34and35", and said with a plus.
  const open = key.replace(/(\d)and(?=\d)/g, "$1 plus ");
  const spelled = open.replace(/\b\d{1,2}\b/g, (n) => inWords(+n) || n);
  const figures = open.replace(/\b(?:a )?thousand\b/g, "1000").replace(/\b[a-z]+\b/g, (w) => (words.has(w) ? words.get(w) : w));
  return [...new Set([open, spelled, normalizeTitle(spelled), figures, figures.replace(/\b1000\b/, "a 1000")])].filter((k) => k !== key);
}

// A title in text-speak, as somebody who writes the words out would key it: "thank you next" for
// thank u, next, "good for you" for good 4 u, "hope you're ok" and "hope your ok" for hope ur ok.
export function titlePlainKeys(key) {
  const plain = key.replace(/\bu\b/g, "you").replace(/\b4\b/g, "for").replace(/\bn\b/g, "and");
  return [...new Set([key.replace(/\bu\b/g, "you"), ...["youre", "your"].map((ur) => plain.replace(/\bur\b/g, ur))])]
    .filter((k) => k !== key);
}

// The fewest words a title needs before its initials stand in for it. Three is where the
// typing starts to cost something ("Sweeter Than Fiction"); two-word titles would answer to
// two letters, which is a guess, not a name.
export const ACRONYM_MIN_WORDS = 3;

// A title's initials as the fandom writes them: "We Are Never Ever Getting Back Together" ->
// "wanegbt". Pass the BASE title (no trailing qualifier), so every version of a song shares
// one. Words are split on spaces, dashes, slashes and an ellipsis between letters, and a token with no letter or digit in it
// ("&") is not a word. Run through normalizeTitle so it compares with a typed key on the same
// footing. Empty when the title is too short to have one.
export function titleAcronym(title) {
  // An ellipsis between two words parts them too: "Come Back...Be Here" is cbbh, not cbh.
  const words = String(title || "").toLowerCase().split(/[\s\-–—/]+|(?<=\p{L})(?:\.{2,}|…)(?=\p{L})/u)
    .map((w) => (w.match(/[\p{L}\p{N}]/u) || [""])[0])
    .filter(Boolean);
  if (words.length < ACRONYM_MIN_WORDS) return "";
  const key = normalizeTitle(words.join(""));
  return key.includes(" ") ? "" : key;
}

// Comparison key for a typed lyric line vs stored lyrics. Like normalizeTitle for
// casing / apostrophes / & / $ / punctuation / dashes / whitespace, but WITHOUT the
// title-only numeral folds (those would corrupt ordinary lyric text, e.g. "the ONE
// that got away"). Adds one lyric-specific transform: fold word-final "ing" -> "in"
// so "dancing" and "dancin'" match either way (g-dropping is common in TS lyrics).
// Collapses all whitespace (incl. newlines) to single spaces, so a per-song blob is
// one flat string ideal for substring search.
//
// Two conditions on the g-drop, both learned the hard way. It only fires when the letters
// BEFORE the "ing" hold a vowel, because "ring", "king", "sing", "thing", "spring",
// "string", "swing" and "bring" are not g-dropped words at all, they are words that happen
// to end in those three letters. Folding them cost twice over: it mangled the page's own
// word (a page for "ring" asked the matcher for "rin", which no longer reaches "rings"),
// and it walked a line straight through the rule that a sung line must sing the word,
// since "sing" folded onto "sin" and handed a page for "sin" every line that sings.
// And when it does fire it takes a plural "s" with it, so the singular and the plural land
// on the same stem: "feelings" has no word boundary after its "ing" and would otherwise
// stay whole while "feeling" became "feelin", leaving the two forms of one word further
// apart after normalizing than they were before it.
// Keep interior apostrophes only when checking which word was sung. The ordinary
// comparison key still ignores them, so punctuation never changes recall grading.
export function normalizeLyric(s, { keepApostrophes = false } = {}) {
  return s
    // Zero-width characters ride in on lyric lines scraped from the web ("\u200b'Tis the damn
    // season" did, until the data was cleaned, and tests/bughunt-lyric-data-integrity.test.mjs
    // now keeps them out). They are not whitespace to \s, so left in they glue onto a word and
    // break a sung phrase that crosses into that line, which is why this stays as a backstop.
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .toLowerCase()
    // Accents fold away here as they do in a title, so "deja vu" sings déjà vu. Kept, each one
    // was a letter typed wrong: the verdict forgave it as a slip and the gauge sat dark.
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .replace(/\$/g, "s")
    .replace(/[&+]/g, "and")
    .replace(GLUED_WORDS, "$1 ")
    .replace(/(\d)[:.](?=\d)/g, "$1 ")      // "2:30" is sung as two numbers, not as "230"
    .replace(keepApostrophes ? /(?<![\p{L}\p{N}])'|'(?![\p{L}\p{N}])/gu : /'/g, "")
    .replace(/[().!?,:;"“”…]/g, "")
    .replace(/[-–—/]/g, " ")
    .replace(/(\S*?)ing('s|s)?(?=\s|$)/g,            // dancing / dancin' -> dancin
             (m, stem, s2) => (/[aeiouy]/.test(stem) ? stem + "in" + (s2 || "") : m))
    .replace(/\s+/g, " ")
    .trim();
}

// The same lyrics with every bracketed aside taken out: the ad-libs and backing vocals
// songs.json keeps in parentheses ("I'm sorry (Mmm), I'm sorry", "(Why) Would you wanna
// break it?"). A player singing the line sings the lead, so the sung-line path checks this
// reading beside the full one. Line by line, so a bracket never swallows a line break.
export function stripLyricBrackets(s) {
  return String(s).replace(/[ \t]*[([][^()[\]\n]*[)\]]/g, " ");
}

// Lyrics she has since rewritten. A song in songs.json may carry
//   "formerly": [{ year, now: [lines as sung today], was: [the lines they replaced] }]
// and its `sections` always hold today's words. This gives the song as it was first sung: the
// same sections with every singing of `now` put back to `was`, and `changed`, the first place
// each old line falls ({ section, line, entry }). Null for a song that never changed.
// Only two things read it: a sung answer, which takes either wording, and the searcher, which
// lists the old line under its year. Nothing that deals, counts, hints or reveals may.
export function formerReading(song) {
  const entries = Array.isArray(song.formerly) ? song.formerly : [];
  if (!entries.length || !Array.isArray(song.sections)) return null;
  const changed = [], placed = new Set();
  const sections = song.sections.map((sec, section) => {
    const from = sec.lines || [], lines = [];
    for (let i = 0; i < from.length;) {
      const entry = entries.find((e) => e.now.length && e.now.every((l, k) => from[i + k] === l));
      if (!entry) { lines.push(from[i++]); continue; }
      if (!placed.has(entry)) {
        placed.add(entry);
        entry.was.forEach((_, k) => changed.push({ section, line: lines.length + k, entry }));
      }
      lines.push(...entry.was);
      i += entry.now.length;
    }
    return { ...sec, lines };
  });
  return changed.length ? { sections, changed } : null;
}

// Second pressings of one song: "State Of Grace (Acoustic Version)" beside "State Of Grace",
// "Karma (Remix)" beside "Karma". Returns a Map from each song object to the song its family
// is counted as (itself, when it is nobody's version), so "how many songs sing this word"
// counts a song once however many pressings of it the catalogue carries.
// A title is a version only when cutting ONE trailing bracketed qualifier leaves the title of
// another song ON THE SAME ALBUM, and that album guard is load-bearing: Ariana has "Intro",
// "intro (end of the world)" and "Intro (C&C)" on three different records, and a bare title
// match would fold all three into one. It also keeps a blended corpus from merging two
// artists' songs that happen to share a name. "Mary's Song (Oh My My My)" and "Gasoline
// (Remix)" have no base on their album and stay songs of their own. The cut is applied again
// to the base, so "X (a) [b]" -> "X (a)" -> "X" resolves to the head of the whole family.
export function versionFamilies(songs) {
  const key = (album, title) => album + "\u0000" + title.toLowerCase();
  const byKey = new Map(songs.map((s) => [key(s.album, s.title), s]));
  const parent = (s) => {
    const base = s.title.replace(/\s*[([][^()[\]]*[)\]]\s*$/, "").trim();
    if (!base || base === s.title) return null;
    const found = byKey.get(key(s.album, base));
    return found && found !== s ? found : null;
  };
  const heads = new Map();
  for (const s of songs) {
    let head = s;
    for (let up = parent(head); up; up = parent(head)) head = up;
    heads.set(s, head);
  }
  return heads;
}

// Standard Levenshtein edit distance (two-row DP), of two strings or two lists of words.
export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const [from, to] = typeof a === "string" ? [codesOf(a), codesOf(b)] : numbered(a, b);
  let [prev, curr] = editRows(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    editRow(from[i - 1], to, prev, curr, i);
    [prev, curr] = [curr, prev];
  }
  return prev[b.length];
}

// The rows of these edit tables, kept as whole numbers in typed arrays and used again. On a line they make
// no odds. On a whole song typed out as one answer, 2,600 letters against 2,600, they are most of the wait.
let editRowA = new Int32Array(0), editRowB = new Int32Array(0);
function editRows(size) {
  if (editRowA.length < size) { editRowA = new Int32Array(size * 2); editRowB = new Int32Array(size * 2); }
  return [editRowA, editRowB];
}
function codesOf(text) {
  const codes = new Uint16Array(text.length);
  for (let i = 0; i < text.length; i++) codes[i] = text.charCodeAt(i);
  return codes;
}
// Two lists of words are compared word by word instead, each word a number of its own.
function numbered(...lists) {
  const ids = new Map();
  return lists.map((list) => list.map((w) => ids.get(w) ?? (ids.set(w, ids.size), ids.size - 1)));
}
// Fill one row for the letter `code`, starting from `first`, and hand back the least number in it.
function editRow(code, text, prev, curr, first) {
  let left = first, least = first, corner = prev[0];
  curr[0] = first;
  for (let j = 1; j <= text.length; j++) {
    const up = prev[j];
    let d = corner + (code === text[j - 1] ? 0 : 1);
    if (up + 1 < d) d = up + 1;
    if (left + 1 < d) d = left + 1;
    curr[j] = left = d;
    if (d < least) least = d;
    corner = up;
  }
  return least;
}

/* The run of whole `lines` (joined by single spaces) most like `phrase`: { from, to, sim }, both ends
   included, or null when no line has anything in it. `sim` is 1 - edits / the longer of the two, so a run
   that is too long loses to one that fits, and the first of equals wins. Empty lines are passed over, and a
   run stops at the first line that takes it past twice the phrase.
   One edit table serves every run that starts on the same line, since each longer run only adds rows to it.
   A table per run took seconds on a whole song with a slip in it. `guess`, a line it probably starts on,
   changes nothing but the time: a good score found first lets the other starts be given up early. */
export function nearestLines(phrase, lines, guess = -1) {
  const size = phrase.length, text = codesOf(phrase);
  let best = null;
  const beats = (sim, from) => !best || sim > best.sim || (sim === best.sim && from < best.from);
  const outOfReach = (most) => best && most + 1e-9 < best.sim;
  const left = new Array(lines.length + 1).fill(0);   // the letters from each line to the end
  for (let i = lines.length - 1; i >= 0; i--) left[i] = left[i + 1] + (lines[i] ? lines[i].length + (left[i + 1] ? 1 : 0) : 0);
  const tryFrom = (from) => {
    if (left[from] < size && outOfReach(left[from] / size)) return;
    let [prev, curr] = editRows(size + 1);
    for (let j = 0; j <= size; j++) prev[j] = j;
    let row = 0;
    for (let to = from; to < lines.length; to++) {
      if (!lines[to]) continue;
      const more = row ? " " + lines[to] : lines[to];
      let least = 0;
      for (let k = 0; k < more.length; k++) {
        least = editRow(more.charCodeAt(k), text, prev, curr, ++row);
        [prev, curr] = [curr, prev];
      }
      const sim = 1 - prev[size] / Math.max(size, row);
      if (beats(sim, from)) best = { from, to, sim };
      // No later row can be under the least of this one, nor nearer than its extra length, and the two
      // meet at a run `least` letters longer than the phrase.
      if (row > size * 2 || outOfReach(size / (size + least)) || (row >= size && outOfReach(size / row))) break;
    }
  };
  if (lines[guess]) tryFrom(guess);
  for (let i = 0; i < lines.length; i++) if (i !== guess && lines[i]) tryFrom(i);
  return best;
}

// True when `a` and `b` are the same string but for one pair of adjacent letters
// swapped ("waitign" / "waiting"). A swap is TWO substitutions to plain Levenshtein,
// so anywhere that forgives a single typo has to ask this separately — and it is the
// commonest slip of all, the hand getting ahead of the eye. Lives here rather than in
// either caller because both the bonus shelf's written words and the game's typed
// titles forgive exactly this, and two copies would drift.
export function swappedNeighbours(a, b) {
  if (a.length !== b.length) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (i >= a.length - 1) return false;
  return a[i] === b[i + 1] && a[i + 1] === b[i] &&
         a.slice(i + 2) === b.slice(i + 2);
}

// Edit distance that counts a swap of two adjacent letters as ONE edit, as a typist
// would ("brunnign" is three slips from "burning": a swap, a doubled n, a swap), where
// plain Levenshtein charges every swap twice. Optimal string alignment: a swapped pair
// is never edited again, which is all a typo measure needs.
export function typoDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let back = null;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (back && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d = Math.min(d, back[j - 2] + 1);
      }
      curr.push(d);
    }
    back = prev;
    prev = curr;
  }
  return prev[b.length];
}

// Approximate SUBSTRING match: how well `pattern` matches its best-aligned window of
// `text`, in [0,1] (1 = a clean substring; less for typos / partial). The DP's first
// row stays 0 so the pattern may start anywhere in `text`, and leftover `text` past
// the match is free — the score is 1 - min(last row) / pattern.length.
// With a minimum score, a rejected comparison may return 0 early. Accepted scores
// remain exact, including ties; callers without a minimum still get the full ratio.
export function fuzzySubstringRatio(pattern, text, minimum = 0) {
  if (!pattern.length) return 0;
  if (!text.length) return 0;
  // A strong first match often leaves only one edit available to every other song.
  // One edit can touch only one half of the pattern: find the unchanged half, then
  // check the few adjacent windows. Keep the ratio comparisons literal so an exact
  // threshold tie cannot be lost to rounding an integer edit budget.
  if (minimum > 1) return 0;
  if (minimum > 0 && 1 - 2 / pattern.length < minimum) {
    if (text.includes(pattern)) return 1;
    const oneEdit = 1 - 1 / pattern.length;
    if (oneEdit < minimum) return 0;
    const found = oneEditSubstring(pattern, text);
    if (found !== null) return found ? oneEdit : 0;
  }
  const codes = codesOf(text);
  let [prev, curr] = editRows(text.length + 1);
  prev.fill(0, 0, text.length + 1);
  for (let i = 1; i <= pattern.length; i++) {
    const rowMin = editRow(pattern.charCodeAt(i - 1), codes, prev, curr, i);
    // Row minima never decrease. Compare ratios directly: rounding an integer
    // edit budget from (1 - minimum) can wrongly reject an exact boundary score.
    if (1 - rowMin / pattern.length < minimum) return 0;
    [prev, curr] = [curr, prev];
  }
  let best = Infinity;
  for (let j = 0; j <= text.length; j++) if (prev[j] < best) best = prev[j];
  return Math.max(0, 1 - best / pattern.length);
}

function oneEditSubstring(pattern, text) {
  // A positive one-edit score requires at least two code units, so neither half is empty.
  const size = pattern.length, mid = Math.floor(size / 2);
  let windows = 0;
  for (const offset of [0, mid]) {
    const anchor = offset ? pattern.slice(mid) : pattern.slice(0, mid);
    for (let at = text.indexOf(anchor); at >= 0; at = text.indexOf(anchor, at + 1)) {
      // An insertion or deletion before the anchor shifts the window start by one.
      for (let start = at - offset - 1; start <= at - offset + 1; start++) {
        if (start < 0) continue;
        for (let length = size - 1; length <= size + 1; length++) {
          const end = start + length;
          if (end > text.length) continue;
          // Repetitive anchors can produce many windows. Bound the shortcut's work,
          // then let the ordinary DP judge the whole text instead of walking them all.
          if (++windows > 64) return null;
          let i = 0, j = start, edits = 0;
          while (i < size && j < end) {
            if (pattern[i] === text[j]) { i++; j++; continue; }
            if (++edits > 1) break;
            if (size >= length) i++;
            if (length >= size) j++;
          }
          if (edits + size - i + end - j <= 1) return true;
        }
      }
    }
  }
  return false;
}

// Mulberry32 — a fast, small seeded PRNG. Returns a factory that produces
// float values in [0, 1) each call, exactly like Math.random(). The whole state is
// the advancing counter, exposed via .state()/.seek() so a seeded sequence (the daily
// challenge) can be saved mid-run and resumed at the exact same position.
export function mulberry32(seed) {
  let s = seed | 0;
  const rng = function() {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  rng.state = () => s;
  rng.seek = (v) => { s = v | 0; };
  return rng;
}

// FNV-1a over a string, to a uint32. The workhorse for turning an identity that already
// exists (an achievement id, a keepsake id) into a seed, so a stable per-thing variation
// needs nothing stored and nothing hand-authored.
export function fnv1a(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 16777619); }
  return h >>> 0;
}

// The highlighter smudge sitting behind an earned charm, shaped from the achievement's own
// id. A marker swipe is a one-off gesture, so 200-odd charms wearing one identical blob read
// as a printed stamp repeated; giving each its own shape is what keeps them hand-laid. The
// numbers wander about as far as the single hand-picked shape this replaced (radii either
// side of a 50% circle, the tilt either side of its -3.5deg, the inset either side of 8%),
// so the family still reads as one marker held the same way. Consumed by charmMarkup as the
// --blob / --blob-rot / --blob-inset custom properties; .charm::before in styles.css keeps
// the old hand-picked values as its fallback for the charms that carry no id (the Mastery
// marks, the keepsake arrows).
export function charmBlob(id) {
  const rng = mulberry32(fnv1a(id));
  const j = (base, spread) => base + (rng() * 2 - 1) * spread;
  const r = () => `${Math.round(j(50, 11))}%`;
  return {
    radius: `${r()} ${r()} ${r()} ${r()} / ${r()} ${r()} ${r()} ${r()}`,
    rot: `${j(-3.5, 6).toFixed(1)}deg`,
    inset: `${j(8, 1.6).toFixed(1)}%`,
  };
}

// Hash a "YYYY-MM-DD" date string to a uint32 seed (djb2-style).
export function dailySeed(dateStr) {
  let h = 5381;
  for (let i = 0; i < dateStr.length; i++)
    h = (Math.imul(h, 33) ^ dateStr.charCodeAt(i)) >>> 0;
  return h;
}

/* ---------- Profanity / slur masking ---------- */
// Mask explicit words wherever lyrics or titles are SHOWN to the player (the stored
// data is untouched — matching still runs on the real words). Two tiers:
//   • SLUR_RE  — the racial slur in one featured song; ALWAYS masked, no opt-out.
//   • SWEAR_RE — general profanity; masked only when the player opts in (the
//                "censor explicit words" setting).
// Mild words ("damn", "hell", and "ass" with "dumbass" and "badass" beside it) are deliberately
// left alone: "damn" is also a valid prompt word, and masking them would over-censor common,
// non-explicit lines. A radio edit is the yardstick, and it leaves those in. Cocking a gun is not
// swearing either ("ready to cock back", "got cock, Glocks back").
const SLUR_RE  = /\bnigg(?:a|er)s?\b/gi;
// Each stem is bounded so we don't bleed into innocent words (e.g. "country" never
// matches "cunt", "Dickinson" never matches "dick"). \w* tails catch inflections
// (fucking, shitty, bitches) without enumerating every form. A compound has to name its front
// half, or the same boundary lets the whole word through (the guests sing bullshit and apeshit).
const SWEAR_RE = /\b(?:(?:moth(?:er|a))?fuck\w*|(?:bull|ape|bat|dip|dog|horse)?shit\w*|bitch\w*|slut\w*|piss\w*|dick(?:s|head|heads)?|whore\w*|cunt\w*|asshole\w*|prick(?:s)?|bastard\w*|pussy\w*|goddam(?:n\w*|mit)|cocks?(?!\W+(?:\w+\W+)?back\b)|tits|titt(?:y|ies)|hoes?|thot(?:s|t\w*)?|retard(?:s|ed)?)\b/gi;

// Keep the first and last letter, star the middle: fuck → f**k, shit → s**t,
// nigga → n***a. Trailing non-letters (an apostrophe in "fuckin'") aren't matched
// by the \w* stems, so they fall outside the mask and read cleanly.
function maskWord(w) {
  if (w.length <= 1) return "*";
  if (w.length === 2) return w[0] + "*";
  return w[0] + "*".repeat(w.length - 2) + w[w.length - 1];
}

// Mask a string for display. Slurs are masked unconditionally; general profanity
// only when `profanity` is true. Pure — returns a new string, leaves data as-is.
export function censorText(text, profanity) {
  if (text == null) return text;
  let out = String(text).replace(SLUR_RE, maskWord);
  if (profanity) out = out.replace(SWEAR_RE, maskWord);
  return out;
}

// "N years today" the readable way (singular guard; year 0 is the release day itself).
function yearsTodayPhrase(n) {
  if (n <= 0) return "out today!";
  return n === 1 ? "1 year today" : `${n} years today`;
}

// Anniversary marginalia for a "YYYY-MM-DD" date key, matched against a TS_MILESTONES
// table (month-day, so it recurs every year). Pure: no DOM, no globals — the milestones
// table is passed in, the year drives the count. Returns null on a quiet day, else a
// structured object the UI turns into a margin note (home) and a strip of tape in the game header:
//   { icon, album, headline, line, caption, aria }
// The margin note is two short handwritten lines, `headline` then `line`, and both stay short
// on purpose: it shares a row with the best line and must not be taller than it. Say a thing
// once. The headline names the day, the line says what it is, and nothing repeats the date
// back (the desk calendar and the daily ticket already carry it).
// `icon` is "cake" on her birthday, else "heart"; `album` keys the era colour (null on the
// birthday, which wears plain ink). When an original and its Taylor's Version share a day
// (Oct 27: 1989 + 1989 TV) the two collapse into one note rather than fighting for the margin.
// A "songday" hit (a date Taylor sings, e.g. April 29th) returns its own line and carries a
// songday:true flag so callers can tell it apart from a real release (see anniversaryAlbumFor).
// A songday may override the headline (August 1st shows its line, not the song title) and the
// icon (a salt shaker rather than the era heart).
export function anniversaryNote(dateKey, milestones) {
  if (!dateKey || dateKey.length < 10) return null;
  const md = dateKey.slice(5);
  const year = +dateKey.slice(0, 4);
  const hits = milestones.filter((m) => m.md === md);
  if (!hits.length) return null;

  const birthday = hits.find((m) => m.kind === "birthday");
  if (birthday) {
    const age = year - birthday.year;
    const born = age > 0
      ? `Born this day ${age} years ago, in ${birthday.year}.`
      : "Born this day.";
    return {
      icon: "cake", album: null,
      headline: `Happy ${age > 0 ? `${ordinalDay(age)} ` : ""}birthday, Taylor`,
      line: `born this day in ${birthday.year}`,
      caption: "happy birthday!",
      aria: `Happy birthday, Taylor. ${born}`,
    };
  }

  // A date Taylor sings outright (High Infidelity's April 29th, Last Kiss's July 9th):
  // its own line + caption, wearing the song's era colour, but flagged songday so the
  // anniversary daily never skews toward it (it's a lyric wink, not a release).
  const songday = hits.find((m) => m.kind === "songday");
  if (songday) {
    const headline = songday.headline || songday.title;
    return {
      icon: songday.icon || "heart", album: songday.album, ink: songday.ink, inkNight: songday.inkNight, songday: true,
      headline,
      line: songday.line || "",
      caption: songday.caption,
      // A songday with no line (August 1st is only its headline) still has to say something
      // past the day's name, so the headline stands in for the missing sentence.
      aria: `${songday.day || headline}. ${songday.line || (songday.day ? headline : "")}`.trim(),
    };
  }

  // Album / re-record day. Sort oldest-first so a combined note reads chronologically.
  const albums = hits.slice().sort((a, b) => a.year - b.year);
  const primary = albums[0];
  const caption = yearsTodayPhrase(year - primary.year);

  if (albums.length > 1) {
    // "13 today, Taylor's Version is 4": the original's age, then the re-record's, each with its
    // own verb. Without one, "Taylor's Version 4" read as the fourth version. Any longer than this
    // and the note loses the line beside a Relaxed best, so the full sentence is the spoken one.
    const [first, again] = albums.map((m) => year - m.year);
    const line = `${first} today, Taylor's Version is ${again || "out today"}`;
    return {
      icon: "heart", album: primary.album,
      headline: primary.title,
      line,
      caption,
      aria: `On this day: ${primary.title} turned ${first}, and its Taylor's Version ${again ? `turned ${again}` : "is out today"}.`,
    };
  }

  const m = primary;
  const ago = year - m.year;
  const isTV = m.kind === "tv";
  const age = ago <= 0 ? "is out today" : `turned ${ago} today`;
  // The debut shares her name, so its line says which Taylor Swift turned twenty, or the
  // note reads as her age.
  const line = m.aka ? `${m.aka} ${age}` : age;
  return {
    icon: "heart", album: m.album,
    headline: m.title,
    line,
    caption,
    aria: `${m.title}${m.aka ? `, ${m.aka},` : ""} ${age}.` +
      (ago > 0 ? ` ${isTV ? "Her re-record, out" : "Out"} this day in ${m.year}.` : ""),
  };
}

// Guest-shelf marginalia for a "YYYY-MM-DD" key, matched against a GUEST_DAYS table the same
// month-day way anniversaryNote() matches milestones. Pure: the table is passed in, the year
// drives the count, no DOM and no globals. Returns null on a quiet day, else the SAME note
// shape the milestone renderers already consume, so the slip, the day tape and the calendar need
// no new plumbing — plus `guest`, the id the caller resolves the pass ink from (this file
// knows nothing about colour).
//
// The caller resolves a real Taylor milestone FIRST and only falls back to this: it is her
// notebook, and on the one day both could speak she does. A guest day still outranks the
// sacred 13, because a birthday is a thing that happened and a 13-day is arithmetic.
//
// The margin note carries the Long Live line, because a guest day is the notebook being generous
// about somebody else rather than a fact about a record. The day tape says whose day it is
// instead ("happy birthday, Harry", "happy opening night, Wicked"): one lyric on every guest's
// tape read as the same note whatever the occasion.
//
// A row flagged `soon` is a name the shelf has announced without a catalogue yet. It gets the
// same birthday wish, since the player can read that name on the shelf, but a different eyebrow
// and a `soon` flag the renderers draw a hollow, uncoloured crown from.
export function guestDayNote(dateKey, guestDays) {
  if (!dateKey || dateKey.length < 10) return null;
  const md = dateKey.slice(5);
  const year = +dateKey.slice(0, 4);
  const g = guestDays.find((x) => x.md === md);
  if (!g) return null;

  const age = year - g.year;
  const ago = age === 1 ? "1 year ago" : `${age} years ago`;
  // A first name for the headline, which is why the table stores full names: "Happy birthday,
  // Sabrina Carpenter" reads like an envelope, and the slip is a note to a friend.
  const first = g.name.split(" ")[0];
  // The age goes in the wish ("Happy 25th birthday, Sabrina"), which is also why an arrival
  // day names its own headline: a show does not have a 23rd birthday.
  const headline = g.headline || `Happy ${age > 0 ? `${ordinalDay(age)} ` : ""}birthday, ${first}`;
  // An arrival day (Wicked's opening night, Hannah's premiere) is written as the thing it was;
  // only a person gets "born".
  const opening = g.arrived
    ? `${g.name} ${g.arrived} this day in ${g.year}${age > 0 ? `, ${ago}` : ""}.`
    : (age > 0 ? `Born this day in ${g.year}, ${ago}.` : "Born this day.");
  return {
    icon: "crown", album: null, guest: g.guest, soon: !!g.soon,
    headline,
    // The margin note's second line has room for one fact and the Long Live line, and the fact
    // is the year: a person was born in it, and an arrival says what it did, which is the front of
    // its `arrived` phrase ("opened on Broadway" gives "opened in 2003").
    // Nothing on it implies the player could go and play an announced name this afternoon,
    // and the hollow crown already marks one; the aria says "coming" outright.
    line: `${(g.arrived || "born").split(" on ")[0]} in ${g.year}, we all got crowns`,
    caption: g.caption || `happy birthday, ${first}`,
    aria: `${headline}. ${opening}${g.soon ? " Coming to the guest shelf." : ""}`,
  };
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
// Ordinal, e.g. 1 → "1st", 24 → "24th" (11/12/13 are the -th exceptions). Written for the
// day of the month and reused for birthday ages.
function ordinalDay(n) {
  const t = n % 100;
  const s = t >= 11 && t <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] || "th");
  return `${n}${s}`;
}
function digitSum(n) {
  return String(n).split("").reduce((a, d) => a + Number(d), 0);
}
// A date "adds up to 13" when its day and month reach thirteen, either by digit sum
// (24 Jul → 2+4+7) or the plain day + month (8 May → 8+5). Mirrors the reference rule.
function addsUpTo13(day, month) {
  return digitSum(day) + month === 13 || day + month === 13;
}
// The addends to show in the little equation: the day's digits when the digit-sum path
// is what qualifies (24 → 2, 4), else the whole day. The month is appended by the caller.
function sumAddends(day, month) {
  if (digitSum(day) + month === 13) return String(day).split("").map(Number);
  return [day];
}

// The game's sacred 13, celebrated on the ordinary days the milestone table doesn't already
// claim: the 13th of any month, and dates that "add up to 13" (24 Jul, 8 May …). Returns the
// same note shape as anniversaryNote() so the existing renderers can consume it, but with
// tone:"minor" (the UI keeps it quieter than an album release), icon:"thirteen", and no album
// (plain ink). Pure: date string in, structured note or null out. Milestone days take priority,
// so the caller resolves a real anniversary first and only falls back to this on a quiet day.
export function thirteenNote(dateKey) {
  if (!dateKey || dateKey.length < 10) return null;
  const month = +dateKey.slice(5, 7);
  const day = +dateKey.slice(8, 10);
  if (!month || !day) return null;

  const isThirteenth = day === 13;
  const isSum = addsUpTo13(day, month);
  if (!isThirteenth && !isSum) return null;

  const monthName = MONTH_NAMES[month - 1];
  const sumPhrase = isSum ? [...sumAddends(day, month), month].join(" + ") + " = 13" : "";
  const base = { icon: "thirteen", album: null, tone: "minor" };

  // A 13th that also adds up (13 Sep: the date is 13, and 1+3+9 = 13 too).
  if (isThirteenth && isSum) {
    return {
      ...base,
      headline: "The 13th, twice over",
      line: `and ${sumPhrase} too`,
      caption: "lucky 13",
      aria: `It's the 13th of ${monthName}, and the date adds up to 13.`,
    };
  }
  if (isThirteenth) {
    return {
      ...base,
      headline: "It's the 13th",
      line: "Taylor's lucky number",
      caption: "the 13th",
      aria: `It's the 13th of ${monthName}, Taylor's lucky number.`,
    };
  }
  return {
    ...base,
    headline: "Today adds up to 13",
    line: `${ordinalDay(day)} of ${monthName}: ${sumPhrase}`,
    caption: "adds up to 13",
    aria: `Today's date adds up to 13. ${sumPhrase}.`,
  };
}

/* What a right answer says about the player's habit with a word. `counts` is how often each
   title has answered it before this page, and `same` says whether two titles are one song (its
   other pressings are the same habit).
     { again: n }  the song has answered this word before, and this makes n
     { broke: t }  every answer before this one was t, at least twice, and this one is not
     null          neither: a first answer, a lone earlier one, or a word already varied */
export function answerHabit(counts, title, same = (a, b) => a === b) {
  const before = Object.keys(counts || {}).filter((t) => counts[t] > 0).sort((a, b) => counts[b] - counts[a]);
  const times = (list) => list.reduce((n, t) => n + counts[t], 0);
  const mine = before.filter((t) => same(t, title));
  if (mine.length) return { again: times(mine) + 1 };
  if (times(before) >= 2 && before.every((t) => same(t, before[0]))) return { broke: before[0] };
  return null;
}
/* Change Of Heart: somewhere in a word's latest answers (oldest first), the same song `run` times in
   a row and then a different one. The different one may be a song the word has had before. Asking
   for a NEW one would shut the charm for good on a notebook that has used every song, whereas a
   fresh run of repeats can always be started, whatever came before it. */
export function changeOfHeart(titles, run, same = (a, b) => a === b) {
  let n = 0;
  for (let i = 0; i < (titles || []).length; i++) {
    if (i && same(titles[i], titles[i - 1])) { n++; continue; }
    if (n >= run) return true;
    n = 1;
  }
  return false;
}
// The repeats worth a remark. Spaced out on purpose: said every time, it is nagging.
export function habitRemarkDue(n) {
  return [3, 5, 8, 13].includes(n) || (n >= 20 && n % 10 === 0);
}
