/* The picture of a finished bonus game: the BACK COVER of the zine it was played from, laid on the notebook's page
   (js/pictureframe.js, whose head says how a page is made). A bonus run has no bracelet and no records board, so this listing is
   its only keepsake.

   One upright card, on the page's own two edges, and each thing has its one place on it:
     the cover     tilted over the card's top edge, under a strip of tape in the game's own color
     beside it     what this is, the game's name and what it asks, then the number, alone, with one line under it: what the run
                   has to say for itself, or what the number counts. A stamp stands at the number's right
     the tallies   on an endless run longer than the list under them, a stroke for every page it got through
     the list      a row a page, or, when a run was lost on its first, the one song that did it, as large as it will go
     the dare      a last line for whoever is sent it
   Pure of app state: buildBackMeta in js/app.js says what goes on it. The cover needs nothing carried with it, since
   js/zine.js draws it with no <use> and no CSS colors so that it can be lifted in here whole. */

import {
  L, R, TYPE, esc, measureText, handFont, typeFont, fitSize, balance, inkIn, inkPast, inks, hand, type, typeMid, wordmark, pressedStamp, stampSize,
  washiTape, pageFoot, framePage, pictureBlob, downloadPng, copyPng,
} from "./pictureframe.js";
import { TAPE_PRINTS } from "./tapeprints.js";
import { signSheet } from "./signs.js";

/* What stands beside each song in the listing, game by game: over the list on the page and in the picture. A second one is the
   endless side's, where that is something else. */
export const BACK_NOTES = {
  "spot-the-slip": ["the word she sings"],
  "then-what": ["lines right out of four", "its album"],
  "only-here": ["its rarest word, and points", "its rarest word"],
  "aaron-or-jack": ["who produced it"],
  "who-held-the-pen": ["how many wrote it"],
  "nashville": ["whose it is"],
  "sing-it-back": ["the missing word"],
  "name-that-song": ["its album"],
  "redacted": ["the points it paid", "the tape peeled off"],
  "word-cloud": ["its biggest word"],
  "so-many-signs": ["its pictures, and points", "its pictures"],
  "running-order": ["its track, and the time"],
  "the-capitals": ["its album, and what it hid"],
};
// What a game asked, for somebody who has never seen it: its line on the shelf (BONUS_GAMES in js/config.js), or these, where
// that one leans on the page beside it.
export const BACK_ASKS = {
  "then-what": "One line, and three that might follow it. Pick the right one.",
  "only-here": "Six words from one song. Which turns up in the fewest songs?",
  "aaron-or-jack": "Who produced it: Aaron Dessner, Jack Antonoff, or both?",
  "who-held-the-pen": "Did she write it alone, with one other person, or with more?",
  "nashville": "Is it a song she never released, or another singer’s?",
  "redacted": "A verse under tape. Peel as little as you can, and name the song.",
  "word-cloud": "A song’s own words, out of order. Name the song.",
  "the-capitals": "A secret message from a lyric booklet. Name the song.",
};

const TOP = 148, SL = L + 24, SR = R - 24, COL = SR - SL;      // the card's top edge, and its writing column
const COVER_H = 240, COVER_W = COVER_H * 0.75, HEAD = 270;     // the cover, and how far down the card the rule under its head is
const TX = SL + COVER_W + 26, TW = SR - TX;                    // the column beside the cover
const ROW = 42, TITLE = 30, SMALLER = 27, LINE = 25;           // a row of the list, a title, a size down, and from one line of a long one to the next
const TITLE_X = SL + 42, MARK_X = SR - 24, SAID_X = MARK_X - 13; // where titles start, where a tick does, and where the word beside it ends
const TRACK = 0.6, PIC = 34, PIC_GAP = 5;                      // the letter-spacing of the small capitals, and So Many Signs' pictures

const caps = (s) => String(s || "").toUpperCase();
const typedW = (s, track = TRACK) => measureText(s, typeFont(TYPE)) + Math.max(0, Array.from(s).length - 1) * track;

/* ---------- Its colors ----------
   The card on the page has stock of its own, by day and at night (.bg-back in styles.css: keep the two in step), and so has this.
   `lamp` is what the desk lamp takes off a printed cover at night (--print-lamp). */
