/* The picture of a finished run: its bracelet on the notebook's page (js/pictureframe.js, whose head says how a page is made).

   One layout for every way of playing, and each thing has its one place on it:
     the head      the game's name, the run's title, and one line that says what was asked. The corner beside them holds the
                   one thing the run is about: a challenge's wax, the album's patch, a guest's pass, or the Daily's date.
     the strand    with a small key to its beads on the rule under it, or the chain of titles a challenge made of it.
     the score     the biggest thing on the page, alone in the middle. When there is something to say about it, a stamp or a
                   few words in the hand, that stands to its right and the two take half the page each.
     the facts     the rest, small, in one row.
     the foot      who played, and the way to the game.
   Pure of app state: buildCardMeta in js/app.js says what goes on it. The two games that are timed have pictures of their own
   (js/ruthlesscard.js and js/trackcard.js). */

import { tagPicture, tagStyles } from "./tradetag.js";
import { artFor, SUIT_LOOK, MARK, RED as RED_SUIT } from "./lineupcards.js";
import {
  L, R, COL, MID, TYPE, LABEL, esc, measureText, handFont, typeFont, fitSize, balance, inkIn, inkPast, inks, castOf, hand, type,
  rubberStamp, pressedStamp, dateStamp, pageHead, pageRule, pageFoot, inStep, framePage, pictureBlob,
} from "./pictureframe.js";

const HALF_L = L + COL * 0.25, HALF_R = L + COL * 0.75, HALF_ROOM = COL / 2 - 14;   // the two halves' middles, and what fits in one
const NUMBER = 124, SONG = 72;   // the size of a score, and of a song in its place

/* ---------- The strand ---------- */
// It comes with its shadow on it (STRAND_SHADOW in js/bracelet.js), which is cast from under it instead (castOf). Its own numbers are read off it.
function strandOffItsShadow(markup) {
  const at = (el, name) => (new RegExp(` ${name}="([^"]*)"`).exec(el) || [])[1];
  return markup.replace(/(<filter id="(\w+)drop"[^>]*>)((?:<feDropShadow [^>]*>(?:<\/feDropShadow>)?)+)(<\/filter>)/, (_, open, u, drops, shut) =>
    open + castOf(drops.match(/<feDropShadow [^>]*>/g).map((el) => ({ dx: at(el, "dx"), dy: at(el, "dy"), blur: at(el, "stdDeviation"), ink: at(el, "flood-color"), op: at(el, "flood-opacity") }))) + shut)
    .replace(/<g filter="url\(#(\w+)drop\)">(?=<g class="b-strand")/, '<use href="#$1whole" filter="url(#$1drop)"/><g id="$1whole" style="isolation:isolate">');
}
// By day a missed bead is nearly the paper's own color, and in a small picture it melted into the page. Here its glass is
// less milky and its line is the ink the other beads wear. At night it already stands clear.
export const missesInked = (markup, ink) => markup.replaceAll('fill="#fff" fill-opacity="0.26"', 'fill="#fff" fill-opacity="0.12"')
  .replaceAll('fill="#7c7870" fill-rule="evenodd"', `fill="${ink}" fill-rule="evenodd"`);
// The strand in the text column. Its shape is READ OFF its viewBox and never assumed: that has changed once already.
function strandAt(markup, y) {
  const box = /viewBox\s*=\s*["']([^"']*)["']/i.exec(markup), [, , w, h] = box ? box[1].trim().split(/[\s,]+/).map(Number) : [];
  const good = w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h), tall = +(COL * (good ? h / w : 132 / 520)).toFixed(1);
  return { h: tall, k: COL / (good ? w : 520),
    svg: markup.replace(/<svg\b/i, `<svg x="${L}" y="${y.toFixed(1)}" width="${COL}" height="${tall}" overflow="visible" preserveAspectRatio="xMidYMid meet"`) };
}
const STRAND_CSS = (night) =>
  `.b-cord-under{fill:none;stroke:#7a6743;stroke-linecap:round;opacity:.32}.b-cord{fill:none;stroke:#c8b28c;stroke-linecap:round}` +
  `.b-cord-mid{fill:none;stroke:#ded0ae;stroke-linecap:round}.b-cord-hi{fill:none;stroke:#fffcf0;stroke-linecap:round;opacity:.6}` +
  `.b-prefix{font-family:"Courier Prime",monospace;font-size:15px;fill:var(--ink-soft)}.b-prefix-more{display:none}.b-cube-text{font-family:"Courier Prime",monospace;font-weight:700}` +
  (night ? `.b-cube-body{fill:#d3c8ad}.b-cube-face{opacity:.5}` : "");   // the number cubes in the page's night bone, which styles.css also states: change both

