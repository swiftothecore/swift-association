/* The picture of every wax seal: the whole Challenges shelf on the notebook's page (js/pictureframe.js), tier by tier and in the
   shelf's own order, each challenge in the wax it has earned. One still to beat is only the place its wax will go, in that
   seal's own outline with nothing pressed in it, so a card nobody has opened gives nothing away. Pure of app state:
   sealsPicture in js/app.js hands over the drawings, which are the game's own (sealMarkup). */

import { L, R, COL, TYPE, inks, type, pageHead, pageRule, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { placed, withPaleRim } from "./braceletcard.js";

const ACROSS = 7, WAX = 82, BOX = 104, STEP = (COL - WAX) / (ACROSS - 1), DOWN = 88;   // a drawing has room round its wax, for its shadow

export function buildSealSVG(meta, fontCss) {
  const look = meta, ink = inks(look);
  const head = pageHead(look, { shelf: "Challenges", title: meta.title, lines: meta.says }), first = head.typed[0], typed = [...head.typed];
  let y = head.bottom + 48, body = head.svg;
  for (const { word, seals } of meta.tiers) {
    const won = seals.filter((s) => s.won).length, across = Math.ceil(seals.length / Math.ceil(seals.length / ACROSS));   // two even rows, not a full one and a leftover
    y = inStep(y, [0], first);
    body += type(word.toUpperCase(), L, y, TYPE, { fill: ink.ink, bold: true, track: 2.2 }) +
      type(won === seals.length ? `all ${won}` : won ? `${won} of ${seals.length}` : `${seals.length} to go`, R, y, TYPE, { fill: ink.soft, at: "end" }) + pageRule(look, y + 12);
    typed.push(y);
    y += 22;
    seals.forEach((s, i) => {
      const x = L + WAX / 2 + (i % across) * STEP - BOX / 2, top = y + Math.floor(i / across) * DOWN + WAX / 2 - BOX / 2;
      body += s.won ? placed(lit(look, s.svg), x, top, BOX, BOX) : waitingPlace(look, s.svg, x, top, ink.ink);
    });
    y += Math.ceil(seals.length / across) * DOWN + 28;
  }
  const foot = pageFoot(look, inStep(y - 8, [13, 40], first), { over: meta.footer, address: meta.address });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], tape: meta.every ? "gold" : "plain", fontCss });
}
// Only black wax is lost on the night page, so it alone has the pale line, and half of it: a page of seals in full white outline
// is a page of outlines. Violet shows by itself.
const lit = (look, svg) => look.night && svg.includes('id="waxjet') ? withPaleRim(svg, 0.5) : svg;
// A seal's outline off its own drawing (waxPour in js/config.js): a faint shape and no line round it, since a new shelf is nearly
// all of these. High contrast has the line.
function waitingPlace(look, svg, x, y, fill) {
  const edge = /<path id="[^"]*-blob" d="([^"]+)"/.exec(svg)?.[1] || "", strong = look.highContrast;
  return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(BOX / 68).toFixed(4)}) translate(2 2)" d="${edge}" fill="${fill}" fill-opacity="${look.night ? 0.08 : 0.07}"${strong ? ` stroke="${fill}" stroke-opacity=".8" stroke-width=".75" stroke-dasharray="2.6 2.4" stroke-linecap="round"` : ""}/>`;
}

export const renderSealPng = (meta) => pictureBlob(meta, (fontCss) => buildSealSVG(meta, fontCss));
