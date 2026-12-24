/* ---------- The generated favicon ----------
   Pure and state-free: hand it an ink hex, get back the tab icon drawn in it.

   The tile is the notebook page — cream paper, red margin rule, two feint lines — with the "13"
   inked over a highlighter blob and a star in the corner. Two of those take the Album Focus ink:

   - the highlighter blob, LIGHTENED. The "13" strokes on top of it are near-black, so a blob
     painted at full strength in reputation's black or midnights' navy would swallow them.
     `highlighterTint` lifts the ink's lightness until the blob AS COMPOSITED (the fill over
     cream, at the alpha it is drawn with) clears a luminance floor. It keeps the hue and the
     chroma, which at 16px are the only things telling one dark ink's blob from another's.
   - the star, at FULL strength. It carries its own near-black outline, so it stays visible at
     any value, and it is the one element that shows the ink undiluted. That is also why it is
     the element the perfect tier gilds: PERFECT the album and a small leaf twinkle is set BESIDE
     the star, which reads at 16px as the mark having picked up a spark of gold. Beside it rather
     than on or around it, because the star is the one place the ink is shown at full strength and
     anything laid over it spends that. Fearless is the one ink where the gild barely reads, since
     champagne is already a gold; that is accepted, not a bug.

   The artwork lives here and nowhere else. icons/favicon.svg is the no-JS/social fallback and is
   this same drawing with no ink; if you change a path here, reprint it with __dev.ink.favicon()
   and paste the result into that file, or the two will drift.

   Colours are NOT duplicated from the palette: app.js reads the computed --mast-ink-day off the
   body and passes it in. Day, not night: the tile is cream whatever the page theme is wearing. */

// The house gold, worn when no ink is chosen. These two are the only hexes in this file that are
// not read from CSS, and they are the fallback pair rather than a copy of anything in the palette.
export const FAVICON_BLOB = "#f2c33d";
export const FAVICON_STAR = "#e0a32f";
// The gold leaf the perfect tier lays around the star. The day value, always: this star is on the
// cream tile, not on the night masthead, so it does not take the --leaf pair's other half.
export const FAVICON_LEAF = "#e0b23c";

// The paper the blob is laid on, and the alpha it is laid at. Both are read back out of the
// drawing below; the alpha is the denser of the two blob passes, since that is the patch the "1"
// sits on and so the one that decides legibility.
const PAPER = [245, 239, 225];
const BLOB_ALPHA = 0.8;
// How light the composited blob has to end up before the near-black "13" reads over it. The
// house gold composites to 0.65, so this is a long way below "as light as the icon has always
// been" and only the dark half of the palette is moved at all.
const HL_FLOOR = 0.3;

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgbToHex(rgb) {
  return "#" + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
}
function relLuminance(rgb) {
  const lin = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
// What the eye actually gets: the fill laid over the paper at the blob's alpha.
function onPaper(rgb) {
  return rgb.map((v, i) => v * BLOB_ALPHA + PAPER[i] * (1 - BLOB_ALPHA));
}

// Lift the ink's lightness until the composited blob clears the floor, keeping its hue and its
// chroma. It used to be watered toward the paper instead, the way a real marker is, but the paper
// is a warm cream and halfway between navy and cream is a dead blue-grey: midnights' blob came
// out the colour of pencil lead. Raising OKLCH lightness alone turns navy into periwinkle and
// brown into caramel, which is the ink read lighter rather than the ink read through dishwater.
// A lightened colour can fall outside sRGB, so chroma is trimmed only as far as it takes to land
// back in gamut. Lightness lifts luminance monotonically, so a short bisection lands on the
// LEAST lift that works: the pale half of the palette comes back untouched.
const toLin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
const toSrgb = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
function rgbToOklch(rgb) {
  const [r, g, b] = rgb.map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}
// Linear sRGB, unclamped, so the caller can tell whether the colour is in gamut.
function oklchToLin([L, C, h]) {
  const A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
  ];
}
function oklchToRgb([L, C, h]) {
  let lo = 0, hi = C;
  if (oklchToLin([L, C, h]).some((v) => v < 0 || v > 1)) {
    for (let i = 0; i < 14; i++) {
      const c = (lo + hi) / 2;
      if (oklchToLin([L, c, h]).some((v) => v < 0 || v > 1)) hi = c; else lo = c;
    }
    C = lo;
  }
  return oklchToLin([L, C, h]).map((v) => toSrgb(Math.min(1, Math.max(0, v))));
}
export function highlighterTint(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return FAVICON_BLOB;
  if (relLuminance(onPaper(rgb)) >= HL_FLOOR) return rgbToHex(rgb);
  const [L0, C, h] = rgbToOklch(rgb);
  let lo = L0, hi = 1;
  for (let i = 0; i < 14; i++) {
    const L = (lo + hi) / 2;
    if (relLuminance(onPaper(oklchToRgb([L, C, h]))) >= HL_FLOOR) hi = L; else lo = L;
  }
  return rgbToHex(oklchToRgb([hi, C, h]));
}