function cardInks(look) {
  const ink = inks(look), night = look.night, hc = look.highContrast, line = night ? "236,229,214" : "43,39,34";
  return { ...ink, stock: hc ? (night ? "#1d1a14" : "#fdfbf4") : night ? "#3a3226" : "#fbf7ea", edge: hc ? ink.ink : `rgba(${line},${night ? 0.14 : 0.18})`,
    line: hc ? ink.soft : `rgba(${line},0.2)`, tick: hc || night ? ink.gold : "#c7951f", cross: hc || night ? ink.red : "#b23a3f", strong: !!hc, lamp: night ? 0.14 : 0 };
}
// A game's color mixed toward the ink of the card, for small type: the page does it with color-mix(), which a picture cannot.
function tintedInk(look, tint) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(tint).trim());
  if (!m || look.highContrast) return look.vars.inkSoft;
  const n = parseInt(m[1], 16), [share, to] = look.night ? [0.34, [0xec, 0xe5, 0xd6]] : [0.54, [0x2b, 0x27, 0x22]];
  return "#" + [16, 8, 0].map((s, i) => Math.round(((n >> s) & 255) * share + to[i] * (1 - share)).toString(16).padStart(2, "0")).join("");
}
function tintWash(tint, alpha) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(tint).trim()), n = m ? parseInt(m[1], 16) : 0xc9b27a;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/* ---------- Marks ---------- */
const MARKS = { tick: "M3 8.6 L6.4 12 L13 4.6", cross: "M4 4 L12 12 M12 4 L4 12", dash: "M4 8.2 L12 7.8" };   // the dash is Nashville's passed page (BG_DASH in js/app.js)
function mark(kind, x, mid, size, c) {
  return `<svg x="${x.toFixed(1)}" y="${(mid - size / 2).toFixed(1)}" width="${size}" height="${size}" viewBox="0 0 16 16"><path d="${MARKS[kind]}" fill="none" stroke="${kind === "dash" ? c.soft : c[kind]}" stroke-width="${c.strong ? 2.6 : 2}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const markOf = (t) => t.ok ? "tick" : t.passed ? "dash" : "cross";
const pictures = (pics, x, mid, size, gap, c, lost) => `<g color="${c.ink}"${lost ? ' opacity="0.7"' : ""}>` + pics.map((art, i) =>
  `<svg class="sign-mark" x="${(x + i * (size + gap)).toFixed(1)}" y="${(mid - size / 2).toFixed(1)}" width="${size}" height="${size}" viewBox="0 0 24 24" overflow="visible">${art}</svg>`).join("") + `</g>`;

/* ---------- The head ---------- */
function coverArt(meta, c) {
  if (!meta.cover) return "";
  const y = TOP - 10, box = `x="${SL}" y="${y}" width="${COVER_W}" height="${COVER_H}"`;
  return `<g transform="rotate(-2.2 ${SL + COVER_W / 2} ${y + COVER_H / 2})">` +
    `<rect x="${SL}" y="${y + 3}" width="${COVER_W}" height="${COVER_H}" rx="2.5" fill="${meta.night ? "#000" : "#2b2722"}" opacity="${meta.night ? 0.5 : 0.36}" filter="url(#coverShadow)"/>` +
    `<g clip-path="url(#coverCut)">` + meta.cover.replace("<svg ", `<svg ${box} `) + (c.lamp ? `<rect ${box} fill="#000" opacity="${c.lamp}"/>` : "") + `</g></g>` +
    // The game's own color, over a print won in Mastery as thin as that print asks.
    washiTape(meta, SL + COVER_W / 2 - 56, y - 14, 112, 32, -4, { tint: tintWash(meta.tint, TAPE_PRINTS[meta.tape]?.ground ? TAPE_PRINTS[meta.tape].ground.day[0] / 100 : 0.4) });
}
const COVER_DEFS = `<filter id="coverShadow" x="-10%" y="-8%" width="120%" height="116%"><feGaussianBlur stdDeviation="3.4"/></filter>` +
  `<clipPath id="coverCut"><rect x="${SL}" y="${TOP - 10}" width="${COVER_W}" height="${COVER_H}" rx="2.5"/></clipPath>`;
