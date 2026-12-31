/* So Many Signs' pictures, drawn on the page.

   Every mark is a 24x24 drawing in the charm pen (`.ink` open strokes, `.ink-fill` closed
   outlines, a few `fill="currentColor"` dots) with its colour laid in as coloured-pencil
   hatching: a `.tint` shape names its colour in `data-c`, and the hatch is a pattern from the
   palette below. The palette and the hatch are the ones the marks were drawn and approved in
   (scripts/bonus/marks/sheet.py and marks-board.html), so a mark on the page is the mark that
   was signed off. A per-path width only works as `style="stroke-width:…"`: the class rules
   override a plain attribute. The build writes every width that way, in a pen 0.78 as fine as the
   marks were drawn with (scripts/bonus/signs/pen.py), which the two default widths match.

   The patterns are defined ONCE, in a hidden svg the first time a page needs them, and every
   mark points at them by id. The saved back cover is a picture of its own, where nothing on the
   page reaches, so it carries its own copy of them and of the pen (signSheet). */
export const SIGN_PALETTE = {
  red: "#c4343a", blood: "#ac1f2b", maroon: "#7a2136", pink: "#d0669c", rose: "#e89ab8",
  orange: "#e07a2e", gold: "#d6a012", yellow: "#e2b21c", tan: "#c9a06a", brown: "#9a6a3c",
  skin: "#e8b48a", green: "#4c9a52", leaf: "#7fae3f", teal: "#2e9890", sky: "#7fb6e0",
  blue: "#4f82b8", navy: "#2b3a67", lav: "#9a80d8", purple: "#8a5cc0", grey: "#8d867b", black: "#3a3530",
};

const hatches = () => Object.entries(SIGN_PALETTE).map(([k, v]) =>
  `<pattern id="sign-hatch-${k}" patternUnits="userSpaceOnUse" width="1.45" height="1.45" patternTransform="rotate(-38)">` +
  `<rect width="1.45" height="1.45" fill="${v}" opacity=".2"/>` +
  `<line x1="0" y1=".7" x2="1.45" y2=".7" stroke="${v}" stroke-width=".95" opacity=".78"/></pattern>`).join("");
const pencils = () => Object.entries(SIGN_PALETTE).map(([k, v]) =>
  `.sign-mark .tint[data-c="${k}"]{fill:url(#sign-hatch-${k})}.sign-mark .tint-line[data-c="${k}"]{stroke:${v}}`).join("");

export function ensureSignDefs(doc = document) {
  if (doc.getElementById("signHatchDefs")) return;
  const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.id = "signHatchDefs";
  svg.setAttribute("width", "0"); svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  svg.innerHTML = hatches();
  doc.body.prepend(svg);
  const style = doc.createElement("style");
  style.id = "signHatchStyle";
  style.textContent = pencils();
  doc.head.appendChild(style);
}

// The same pencils and pen for a picture drawn on its own, on `paper`. The pen's rules are the .sign-mark ones in styles.css.
export function signSheet(paper) {
  return hatches() + `<style>.sign-mark .ink,.sign-mark .ink-fill{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}` +
    `.sign-mark .ink{stroke-width:1.17}.sign-mark .ink-fill{stroke-width:1.33}.sign-mark .tint{stroke:none}` +
    `.sign-mark .tint[data-c="paper"]{fill:${paper}}.sign-mark .tint[data-c="white"]{fill:none}` +
    `.sign-mark .tint-line{fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:.85}${pencils()}</style>`;
}

/* A picture is { svg, edge }, and `edge` is where its drawing starts and stops across the square (data/signs.json, measured
   by scripts/bonus/signs/edges.mjs). Each is cut to that and stands a quarter of its height from the next: in whole squares,
   a daisy or an exclamation mark stood in a hole twice as wide as the space beside a skull. The height is never cut, so every
   picture in a row is drawn to one scale. */
const SIGN_GAP = 0.25;   // the page's rows say the same in styles.css
const edgeOf = (pic) => pic.edge || [0, 24];
export const signWidth = (pic) => +((edgeOf(pic)[1] - edgeOf(pic)[0]) / 24).toFixed(4);   // beside a height of 1
const signBox = (pic) => `viewBox="${edgeOf(pic)[0]} 0 ${+(edgeOf(pic)[1] - edgeOf(pic)[0]).toFixed(1)} 24"`;

// One mark, as markup. The wobble is the charms' own filter (#charmWobble in index.html).
export function signMark(pic) {
  return `<svg class="sign-mark" style="--w:${signWidth(pic)}" ${signBox(pic)} aria-hidden="true"><g>${pic.svg}</g></svg>`;
}

// A row of them inside a picture drawn on its own, `size` tall, and how long that row is.
export const signRowWidth = (pics, size) => size * (pics.reduce((sum, pic) => sum + signWidth(pic), 0) + (pics.length - 1) * SIGN_GAP);
export function signRow(pics, x, y, size) {
  return pics.map((pic) => {
    const w = size * signWidth(pic), at = x;
    x += w + size * SIGN_GAP;
    return `<svg class="sign-mark" x="${at.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${size}" ${signBox(pic)} overflow="visible">${pic.svg}</svg>`;
  }).join("");
}
