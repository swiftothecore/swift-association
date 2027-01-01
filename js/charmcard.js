/* The picture of one charm, on the notebook's page (js/pictureframe.js): the charm as the Charms page has it, drawn large on
   the ground it was earned on, and beside it its name and what it took.

   Pure of app state: charmPicture in js/app.js hands over the drawing with its colors already on it (liftDrawing), the theme's
   color, and the charm's own highlighter blob (charmBlob in js/util.js). The three grounds are styles.css's: a swipe of
   highlighter (.charm::before), a cream disc (.ach--punched), and a struck metal one (.ach--struck). Keep them in step. */

import { L, R, TYPE, handFont, typeFont, measureText, fitSize, balance, inks, hand, type, wordmark, pageFoot, inStep, framePage, pictureBlob, castOf, colorOf } from "./pictureframe.js";

const SEEN = 46;               // the size the page draws it at, which its wobble was set for
const WELL = 206, ON_DISC = 156, ALONE = 186;   // the room the widest disc takes, and the drawing on one and with only its swipe
const NAME = 54, NAME_LEAST = 44, SAYS = 20, LINE = 30;   // what it took is set on the page's own ruling, or the lines run through it

// Two colors mixed, `k` of the first, as color-mix(in srgb) does it.
const mix = (a, b, k) => {
  const [p, q] = [colorOf(a), colorOf(b)];
  return `rgb(${[0, 1, 2].map((i) => Math.round(p[i] * k + q[i] * (1 - k))).join(",")})`;
};
// A CSS border-radius of eight percentages, as the path of a box `s` wide round 0,0.
export function blobPath(radius, s) {
  const [across, down] = radius.split("/").map((side) => side.trim().split(/\s+/).map((v) => parseFloat(v) / 100 * s));
  const over = Math.min(1, ...[across[0] + across[1], across[2] + across[3], down[0] + down[3], down[1] + down[2]].map((sum) => s / sum));
  const [a, b, c, d] = across.map((v) => v * over), [e, f, g, h] = down.map((v) => v * over), n = (v) => (v - s / 2).toFixed(2), r = (v) => v.toFixed(2);
  return `M${n(a)} ${n(0)}H${n(s - b)}A${r(b)} ${r(f)} 0 0 1 ${n(s)} ${n(f)}V${n(s - g)}A${r(c)} ${r(g)} 0 0 1 ${n(s - c)} ${n(s)}H${n(d)}A${r(d)} ${r(h)} 0 0 1 ${n(0)} ${n(s - h)}V${n(e)}A${r(a)} ${r(e)} 0 0 1 ${n(a)} ${n(0)}Z`;
}

const DEFS = `<filter id="charmWobble" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" result="noise"/>` +
  `<feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="0.13"/></filter>`;   // the wobble moves whole pixels, and at this size the steps show