// The strand's beads, for a key to them. Every one is a real bead off this very strand, so it can never be the wrong color.
const beadsOf = (markup) => [...markup.matchAll(/<g class="b-pony"[^>]*>(.*?)<\/g>/gs)].map((m) => m[1]);
const isClear = (bead) => /^<use [^>]*fill="#fff" fill-opacity/.test(bead);
export const beadAt = (bead, x, y, size) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(size / 26).toFixed(3)})" stroke-linejoin="round">${bead}</g>`;
// What a clear bead is and what the colors are, standing on the rule under the strand: a named page's bead, and a missed one
// where the run has one. `gap` is the room it needs in the rule.
function beadKey(words, markup, y, ink) {
  const beads = beadsOf(markup), solid = beads.filter((b) => !isClear(b)), dye = (b) => (b.match(/fill="([^"]*)"/) || [])[1], times = (b) => solid.filter((o) => dye(o) === dye(b)).length;
  const often = solid.reduce((a, b) => (a && times(a) >= times(b) ? a : b), undefined), SIZE = 21, IN = 9, APART = 30, PAD = 16;
  const parts = [[often, words?.hit], [beads.find(isClear), words?.miss]].filter(([bead, says]) => bead && says)
    .map(([bead, says]) => ({ bead, says, w: SIZE + IN + measureText(says, typeFont(TYPE)) }));
  if (!parts.length) return { svg: "", gap: null };
  const wide = parts.reduce((n, p) => n + p.w, 0) + APART * (parts.length - 1);
  let x = MID - wide / 2, svg = "";
  for (const p of parts) {
    svg += beadAt(p.bead, x + SIZE / 2, y, SIZE) + type(p.says, x + SIZE + IN, y + 5, TYPE, { fill: ink.soft });
    x += p.w + APART;
  }
  return { svg, gap: [MID - wide / 2 - PAD, MID + wide / 2 + PAD] };
}

/* ---------- Under the strand, on the runs that have it ---------- */
// The chain Wrapped Like A Chain made, as its results page writes it (.strung in styles.css: keep the two in step): every title,
// the shared letters in the red pen, and a pen hook tying each pair. All of them, on as many lines as they need.
function chainWriting({ links, hooks }, y, ink) {
  const px = 28, step = 38, HOOK = 20, GAP = 16, wide = (t, bold) => measureText(t, handFont(px, bold ? 700 : 600));
  const parts = links.map(({ chars, red, hook }) => {
    const letters = Array.from(chars), runs = [];
    letters.forEach((c, i) => { const r = red.includes(i), last = runs[runs.length - 1]; if (last && last[1] === r) last[0] += c; else runs.push([c, r]); });
    return { runs, hook, w: runs.reduce((n, [t, r]) => n + wide(t, r), 0) };
  });
  const after = (p) => (p.hook ? HOOK : GAP);
  const lineW = (a, b) => parts.slice(a, b).reduce((n, p, i, all) => n + p.w + (i < all.length - 1 || b < parts.length ? after(p) : 0), 0);
  // As few lines as hold it, and as even as they come.
  let cuts = null;
  for (let n = 1; !cuts && n <= parts.length; n++) {
    let best = Infinity;
    const cut = (from, k, had, most) => {
      if (k === 1) { const w = Math.max(most, lineW(from, parts.length)); if (w <= COL && w < best) { best = w; cuts = [...had, parts.length]; } return; }
      for (let i = from + 1; i <= parts.length - k + 1; i++) { const w = lineW(from, i); if (w > COL) break; cut(i, k - 1, [...had, i], Math.max(most, w)); }
    };
    cut(0, n, [], 0);
  }
  cuts ||= parts.map((_, i) => i + 1);
  let from = 0, svg = "", k = 0;
  cuts.forEach((to, row) => {
    let x = MID - lineW(from, to) / 2;
    const by = y + row * step;
    parts.slice(from, to).forEach((p, i) => {
      for (const [t, red] of p.runs) { svg += `<text x="${x.toFixed(1)}" y="${by.toFixed(1)}" xml:space="preserve" font-family="Caveat" font-weight="${red ? 700 : 600}" font-size="${px}" fill="${red ? ink.red : ink.ink}">${esc(t)}</text>`; x += wide(t, red); }
      if (p.hook) svg += `<path transform="translate(${(x - 3).toFixed(1)} ${(by + 1).toFixed(1)}) scale(${((HOOK + 6) / 24).toFixed(3)} 1.05)" d="${hooks[k % hooks.length]}" fill="none" stroke="${ink.red}" stroke-width="1.6" stroke-linecap="round"/>`;
      if (from + i < parts.length - 1) x += after(p);
      k++;
    });
    from = to;
  });
  return { svg, bottom: y + (cuts.length - 1) * step };
}
// Who a lineup's strand was strung with, each beside their own first bead off it: the only thing that says what its colors are.
function castNames(artists, markup, y, ink) {
  const PX = 25, BEAD = 21, IN = 7, APART = 24, beads = beadsOf(markup), rows = [];
  for (const a of artists) {
    const w = BEAD + IN + measureText(a.name, handFont(PX)), row = rows[rows.length - 1];
    if (row && row.w + APART + w <= COL) { row.w += APART + w; row.who.push({ ...a, w }); } else rows.push({ w, who: [{ ...a, w }] });
  }
  const svg = rows.map((row, i) => {
    let x = MID - row.w / 2;
    return row.who.map((a) => { const at = x, by = y + i * 33; x += a.w + APART; return beadAt(beads[a.page] || "", at + BEAD / 2, by - 7, BEAD) + hand(a.name, at + BEAD + IN, by, PX, { fill: ink.ink }); }).join("");
  }).join("");
  return { svg, bottom: y + (rows.length - 1) * 33 };
}

