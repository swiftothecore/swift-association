// The searcher's picture: the word that was looked up, how many songs and lines it is in, and where. js/pictureframe.js is
// the page it is drawn on and the way it leaves. It never shows a lyric: a word, the counts, and song and album titles only.
// Pure of the page: search.js hands over what was found (`wordPicture`) and the look of the notebook.
import {
  L, R, COL, TYPE, LABEL, measureText, handFont, typeFont, fitSize, balance, inkIn, inkPast, hand, type, inks, pageFoot, framePage, pictureBlob,
} from "../js/pictureframe.js";
import { plainWords } from "../js/match.js";

const ADDRESS = "swiftassociation.com/search", ROWS = 4;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* ---------- What it says ---------- */
// Whether what was typed may be printed: a word, a few words, or a title. Longer than that, or a whole sung line, and it is a lyric.
export function mayPrint(terms, titles, lines) {
  const plain = (s) => plainWords(s).toLowerCase(), words = (t) => plain(t).split(" ").filter(Boolean).length;
  if (terms.reduce((n, t) => n + (titles.has(plain(t)) ? 1 : words(t)), 0) > 4) return false;
  return terms.every((t) => words(t) < 2 || titles.has(plain(t)) || (words(t) < 4 && !lines().has(plain(t))));
}
// The sentence over the word, and how it was counted: the numbers are only true with the two of them.
export function wordSays({ terms, mode, section = "any", pos = "any", songs, lines }) {
  const one = terms.length === 1, part = section === "any" ? "" : section.toLowerCase().replace(/[()]/g, ""), kind = { fuzzy: "words spelled like", contains: "words containing" }[mode] || "";
  const does = pos === "start" ? "starts lines with" : pos === "end" ? "ends lines with" : "sings";
  const lead = [part ? `In the ${part === "spoken" ? "spoken part" : part},` : "", "Taylor Swift", one ? does : `${does}${pos === "any" ? ", in the same line," : ""}`, kind].filter(Boolean).join(" ");
  const said = terms.map((t) => `“${t}”`), named = one ? said[0] : said.slice(0, -1).join(", ") + (terms.length > 2 ? "," : "") + " and " + said.at(-1);
  // A word has other forms, and a few words or a title do not.
  const how = one && /\s/.test(terms[0])
    ? { stem: `Counts ${named} in any form.`, exact: `Counts ${named} in no other form.`, fuzzy: `Counts ${named} and spellings close to it.`, contains: `Counts ${named}, even inside longer words.` }[mode]
    : one ? { stem: `Counts ${named} and its other forms.`, exact: `Counts ${named} and no other forms.`, fuzzy: `Counts ${named} and spellings close to it.`, contains: `Counts any word with ${named} inside it.` }[mode]
    : `Counts lines with ${terms.length > 2 ? "all of them" : "both"}, ${{ stem: "in any form", exact: "in no other form", fuzzy: "and spellings close to them", contains: "inside any word" }[mode]}.`;
  const found = `in ${plural(songs, "song")} and ${plural(lines, "line")}`;
  return { lead, how, found, words: `${lead} ${named} ${found}.` };
}
// The rows under the bar: a word in a handful of songs has them by name, and a commoner one the albums that sing it most.
// groups: [{ title, album, n }], in the page's order. `order` puts the albums in the order they came out.
export function wordRows(groups, order) {
  const albums = new Map();
  for (const g of groups) albums.set(g.album, (albums.get(g.album) || 0) + g.n);
  const bar = [...albums].map(([name, n]) => ({ name, n })).sort((a, b) => order(a.name) - order(b.name));
  if (groups.length <= ROWS) return { bar, rows: groups.map((g) => ({ name: g.title, under: g.album, album: g.album, n: g.n })), more: "" };
  const rows = [...bar].sort((a, b) => b.n - a.n).slice(0, ROWS).map((a) => ({ ...a, album: a.name })), left = bar.length - rows.length;
  return { bar, rows, more: left > 0 ? `and ${plural(left, "more album")}` : "" };
}

/* ---------- The searcher's name ----------
   Its own masthead (.sx-title in search.css: keep the two in step), at the size the game's name is on every other picture:
   the magnifying glass for the dot of the i, the highlighter over the last word, and the pen's underline. */
