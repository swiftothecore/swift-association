// The keys under the strand on the results page: short bracelets that spell what a press does. COPY (SHARE on a phone)
// and SAVE take the picture, and LINK, which only a computer has, takes the words for a friend.
// Pure, like bracelet.js: given a word and two colours it returns markup, and every bead, cube, disc and
// cord in it is that file's own, so these can never drift from the strand they hang under.
//
// Each is threaded onto a card, which is the button itself (.word-key in styles.css): the cord comes up
// through one slit in the card and goes back down through the other. The card is there because the beads
// alone read as decoration. LINK hangs on a steel chain in place of the cord, with no bead at either end, so
// the one that is not a picture is told apart before it is read. The words are four letters or five, and each
// has to turn into a word of the same length once it is pressed, so a new word needs its answers in WORD_TURNS too.
import { alphaCube, beadDefs, cordStack, heishi, jitter, ponyBead, STRAND_SHADOW } from "./bracelet.js";

const PITCH = 28.8;                  // between two beads: bracelet.js's own TIE_PITCH, so no corner is over another
const END = 27, H = 34, MID = 15.6;  // from the last bead's middle to the card's edge, the drawing's height, and the cord's line
const SLIT = 9;                      // each slit's place in from the edge
const n = (v) => (+v).toFixed(2);

export const wordWidth = (word) => (Array.from(word).length + 1) * PITCH + END * 2;

// What each word turns over to. The heart and the "!" fill the fifth bead of SHARE.
const WORD_TURNS = { 4: { kept: "DONE", saved: "KEPT", failed: "OOPS" }, 5: { kept: "SENT♥", saved: "KEPT♥", failed: "OOPS!" } };
export const wordTurn = (word, how) => WORD_TURNS[Array.from(word).length][how];

const HEART = "M0,7.2C-2.2,5 -7.4,1.6 -7.4,-2.5C-7.4,-5 -5.6,-6.6 -3.6,-6.6C-1.9,-6.6 -0.7,-5.7 0,-4.3C0.7,-5.7 1.9,-6.6 3.6,-6.6C5.6,-6.6 7.4,-5 7.4,-2.5C7.4,1.6 2.2,5 0,7.2Z";
// One cube at the middle of its own place, so it can turn over about itself.
export function wordCube(u, ch) {
  if (ch !== "♥") return alphaCube(u, 0, 0, ch, 1, 0);
  // the heart is cut and inked as a letter is: the far lip of the cut, then the ink
  const heart = `<path d="${HEART}" transform="translate(0.45 0.7) scale(0.9)" fill="#fff"/><path d="${HEART}" transform="translate(0 0.2) scale(0.9)" fill="#b3262e"/>`;
  return alphaCube(u, 0, 0, "", 1, 0).replace(/<\/g>$/, `${heart}</g>`);
}

/* The chain, in steel and lit as the beads are. Every other link lies flat and is seen through, and the one between
   stands on its edge and holds the two. The run of four starts in the dark of the slit and ends behind the first cube, where
   it takes hold of the one long pin the cubes are strung on. A cube turning over is edge-on for a moment, so whatever is
   behind it shows, and it has to be whole. */
const CHAIN = [6.5, 19.27, 32.03, 44.8];   // each link's middle, in from the card's edge
const steelDefs = (u) =>
  `<linearGradient id="${u}steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaf5"/><stop offset=".45" stop-color="#c6cacb"/><stop offset="1" stop-color="#7c8386"/></linearGradient>` +
  `<linearGradient id="${u}edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eceeea"/><stop offset=".5" stop-color="#b4babc"/><stop offset="1" stop-color="#687074"/></linearGradient>`;
function flatLink(u, x) {
  const ring = `<rect x="-7.02" y="-3.78" width="14.04" height="7.56" rx="3.78" fill="none"`;
  return `<g transform="translate(${n(x)} ${MID})">${ring} stroke="#2b2722" stroke-width="4.68"/>${ring} stroke="url(#${u}steel)" stroke-width="2.52"/>` +
    `<path d="M-5.04,-4.5H4.32" fill="none" stroke="#fff" stroke-width="0.96" stroke-linecap="round"/></g>`;
}
const edgeLink = (u, x, half = 7.92) => `<g transform="translate(${n(x)} ${MID})">` +
  `<rect x="${n(-half)}" y="-2.4" width="${n(half * 2)}" height="4.8" rx="2.4" fill="url(#${u}edge)" stroke="#2b2722" stroke-width="1.14"/>` +
  `<path d="M${n(2.64 - half)},-0.96H${n(half - 3.12)}" stroke="#fff" stroke-width="0.84" stroke-linecap="round"/></g>`;