/* ---------- The score ---------- */
// The highlighter behind a found song or a beaten score, and the red pen through a song that got away, as the results page has
// them (.hunt-song and .hunt-strike in styles.css: keep the three in step). `w` is how wide the writing is, and cx its middle.
// `pool` is what lies over `fill` at its two ends by day, where that is not the same again: some of it is under the writing.
export function swipe(cx, y, size, w, fill, night, pool = fill) {
  const x0 = cx - w / 2 - size * 0.2, x1 = cx + w / 2 + size * 0.2, top = y - size * 0.53, bot = y + size * 0.12, lean = (bot - top) * 0.25;
  const band = (a, b, ink) => `<path d="M${(a + lean).toFixed(1)} ${top.toFixed(1)}H${b.toFixed(1)}L${(b - lean).toFixed(1)} ${bot.toFixed(1)}H${a.toFixed(1)}Z" fill="${ink}"/>`;
  // By day the ink pools where the pen lands and lifts, and thins out of the pool along the pen's own slant.
  const wide = Math.min(20, size * 0.3), tall = bot - top, k = wide * tall / (tall * tall + lean * lean), pooled = (id, x, way) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x.toFixed(1)}" y1="${bot.toFixed(1)}" x2="${(x + way * k * tall).toFixed(1)}" y2="${(bot + way * k * lean).toFixed(1)}">` +
    `<stop offset=".5" stop-color="${pool}"/><stop offset="1" stop-color="${pool}" stop-opacity="0"/></linearGradient>`;
  return band(x0, x1, fill) + (night ? "" : pooled("penLands", x0, 1) + pooled("penLifts", x1 - lean, -1) + band(x0, x0 + wide + lean, "url(#penLands)") + band(x1 - wide - lean, x1, "url(#penLifts)"));
}
function strike(cx, y, size, w, fill) {
  const x0 = cx - w / 2 - size * 0.2, long = w + size * 0.4;
  return `<path transform="translate(${x0.toFixed(1)} ${(y - size * 0.38).toFixed(1)}) scale(${(long / 400).toFixed(4)} ${(size * 0.34 / 16).toFixed(4)})" fill="${fill}"` +
    ` d="M3 11.4C1.6 10.6 1.7 8.9 3.4 8.4C52 6.3 104 7.9 158 6.6C221 5.1 289 6.2 344 4.3C364 3.6 381 3.4 397.6 2.6C398.9 2.6 398.8 3.6 397.7 3.8C380 5.4 363 6.1 345 7C288 9.4 222 8.3 159 10C105 11.4 53 10 3 11.4Z"/>`;
}
const PEN_STRIKE = ["#b23a3a", "#e58a84"];
export const songStrike = (look, cx, y, size, w) => strike(cx, y, size, w, PEN_STRIKE[look.night ? 1 : 0]);
const GOLD_SWIPE = ["rgba(247,201,72,0.6)", "rgba(242,184,56,0.36)"];