// The charm with its middle on cx and cy: the ground first, and the drawing over it.
function charmAt(look, { art, tier, bead, metal, blob }, cx, cy) {
  const ART = tier > 1 ? ON_DISC : ALONE, k = ART / SEEN, night = look.night, ink = tier === 3 ? "#2b2722" : look.vars.ink;
  const disc = (inset) => ART * (1 + inset * 2) / 2;
  const cast = (id, drop, op) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%">${castOf([{ dx: 0, dy: drop * k, blur: 1.5 * k, ink: "#000", op }])}</filter>`;
  let ground = "";
  if (tier === 3) {
    const r = disc(0.14), turn = 138 * Math.PI / 180, x = Math.sin(turn) / 2, y = -Math.cos(turn) / 2;
    const stops = [[0, mix(metal, "#fffaf0", 0.18)], [26, mix(metal, "#fff3d6", 0.62)], [52, metal], [70, mix(metal, "#fffaf0", 0.45)], [100, mix(metal, "#000000", 0.88)]];
    const reach = Math.abs(x) + Math.abs(y);   // a CSS gradient runs corner to corner of its box
    ground = `<defs>${cast("charmCast", 1, night ? 0.45 : 0.3)}<linearGradient id="charmMetal" x1="${(0.5 - x * reach * 2).toFixed(4)}" y1="${(0.5 - y * reach * 2).toFixed(4)}" x2="${(0.5 + x * reach * 2).toFixed(4)}" y2="${(0.5 + y * reach * 2).toFixed(4)}">` +
      stops.map(([at, color]) => `<stop offset="${at}%" stop-color="${color}"/>`).join("") + `</linearGradient></defs>` +
      `<circle r="${r}" filter="url(#charmCast)"/><circle r="${r}" fill="url(#charmMetal)"/>` +
      `<circle r="${disc(0.06).toFixed(1)}" fill="none" stroke="${mix(metal, "#000000", 0.7)}" stroke-width="${(k * 0.8).toFixed(2)}" stroke-opacity=".45"/>`;
  } else {
    if (tier === 2) {
      const r = disc(0.16);
      ground = `<defs>${cast("charmCast", 1.5, night ? 0.5 : 0.26)}</defs><circle r="${r}" filter="url(#charmCast)"/><circle r="${r}" fill="${night ? mix(look.vars.ink, look.vars.paper, 0.2) : look.vars.paperEdge}"/>` +
        `<circle r="${r - 1.2}" fill="none" stroke="${look.vars.ink}" stroke-opacity="${night ? 0.16 : 0.14}" stroke-width="2.4"/>`;
    }
    const s = ART * (1 - 2 * (tier === 2 ? 0.14 : parseFloat(blob.inset) / 100));
    ground += `<path d="${blobPath(blob.radius, s)}" transform="rotate(${parseFloat(blob.rot)})" fill="${bead}" fill-opacity=".42"/>`;
  }
  const drawing = art.replace(/^\s*<svg\b[^>]*>/, (open) => `<svg x="0" y="0" width="${SEEN}" height="${SEEN}" viewBox="${/viewBox="([^"]*)"/.exec(open)[1]}" overflow="visible">`);
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">${ground}<g transform="scale(${k.toFixed(4)}) translate(${-SEEN / 2} ${-SEEN / 2})"><g filter="url(#charmWobble)" color="${ink}">${drawing}</g></g></g>`;
}

export function buildCharmSVG(meta, fontCss) {
  const look = meta, ink = inks(look), x = L + WELL + 36, room = R - x;
  // A name goes on one line if it will with a little off its size. One that takes two anyway keeps all of it.
  const small = fitSize(meta.name, room, NAME, NAME_LEAST), one = measureText(meta.name, handFont(small)) <= room, size = one ? small : NAME;
  const name = one ? [meta.name] : balance(meta.name, handFont(NAME), room), says = balance(meta.says, typeFont(SAYS), room), step = NAME * 0.88;
  // From the top of the small capitals to the foot of the last line, stood level with the middle of the charm.
  const tall = 12 + 50 + (name.length - 1) * step + 38 + (says.length - 1) * LINE, block = Math.max(WELL, tall), top = 124 + (block - tall) / 2;
  const over = top + 12, first = over + 50, line = first + (name.length - 1) * step + 38;
  const typed = [over, ...says.map((_, i) => line + i * LINE)];
  const body = wordmark(look) + charmAt(look, meta, L + WELL / 2, 124 + block / 2) +
    type(meta.secret ? "SECRET CHARM EARNED" : "CHARM EARNED", x, over, TYPE, { fill: ink.soft, bold: true, track: 1.6 }) +
    name.map((t, i) => hand(t, x, first + i * step, size, { fill: ink.ink })).join("") +
    says.map((t, i) => type(t, x, line + i * LINE, SAYS, { fill: ink.soft })).join("");
  const foot = pageFoot(look, inStep(124 + block + 22, [13, 40], line), { over: meta.footer });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], defs: DEFS, fontCss });
}

export const renderCharmPng = (meta) => pictureBlob(meta, (fontCss) => buildCharmSVG(meta, fontCss));