// The star in the corner, drawn exactly the same way gilded or not: the ink, with its own
// near-black outline holding the mark together at 16px. The perfect tier adds a separate leaf
// twinkle beside it rather than changing the star, which is the masthead's rule too. It is a
// chunky little mark on purpose, since a thin four-armed sparkle is a smudge at 16px.
const STAR_D = "M54.5,8.8 L55.56,11.54 L58.49,11.7 L56.21,13.56 L56.97,16.4 L54.5,14.8 L52.03,16.4 L52.79,13.56 L50.51,11.7 L53.44,11.54 Z";

// The twinkle the perfect tier sets beside the star, in tile coordinates.
const GILD_D = "M44.2,2.4 Q45.1,7.8 50.8,9.4 Q45.2,10.9 43.8,15.9 Q42.9,10.7 37.6,9.1 Q43.1,7.7 44.2,2.4 Z";

/* The tile. `ink` is a hex or "" for the house gold; `gild` sets a leaf twinkle beside the star
   (the perfect tier); `trim` is a second hex for the blob, which only Christmas Day has. */
export function faviconSVG(ink, gild, trim) {
  // Christmas Day's ink has a second colour, `trim`. It goes on the blob and the red stays on the
  // star, the other way round from the masthead, because at 16px the star is a speck of colour:
  // a green star left the tab plain red, and the margin rule is red already.
  const blob = ink ? highlighterTint(trim || ink) : FAVICON_BLOB;
  // The star's body is the ink itself, undiluted, gild or no gild. The perfect tier sets the leaf
  // BESIDE it rather than on it, the same way round as the masthead's star, so the tab icon and
  // the title can never disagree about what a gilded ink looks like.
  const star = ink || FAVICON_STAR;
  // The gild only means anything over an ink. With no ink the star is already the house gold, so
  // a leaf twinkle beside it would be gold on gold and say nothing.
  const twinkle = ink && gild;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <title>Swift to the Song Association</title>
  <clipPath id="tile"><rect x="2" y="2" width="60" height="60" rx="14"/></clipPath>
  <rect x="2" y="2" width="60" height="60" rx="14" fill="#f5efe1" stroke="#e0d6bf" stroke-width="1"/>
  <line x1="20" y1="12" x2="46" y2="12" stroke="#2b2722" stroke-opacity="0.10" stroke-width="1"/>
  <line x1="20" y1="54" x2="48" y2="54" stroke="#2b2722" stroke-opacity="0.10" stroke-width="1"/>
  <line x1="13" y1="8" x2="13" y2="56" stroke="#b23a3a" stroke-opacity="0.85" stroke-width="2.5" stroke-linecap="round"/>
  <g clip-path="url(#tile)"><g transform="rotate(-2.5 37 33)">
    <path d="M14.5,26.8 Q28,24.6 42,24.2 Q54,23.8 66,24.6 L66,40 Q46,41.4 32,42.2 Q22,42.8 15.4,42.2 Q13.6,37.6 14,32.8 Q14.2,29.4 14.5,26.8 Z" fill="${blob}" opacity="0.72"/>
    <path d="M14.5,27.5 L34,26 L34.5,42 L15,43 Z" fill="${blob}" opacity="0.28"/>
  </g></g>
  <g transform="rotate(-2 37 32)">
    <path d="M21.5,23.8 Q25.5,20.5 29.5,16 Q30.2,33 28.8,48.8" fill="none" stroke="#2b2722" stroke-width="5.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M37.5,18.2 Q47,14 49.3,21 Q50.3,26.8 45,30.4" fill="none" stroke="#2b2722" stroke-width="5.8" stroke-linecap="round"/>
    <path d="M45,30.4 Q52.6,32 52.9,39.8 Q53.2,47.8 45,49.3 Q39.8,50.1 36.8,46.8" fill="none" stroke="#2b2722" stroke-width="5.8" stroke-linecap="round"/>
  </g>
  ${twinkle ? `<path d="${GILD_D}" fill="${FAVICON_LEAF}" transform="rotate(6 44.2 9.1)"/>` : ""}
  <g transform="rotate(-10 54.5 13)">
    <path d="${STAR_D}" fill="${star}" stroke="#2b2722" stroke-width="1.5" stroke-linejoin="round"/>
  </g>
</svg>`;
}

/* How the icon reaches the <link>. Either form sidesteps the service worker's cached copy of
   icons/favicon.svg entirely, so the tab never shows a stale ink; that file stays as the no-JS
   and social fallback.

   A BLOB url, not a data url, and this is not a style preference. WebKit does not fetch a
   `data:` href on link[rel=icon] at all: it does not error, it just keeps whatever icon it
   already loaded, which is the un-inked icons/favicon.svg. So on Safari the ink silently never
   arrived. A blob url is a real fetch against this origin and WebKit takes it, as do the others,
   which is why there is no branch here. The percent-encoded data url survives as the fallback
   for an environment with no URL.createObjectURL, and nothing else reaches for it.

   The caller owns the handle: a blob url pins its blob until URL.revokeObjectURL is called, and
   the tile is redrawn on every ink change, so leaving them unrevoked leaks one per repaint. */
function faviconDataUrl(ink, gild, trim) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(faviconSVG(ink, gild, trim));
}
export function faviconBlobUrl(ink, gild, trim) {
  if (typeof URL === "undefined" || !URL.createObjectURL) return faviconDataUrl(ink, gild, trim);
  return URL.createObjectURL(new Blob([faviconSVG(ink, gild, trim)], { type: "image/svg+xml" }));
}