// One number in the hand, what it is out of small beside it, and what it counts under it.
function bigNumber(look, lead, cx, y, room, fill) {
  const ink = inks(look), [, big, of] = /^(\d+)\/(\d+)$/.exec(lead.v) || [0, String(lead.v), ""], unit = of && "/ " + of;
  const wide = (px) => measureText(big, handFont(px)) + (unit ? px * 0.1 + measureText(unit, handFont(px * 0.4)) : 0);
  let px = NUMBER;
  while (px > 40 && wide(px) > room) px -= 1;
  const end = unit ? inkPast(unit) * px * 0.4 : inkPast(big) * px, x = cx - (wide(px) + end + inkIn(big, px)) / 2, w = measureText(big, handFont(px)), label = String(lead.l || "").toUpperCase();
  const size = fitSize(label, room, LABEL, TYPE, typeFont);
  return (lead.past ? swipe(x + (w + inkPast(big) * px + inkIn(big, px)) / 2, y - px * 0.04, px * 0.72, w, GOLD_SWIPE[look.night ? 1 : 0], look.night) : "") +
    `<text x="${x.toFixed(1)}" y="${y}" font-family="Caveat" font-weight="700" font-size="${px}" fill="${fill}">${esc(big)}</text>` +
    (unit ? `<text x="${(x + w + px * 0.1).toFixed(1)}" y="${y}" font-family="Caveat" font-weight="700" font-size="${(px * 0.4).toFixed(1)}" fill="${ink.soft}">${esc(unit)}</text>` : "") +
    type(label, cx, y + 36, size, { fill: ink.soft, at: "middle", track: 1 });
}
// Deep Cut's: the count, and beside it what it counts, ending on the album's own name in its ink. A long name takes two lines.
function namedNumber(look, lead, cx, y, room, fill) {
  const ink = inks(look), px = 104, numW = measureText(lead.v, handFont(px)) + inkPast(lead.v) * px - inkIn(lead.v, px), GAP = 20, left = room - numW - GAP, words = lead.name.split(" ");
  let lines = [lead.name], size = fitSize(lead.name, left, 42, 32);
  if (measureText(lead.name, handFont(size)) > left && words.length > 1) {
    lines = balance(lead.name, handFont(32), left);
    size = lines.length ? 32 : 26;
    while (size > 26 && lines.some((l) => measureText(l, handFont(size)) > left)) size -= 1;
  }
  const step = size * 0.92, from = lead.l.toUpperCase(), w = Math.max(measureText(from, typeFont(TYPE)) + from.length, ...lines.map((t) => measureText(t, handFont(size))));
  const x = cx - (numW + GAP + w) / 2, tx = x + numW + GAP, top = y - 4 - (lines.length - 1) * step + (lines.length > 1 ? 10 : 0);
  return hand(lead.v, x, y, px, { fill }) + type(from, tx, top - size * 0.86, TYPE, { fill: ink.soft, track: 1 }) +
    lines.map((t, i) => hand(t, tx, top + i * step, size, { fill: lead.ink || fill })).join("");
}
// One Of A Kind's: the song, across the page.
function songLine(look, lead, y) {
  const ink = inks(look), size = fitSize(lead.v, COL - 40, SONG, 34), w = measureText(lead.v, handFont(size)), at = { fill: ink.soft, at: "middle", track: 1 }, lost = lead.song === "lost";
  return type(lead.over.toUpperCase(), MID, y - 68, LABEL, at) + (lost ? "" : swipe(MID, y, size, w, lead.swipe, look.night, lead.pool)) +
    hand(lead.v, MID, y, size, { fill: lost ? lead.ink || ink.ink : ink.ink, at: "middle" }) + (lost ? songStrike(look, MID, y, size, w) : "") +
    type(lead.l.toUpperCase(), MID, y + 46, LABEL, at);
}

