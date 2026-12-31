"use strict";
// Shared lyric-matching core. Pure, state-free, and reused by BOTH the game
// (js/app.js) and the lyrics searcher (/search) so they always agree on what a word
// "matches". Nothing here reads game state: every function takes an explicit `strict`
// boolean and does no censoring. The game's defaulting + censoring wrappers live in
// app.js (they resolve effectiveStrict()/censor() and then delegate here).
import { escapeRegExp, escapeHtml } from "./util.js";

// JavaScript's `\b` only understands ASCII word characters, so it treats the edge
// before an accented letter as a word boundary and the edge after one as no boundary
// at all. Lyrics also use typographic apostrophes while player-entered prompts use the
// straight form. Keep both details in one shared pattern layer so the game and searcher
// agree on exact matches, stem matches, and highlighting.
const WORD_CHAR = "\\p{L}\\p{M}\\p{N}_";
const APOSTROPHE_PATTERN = "['’‘]";

export function canonicalMatchText(text) {
  return String(text).replace(/[’‘]/g, "'");
}

// Typed words without the punctuation round them: a query pasted in quotes, or ended with the full
// stop a phone writes for two spaces. What is inside a word stays ("L.A", "oh-oh"), so do its
// apostrophes ('cause, goin'), and punctuation with no word in it is left as it was typed.
const LOOSE_ENDS = /^[^\p{L}\p{M}\p{N}']+|[^\p{L}\p{M}\p{N}']+$/gu;
export function plainWords(text) {
  return text.split(/\s+/).map((word) => word.replace(LOOSE_ENDS, "")).filter(Boolean).join(" ") || text.trim();
}

