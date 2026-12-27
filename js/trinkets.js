/* The bracelet's trinkets: what dangles from every bead a run earns. They are the beads' own
   plastic, poured into other moulds: the same pen line, fine toward the lamp and heavy away from
   it, the same body shaded with its own paint, and the same single white window. Each is ONE
   piece, its eyelet moulded in with the rest, and the thread it hangs by runs through that eyelet.

   Nothing about the light is drawn by hand. A trinket is a solid (scripts/ui/trinkets/shapes.mjs),
   and bake.mjs works out where the lamp lands on it and prints js/trinketart.js:
     sil     the outline, eyelet hole and all          pen     the line round it, and
                                                       any it needs across the front
     lit     where the lamp lands, a mask              shade   where it does not, a mask
     win     the one highlight                         mark    what is inked on the face
     pale    the pour let down with white              deep    the same pour doubled up
     fizz    bubbles                                   tiles   a mirrorball's mirrors
     eye     the middle of the eyelet, where it hangs from
   lit and shade are small greyscale pictures, not outlines: a soft tone built of outlines shows its
   steps at the size people zoom to, and an SVG filter inside the strand's own shadow filter lands in
   the wrong place on an iPhone.

   Everything takes the album colour from var(--bead), which may be a colour or a paint server, so
   every tone is that paint over itself and never a second colour. */
import { TRINKET_ART, TRINKET_K, TRINKET_BOX, TRINKET_EYE } from "./trinketart.js";

const f = (v) => (+v).toFixed(3);
const PEN = "#2b2722";
let UID = 0;
export const TRINKET_IDS = Object.keys(TRINKET_ART);
const artOf = (id) => TRINKET_ART[id] || TRINKET_ART.star;

const SPAN = TRINKET_BOX * TRINKET_K;
const tone = (b64) => `<image x="${-SPAN}" y="${-SPAN}" width="${2 * SPAN}" height="${2 * SPAN}" preserveAspectRatio="none" href="data:image/png;base64,${b64}"/>`;

// What one kind of trinket is drawn from. A strand declares it once per kind it hangs, however
// many beads hang it, and hands hangTrinket the same prefix.
export function trinketDefs(id, u, small) {
  const S = artOf(id);
  return `<path id="${u}s" d="${S.sil}"/>` + (small ? "" : `<mask id="${u}l">${tone(S.lit)}</mask><mask id="${u}d">${tone(S.shade)}</mask>`) +
    (S.deep ? `<clipPath id="${u}p"><path d="${S.deep}"/></clipPath>` : "");
}

// A mirrorball has no window: its highlight is the one mirror that has caught the lamp. Each of the
// others is lighter or darker by what it happens to be facing, over the ball's own paint: a mirror
// filled with the paint itself would get the whole of a two-colour bead squeezed into it.
function mirrors(tiles) {
  return tiles.map(([d, h, [x, y]]) => {
    if (h > 1) return `<path d="${d}" fill="#fff" fill-opacity="0.93"/>`;
    const t = 0.5 - 0.34 * x - 0.42 * (y - 0.16) + (h - 0.5) * 0.62;
    return t > 0.5 ? `<path d="${d}" fill="#fff" fill-opacity="${Math.min(0.8, (t - 0.5) * 1.4).toFixed(2)}"/>`
      : `<path d="${d}" fill="${PEN}" fill-opacity="${Math.min(0.4, (0.5 - t) * 0.6).toFixed(2)}"/>`;
  });
}