// The loop on the shelf's own Endless sticker (ENDLESS_LOOP in js/app.js), and the word.
function endlessMark(x, y, fill) {
  return `<svg x="${x.toFixed(1)}" y="${y - 12.5}" width="25" height="15" viewBox="0 0 20 12" fill="none" stroke="${fill}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="M10.2 6.1 C12.4 2.2 18.6 2.7 18.2 6.2 C17.8 9.8 11.9 9.5 10.0 6.0 C8.0 2.3 2.0 1.9 1.7 5.9 C1.4 9.8 7.7 10.2 10.2 6.1 Z"/></svg>` +
    type("ENDLESS", x + 32, y, TYPE, { fill, track: 1.4 });
}
// What the number counts, where the run has nothing else to say under it.
const counted = (meta) => /^ /.test(meta.scoreSub) ? "" : +String(meta.scoreSub).slice(1) === 10 ? "pages right" : meta.scoreSub ? "points" : "";
function backHead(meta, c) {
  const kicker = "A TAYLOR SWIFT GAME", heading = tintedInk(meta, meta.tint), asks = balance(meta.asks || "", typeFont(TYPE), TW);
  const low = TOP + (asks.length > 1 ? 0 : 10);   // one line of it, and the three come down to share the room
  const name = fitSize(meta.name, TW, 58, 40), fact = caps(meta.fact || counted(meta)), baseline = TOP + 219;
  // The number, and what it is out of beside it. A stamp stands on the same line, and a wide number gives way to it.
  let size = 116, sub = 44;
  const stamp = meta.stamp ? stampSize(meta.stamp) : null, words = String(meta.scoreSub || "").trim();
  // The slash starts further along by what the last figure leans past its own box: all of it for a 2, whose foot is where the
  // slash's is, and about half for the rest, which lean at the top.
  const lean = () => Math.max(0, inkPast(meta.score)) * size * (/2$/.test(meta.score) ? 1 : 0.45), gap = () => !words ? 0 : words[0] === "/" ? lean() + 2 : lean() + size * 0.1;
  const numberW = () => measureText(meta.score, handFont(size)), wide = () => numberW() + gap() + measureText(words, handFont(sub));
  while (size > 64 && wide() > TW - (stamp ? stamp.w + 14 : 0)) size -= 2, sub = Math.max(28, Math.round(size * 0.38));
  const left = TX - inkIn(meta.score, size);
  return coverArt(meta, c) +
    type(kicker, TX, low + 27, TYPE, { fill: heading, track: 1.4 }) +
    (meta.endless ? endlessMark(TX + typedW(kicker, 1.4) + 16, low + 27, heading) : "") +
    hand(meta.name, TX, low + 79, name, { fill: c.ink }) +
    asks.map((s, i) => type(s, TX, low + 111 + i * 21, TYPE, { fill: c.soft })).join("") +
    hand(meta.score, TX, baseline, size, { fill: meta.perfect ? c.gold : c.ink }) +
    (words ? `<text x="${(left + numberW() + gap()).toFixed(1)}" y="${baseline}" font-family="Caveat" font-weight="700" font-size="${sub}" fill="${c.soft}">${esc(words)}</text>` : "") +
    (stamp ? pressedStamp(meta, meta.stamp, SR - stamp.w / 2 + 3, baseline - 34) : "") +
    (fact ? type(fact, TX, TOP + 249, TYPE, { fill: c.soft, track: typedW(fact) > TW ? 0 : TRACK }) : "") +
    // Under a clean sweep it is ruled off twice, in gold, as a finished sum is (pageRule).
    (meta.perfect ? `<path d="M${SL + 1} ${TOP + HEAD - 3}H${SR - 1}M${SL + 1} ${TOP + HEAD + 3}H${SR - 1}" fill="none" stroke="${c.rule}" stroke-width="2" stroke-linecap="round"/>`
      : `<path d="M${SL} ${TOP + HEAD}H${SR}" stroke="${c.line}" stroke-width="2"/>`);
}

/* ---------- The tallies ----------
   The whole of an endless run past ten pages, kept the way a person at a desk keeps count: a stroke for every page it got
   through, the fifth laid across the four before it, and the red cross that ended it, unless its player stopped it. No two
   strokes are alike, and a run always draws the same ones. Gives back its height. */