const SWASH = "M2 13 C 40 5, 78 6, 120 11 C 150 14.5, 168 8, 200 13 C 232 16.5, 262 16, 298 14", SIZE = 65;
export function lyricMark({ mark, highlighter }, x, y) {
  const font = handFont(SIZE), left = x - inkIn("S", SIZE), wide = (s) => measureText(s, font), W = wide("Sw\u0131ft to the Lyric"), e = (n) => (n * SIZE).toFixed(1);
  const hl = left + wide("Sw\u0131ft to the "), hw = wide("Lyric"), k = W * 0.88 / 300, i = left + wide("Sw") + 0.21 * SIZE;
  const mid = [hl + hw / 2, y - 0.3 * SIZE].map((n) => n.toFixed(1)).join(" ");
  return `<g transform="rotate(-1.4 ${(left + W / 2).toFixed(1)} ${(y - SIZE * 0.3).toFixed(1)})">` +
    `<rect x="${(hl - 0.06 * SIZE).toFixed(1)}" y="${(y - 0.8 * SIZE).toFixed(1)}" width="${(hw + 0.16 * SIZE).toFixed(1)}" height="${e(1)}" rx="4" fill="${highlighter}" transform="translate(${mid}) rotate(-1.2) skewX(-3) translate(-${mid.replace(" ", " -")})"/>` +
    `<g transform="translate(${(left + W * 0.06).toFixed(1)} ${(y + 0.17 * SIZE).toFixed(1)}) scale(${k.toFixed(4)})"><path d="${SWASH}" fill="none" stroke="${mark.trim}" stroke-width="2.4" stroke-linecap="round" opacity=".85"/></g>` +
    `<text x="${left.toFixed(1)}" y="${y}" font-family="Caveat" font-weight="700" font-size="${SIZE}" fill="${mark.ink}">Sw\u0131ft to the Lyric</text>` +
    `<g transform="translate(${i.toFixed(1)} ${(y - 0.47 * SIZE).toFixed(1)}) scale(${(0.3 * SIZE / 24).toFixed(4)}) translate(-12 -12)" fill="none" stroke="${mark.trim}" stroke-linecap="round"><circle cx="12" cy="12" r="6" stroke-width="2.4"/><path d="M7.8 7.8L2.6 2.6" stroke-width="2.9"/></g></g>`;
}

// The highlighter, the masthead's own: a box a little off square with the corners worn. `inkTall` is how far a word goes over and
// under its line, so that "own" is not left at the foot of a mark made for "love".
const marked = (x, y, w, h, fill) => `<rect x="${x}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${fill}" transform="rotate(-0.7 ${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)})"/>`;
function inkTall(s, px) {
  const m = document.createElement("canvas").getContext("2d");
  m.font = handFont(px);
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = m.measureText(s);
  return Number.isFinite(up + down) ? { up, down: Math.max(0, down) } : { up: px * 0.6, down: px * 0.1 };
}

/* ---------- The picture ----------
   facts: { shown, lead, found, how, bar, rows, more }, with every row and piece of the bar carrying its `color`. */
