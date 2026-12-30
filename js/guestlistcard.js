/* The picture of the guest list: every guest's pass, hanging from two rails as the Guest shelf hangs them, on the notebook's
   page (js/pictureframe.js). A guest who has let the player in is reprinted in color, and one still to come hangs there in
   cream with its best. Pure of app state: guestListPicture in js/app.js hands over the passes and their straps, which are the
   game's own drawings. Two rails hold ten; an eleventh guest needs PASS smaller. */

import { L, R, COL, MID, inks, castOf, pageHead, pageFoot, framePage, pictureBlob } from "./pictureframe.js";
import { placed, KEEP_DEFS } from "./braceletcard.js";
import { countCorner, boxOf, stand } from "./pictureparts.js";

const PASS = 115, STRAP = PASS * 62 / 128, RAILS = 2, BAR = 8.2;   // a strap is 62 wide on the shelf, where a pass is 128

// The metal and the webbing (.guest-strap and .guest-tab in styles.css: keep the two in step). Each guest's own two colors are
// on the group round the strap.
const HARDWARE = ".ring-line{fill:#6c6558}.ring-metal{fill:url(#passMetal)}.ring-shade{fill:rgba(70,64,52,.2)}.ring-coil{fill:rgba(70,64,52,.6)}" +
  ".webbing{fill:var(--strap)}.webbing--dark{fill:var(--deep)}.strap-fold{fill:rgba(255,255,255,.24)}.crimp{fill:url(#passMetal);stroke:#6c6558;stroke-width:.7}" +
  ".guest-tab-stitch{fill:none;stroke:rgba(255,255,255,.6);stroke-dasharray:2.4 1.6}.guest-tab-dip{fill:url(#passDip)}";
const DEFS = KEEP_DEFS + `<filter id="passFalls" x="-20%" y="-20%" width="145%" height="145%">${castOf([{ dx: 1.4, dy: 2.6, blur: 2.4, ink: "#2d2010", op: 0.34 }])}</filter>` +
  `<linearGradient id="railWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3a066"/><stop offset=".12" stop-color="#9a7845"/><stop offset=".62" stop-color="#6d4f27"/><stop offset="1" stop-color="#4a3417"/></linearGradient>` +
  `<linearGradient id="passMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f1e8"/><stop offset=".42" stop-color="#bdb6a6"/><stop offset=".52" stop-color="#8d8779"/><stop offset="1" stop-color="#ddd8cb"/></linearGradient>` +
  `<linearGradient id="passDip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c150e" stop-opacity="0"/><stop offset="1" stop-color="#1c150e"/></linearGradient>`;

export function buildGuestListSVG(meta, fontCss) {
  const look = meta, ink = inks(look), per = Math.ceil(meta.passes.length / RAILS), step = COL / per;
  const head = pageHead(look, { shelf: "Guest shelf", title: meta.title, says: meta.says, corner: countCorner(look, { ...meta.count, fill: meta.every ? ink.gold : "" }) });
  let y = head.bottom + 36, body = head.svg;
  for (let r = 0; r < RAILS; r++) {
    const row = meta.passes.slice(r * per, (r + 1) * per), hung = row.map((p, i) => hang(look, p, MID + (i - (row.length - 1) / 2) * step, y));
    // The ring goes round the bar, so half of it is behind.
    body += hung.map((p) => p.behind).join("") + rail(look, y) + hung.map((p) => p.before).join("");
    y = Math.max(...hung.map((p) => p.bottom)) + 34;
  }
  const foot = pageFoot(look, y - 14, { over: meta.footer, address: meta.address });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...head.typed, ...foot.typed], tape: meta.every ? "gold" : "plain", defs: DEFS, css: HARDWARE, fontCss });
}

// One pass on its strap: the ring behind the bar, and everything in front of it. It leans from its slot, where the strap holds it.
function hang(look, { pass, straps: [ring, strap, tab], ink, tilt }, x, bar) {
  const u = STRAP / 96, left = x - STRAP / 2, top = bar - 9.29 * u, len = boxOf(strap)[3], cardY = top + len * u, tall = PASS * pass.h / pass.w;   // 9.29 down the ring is the bar's top edge (guestRingPiece in js/app.js)
  const at = (svg, down) => stand(svg, left, top + down * u, STRAP, boxOf(svg)[3] * u), colors = (inner) => `<g style="--strap:${ink.strap};--deep:${ink.deep}">${inner}</g>`;
  const card = placed(pass.svg, x - PASS / 2, cardY, PASS, tall.toFixed(1));
  return {
    behind: at(ring, 0), bottom: cardY + tall,
    before: `<g transform="rotate(${tilt} ${x.toFixed(1)} ${(cardY + 10).toFixed(1)})"><rect x="${(x - PASS / 2).toFixed(1)}" y="${cardY.toFixed(1)}" width="${PASS}" height="${tall.toFixed(1)}" rx="6.6" filter="url(#passFalls)"/>` +
      (look.night ? `<g filter="url(#keepLamp)">${card}</g>` : card) + `</g>` + colors(at(strap, 0) + at(tab, len - 12.4)),
  };
}
// The bar, and at night a shade over it.
function rail(look, y) {
  const bar = (more) => `<rect x="${L}" y="${y}" width="${R - L}" height="${BAR}" rx="4.1"${more}/>`;
  return bar(' filter="url(#passFalls)"') + bar(' fill="url(#railWood)"') + (look.night ? bar(' fill-opacity=".2"') : "");
}

export const renderGuestListPng = (meta) => pictureBlob(meta, (fontCss) => buildGuestListSVG(meta, fontCss));