export function exactWordBody(word) {
  return escapeRegExp(canonicalMatchText(word)).replace(/'/g, APOSTROPHE_PATTERN);
}

export function boundedWordBody(body) {
  return `(?<![${WORD_CHAR}])(?:${body})(?![${WORD_CHAR}])`;
}

// A number word as the booklet may print it: "It's 2 AM, feelin' like I just lost a friend" sings
// "two", and a page for "two" that marks Breathe wrong is the game not reading its own lyrics. The
// digits have to stand alone or run into the hour ("4AM"), so "1944", "4th" and "G5" are no "four"
// or "five". "One" is not here: "1" is everywhere in a guest's sheets and the word is never dealt.
const NUMERALS = { __proto__: null, zero: 0, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90 };
const NUMBER_WORDS = new Map(Object.entries(NUMERALS).map(([word, n]) => [n, word]).concat([[1, "one"]]));
// A number under a hundred in letters, as a lyric key holds it ("22" is "twenty two"), or "".
export function numberInWords(n) {
  return NUMBER_WORDS.get(n) || (n > 20 && n < 100 ? `${NUMBER_WORDS.get(n - n % 10)} ${NUMBER_WORDS.get(n % 10)}` : "");
}
// The same number written the other way: "15" for "fifteen", "fifteen" for "15". "" for no number.
export function otherNumeral(token) {
  if (/^\d{1,2}$/.test(token)) return numberInWords(+token);
  return token === "one" ? "1" : token in NUMERALS ? `${NUMERALS[token]}` : "";
}
function numeralTokens(word) {
  const n = NUMERALS[canonicalMatchText(word).toLowerCase()];
  return n === undefined ? [] : [`${n}`, `${n}am`, `${n}pm`];
}
// A word the sheets spell two ways, by who typed the booklet up: Gorgeous has "Whisky on ice" where
// four other songs drink whiskey, coney island's skies are "the darkest grey", and one Christmas has
// "My momma's in the kitchen". One word to anyone singing it, so a page for either takes both.
const SPELLINGS = [["gray", "grey"], ["whiskey", "whisky"], ["mama", "momma"], ["okay", "ok"]];
// Every other way the page's word may be printed, each a whole token.
function printedTokens(word) {
  const w = canonicalMatchText(word).toLowerCase();
  return [...numeralTokens(w), ...SPELLINGS.filter((pair) => pair.includes(w)).flat().filter((x) => x !== w)];
}
// The bare word, however it is printed: what a match with word variants off allows.
export function strictBody(word) {
  return [exactWordBody(word), ...printedTokens(word)].join("|");
}

// Prefix-stem match: the word as the start of a token, plus a suffix, so "gold"
// matches "golden", "dream" matches "dreamer". The leading boundary keeps it safe (e.g.
// "love" won't match "glove"/"clover"; "rain" won't match "train").
//
// The tail is a BOUNDED suffix set, never [a-z']*. An open tail reads as harmless
// until you count it: on the real catalogue it made "start/started/starting" answer
// the word "star" (80 of star's 83 songs held no "star" at all), "since/sing" answer
// "sin", "tears/teach" answer "tea", "earned" answer "ear". Over a hundred playable
// words had a MAJORITY of their valid songs be words unrelated to the prompt. Bounding
// the tail costs ~7% of matches, leaves every word still playable, and keeps the honest
// derivations (gold→golden, dream→dreamer, slow→slowly, blood→bloody).
// Deliberately absent: a bare "d". It would buy die→died but also car→card, men→mend,
// ten→tend; the silent-e rule below buys the same three-letter past tenses cleanly.
// "ins" sits beside "in" and "ings" for the g-dropped plural: normalizeLyric folds "feelings"
// to "feelins" the same way it folds "feeling" to "feelin", and a tail carrying two of those
// three spellings is what leaves a page for "feel" unable to see a line about feelings.
export const STEM_TAIL =
  "(?:s|es|ed|ing|in|ins|ings|er|ers|est|y|ies|ied|ier|iest|able|en|ly|less|ness|ful|'s|'d|'ll|'re|'ve)?";
// These are the common inflections that CHANGE the stem first and so slip past even an
// open tail: silent-e drop (love→loving), consonant+y→i (city→cities), and final-consonant
// doubling (run→running). Each mutated stem is followed by its own bounded suffix set, so
// time→timing matches but "timber" never does. The bare "est" is the superlative of all three
// (brave→bravest, happy→happiest, sad→saddest), beside the "braver" and "sadder" already here.
// Bare "in" (not "in'") so it still matches before a trailing apostrophe. A closing
// boundary after the apostrophe cannot work, but the boundary after the "n" can
// backtrack onto the "n" inside "lovin'". Covers g-dropped forms either way.
export const INFLECT = "(?:ing|in|ins|ings|ed|er|ers|es|est|y|ies|ied|ier|iest|able)";
// The y-to-i words take "ly" and "ness" too, as every other word does through the tail: happy
// reaches happiness and easy easily, the way sad reaches sadness and safe safely. Not "ful":
// "beautiful" is a prompt word of its own, and would be 27 of the songs on a page for "beauty".
const Y_INFLECT = INFLECT.replace(")", "|ly|ness)");
export function wordVariants(word) {
  const w = canonicalMatchText(word).toLowerCase();
  const alts = [exactWordBody(w) + STEM_TAIL];   // base: word + one bounded suffix
  if (w.endsWith("ing") && /[aeiouy]/.test(w.slice(0, -3))) alts.push(exactWordBody(w.slice(0, -1)) + APOSTROPHE_PATTERN + "?");
  // Length 3, not 4: the three-letter -e words are exactly the ones the missing bare "d"
  // would otherwise strand (die→died, lie→lied, eye→eyed, ice→icy), and shortening it here
  // adds nothing else on the catalogue.
  if (w.length >= 3 && w.endsWith("e")) alts.push(exactWordBody(w.slice(0, -1)) + INFLECT);
  if (w.length >= 3 && w.endsWith("ie")) alts.push(exactWordBody(w.slice(0, -2) + "y") + "(?:ing|in|ings|ins)");
  if (w.length >= 3 && /[^aeiou]y$/.test(w)) alts.push(exactWordBody(w.slice(0, -1) + "i") + Y_INFLECT);
  if (w.length >= 3 && /[^aeiou][aeiou][^aeiouwxy]$/.test(w)) alts.push(exactWordBody(w + w.slice(-1)) + INFLECT);
  return alts;
}

// A handful of prompt words have an UNRELATED word sitting one silent "e" away, and English
// spells that other word's inflections as the prompt word plus an ordinary suffix: star + ed
// and stare + d are the same five letters, so "he stared at me" answered the word "star".
// No rule separates these: the consonant-doubling rule that wrongly gives car→carry is the
// same one that rightly gives star→starry, so the collisions are named instead.
// Each list is the OTHER word's family, never the prompt word's own: scar keeps scarred,
// scarring and scars, it only loses the forms that belong to "scare".
// Not listed, deliberately: breath/breathe, which are one family (breathed is a form of the
// prompt word, not a false friend), and mad/made and bar/bare-as-a-noun, which can't collide
// because the tail has no bare "e" to reach the other word's base form.
export const FALSE_FRIENDS = {
  __proto__: null,
  bar:  ["bared", "bares", "baring", "barin", "barer", "barest",                // bare
         "barry"],                                                             // Barry, a name
  car:  ["cared", "cares", "caring", "carin", "carer", "carers",                // care
         "carry", "carried", "carries", "carrier"],                             // carry
  plan: ["planed", "planes", "planing", "planin"],                              // plane
  cab:  ["cabin", "cabins"],                                                    // cabin
  scar: ["scared", "scares", "scaring", "scarin", "scary", "scarier", "scariest"], // scare
  spin: ["spines"],                                                             // spine
  star: ["stared", "stares", "staring", "starin"],                              // stare
  // The same collision through the tail itself rather than a silent "e": a whole other word
  // that happens to be the prompt word plus an ordinary suffix. Measured on the catalogue,
  // 9 of bus's 11 songs only sang "busy" and 18 of man's 53 only sang "many".
  bus:    ["busy", "busier", "busiest", "busied", "busies"],                    // busy
  cat:    ["cater", "caters"],                                                  // cater
  ear:    ["early"],                                                            // early
  hero:   ["heroin", "heroins"],                                                // heroin
  hung:   ["hunger", "hungers"],                                                // hunger
  man:    ["many", "manner", "manners"],                                        // many, manner
  should: ["shoulder", "shoulders"],                                            // shoulder
  // And through the stem-changing alternates in wordVariants: the doubled consonant (let +
  // t + er) and the dropped "e" (hole - e + y, move - e + ies). 6 of hole's 14 songs were
  // "holy", Holy Ground among them, and "letter" put Tim McGraw on a page for "let".
  // babe is the worst of them: 80 of its 101 songs only sang "baby", which made it a second,
  // easier page for the word "baby" rather than a word of its own. It keeps 21 songs.
  babe:   ["baby", "babies", "baby's"],                                         // baby
  hole:   ["holy"],                                                             // holy
  let:    ["letter", "letters"],                                                // letter
  move:   ["movie", "movies"],                                                  // movie
  store:  ["story", "stories", "storied"],                                      // story
  pen:    ["penny", "pennies"],                                                 // penny
  // And the "-er" nouns that are a thing of their own rather than a form of the verb: 5 of
  // draw's 8 songs only had a drawer in them, and 4 of sweat's 7 only a sweater.
  draw:   ["drawer", "drawers"],                                                // drawer
  dress:  ["dresser", "dressers"],                                              // dresser
  sneak:  ["sneaker", "sneakers"],                                              // sneaker
  sweat:  ["sweater", "sweaters"],                                              // sweater
  // The guests' own. The table is shared, so these are keyed by word like the rest, but they
  // were found in a guest's catalogue: "read" took 4 of Hannah Montana's 6 songs through
  // "ready" (Are You Ready, Let's Get Crazy), "met" took Sabrina Carpenter's "meter".
  read:   ["ready", "readied", "readies"],                                      // ready
  met:    ["meter", "meters"],                                                  // meter
  angel:  ["angeles"],                                                          // Los Angeles
  town:   ["townes"],                                                           // Townes, a name
  turn:   ["turner"],                                                           // Turner, a name
  skin:   ["skinny", "skinnier", "skinniest"],                                  // skinny
  live:   ["liver", "livers"],                                                  // liver
  suit:   ["suites"],                                                           // suite
  phone:  ["phony", "phonies"],                                                 // phony
  home:   ["homie", "homies"],                                                  // homie
};
// A zero-width veto to sit just inside the leading boundary, so a false friend can never be the
// token the alternation lands on. Empty for every word with nothing to disown.
export function falseFriendGuard(word) {
  const bad = FALSE_FRIENDS[canonicalMatchText(word).toLowerCase()];
  return bad ? "(?!(?:" + bad.map(exactWordBody).join("|") + ")(?![" + WORD_CHAR + "]))" : "";
}
// The same lenient alternation WITHOUT the veto, or null for the words that have
// nothing to disown. It lets a caller tell "the veto refused this token" apart from "this
// token has nothing to do with the word", which is a distinction worth saying out loud:
// "he stared at me" on a page for "star" is a rejection a player will argue with, and the
// game's near-miss nudge answers it. Never use this to MATCH; the veto exists because
// these forms belong to another word entirely.
export function falseFriendRegex(word) {
  if (!FALSE_FRIENDS[canonicalMatchText(word).toLowerCase()]) return null;
  return new RegExp(boundedWordBody("(?:" + wordVariants(word).join("|") + ")"), "iu");
}
// The lenient alternation, guarded, ready to drop inside a group. Every caller that builds
// its own regex out of wordVariants should use this instead, so a form the matcher refuses
// can never still be the one a card highlights.
export function variantBody(word) {
  return falseFriendGuard(word) + "(?:" + [...wordVariants(word), ...printedTokens(word)].join("|") + ")";
}

// Built regexes, memoised by word. Compiling one is cheap; compiling the same one six
// hundred thousand times is not. Matching a typed answer against the playable list builds
// one per word, 733 of them, and indexPlayableWords asks for another 1,466 before the
// notebook opens. Sharing the object is safe precisely because nothing here is global- or
// sticky-flagged: every caller only ever runs `.test` or `.exec` on it, and an "i" regex
// carries no lastIndex between calls, so two callers can hold the same one at once.
//
// The cache is capped and cleared wholesale on overflow rather than evicted one at a time.
// Player-typed answers reach wordRegex too, so the key space is not just the 733 playable
// words and must not be allowed to grow without limit; a plain wipe keeps the bookkeeping
// free, and the words that matter are re-compiled the next time they are asked for.
const RX_CACHE = new Map();
const RX_CACHE_MAX = 4000;

// Lenient (strict falsy) also matches the inflected forms above (cheat→cheats);
// strict requires the exact word. `strict` is an explicit boolean here; the game
// wrapper resolves its default from effectiveStrict() before calling.
export function wordRegex(word, strict) {
  const canonical = canonicalMatchText(word);
  const key = (strict ? "s\u0000" : "l\u0000") + canonical;
  const hit = RX_CACHE.get(key);
  if (hit) return hit;
  const body = strict ? strictBody(canonical) : variantBody(canonical);
  const rx = new RegExp(boundedWordBody(body), "iu");
  if (RX_CACHE.size >= RX_CACHE_MAX) RX_CACHE.clear();
  RX_CACHE.set(key, rx);
  return rx;
}

// The same lenient match over a text put through plainLetters, for a caller with a hundred words to find on one sheet. With no
// accented letter left to look out for, the boundary is plain ASCII, and compiles in a sixtieth of the time (the note below).
// plainLetters keeps every place in the text where it was. The word has to be plain itself, as every one the game deals is.
export function plainLetters(text) {
  return text.replace(/[^\x00-\x7f]/gu, (c) => (/[\p{L}\p{M}\p{N}]/u.test(c) ? "_".repeat(c.length) : c));
}
export function plainWordRegex(word) {
  return new RegExp(boundedWordBody(variantBody(canonicalMatchText(word))).replaceAll(WORD_CHAR, "\\w"), "i");
}

// A word index over a catalogue's texts (lyric sheets, or titles), so the catalogue scans can
// ask "which of these does wordRegex(word, strict) match?" WITHOUT compiling wordRegex.
//
// Why: the boundary class is Unicode (\p{L}\p{M}\p{N}), and a regex carrying it under the "iu"
// flags costs V8 about 0.4ms to compile on a desktop, against about 0.006ms for the same
// pattern in ASCII. Startup asked that question of every playable word, lenient and strict,
// lyrics and titles: two of those regexes per word, 857 words, the whole of a phone's
// four-second boot. Running them over fewer songs saved nothing, because the time was never
// in the running.
//
// Why the answer is the same: wordRegex is a boundary, a guard and an alternation, and its
// boundary is a whole-token edge. So it matches a text exactly when some TOKEN of the text
// (a run of word characters, cut where the boundary cuts) is, whole, one of the alternation's
// spellings and not one of the guard's. The alternation's optional apostrophe tails ('s, 'll,
// lovin') do not break that: each also matches with the tail left off, ending on the same
// token edge. The other ways a word may be printed (printedTokens) are whole tokens already.
// Tokens are compared lower-cased; the long s is the one letter "iu" folds onto
// ASCII that toLowerCase does not, so it is folded by hand. A word that is not plain ASCII
// letters and digits, or whose guard names a spelling with an apostrophe in it, gets null and
// the caller runs the real regex instead. Checked against wordRegex on every word and every
// sheet and title of Taylor and every guest, lenient and strict: the same texts, every one.
const TOKEN_SPLIT = new RegExp(`[^${WORD_CHAR}]+`, "u");
const PREFIX_K = 3;
export function buildLyricTokenIndex(texts) {
  const vocab = new Map();     // token -> ascending indexes of the texts holding it
  texts.forEach((text, i) => {
    for (const tok of String(text).toLowerCase().replace(/ſ/g, "s").split(TOKEN_SPLIT)) {
      if (!tok) continue;
      const at = vocab.get(tok);
      if (!at) vocab.set(tok, [i]);
      else if (at[at.length - 1] !== i) at.push(i);
    }
  });
  const byPrefix = new Map();  // first one to three letters -> the tokens starting with them
  for (const tok of vocab.keys()) {
    for (let k = 1; k <= Math.min(PREFIX_K, tok.length); k++) {
      const p = tok.slice(0, k);
      const list = byPrefix.get(p);
      if (list) list.push(tok); else byPrefix.set(p, [tok]);
    }
  }
  return { vocab, byPrefix };
}
// Every spelling the alternation can start with is one of these: the word (its base and tail,
// and the doubled consonant), the word less its last letter (the g-dropped -ing, the silent-e
// drop), and the two stem swaps (-ie to -y, consonant-y to -i). They only narrow which tokens
// get the anchored test below; that test is what decides.
function tokenPrefixes(w) {
  const out = [w];
  if (w.length >= 3 && (w.endsWith("e") || (w.endsWith("ing") && /[aeiouy]/.test(w.slice(0, -3))))) out.push(w.slice(0, -1));
  if (w.length >= 3 && w.endsWith("ie")) out.push(w.slice(0, -2) + "y");
  if (w.length >= 3 && /[^aeiou]y$/.test(w)) out.push(w.slice(0, -1) + "i");
  return out;
}
// The ascending indexes of the texts wordRegex(word, strict) matches, or null when the word is
// one this makes no promise about and the caller must run the regex.
export function indexMatches(index, word, strict) {
  const w = canonicalMatchText(word).toLowerCase();
  if (!/^[a-z0-9]+$/.test(w)) return null;
  const bad = FALSE_FRIENDS[w] || [];
  if (bad.some((f) => !/^[a-z0-9]+$/.test(f))) return null;
  let hits;
  const printed = printedTokens(w).flatMap((t) => index.vocab.get(t) || []);
  if (strict) hits = printed.length ? [...new Set([...index.vocab.get(w) || [], ...printed])].sort((x, y) => x - y) : index.vocab.get(w) || [];
  else {
    // The same alternation wordRegex uses, anchored to a whole token and compiled without the
    // Unicode flag: tokens are already cut and lower-cased, so it needs neither.
    const whole = new RegExp("^(?:" + wordVariants(w).join("|") + ")$");
    const seen = new Set(), out = new Set(printed);
    for (const pre of tokenPrefixes(w)) {
      for (const tok of index.byPrefix.get(pre.slice(0, PREFIX_K)) || []) {
        if (!tok.startsWith(pre) || seen.has(tok)) continue;
        seen.add(tok);
        if (whole.test(tok) && !bad.includes(tok)) for (const i of index.vocab.get(tok)) out.add(i);
      }
    }
    hits = [...out].sort((x, y) => x - y);
  }
  return hits;
}

// The ADD-ONLY half of the lenient match: the word kept whole, with letters only ever added to
// the end of it. "haze" reaches "hazes", "hazed" and "hazing"; it does not reach "hazy", because
// getting there means taking the "e" off first. Two of the four alternations above survive the
// cut: the bounded suffix tail, and the doubled final consonant (admit → admitted, run →
// running, which really is only letters added), and the two that mutate the stem are dropped:
// the silent-e drop and the consonant+y→i swap both REPLACE a letter before they add any, and
// the g-dropped "lovin'" alternate takes one away.
//
// This is not a general tightening of the game and must not become one: the ordinary lenient
// match is what makes a page winnable from a half-remembered lyric, and every mode still uses
// it. This exists for Common Thread, where the answer IS a word rather than a song. There, one
// word has to run through every line on the page, and "close enough to another form of it" makes
// the puzzle unreadable; you can see what the lines share or you cannot, and a rule that quietly
// accepts a word you can't see in front of you is a rule nobody can play to.
export function addedVariants(word) {
  const w = canonicalMatchText(word).toLowerCase();
  const alts = [exactWordBody(w) + STEM_TAIL];
  // A word that already ends in "e" spells its past and agent forms by adding a single letter to
  // the whole word: haze → hazed, love → loved, haze → hazer, and STEM_TAIL cannot reach them,
  // because it deliberately carries no bare "d" (it would buy car → card and ten → tend). The
  // lenient matcher gets there through the silent-e alternate instead, which is exactly the
  // alternate dropped above. Gating the bare tail on that final "e" is what keeps it honest: an
  // "e" is what makes the added letter a real inflection rather than the start of another word.
  if (w.length >= 3 && w.endsWith("e")) alts.push(exactWordBody(w) + "(?:d|rs?)");
  if (w.length >= 3 && /[^aeiou][aeiou][^aeiouwxy]$/.test(w)) alts.push(exactWordBody(w + w.slice(-1)) + INFLECT);
  return alts;
}
// Memoised beside wordRegex's cache, under its own key prefix, and carrying the same false-friend
// veto: "stared" is star + ed and so passes the add-only test on spelling alone, while still
// belonging to another word entirely.
export function addedLettersRegex(word) {
  const canonical = canonicalMatchText(word);
  const key = "a\u0000" + canonical;
  const hit = RX_CACHE.get(key);
  if (hit) return hit;
  const body = falseFriendGuard(canonical) + "(?:" + addedVariants(canonical).join("|") + ")";
  const rx = new RegExp(boundedWordBody(body), "iu");
  if (RX_CACHE.size >= RX_CACHE_MAX) RX_CACHE.clear();
  RX_CACHE.set(key, rx);
  return rx;
}

// A miss's consolation: the form of the page's word a song DOES sing when the matcher can't
// reach it. The lenient tail only ever adds to the word, so a page for "works" refuses
// "worked", "knowing" refuses "know" and "hands" refuses "hand", and a player who named a song
// built on that very verb deserves to be told it was close for a reason. Measured on the
// catalogue: 58 playable words, about a thousand wrong songs, sing a sibling form.
//
// A sibling is a strict inflection of a shared root (plural, past, -ing, g-dropped -in), so
// "greed" never finds "green" and "lately" never finds "late". Two kinds of near-twin are
// refused by name: the false friends above in both directions ("scared" is not a form of
// "scar", and "scar" is not a form of "scared"), and a few prompt words whose apparent root is
// another word ("news" is not new things, "clothes" are not cloths, "tired" is not tires, and the
// "tears" a song cries are not its "tear us apart").
// The refusal is per root, not per word: "scared" loses the root "scar" and keeps "scare", so
// a page for "scared" still hears that False God sings "scare", and "baby" still finds "babies".
const falseFormOf = (root, form) => !!(FALSE_FRIENDS[root] && FALSE_FRIENDS[root].includes(form));
const NO_SIBLINGS = new Set(["news", "clothes", "tired", "tears"]);
function inflections(r) {
  const f = new Set([r, r + "s"]);
  const add = (stem, tails) => tails.forEach((t) => f.add(stem + t));
  if (r.endsWith("e")) {
    add(r, ["d"]);
    add(r.slice(0, -1), ["ing", "in"]);
  } else if (/[^aeiou]y$/.test(r)) {
    add(r.slice(0, -1), ["ies", "ied"]);
    add(r, ["ing", "in"]);
  } else {
    add(r, ["es", "ed", "ing", "in"]);
    if (/[^aeiou][aeiou][^aeiouwxy]$/.test(r)) add(r + r.slice(-1), ["ed", "ing", "in"]);
  }
  return f;
}
// Every root the word could be an inflection of, the word itself included.
function siblingRoots(w) {
  const out = new Set([w]);
  for (const s of ["s", "es", "ed", "d", "ing", "ies", "ied"]) {
    if (!w.endsWith(s) || w.length - s.length < 3) continue;
    const r = w.slice(0, -s.length);
    out.add(r); out.add(r + "e");
    if (s[0] === "i") out.add(r + "y");
    // Undo a doubled consonant, but not one English doubles anyway: "filled" is fill + ed,
    // and undoubling it to "fil" would offer "files".
    if (/([^aeioulsfz])\1$/.test(r)) out.add(r.slice(0, -1));
  }
  return [...out].filter((r) => inflections(r).has(w));
}
// `own` is the regex the page is judged by, so a form it already accepts is never offered as a
// near miss (and strict matching, which accepts less, is offered more). Returns the sibling
// sung most often in `text`, or "" when there is none.
export function siblingForm(word, text, own) {
  const w = canonicalMatchText(word).toLowerCase();
  if (NO_SIBLINGS.has(w)) return "";
  const tally = new Map();
  for (const t of canonicalMatchText(text).toLowerCase().match(/\p{L}+/gu) || []) tally.set(t, (tally.get(t) || 0) + 1);
  let best = "", most = 0;
  for (const r of siblingRoots(w)) {
    if (falseFormOf(r, w)) continue;
    for (const t of inflections(r)) {
      if (t === w || falseFormOf(r, t) || !tally.has(t) || own.test(t)) continue;
      // A g-dropped form is printed the way the booklet spells it: "screamin'". Tested against
      // the root itself rather than its ending, so "beginnin'" keeps its apostrophe too.
      if (tally.get(t) > most) { best = t.endsWith("in") && t !== r ? t + "'" : t; most = tally.get(t); }
    }
  }
  return best;
}

// The other near miss: the word sung inside a compound, "never sings damn, but it does sing
// goddamn". The rest of the compound must be a word the game itself deals (`dict`, the
// corpus's prompt words) and three letters or more, which is what keeps "art" out of "heart"
// and "ear" out of "year". A few dealt words are also common endings, and a compound that
// splits on one of them is usually an inflection in disguise ("barbed" is not bar and bed,
// "season" is not sea and son, "scarlet" is not scar and let, "friendship" has no ship in it), so
// those never count as halves.
const SUFFIX_SHAPED = new Set(["red", "bed", "ring", "king", "let", "ten", "son", "ship"]);
export function compoundForm(word, text, own, dict) {
  const w = canonicalMatchText(word).toLowerCase();
  if (!dict || w.length < 3) return "";
  const tally = new Map();
  for (const t of canonicalMatchText(text).toLowerCase().match(/\p{L}+/gu) || []) tally.set(t, (tally.get(t) || 0) + 1);
  let best = "", most = 0;
  for (const [t, n] of tally) {
    if (t.length <= w.length || own.test(t)) continue;
    const rest = t.endsWith(w) ? t.slice(0, -w.length) : t.startsWith(w) ? t.slice(w.length) : "";
    const tail = t.endsWith(w) ? w : rest;
    if (rest.length < 3 || !dict.has(rest) || SUFFIX_SHAPED.has(tail)) continue;
    if (n > most) { best = t; most = n; }
  }
  return best;
}

// The first lyric line bearing the word (trimmed). Prioritise a line with the *exact*
// prompt word over a looser stem variant (e.g. "babe" shouldn't surface a line whose
// only match is "baby"). Only the lenient path falls back; a strict caller already
// wants exact-only. Falls back to the first line if nothing matches.
export function extractLineWithWord(lyrics, word, strict) {
  const lines = lyrics.split("\n");
  if (!strict) {
    const exactRx = wordRegex(word, true);
    const exactLine = lines.find((l) => exactRx.test(l));
    if (exactLine) return exactLine.trim();
  }
  const rx = wordRegex(word, strict);
  const line = lines.find((l) => rx.test(l)) || lines[0] || "";
  return line.trim();
}

// Wrap the matched word in <mark> for display. The line must already be censored by
// the caller (censoring is a game concern, not a matching one). Mark the real word
// when the line actually contains it; only fall back to the looser stem variants when
// it doesn't, so "babe" never highlights "baby".
export function highlightWord(line, word, strict) {
  // Several words at once is Both Of Us, whose one line can sing more than one of them.
  const body = [].concat(word).map((w) =>
    (strict || wordRegex(w, true).test(line) ? strictBody(w) : variantBody(w))).join("|");
  const rx = new RegExp(boundedWordBody("(" + body + ")"), "giu");
  // Match the original text: escaping first hides punctuation matches and lets
  // words such as "amp" match inside the HTML entities created by escaping.
  let html = "", pos = 0;
  for (const hit of line.matchAll(rx)) {
    let end = hit.index + hit[0].length;
    if (hit[0].includes(".") && line[end] === ".") end++;   // "L.A" is saved without its last dot, and the pen takes it in
    html += escapeHtml(line.slice(pos, hit.index)) + "<mark>" + escapeHtml(line.slice(hit.index, end)) + "</mark>";
    pos = end;
  }
  return html + escapeHtml(line.slice(pos));
}