export function wordSVG(look, facts, fontCss = "") {
  const ink = inks(look), edge = look.night ? "#ece5d6" : "#2b2722", typed = [], small = (s, x, y, px, more) => { typed.push(y); return type(s, x, y, px, more); };
  let svg = lyricMark(look, L, 80), y = 173;
  // The sentence round the word, as large as it goes on one line, or on two when a filter has made it long.
  const leadPx = measureText(facts.lead, handFont(40)) > COL ? 40 : fitSize(facts.lead, COL, 46, 40), lead = balance(facts.lead, handFont(leadPx), COL);
  lead.forEach((s, i) => { svg += hand(s, L, y + i * 44, leadPx, { fill: ink.ink }); });
  y += (lead.length - 1) * 44;
  // The word itself, the highlighter's end on the edge the writing keeps. A title takes a second line before it gets small.
  const fits = (px) => measureText(facts.shown, handFont(px)) <= COL - px * 0.24;
  let px = 168;
  while (px > 84 && !fits(px)) px -= 2;
  let set = [facts.shown];
  if (!fits(px)) { set = balance(facts.shown, handFont(72), COL - 72 * 0.24); px = set.length > 1 ? 72 : px; while (set.length === 1 && px > 34 && !fits(px)) px -= 1; }
  let under = y + 36;
  set.forEach((s, i) => {
    const x = L + px * 0.12, w = measureText(s, handFont(px)) - inkIn(s, px) + inkPast(s) * px, { up, down } = inkTall(s, px);
    const base = Math.round(under + (i ? px * 0.14 : 0) + up + px * 0.09);
    under = base + down + px * 0.09;
    svg += marked(L, base - up - px * 0.09, w + px * 0.24, up + down + px * 0.18, look.highlighter) + hand(s, x, base, px, { fill: ink.ink });
  });
  y = Math.round(under + 74);
  svg += hand(facts.found, L, y, fitSize(facts.found, COL, 54, 34), { fill: ink.ink });
  y += 34;
  // The page's own bar, a piece for every album in the order they came out. One album would be a plain block, and says nothing.
  if (facts.bar.length > 1) {
    const H = 44, all = facts.bar.reduce((n, a) => n + a.n, 0), least = 3, spare = COL - least * facts.bar.length;
    let x = L;
    const pieces = facts.bar.map((a) => { const w = least + spare * a.n / all, at = x; x += w; return `<rect x="${at.toFixed(2)}" y="${y}" width="${(w + 0.4).toFixed(2)}" height="${H}" fill="${a.color}"/>`; }).join("");
    svg += `<clipPath id="wordBar"><rect x="${L}" y="${y}" width="${COL}" height="${H}" rx="4"/></clipPath><g clip-path="url(#wordBar)">${pieces}</g>` +
      `<rect x="${L + 0.5}" y="${y + 0.5}" width="${COL - 1}" height="${H - 1}" rx="3.5" fill="none" stroke="${edge}" stroke-opacity="${look.highContrast ? 0.7 : 0.25}"/>`;
    y += H;
  }
  // The key to it: a swatch, whose it is, and how many lines, with a dotted line to lead the eye across.
  y += 46;
  const saidW = Math.max(...facts.rows.map((r) => measureText(plural(r.n, "line"), typeFont(LABEL, true)))), nameX = L + 38, room = R - nameX - saidW - 44;
  for (const r of facts.rows) {
    const size = fitSize(r.name, room, 36, 24), names = balance(r.name, handFont(size), room), last = y + (names.length - 1) * 32, count = plural(r.n, "line");
    svg += `<rect x="${L + 0.5}" y="${y - 21.5}" width="23" height="23" rx="3" fill="${r.color}" stroke="${edge}" stroke-opacity="${look.highContrast ? 0.7 : 0.3}"/>`;
    names.forEach((s, i) => { svg += hand(s, nameX, y + i * 32, size, { fill: ink.ink }); });
    // The dots of every row stand under one another, whatever the names and the numbers leave them.
    const from = nameX - inkIn(names.at(-1), size) + measureText(names.at(-1), handFont(size)) + inkPast(names.at(-1)) * size + 12;
    const to = R - Math.ceil((measureText(count, typeFont(LABEL, true)) + 12) / 7) * 7;
    svg += `<path d="M${to.toFixed(1)} ${last - 2}H${from.toFixed(1)}" stroke="${ink.soft}" stroke-width="2" stroke-dasharray="0.1 7" stroke-linecap="round" opacity="${look.highContrast ? 1 : 0.6}"/>` +
      small(count, R, last, LABEL, { fill: ink.ink, bold: true, at: "end" });
    y = last;
    if (r.under) { y += 26; svg += small(r.under, nameX, y, TYPE, { fill: ink.soft }); y += 49; } else y += 45;
  }
  // What the list left out ends it, under the names. How it was counted is a note to all of it, and starts at the edge.
  if (facts.more) { y -= 3; svg += small(facts.more, nameX, y, TYPE, { fill: ink.soft }); y += 49; } else if (facts.rows.at(-1).under) y -= 2; else y += 4;
  for (const s of balance(facts.how, typeFont(TYPE), COL)) { svg += small(s, L, y, TYPE, { fill: ink.soft }); y += 24; }
  const foot = pageFoot(look, y + 8, { over: "Look up any word", address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: svg + foot.svg, typed: [...typed, ...foot.typed], fontCss });
}
export const wordPng = (look, facts) => pictureBlob(look, (fontCss) => wordSVG(look, facts, fontCss));