const TALLY = { step: 8.5, h: 25, gap: 19, line: 37 };
function tallies(meta, top, c) {
  const { n = 0, out } = meta.streak || {};
  if (n <= 10) return { svg: "", h: 0 };
  const k = n > 120 ? 0.8 : 1, bundle = (TALLY.step * 3 + TALLY.gap) * k, each = Math.floor((COL - 28) / bundle);
  const lines = Math.ceil((Math.ceil(n / 5) + (out && n % 5 === 0 ? 0.6 : 0)) / each);
  const spot = (cell) => [SL + 4 + (cell % each) * bundle, top + Math.floor(cell / each) * TALLY.line * k];
  const near = (i, salt) => (((Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453) % 1) + 1) % 1 - 0.5;   // from -0.5 to 0.5, and the same every time
  let d = "", end;
  for (let i = 0; i < n; i++) {
    const [x, y] = spot(Math.floor(i / 5)), at = i % 5, s = TALLY.step * k, h = TALLY.h * k, bend = near(i, 5) * 2.2;
    const [x0, y0, x1, y1] = at < 4
      ? [x + at * s + 3.4 + near(i, 1) * 1.6, y + near(i, 2) * 2.6, x + at * s + 1.6 + near(i, 3) * 1.8, y + h + near(i, 4) * 3]
      : [x - 4 + near(i, 1) * 2, y + h * 0.78 + near(i, 2) * 3, x + 3 * s + 9 + near(i, 3) * 2, y + h * 0.2 + near(i, 4) * 3];
    d += `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${((x0 + x1) / 2 + (at < 4 ? bend : 0)).toFixed(1)} ${((y0 + y1) / 2 + (at < 4 ? 0 : bend)).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    end = at < 4 ? [x + (at + 1) * s + 1, y] : spot(Math.floor(i / 5) + 1);
  }
  return { h: lines * TALLY.line * k + 8, svg: `<path d="${d}" fill="none" stroke="${c.ink}" stroke-width="${2.5 * k}" stroke-linecap="round"/>` +
    (out ? mark("cross", end[0] - 1, end[1] + 13 * k, 24 * k, c) : "") };
}

/* ---------- The list ----------
   A row a page. The tick holds the right edge, then what the page paid, then the word or the pictures beside the song, and the
   title has the rest. A TITLE IS NEVER CUT: beside its note at full size, or a size down, or a size down on two lines. The
   card on the page goes by the same rule (fitTracks in js/app.js). */
const paid = (t) => t.pts == null || t.pts === "" ? "" : `${t.pts}${t.of ? `/${t.of}` : ""}`;
// The word that was never sung, with the red pen through it. The stroke leans, and runs a little past both ends of it.
function slipMark(slip, x, y, c) {
  const w = typedW(slip);
  return type(slip, x, y, TYPE, { fill: c.soft, track: TRACK }) +
    `<path d="M${(x - 3).toFixed(1)} ${(y - 3.8).toFixed(1)} Q${(x + w * 0.45).toFixed(1)} ${(y - 6.2).toFixed(1)} ${(x + w + 4).toFixed(1)} ${(y - 6.6).toFixed(1)}" fill="none" stroke="${c.red}" stroke-width="2" stroke-linecap="round"/>`;
}
export function setTrack(t, room = SAID_X - TITLE_X) {
  const pays = t.pts == null ? 0 : typedW(t.of ? "5/5" : "2") + 16;   // its column is there on every row of a run that has one, empty or not
  const note = /^\d+\.\d\ds$/.test(t.note) ? t.note : caps(t.note);   // a time keeps its small s: "0.50S" reads as 0.505
  const slip = caps(t.slip), beside = (note ? typedW(note) : 0) + (slip ? typedW(slip) + 13 : 0) + (t.pics ? t.pics.length * (PIC + PIC_GAP) - PIC_GAP : 0);
  const free = Math.max(120, room - pays - (beside ? beside + 18 : 0)), wide = (px) => measureText(t.title, handFont(px, 400));
  const size = wide(TITLE) <= free ? TITLE : SMALLER, lines = wide(size) <= free ? [t.title] : balance(t.title, handFont(size, 400), free);
  // What the page asked is a sentence on some, and has lines of its own under the title.
  const asked = t.asked ? balance(caps(t.asked), typeFont(TYPE), (SR - TITLE_X) / (1 + TRACK / 10.2)) : [];
  return { size, lines, note, slip, pays, asked, grow: (lines.length - 1) * LINE + (asked.length ? asked.length * 21 + 4 : 0) };
}
function row(t, top, c) {
  const { size, lines, note, slip, pays, asked, grow } = setTrack(t), mid = top + ROW / 2, y = mid + typeMid(TYPE), end = SAID_X - pays;
  const deep = t.pics ? mid + (lines.length - 1) * LINE / 2 : mid;   // pictures stand level with the middle of a title on two lines
  const missed = !t.ok && !t.passed, soft = { fill: c.soft, track: TRACK, at: "end" };
  return type(String(t.n), SL, y, TYPE, { fill: c.soft }) +
    lines.map((s, i) => hand(s, TITLE_X, mid + 0.27 * size + i * LINE, size, { fill: !missed ? c.ink : t.named ? c.red : c.soft, weight: 400 })).join("") +
    (note ? type(note, end, y, TYPE, { ...soft, fill: missed && !t.named && !t.plain ? c.red : c.soft }) : "") +
    (slip ? slipMark(slip, end - typedW(note) - 13 - typedW(slip), y, c) : "") +
    (t.pics ? pictures(t.pics, end - t.pics.length * (PIC + PIC_GAP) + PIC_GAP, deep, PIC, PIC_GAP, c, missed) : "") +
    (paid(t) ? type(paid(t), SAID_X, deep + typeMid(TYPE), TYPE, { ...soft, track: 0 }) : "") +
    mark(markOf(t), MARK_X, deep, 26, c) +
    asked.map((s, i) => type(s, TITLE_X, mid + (lines.length - 1) * LINE + 29 + i * 21, TYPE, { fill: c.soft, track: TRACK })).join("") +
    `<path d="M${SL} ${top + ROW + grow}H${SR}" stroke="${c.soft}" stroke-width="1.7" stroke-dasharray="1.7 5" opacity="${c.strong ? 1 : 0.5}"/>`;
}

// An endless run lost on its first page has one song to show, so that has the whole width: the joke people post.
const lostAtOnce = (meta) => meta.streak?.n === 0 && meta.streak.out && (meta.tracks || []).length === 1;
function beatenBy(meta, top, c) {
  const t = meta.tracks[0], by = "beaten by", size = fitSize(t.title, COL - 46, 64, 30), y = Math.round(top + 47 + size * 0.78), { note, slip, asked } = setTrack(t);
  let svg = hand(by, SL, top + 36, 32, { fill: c.soft, weight: 400 }) + hand(t.title, SL, y, size, { fill: c.ink }) + mark("cross", SR - 34, y - size * 0.27, 38, c), at = y + 12;
  if (t.pics) { svg += pictures(t.pics, SL, at + 38, 56, 14, c); at += 72; }
  asked.forEach((s) => { at += 23; svg += type(s, SL, at, TYPE, { fill: c.soft, track: TRACK }); });
  // What the word is, in the words that head the list, since there is no list.
  if (note) {
    const says = caps(meta.notes.split(",")[0]) + ": ", x = SL + typedW(says, 0) + 2;
    at += 24;
    svg += type(says, SL, at, TYPE, { fill: c.soft }) + (slip ? slipMark(slip, x, at, c) : "") + type(note, x + (slip ? typedW(slip) + 13 : 0), at, TYPE, { fill: t.named || t.plain ? c.soft : c.red, bold: true, track: TRACK });
  }
  return { svg, bottom: at + 14 };
}

export function buildBackSVG(meta, fontCss) {
  const c = cardInks(meta), under = TOP + HEAD, count = tallies(meta, under + 20, c), alone = lostAtOnce(meta);
  let y = under + (count.h ? count.h + 18 : 0), list = "";
  if (alone) ({ svg: list, bottom: y } = beatenBy(meta, y, c));
  else {
    const head = caps(meta.label);
    list = type(head, SL, y + 28, TYPE, { fill: c.soft, track: typedW(head) > COL ? 0 : TRACK });
    y += 36;
    for (const t of meta.tracks || []) { list += row(t, y, c); y += ROW + setTrack(t).grow; }
  }
  const bottom = y + 64, foot = pageFoot(meta, bottom + (meta.signature ? 6 : 14), { over: meta.footer, address: meta.address, lead: "play it at" });
  const card = `<rect x="${L}" y="${TOP}" width="${R - L}" height="${(bottom - TOP).toFixed(1)}" rx="3" fill="${c.stock}" stroke="${c.edge}" stroke-width="${c.strong ? 2 : 1}"/>`;
  return framePage(meta, { h: foot.bottom, typed: foot.typed, tape: meta.perfect ? "gold" : "plain", fontCss,
    body: wordmark(meta) + card + backHead(meta, c) + count.svg + list + hand(meta.dare, (SL + SR) / 2, y + 43, 32, { fill: c.ink, at: "middle" }) + foot.svg,
    defs: COVER_DEFS + ((meta.tracks || []).some((t) => t.pics) ? signSheet(c.stock) +
      // On dark stock a white thing has to be filled, and the pen inside it turns dark (.bg-track-pics in styles.css).
      (meta.night ? `<style>.sign-mark .tint[data-c="white"]{fill:${c.ink}}.sign-mark .on-white{color:${meta.vars.paper}}</style>` : "") : "") });
}

export const renderBackPng = (meta) => pictureBlob(meta, (fontCss) => buildBackSVG(meta, fontCss));

export function exportBackCard(meta) { return downloadPng(() => renderBackPng(meta), meta.filename || "back-cover.png"); }
export function copyBackCard(meta)   { return copyPng(() => renderBackPng(meta)); }
