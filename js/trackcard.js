/* Track by Track's two pictures, on the notebook's page (js/pictureframe.js, whose head says how a page is made).

     an album    one record written out: its sleeve with the run's time beside it, which edition it was, and the two things the
                 finished page says about the run.
     the board   all twelve sleeves with the best times on them. No sum and no average, because the game keeps none.

   The sleeves are the game's own (js/sleeves.js). Both pictures say what was timed and that the fastest time wins.
   Pure of app state: buildTrackMeta and trackBoardPicture in js/app.js say what goes on them. */

import { L, R, COL, TYPE, LABEL, handFont, typeFont, fitSize, balance, inks, hand, type, pressedStamp, pageHead, pageRule, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";

const ADDRESS = "swiftassociation.com/play/track-by-track";
const HEAD = { shelf: "Bonus games", title: "Track by Track" };
const SAID = "Every track in order, from memory. The fastest time wins.";
const SHAPE = 104 / 160;   // a sleeve's

// Dimmed whole at night, as every printed thing is (--print-lamp in styles.css: keep the two in step).
const LAMP = `<filter id="printLamp" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".96"/><feComponentTransfer><feFuncR type="linear" slope=".86"/><feFuncG type="linear" slope=".86"/><feFuncB type="linear" slope=".86"/></feComponentTransfer></filter>`;
const lit = (look, art) => (look.night ? `<g filter="url(#printLamp)">${art}</g>` : art);
const sleeveAt = (svg, x, y, w) => `<rect x="${(x + w / 130).toFixed(1)}" y="${(y + w / 110).toFixed(1)}" width="${w.toFixed(1)}" height="${(w * SHAPE).toFixed(1)}" rx="2.5" fill="#2b2722" opacity=".24"/>` +
  svg.replace("<svg ", `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(w * SHAPE).toFixed(1)}" `);

/* ---------- One album ---------- */
export function buildTrackSVG(meta, fontCss) {
  const look = meta, ink = inks(look), typed = [];
  const head = pageHead(look, { ...HEAD, says: [SAID] }), first = head.typed[0];
  typed.push(...head.typed);
  const W = 384, H = W * SHAPE, X = L + W + 28, room = R - X, top = head.bottom + 26, mid = top + H / 2;
  let body = head.svg + lit(look, sleeveAt(meta.sleeve, L, top, W));

  // ---- the time, and how it stands. A record written out with nothing wrong is a perfect run, and has a perfect run's gold.
  const px = fitSize(meta.time, room, 100, 56), at = inStep(mid - 12, [34, 58], first);
  body += hand(meta.time, X, at, px, { fill: meta.wrong ? ink.ink : ink.gold }) +
    meta.facts.map((t, i) => type(t, X, at + 34 + i * 24, TYPE, { fill: ink.soft })).join("");
  typed.push(...meta.facts.map((_, i) => at + 34 + i * 24));

  // ---- which record that is, and what the page says of the run
  let y = inStep(top + H + 28, [0], first);
  body += type(meta.edition, L, y, LABEL, { fill: ink.ink, bold: true });
  typed.push(y);
  // Hung off the corner of the sleeve, clear of the name on it and of the line under it.
  if (meta.beat) body += lit(look, pressedStamp({ ...look, night: false, highContrast: false }, "fastest yet", L + W + 64, top + H - 10, { size: 18, turn: -7, slip: "#f2ead8" }));
  const rule = inStep(y + 34, [0], first) + 6;
  body += pageRule(look, rule, !meta.wrong);
  const said = fitSize(meta.remark, COL, 38, 28);
  y = rule + 50;
  body += hand(meta.remark, L, y, said, { fill: meta.beat ? ink.news : ink.ink });
  if (meta.pause) {
    const lines = balance(meta.pause, typeFont(TYPE), COL), from = inStep(y + 30, lines.map((_, i) => i * 24), first);
    body += lines.map((t, i) => type(t, L, from + i * 24, TYPE, { fill: ink.soft })).join("");
    typed.push(...lines.map((_, i) => from + i * 24));
    y = from + (lines.length - 1) * 24;
  }
  const foot = pageFoot(look, inStep(y + 44, [13, 40], first), { over: meta.footer, address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], tape: meta.wrong ? "plain" : "gold", defs: look.night ? LAMP : "", fontCss });
}

/* ---------- The board ---------- */
export function buildTrackBoardSVG(meta, fontCss) {
  const look = meta, ink = inks(look), GAP = 16, W = (COL - GAP * 2) / 3, H = W * SHAPE, done = meta.sleeves.filter((s) => s.done).length;
  // How many are written out, over the title's own line and small print.
  const count = { w: 190, h: 62, draw: (right, top) => type("albums written out", right, top + 17, TYPE, { fill: ink.soft, at: "end" }) + hand(`${done}/${meta.sleeves.length}`, right, top + 65, 50, { fill: ink.ink, at: "end" }) };
  const head = pageHead(look, { ...HEAD, says: [SAID], corner: count }), first = head.typed[0], top = head.bottom + 26;
  let under = "", faint = "", full = "";
  meta.sleeves.forEach((s, i) => {
    const x = L + (i % 3) * (W + GAP), y = top + Math.floor(i / 3) * (H + GAP), art = sleeveAt(s.svg, x, y, W);
    if (s.done) { full += art; return; }
    // One not written out yet is there, and faint: a gap in the board would read as a missing album. Clean paper goes under it, off the lines.
    under += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="2.5" fill="${ink.paper}"/>`;
    faint += art;
  });
  // Dimmed first and made faint after: inside the filter, Safari mixes what is see-through brighter (Shadows, in js/pictureframe.js).
  const cards = under + (faint && `<g opacity="${look.highContrast ? 0.6 : look.night ? 0.5 : 0.38}">${lit(look, faint)}</g>`) + (full && lit(look, full));
  const rows = Math.ceil(meta.sleeves.length / 3), foot = pageFoot(look, inStep(top + rows * (H + GAP) - GAP + 32, [13, 40], first), { over: meta.footer, address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: head.svg + cards + foot.svg, typed: [...head.typed, ...foot.typed], defs: look.night ? LAMP : "", fontCss });
}

export const renderTrackPng = (meta) => pictureBlob(meta, (fontCss) => buildTrackSVG(meta, fontCss));
export const renderTrackBoardPng = (meta) => pictureBlob(meta, (fontCss) => buildTrackBoardSVG(meta, fontCss));
