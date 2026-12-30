/* The scarf at the top of the Songbook's Words tab: one length of knitting with a stitch for every
   word in the game. Pure, handed one number a word: 0 for a word not filed yet, otherwise the
   share of its songs found, 1 for all of them.

   THE STITCHES ARE SORTED, NOT SET IN ALPHABETICAL ORDER, and that is the whole idea. Finished
   words come first, then the deepest, then the blanks, so the scarf grows from the left as the
   record does and the needle stands where you are up to. Kept by letter, or coloured by album, the
   same stitches came out as random stripes that said nothing.

   One scale everywhere: a filed word starts sky, deepens to violet with each new song, and turns
   gold when every song that sings it is found. scarfSwatch() is a scrap of it, for a word's row, and
   js/scarfcard.js is the whole of it as a picture. */
import { mulberry32 } from "./util.js";

const INKS = ["#a5d0ec", "#7f93d6", "#67489f"], GOLD = "#dba62c";
const f = (n) => n.toFixed(2);
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) =>
  Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
// Most words are sung by many songs and answered with a few, so the low end is given the room (the root).
export function scarfInk(share) {
  if (share >= 1) return GOLD;
  const t = Math.sqrt(Math.max(0, share)) * 2;
  return t < 1 ? mix(INKS[0], INKS[1], t) : mix(INKS[1], INKS[2], t - 1);
}
// One knit stitch, w wide, its shoulders at y: two legs leaning in to a point that tucks into the next.
function stitch(cx, y, w) {
  const a = w / 2, h = w * 0.84;
  return `M${f(cx - a)} ${f(y)}C${f(cx - a * 0.75)} ${f(y - h * 0.12)} ${f(cx - a * 0.3)} ${f(y + h * 0.25)} ${f(cx)} ${f(y + h * 0.62)}` +
    `C${f(cx + a * 0.3)} ${f(y + h * 0.25)} ${f(cx + a * 0.75)} ${f(y - h * 0.12)} ${f(cx + a)} ${f(y)}V${f(y + h * 0.62)}` +
    `C${f(cx + a * 0.8)} ${f(y + h * 0.95)} ${f(cx + a * 0.3)} ${f(y + h * 1.2)} ${f(cx)} ${f(y + h * 1.46)}` +
    `C${f(cx - a * 0.3)} ${f(y + h * 1.2)} ${f(cx - a * 0.8)} ${f(y + h * 0.95)} ${f(cx - a)} ${f(y + h * 0.62)}Z`;
}
const knit = (share, d) => share > 0 ? `<path class="scarf-on" style="--c:${scarfInk(share)}" d="${d}"/>` : `<path class="scarf-off" d="${d}"/>`;

// 858 words fill 13 rows exactly, and 11, and the picture's 22, so the end closes. Any other count leaves the last column short.
export function scarfSVG(shares, width, rows = Math.round(width) < 420 ? 13 : 11) {
  const W = Math.round(width), cols = Math.max(1, Math.ceil(shares.length / rows));
  const tail = W < 420 ? 9 : 13, w = (W - tail * 2) / cols, h = w * 0.84, top = 13, H = rows * h, rnd = mulberry32(7);
  const sorted = [...shares].sort((a, b) => b - a), filed = sorted.filter((v) => v > 0).length;
  let out = "";
  // the fringe, a strand and a bit to the row, each tied to the last stitch of its own row
  const strands = Math.round(rows * 1.25), full = shares.length % rows || rows;   // the rows the last column reaches
  for (const side of [-1, 1]) for (let k = 0; k < strands; k++) {
    const y = top + 1.5 + k * (H - 1) / strands, len = (tail - 1.5) * (0.82 + rnd() * 0.18) * side;
    const knot = side < 0 ? tail : W - tail - ((y - top) / h >= full ? w : 0);
    out += `<path class="scarf-wool" d="M${f(knot)} ${f(y)}q${f(len / 2)} ${f((rnd() - 0.5) * 3)} ${f(len)} ${f((rnd() - 0.5) * 2.4)}"/>`;
  }
  sorted.forEach((v, i) => { out += knit(v, stitch(tail + (Math.floor(i / rows) + 0.5) * w, top + (i % rows) * h, w)); });
  if (filed && filed < sorted.length) {
    const x = tail + Math.ceil(filed / rows) * w + 0.4;
    out += `<path class="scarf-needle" d="M${f(x + 0.6)} ${f(top + H + 10)}L${f(x - 0.5)} ${f(top - 6)}"/><ellipse class="scarf-knob" cx="${f(x - 0.6)}" cy="${f(top - 8)}" rx="3.4" ry="2.9"/>`;
  }
  return `<svg class="sb-scarf-knit" viewBox="0 0 ${W} ${f(top + H + 14)}" aria-hidden="true">${out}</svg>`;
}
// Short rows cut from it, five stitches or three to the row and never one: a stitch by itself is a heart.
const SMALL = 5.4;
const cut = (rows, x, y) => rows.map((row, i) => row.map((share, j) => knit(share, stitch(x + j * SMALL, y + i * SMALL * 0.84, SMALL))).join("")).join("");
export function scarfSwatch(share, across = 3) {
  const row = Array(across).fill(share);
  return `<svg class="sb-swatch" viewBox="0 0 ${f(across * SMALL + 1.8)} 12" aria-hidden="true">${cut([row, row], 3.6, 0.6)}</svg>`;
}
// The key is knitted too and runs the way the scarf does, so it reads without being studied. Once every word is in there is no
// blank left on the scarf for it to explain. A phone has no room for the small words (.sb-noun).
export function scarfKey(allIn = false) {
  const part = (row, label) => `<span><svg viewBox="0 0 29 10" aria-hidden="true">${cut([row], 3.7, 1.2)}</svg><span>${label}</span></span>`;
  return `<div class="sb-scarf-key" aria-hidden="true">` + part([1, 1, 1, 1, 1], `every song<span class="sb-noun"> found</span>`) +
    part([0.8, 0.45, 0.2, 0.08, 0.01], `some<span class="sb-noun"> songs found</span>`) + (allIn ? "" : part([0, 0, 0, 0, 0], "none yet")) + `</div>`;
}