/* ---------- What is said about it ---------- */
// A challenge's stamp, in the words and the shape its results page presses on a narrow page (.chall-verdict-stamp in styles.css).
// It is the picture's own rubber stamp, a size up from the one for how the run went that may stand under it, so its rules are
// heavier too. A dark side's is violet, and says only that it was beaten: here the name it stands under already has DARK SIDE beside it.
const DARK_INK = { day: "#6d3fa0", night: "#c9a9f7", dayHC: "#4a2280", nightHC: "#d9c2ff" };
export function defeatedStamp(look, dark, star, cx, cy, size) {
  const fill = dark ? DARK_INK[(look.night ? "night" : "day") + (look.highContrast ? "HC" : "")] : inks(look).stamp;
  const track = size * 0.12, line = size * 1.22, words = 9 * size * 0.6 + 8 * track, starW = size * 1.75, gap = size * 0.6, padX = size * 0.75, padY = size * 0.56;
  const w = words + starW + gap + padX * 2, h = line + size * 0.58 + padY * 2, tx = -w / 2 + padX + starW + gap + words / 2, top = -h / 2 + padY + size * 0.58;
  const word = (t, y) => type(t, tx, y, size, { fill, bold: true, at: "middle", track });
  return rubberStamp({ w, h, cx, cy, turn: -2.2, fill, k: size / 20 }, word("CHALLENGE", top) + word("DEFEATED", top + line) +
    star.replace("<svg ", `<svg x="${(-w / 2 + padX).toFixed(2)}" y="${(-starW / 2).toFixed(2)}" width="${starW.toFixed(2)}" height="${starW.toFixed(2)}" `));
}
// Words in the hand, and a line or two of type under them: how a lost run ended.
function saidLoss(look, { say, why = "" }, cx, cy, room) {
  const ink = inks(look), px = fitSize(say, room, 46, 30), lines = why ? balance(why, typeFont(TYPE), room) : [], y = cy + 14 - lines.length * 13;
  return hand(say, cx, y, px, { fill: ink.soft, at: "middle" }) + lines.map((l, i) => type(l, cx, y + 31 + i * 23, TYPE, { fill: ink.soft, at: "middle" })).join("");
}
// Everything to the right of a score, on the middle of its figures: what became of a challenge or a best, how far past it the
// run went, and the stamp for how it was played. Two at the most.
function saidOfScore(look, meta, cx, cy) {
  const { verdict, newBest, news, story } = meta;
  const small = (y, turn = 3) => pressedStamp(look, story, cx, y, { size: 17, turn });
  if (verdict) return !verdict.won ? saidLoss(look, verdict, cx, cy, HALF_ROOM)
    : defeatedStamp(look, verdict.dark, meta.star, cx, story ? cy - 24 : cy + 4, 25) + (story ? small(cy + 45) : "");
  if (!newBest) return pressedStamp(look, story, cx, cy + 4, { size: 21 });
  const px = fitSize(news, HALF_ROOM, 32, 22);
  return pressedStamp(look, "new best", cx, cy - 22) + (story ? small(cy + 40) : news ? hand(news, cx, cy + 40, px, { fill: inks(look).news, at: "middle" }) : "");
}

/* ---------- A lineup's hand ----------
   A goal card, small: the deck's own stock and line art (js/lineupcards.js, LINEUP CARD STOCK in styles.css: keep the two in
   step), with only its corner and its name, set big enough to read. Held, it is ticked in the red pen. Lost, its ink is
   knocked back and its name struck, as the page strikes it. */
const GOAL_W = 98, GOAL_H = 148;
const GOAL_CSS = ".lu-ln,.lu-ln-o,.ink-fill{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}.lu-ln,.lu-ln-o{stroke-width:var(--ln)}.lu-ln-o{fill:var(--card)}.ink-fill{stroke-width:1.7}";
function goalCard({ name, rank, suit, held }, x, y, night) {
  const ink = RED_SUIT[suit] ? "#a8322e" : "#2b2722", stock = night ? "#d6cbb0" : "#fdfaf0", back = night ? "#a99c7c" : "#e2d5b6";
  const look = SUIT_LOOK[suit], W = GOAL_W, H = GOAL_H, fold = 13, pen = night ? "#a3322b" : "#b23a3a";
  // the drawing's box on the card, and where the name's middle sits under or inside it
  const [ax, ay, aw, ah, box, mid] = { facet: [22, 13, 54, 54, 100, 93], strandbare: [21, 9, 70, 50, 100, 90], vine: [13, 11, W - 26, H - 22, 100, 72], frame: [8, 17, 82, 114, 100, 67] }[look];
  const art = artFor(look, suit).replace("<svg ", `<svg x="${ax}" y="${ay}" width="${aw}" height="${ah}" style="--ln:${(1.05 * box / aw).toFixed(2)};--card:${stock}" `);
  const room = look === "frame" ? 60 : W - 18;
  let size = 23, lines;
  for (;; size -= 1) {
    lines = name.split(" ").reduce((a, w) => {
      const t = a.length ? `${a[a.length - 1]} ${w}` : w;
      if (a.length && measureText(t, handFont(size)) > room) a.push(w); else a[Math.max(0, a.length - 1)] = t;
      return a;
    }, []);
    if (size <= 17 || lines.length < 4 && lines.every((l) => measureText(l, handFont(size)) <= room)) break;
  }
  const sheet = `M5 0H${W - fold}L${W} ${fold}V${H - 5}Q${W} ${H} ${W - 5} ${H}H5Q0 ${H} 0 ${H - 5}V5Q0 0 5 0Z`, step = size * 0.86, top = mid - (lines.length - 1) * step / 2 + size * 0.27;
  const corner = `<text x="${rank === "10" ? 14.5 : 13}" y="17" text-anchor="middle" font-family="Courier Prime" font-weight="700" font-size="14" fill="${ink}">${rank}</text><svg x="7.5" y="18.5" width="11" height="11" viewBox="0 0 24 24">${MARK[suit]}</svg>`;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path transform="translate(1 2)" d="${sheet}" fill="#2b2722" opacity="${night ? .4 : .14}"/>` +
    `<path d="${sheet}" fill="${stock}" stroke="rgba(43,39,34,0.22)" stroke-width=".8"/>` +
    `<path d="M${W - fold} 0V${fold - 2}Q${W - fold} ${fold} ${W - fold + 2} ${fold}H${W}Z" fill="${back}" stroke="rgba(43,39,34,0.3)" stroke-width=".6"/>` +
    `<g color="${ink}"${held ? "" : ' opacity=".4"'}><path d="M8 4H${W - fold - 2}V${fold + 2}H${W - 4}V${H - 8}Q${W - 4} ${H - 4} ${W - 8} ${H - 4}H8Q4 ${H - 4} 4 ${H - 8}V8Q4 4 8 4Z" fill="none" stroke="currentColor" stroke-width=".7" opacity=".5"/>` +
      art + corner + `<g transform="rotate(180 ${W / 2} ${H / 2})">${corner}</g>` + lines.map((l, i) => hand(l, W / 2, top + i * step, size, { fill: "#302a24", at: "middle" })).join("") + `</g>` +
    (held ? `<path transform="translate(${W / 2 - 8} ${(top + (lines.length - 1) * step + size * 0.36).toFixed(1)}) scale(1.25)" d="M1.4 6.3Q3.1 7.6 4.5 10.2Q7.3 4.4 11.8 1.3" fill="none" stroke="${pen}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
      : lines.map((l, i) => strike(W / 2, top + i * step, size, measureText(l, handFont(size)), pen)).join("")) + `</g>`;
}
function handOfCards(look, cards, cx, y) {
  const n = cards.length, held = cards.filter((c) => c.held).length, gap = 12, wide = n * GOAL_W + (n - 1) * gap;
  const said = held === n ? (n === 1 ? "THE CARD, HELD" : "THE WHOLE HAND, HELD") : n === 1 ? "THE CARD, LOST" : `${held} OF ${n} CARDS HELD`;
  return cards.map((c, i) => goalCard(c, cx - wide / 2 + i * (GOAL_W + gap), y, look.night)).join("") + type(said, cx, y + GOAL_H + 28, TYPE, { fill: inks(look).soft, at: "middle", track: 1 });
}