function chainRun(u, W) {
  const both = (i) => [CHAIN[i], W - CHAIN[i]], hold = CHAIN[2] + 7.92 - CHAIN[3];   // how far each stands into the next
  return [1, 3].flatMap(both).map((x) => flatLink(u, x)).join("") + [0, 2].flatMap(both).map((x) => edgeLink(u, x)).join("") +
    edgeLink(u, W / 2, W / 2 - CHAIN[3] + hold);
}

/* `ends` are the colours of the two beads the word sits between; with none it hangs on the chain. `seed` gives each
   strand its own lean. */
export function wordStrand(word, { u, ends = null, seed = 0 }) {
  const letters = Array.from(word), count = letters.length + 2, W = wordWidth(word);
  const at = (i) => END + i * PITCH;
  let line = `M${SLIT},${MID}`;
  for (let k = 1; k <= 16; k++) line += `L${n(SLIT + (W - SLIT * 2) * k / 16)},${MID}`;
  const covered = Array.from({ length: count }, (_, i) => [at(i), MID, 10]);
  const discs = [0, count - 2].map((i) => heishi(u, at(i) + PITCH / 2, MID, 1, jitter(i + seed, 2, 10))).join("");
  const beads = Array.from({ length: count }, (_, i) => {
    const end = i === 0 || i === count - 1;
    if (end && !ends) return "";
    // on the chain they lean the other way about, so the card in the middle is not either neighbour over again
    const lean = end ? jitter(i + seed, 1, 7) : (i % 2 === (ends ? 0 : 1) ? 1 : -1) * (3.2 + Math.abs(jitter(i + seed, 5, 2)));
    return `<g transform="translate(${n(at(i))} ${MID}) rotate(${n(lean)})"><g class="wk-${end ? "end" : "cube"}" style="--i:${i}">` +
      (end ? ponyBead(0, 0, ends[i ? 1 : 0], 1, 0, "gloss", u, i + seed) : wordCube(u, letters[i - 1])) + `</g></g>`;
  }).join("");
  const hung = ends ? cordStack(line, 3.6, { covered, runOn: "startend" }) : chainRun(u, W);
  const slit = (x) => `<g transform="translate(${n(x)} ${MID})"><rect x="-1.5" y="-6.4" width="3" height="12.8" rx="1.5" fill="#1c1611"/>` +
    `<path class="wk-lip" d="M1.95,-5.2V5.4"/></g>`;
  return `<svg viewBox="0 0 ${n(W)} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` +
    `<defs>${beadDefs(u, null, new Set(["gloss"]))}<filter id="${u}drop" x="-5%" y="-30%" width="110%" height="185%">${STRAND_SHADOW}</filter>${ends ? "" : steelDefs(u)}` +
    // the cord, or the chain, stops in the dark of each slit
    `<clipPath id="${u}thread"><rect x="${SLIT}" y="0" width="${n(W - SLIT * 2)}" height="${H}"/></clipPath></defs>` +
    slit(SLIT) + slit(W - SLIT) +
    `<g filter="url(#${u}drop)"><g class="b-strand"><g clip-path="url(#${u}thread)">${hung}</g>${ends ? discs : ""}${beads}</g></g></svg>`;
}

/* The colours a run lends its two buttons, from the colours of the pages it named, in order. The card is the
   one there was most of (the first to get there, on a tie), and the end beads are the others, so a run off one
   album is all that album. Nothing named, and it is left to the page's own bead colour. */
export function wordInks(named) {
  const count = new Map();
  named.forEach((c) => count.set(c, (count.get(c) || 0) + 1));
  const order = [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
  const card = order[0] || null, rest = order.length > 1 ? order.slice(1) : [card || "var(--bead)"];
  const bead = (i) => rest[i % rest.length];
  return { card, first: [bead(0), bead(1)], second: [bead(2), bead(3)] };
}
