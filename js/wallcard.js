/* The picture of the wall of polaroids: every print the player has earned, hung up small on four lines of twine, on the
   notebook's page (js/pictureframe.js). All twenty-four places are there, in the wall's own order: one still to earn is its bare
   peg and its number, as in the drawer, so the picture gives nothing away. Pure of app state: wallPicture in js/app.js hands
   over the prints' art, how each one hangs, and the game's own pegs (keepPegSVG).

   At night a print is taken down whole by a sheet of shade over it and never by a filter, which grays it in Safari (the head of
   js/pictureframe.js). It starts warmer, as the drawer's does (.polaroid-keep in styles.css), or it would come out gray anyway. */

import { L, COL, inks, hand, handFont, balance, pressedStamp, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { countCorner } from "./pictureparts.js";

const ACROSS = 6, STEP = COL / ACROSS;
const WIDE = 97, PAD = 5, ART = WIDE - PAD * 2, LIP = 48, TALL = PAD + ART + LIP;   // a print, its picture, and the white foot under it
const DOWN = TALL + 50, FROM = 40, TO = 742;                                        // from one line of twine to the next, and a line's two pins
const LEANS = [3, -4, 2, -2], SAGS = [15, 12, 16, 13];

// The peg and the twine are drawn with the page's own classes, and a picture has no stylesheet. Keep these in step with .kp-* and
// .tw in styles.css, by day and at night.
const wallCss = (night) =>
  `.kp-face{fill:#ead6ab}.kp-side{fill:#c6a36f}.kp-face,.kp-side{stroke:#2b2722;stroke-width:.9;stroke-linejoin:round}.kp-gap{fill:#5c4630}` +
  `.kp-split{fill:none;stroke:#6d5336;stroke-width:.6}.kp-grain{fill:none;stroke:#c4a273;stroke-width:.5}` +
  `.kp-wire{fill:none;stroke:#6c6862;stroke-width:1.05}.kp-glint{fill:none;stroke:#e9e6df;stroke-width:.45}` +
  `.tw{fill:none;stroke:${night ? "#a48c69" : "#8b7254"};stroke-width:1.7}` +
  `.tw-ply{fill:none;stroke:${night ? "#6e5c43" : "#c3aa82"};stroke-width:.7;stroke-dasharray:1.6 2.6}` +
  `.tw-pin{fill:${night ? "#8f7c54" : "#b9a06a"};stroke:#2b2722}`;

// One print, hung by its top edge, with `x` its left side.
function print(look, p, x) {
  const box = (dx, y, w, h, r, more) => `<rect x="${(x + dx).toFixed(1)}" y="${y}" width="${w}" height="${h}" rx="${r}" ${more}/>`;
  const px = [21, 20, 19, 18].find((n) => balance(p.name, handFont(n), WIDE - 12).length < 3) || 17;
  const lines = balance(p.name, handFont(px), WIDE - 12), mid = PAD + ART + LIP / 2 + 6.5;
  return box(1.5, 3.5, WIDE, TALL, 1.4, `fill="${look.night ? "#000" : "#2b2722"}" opacity="${look.night ? 0.4 : 0.16}"`) +
    box(0, 0, WIDE, TALL, 1.4, `fill="${look.night ? "#faf0da" : "#f7f2e5"}" stroke="#cbbfa4" stroke-width=".8"`) +
    p.art.replace("<svg ", `<svg x="${(x + PAD).toFixed(1)}" y="${PAD}" width="${ART}" height="${ART}" `) +
    (p.murk ? box(PAD, PAD, ART, ART, 0, `fill="#56625b" opacity="${p.murk}"`) : "") +
    box(PAD, PAD, ART, ART, 0, `fill="none" stroke="#2b2722" stroke-opacity=".28" stroke-width=".8"`) +
    lines.map((t, i) => hand(t, x + WIDE / 2, mid + (i - (lines.length - 1) / 2) * px * 0.88, px, { fill: "#403a2e", at: "middle" })).join("") +
    (look.night ? box(0, 0, WIDE, TALL, 1.4, 'fill="#000" opacity=".22"') : "");
}

function peg(look, p, x, y) {
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${p.lean}) scale(.66) translate(-10 -43)"${look.night ? ' opacity=".999"' : ""}>` +
    p.peg.replace(/^<svg[^>]*>|<\/svg>$/g, "") +
    (look.night ? `<path d="M3.2 3Q8 .4 12.8 2.6L16.5 2.6L17 57L12 58.6H5.4L3.2 57Z" fill="#000" opacity=".2"/>` : "") + `</g>`;
}

export function buildWallSVG(meta, fontCss) {
  const look = meta, ink = inks(look), { prints, every } = meta, up = prints.filter((p) => p.art).length;
  const corner = countCorner(look, { v: up, of: prints.length, label: "polaroids", fill: every ? ink.gold : "" });
  const head = pageHead(look, { title: "My polaroids", says: meta.says, corner }), top = head.bottom + 52;
  let body = head.svg;
  for (let row = 0; row * ACROSS < prints.length; row++) {
    const y0 = top + row * DOWN, lean = LEANS[row % 4], sag = SAGS[row % 4];
    // The twine is one curve through its own middle, and `hang` is where it runs at any x, which is what the pegs go by.
    const hang = (x) => { const t = (x - FROM) / (TO - FROM); return y0 + lean * t + sag * 4 * t * (1 - t); };
    const twine = `M${FROM} ${y0}Q${(FROM + TO) / 2} ${(y0 + lean / 2 + sag * 2).toFixed(1)} ${TO} ${y0 + lean}`;
    body += `<path class="tw" d="${twine}"/><path class="tw-ply" d="${twine}"/>` +
      [[FROM, y0], [TO, y0 + lean]].map(([x, y]) => `<circle class="tw-pin" cx="${x}" cy="${y}" r="3.4"/>`).join("");
    prints.slice(row * ACROSS, (row + 1) * ACROSS).forEach((p, i) => {
      const cx = L + STEP * (i + 0.5), at = cx + p.px * WIDE / 100, y = hang(at);
      body += (p.art ? `<g transform="translate(${at.toFixed(1)} ${(y + 4).toFixed(1)}) rotate(${p.swing})">${print(look, p, cx - at - WIDE / 2)}</g>`
        : hand(`no. ${p.no}`, cx, y + 42, 23, { fill: ink.soft, at: "middle" })) + peg(look, p, at, y);
    });
  }
  // Pressed in the room beside the title, when there is nothing left to earn.
  if (every) body += pressedStamp(look, "Full set", L + 334, head.bottom - 55, { size: 21, turn: -5 });
  const end = top + Math.ceil(prints.length / ACROSS) * DOWN - 22;
  const foot = pageFoot(look, inStep(end, [13, 40], head.typed[0]), { over: meta.footer });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...head.typed, head.cornerTop + corner.under, ...foot.typed],
    tape: every ? "gold" : "plain", css: wallCss(look.night), fontCss });
}

// `art` hands over the prints at the moment they are drawn, since their pictures may still be on the way when the button is pressed.
export const renderWallPng = (meta, art) => pictureBlob(meta, (fontCss) => buildWallSVG({ ...meta, prints: art() }, fontCss));