/* ---------- The row of facts ---------- */
function factsRow(look, facts, y, from, to) {
  const ink = inks(look), V = 23, w = (c) => Math.max(measureText(String(c.v), typeFont(V, true)), measureText(c.l, typeFont(TYPE)));
  const half = Math.ceil(facts.length / 2), rows = facts.length > 4 ? [facts.slice(0, half), facts.slice(half)] : facts.length ? [facts] : [], typed = [];
  let svg = "";
  for (const row of rows) {
    const used = row.reduce((n, c) => n + w(c), 0), pad = Math.min(30, (to - from - used) / row.length / 2);
    let x = (from + to) / 2 - used / 2 - pad * row.length;
    row.forEach((c, i) => {
      const cw = w(c) + pad * 2, mid = x + cw / 2;
      if (i) svg += `<path d="M${x.toFixed(1)} ${y + 2}v44" stroke="${ink.soft}" stroke-width="1" opacity="${look.highContrast ? 1 : 0.4}"/>`;
      svg += type(String(c.v), mid, y + 19, V, { fill: ink.ink, bold: true, at: "middle" }) + type(c.l, mid, y + 43, TYPE, { fill: ink.soft, at: "middle" });
      x += cw;
    });
    typed.push(y + 19, y + 43);
    y += 60;
  }
  return { svg, typed, bottom: rows.length ? y - 12 : y };
}

