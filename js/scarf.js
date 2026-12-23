/* The scarf at the top of the Songbook's Words tab: one length of knitting with a stitch for every
   word in the game. Pure, handed one number a word: 0 for a word not filed yet, otherwise the
   share of its songs found, 1 for all of them.

   THE STITCHES ARE SORTED, NOT SET IN ALPHABETICAL ORDER, and that is the whole idea. Finished
   words come first, then the deepest, then the blanks, so the scarf grows from the left as the
   record does and the needle stands where you are up to. Kept by letter, or coloured by album, the
   same stitches came out as random stripes that said nothing.

   One scale everywhere: a filed word starts sky, deepens to violet with each new song, and turns
   gold when every song that sings it is found. scarfStitch() is one stitch of it, for a word's row. */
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

export function scarfSVG(shares, width) {
  const W = Math.round(width), narrow = W < 420, rows = narrow ? 14 : 11, cols = Math.max(1, Math.ceil(shares.length / rows));
  const tail = narrow ? 9 : 13, w = (W - tail * 2) / cols, h = w * 0.84, top = 13, H = rows * h, rnd = mulberry32(7);
  const sorted = [...shares].sort((a, b) => b - a), filed = sorted.filter((v) => v > 0).length;
  let out = "";
  // the fringe, a strand and a bit to the row
  const strands = Math.round(rows * 1.25);
  for (const side of [-1, 1]) for (let k = 0; k < strands; k++) {
    const y = top + 1.5 + k * (H - 1) / strands, len = (tail - 1.5) * (0.82 + rnd() * 0.18) * side;
    out += `<path class="scarf-wool" d="M${f(side < 0 ? tail : W - tail)} ${f(y)}q${f(len / 2)} ${f((rnd() - 0.5) * 3)} ${f(len)} ${f((rnd() - 0.5) * 2.4)}"/>`;
  }
  sorted.forEach((v, i) => { out += knit(v, stitch(tail + (Math.floor(i / rows) + 0.5) * w, top + (i % rows) * h, w)); });
  if (filed && filed < sorted.length) {
    const x = tail + Math.ceil(filed / rows) * w + 0.4;
    out += `<path class="scarf-needle" d="M${f(x + 0.6)} ${f(top + H + 10)}L${f(x - 0.5)} ${f(top - 6)}"/><ellipse class="scarf-knob" cx="${f(x - 0.6)}" cy="${f(top - 8)}" rx="3.4" ry="2.9"/>`;
  }
  return `<svg class="sb-scarf-knit" viewBox="0 0 ${W} ${f(top + H + 14)}" aria-hidden="true">${out}</svg>`;
}
export function scarfStitch(share) {
  return `<svg class="sb-stitch" viewBox="0 0 11 12" aria-hidden="true">${knit(share, stitch(5.5, 1.1, 9.6))}</svg>`;
}
// The key is knitted too, five stitches of each, so it reads without being studied.
export function scarfKey() {
  const row = (shares, label) => `<span><svg viewBox="0 0 29 10" aria-hidden="true">${shares.map((v, i) => knit(v, stitch(3.7 + i * 5.4, 1.2, 5.4))).join("")}</svg>${label}</span>`;
  return `<div class="sb-scarf-key">${row([0, 0, 0, 0, 0], "not filed yet")}${row([0.01, 0.08, 0.2, 0.45, 0.8], "filed, deeper with every song")}${row([1, 1, 1, 1, 1], "every song found")}</div>`;
}