function mould(id, r, u, small) {
  const S = artOf(id);
  const body = (attrs) => `<use href="#${u}s" fill-rule="evenodd" ${attrs}/>`;
  const part = (d, attrs) => (d ? `<path d="${d}" fill-rule="evenodd" ${attrs}/>` : "");
  const tiles = S.tiles ? mirrors(S.tiles) : null, hot = tiles ? S.tiles.findIndex((t) => t[1] > 1) : -1;
  // under this size the line would thin away to nothing, so it is held at a width that shows
  const thin = Math.max(0, 0.6 - 0.082 * r) / r * TRINKET_K;
  return body(`fill="var(--bead)"`) +
    part(S.pale, `fill="#fff" fill-opacity="0.7"`) +
    (S.deep ? body(`fill="var(--bead)" clip-path="url(#${u}p)" style="mix-blend-mode:multiply"`) : "") + part(S.deep, `fill="${PEN}" fill-opacity="0.24"`) +
    (tiles ? part(S.ball + S.tiles.map((t) => t[0]).join(""), `fill="${PEN}" fill-opacity="0.42"`) + tiles.filter((_, i) => i !== hot).join("") : "") +
    // Shaded with its own paint, as the beads are, then a breath of the neutral for grey albums, but
    // at about half a bead's strength. At full strength these shapes read as sculpture: a bead is a
    // plain barrel and can take it, a snake or a devil's face cannot. They are drawings first.
    (small ? "" : body(`fill="var(--bead)" mask="url(#${u}l)" style="mix-blend-mode:screen" opacity="0.42"`) +
    body(`fill="#fff" mask="url(#${u}l)" opacity="0.05"`) +
    body(`fill="var(--bead)" mask="url(#${u}d)" style="mix-blend-mode:multiply" opacity="0.52"`) +
    body(`fill="${PEN}" mask="url(#${u}d)" opacity="0.07"`)) +
    part(S.fizz, `fill="#fff" fill-opacity="0.8"`) +
    part(S.mark, `fill="${PEN}" fill-opacity="0.85"`) +
    (hot >= 0 ? tiles[hot] : part(S.win, `fill="#fff" fill-opacity="0.93"`)) +
    part(S.pen, `fill="var(--ink)"${thin ? ` stroke="var(--ink)" stroke-width="${thin.toFixed(1)}"` : ""}`);
}
// One still owed: only its pencil outline, with the marks on its face.
function pencil(id, r) {
  const S = artOf(id), w = (px) => (px / r * TRINKET_K).toFixed(1);
  return `<path d="${S.sil}" fill="var(--paper)" fill-rule="evenodd" stroke="var(--ink-soft)" stroke-width="${w(Math.max(0.62, 0.085 * r))}" stroke-linejoin="round"/>` +
    [S.mark, S.deep, S.fizz].concat((S.tiles || []).map((t) => t[0])).filter(Boolean)
      .map((d) => `<path d="${d}" fill="none" stroke="var(--ink-soft)" stroke-width="${w(0.5)}" stroke-linejoin="round" opacity="0.7"/>`).join("");
}

/* The object, in its own unit box. { u } is a prefix whose trinketDefs the caller has already
   declared; without one it carries its own. { trace } is only its pencil outline. { small } leaves the
   soft tones off, for a mark the size of a letter, where they cannot be seen and a long list of rows
   would each carry the pictures. */
function piece(id, r, o = {}) {
  const u = o.u || `tk${++UID}`;
  return `<g transform="scale(${1 / TRINKET_K})">` +
    (o.trace ? pencil(id, r) : (o.u ? "" : `<defs>${trinketDefs(id, u, o.small)}</defs>`) + mould(id, r, u, o.small)) + `</g>`;
}

/* One trinket in a strand's own coordinates: its eyelet directly under the cord at x, the trinket
   swung `rot` degrees about it. cy is where it centres. Returns the markup and the point the cord
   has to reach, the top of the eyelet. { noCord: true } leaves the eyelet empty, for a trinket
   shown off the strand. */
export function hangTrinket(id, x, cy, r, rot = 0, o = {}) {
  const [px, py] = artOf(id).eye, a = (rot * Math.PI) / 180, Y = cy + py * r;
  const up = TRINKET_EYE * r + 0.45;
  let svg = piece(id, r, o);
  if (!o.noCord && !o.trace) {
    // the thread comes down over the front of the eyelet and in through it
    const run = `M${f(px)},${f(py - up / r)} L${f(px)},${f(py + 0.015)}`;
    svg += `<path d="${run}" stroke="#7a6743" stroke-width="${f(Math.max(1.1, 0.15 * r) / r)}" stroke-linecap="round"/>` +
      `<path d="${run}" stroke="#c8b28c" stroke-width="${f(Math.max(0.65, 0.085 * r) / r)}" stroke-linecap="round"/>`;
  }
  return {
    svg: `<g transform="translate(${f(x)} ${f(Y)}) rotate(${f(rot)}) scale(${f(r)}) translate(${f(-px)} ${f(-py)})">${svg}</g>`,
    end: [x + up * Math.sin(a), Y - up * Math.cos(a)], hole: [x, Y],
  };
}

// Where a trinket's eyelet sits from its centre, in units of r: lets a caller hang it from a ring.
export const trinketHoleY = (id) => artOf(id).eye[1];

// One trinket on its own, centred on (cx, cy) and drawn without its cord: a glyph in a box.
export function trinketGlyph(id, cx, cy, r, o = {}) {
  return `<g transform="translate(${f(cx)} ${f(cy)}) scale(${f(r)})">${piece(id, r, o)}</g>`;
}