/* ---------- The corner ---------- */
// Black wax (a beaten dark side's, and a perfect run's) goes out on the night page, so there it wears the pale line the beads wear: the seal's
// own outline through its own warp, laid over its edge, with the warp's stair-steps smoothed out of it.
export function withPaleRim(markup, op = 1) {
  const id = /<g filter="url\(#([\w-]+)-fx\)">/.exec(markup)?.[1];
  return !id ? markup : markup.replace(/<\/svg>\s*$/, `<filter id="${id}-rim" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.36"/>` +
    `<feComponentTransfer><feFuncA type="linear" slope="2.6" intercept="-0.62"/></feComponentTransfer></filter>` +
    `<g filter="url(#${id}-rim)"${op < 1 ? ` opacity="${op}"` : ""}><use href="#${id}-blob" fill="none" stroke="#ece5d6" stroke-width="1.3" filter="url(#${id}-fx)"/></g></svg>`);
}
export const placed = (markup, x, y, w, h) => markup.trim().replace(/^<svg\b[^>]*>/, (open) => open.replace(/ (?:x|y|width|height)="[^"]*"/g, "").replace("<svg", `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}"`));
// A won challenge's wax. Its drawing has room round it, and it is the wax that stops at the edge of the writing.
const sealCorner = (look, seal) => ({ w: 84, h: 84, draw: (right, top) => placed(look.night && /id="wax(?:dark|jet)/.test(seal) ? withPaleRim(seal) : seal, right - 95, top - 12, 108, 108) });
// The album's patch or the guest's pass (cardKeep in js/app.js), turned a little. At night it is dimmed whole, as the drawer's things are (--drawer-lamp in styles.css).
export const KEEP_DEFS = `<filter id="keepLie" x="-20%" y="-20%" width="145%" height="145%" color-interpolation-filters="sRGB"><feDropShadow dx="1.4" dy="2.6" stdDeviation="2.4" flood-color="#2d2010" flood-opacity=".34"/></filter>` +
  `<filter id="keepLamp" x="-20%" y="-20%" width="145%" height="145%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".94"/><feComponentTransfer><feFuncR type="linear" slope=".78"/><feFuncG type="linear" slope=".78"/><feFuncB type="linear" slope=".78"/></feComponentTransfer></filter>`;
const KEEP_CSS = (night) => `.q-dim{display:${night ? "block" : "none"};fill:#000;fill-opacity:.18}.q-svg,.q-scrap{overflow:visible;--q-p0:${night ? "#433c31" : "#f1e8d3"};--q-lead:${night ? "#a2957b" : "#9a8c70"};--q-rim:${night ? "#17130e" : "#2b2722"};--q-bare:${night ? "#6d634f" : "#f1e8d3"}}`;
function keepCorner(look, keep) {
  const pass = keep.kind === "pass", w = pass ? 88 : 102, h = w * keep.h / keep.w, a = 3 * Math.PI / 180, boxW = w * Math.cos(a) + h * Math.sin(a), boxH = h * Math.cos(a) + w * Math.sin(a);
  return { w: boxW, h: boxH, draw: (right, top) => {
    const cx = right - boxW / 2, cy = top + boxH / 2, art = placed(keep.svg, cx - w / 2, cy - h / 2, w, h.toFixed(1));
    return `<g transform="rotate(3 ${cx.toFixed(1)} ${cy.toFixed(1)})"${pass ? ' filter="url(#keepLie)"' : ""}>` + (look.night && pass ? `<g filter="url(#keepLamp)">${art}</g>` : art) + `</g>`;
  } };
}
const dateCorner = (look, date) => ({ w: 241, h: 64, draw: (right, top) => dateStamp(look, date, right, top + 32) });

/* ---------- Friends' bracelets ----------
   They go under this player's, the same size and in line with it bead for bead, in the order the page has them. The scores are one
   size and in the Daily's own blue, with no time, no gold, and not a word about who did better. */
function strandsTogether(look, mine, score, friends, y) {
  const ink = inks(look), named = (words, score, at) => hand(words, L, at, 34, { fill: ink.ink }) + hand(score, R, at, 50, { fill: ink.blue, at: "end" });
  const first = strandAt(mine, y + 38), many = friends.length > 1;
  let svg = named("my bracelet", score, y + 34) + first.svg, bottom = y + 38 + first.h - (many ? 8 : 0);
  for (const f of friends) {
    const at = bottom + (many ? 52 : 44), strand = strandAt(f.markup, at + 6);
    svg += named("a friend’s bracelet", f.score, at) + strand.svg;
    bottom = at + strand.h;
  }
  return { svg, bottom: bottom + (many ? 20 : 0) };   // several are cut to their beads, with none of the room a trinket hangs in
}

// A Custom run's own rules, whole, on one line or two. A line only ever breaks between two of them.
const termLines = (terms) => balance(terms.map((t) => t.replaceAll(" ", "\u00a0")).join("\u00a0· "), typeFont(TYPE), COL).map((l) => l.replace(/\u00a0·$/, ""));

/* ---------- The picture ---------- */
export function buildCardSVG(meta, fontCss) {
  const look = meta, ink = inks(look), typed = [];
  // The first of `headline` is the score. Anything after it is a fact like the rest.
  const [lead, ...more] = meta.headline || [], facts = [...more, ...(meta.stats || [])].slice(0, 8);
  const corner = meta.dailyDate ? dateCorner(look, meta.dailyDate) : meta.seal ? sealCorner(look, meta.seal) : meta.keep ? keepCorner(look, meta.keep) : null;
  const head = pageHead(look, { shelf: meta.shelf, title: meta.title, says: meta.says, lines: meta.terms?.length ? termLines(meta.terms) : [], chip: meta.dark ? "DARK SIDE" : "", corner });
  typed.push(...head.typed);
  let body = head.svg, y, defs = meta.keep ? KEEP_DEFS : "", css = STRAND_CSS(look.night) + (meta.keep ? KEEP_CSS(look.night) : "");
  const markup = strandOffItsShadow(look.night ? String(meta.braceletMarkup || "") : missesInked(String(meta.braceletMarkup || ""), ink.ink));

  if (meta.friends?.length) {
    const all = strandsTogether(look, markup, meta.mine, meta.friends.map((f) => ({ ...f, markup: strandOffItsShadow(look.night ? f.markup : missesInked(f.markup, ink.ink)) })), head.bottom + 26);
    body += all.svg;
    y = all.bottom;
  } else {
    // ---- the strand, what hangs from it, and what is written under it
    const by = head.bottom + (markup.includes('class="b-prefix"') ? 18 : 6), strand = strandAt(markup, by);   // lower where the strand starts with words of its own: how many earlier pages it left out
    body += strand.svg;
    y = by + strand.h - (meta.bare ? 60 : 0);   // nothing named, so nothing hangs: the page closes up by the length of the threads, as the results page does (.is-bare)
    const below = meta.chain ? chainWriting(meta.chain, y + (meta.knot ? 34 : 22), ink) : meta.artists?.length ? castNames(meta.artists, markup, y + 28, ink) : null;
    if (below) { body += below.svg; y = below.bottom; }
    if (meta.knot) y = Math.max(y, by + meta.knot.y * strand.k + 96);   // the tag hangs lower than a strand with nothing on it
    if (meta.knot) { css += tagStyles(look.night); body += tagPicture("yours", L + meta.knot.x * strand.k, by + meta.knot.y * strand.k, 1.08, 19, 16); }
    const first = typed.at(-1), ruleY = meta.beadKey ? inStep(y + 24, [5], first) : Math.round(y + (below ? 30 : 24));
    const key = beadKey(meta.beadKey, markup, ruleY, ink);
    if (lead) body += pageRule(look, ruleY, meta.perfect, key.gap) + key.svg;
    if (meta.beadKey) typed.push(ruleY + 5);
    y = ruleY;

    // ---- the score, and what is said about it
    let from = L;
    if (lead?.song) {
      const at = inStep(ruleY + 114, [-68, 46], first);
      body += songLine(look, lead, at);
      typed.push(at - 68, at + 46);
      y = at + 76;
      // The song needs the whole line, so the verdict leads the row under it.
      if (meta.verdict) {
        body += meta.verdict.won ? defeatedStamp(look, meta.verdict.dark, meta.star, L + 112, y + 24, 21) : hand(meta.verdict.say, L + 112, y + 38, 38, { fill: ink.soft, at: "middle" });
        from = L + 244;
      }
    } else if (lead) {
      const fill = meta.perfect ? ink.gold : meta.dailyDate ? ink.blue : ink.ink, at = lead.name ? ruleY + 116 : inStep(ruleY + 116, [36], first), said = meta.verdict || meta.newBest || meta.story, halves = said || meta.hand?.length;
      const [cx, room] = halves ? [HALF_L, HALF_ROOM] : [MID, COL];
      body += (lead.name ? namedNumber : bigNumber)(look, lead, cx, at, room, fill);
      if (!lead.name) typed.push(at + 36);
      if (meta.hand?.length) { css += GOAL_CSS; body += handOfCards(look, meta.hand, HALF_R, ruleY + 22); typed.push(ruleY + 22 + GOAL_H + 28); y = ruleY + 22 + GOAL_H + 34; }
      else { if (said) body += saidOfScore(look, meta, HALF_R, at - 32); y = at + (!lead.name || meta.story ? 42 : 28); }
      y += facts.length ? 22 : 0;
    }
    const row = factsRow(look, facts, facts.length ? inStep(y, [19, 43], first) : y, from, R);
    body += row.svg;
    typed.push(...row.typed);
    y = row.bottom;
  }

  const foot = pageFoot(look, inStep(y + 34, [13, 40], typed[0]), { over: meta.footer, ...(meta.address ? { address: meta.address, lead: meta.lead } : {}) });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], tape: meta.dark ? "dark" : meta.perfect ? "gold" : "plain", defs, css, fontCss });
}

export const renderCardPng = (meta) => pictureBlob(meta, (fontCss) => buildCardSVG(meta, fontCss));
