/* The highlighter that goes behind a found song's title, for One Of A Kind's results page and for its picture, so the two
   agree. It is the color of the song's era, or the color in its title where it has one. Pure of app state. */

// A title that names a color takes that one. White is no highlighter, so White Horse and White Christmas keep their era's.
const TITLE_COLOR = {
  "maroon": "#97233f", "lavender haze": "#ab8fe0", "red": "#d3352d", "gold rush": "#ecb422", "pink clouding": "#f07fb2",
  "dark blue tennessee": "#2f519c", "opalite": "#8fd3cb", "the black dog": "#8a8a8a",
};
const AT_NIGHT = { "gold rush": "#f2a81c", "opalite": "#86d2d6" };   // gold goes olive in the dark, and opal green, so each starts from a truer one there
const DAY = { paper: [0xf5, 0xef, 0xe1], ink: [0x2b, 0x27, 0x22] }, NIGHT = { paper: [0x2a, 0x24, 0x1b], ink: [0xec, 0xe5, 0xd6] };
const READS = 5;     // the writing over it, which is large, is never fainter than this against it, to 1
const WASH = 5.5;    // nor than this by day on the stroke between its ends, which leaves the pools there room to be darker

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const over = (paper, color, alpha) => paper.map((v, i) => v + (color[i] - v) * alpha);
const see = (color, alpha) => `rgba(${color.join(",")},${alpha.toFixed(2)})`;
const light = (c) => c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

// How much of a color can lie on this paper, up to `most`, before the writing over it is fainter than `reads`.
function thinned(color, most, { paper, ink }, reads = READS) {
  let part = Math.round(most * 100);
  while (part > 0 && contrast(over(paper, color, part / 100), ink) < reads) part--;
  return part / 100;
}
// A color with more color in it and no more light: every part of it is pushed away from its gray.
function richer(color, by) {
  const gray = color.reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  return color.map((v) => Math.max(0, Math.min(255, Math.round(gray + (v - gray) * by))));
}
const NIGHTS = 0.5;  // how much of it lies on the night page
// [by day, at night, and by day where the ink pools at its two ends, over the first]. At night a dark color is lifted first, or it
// would go out on the page. A pale one is made richer and deeper, and what the brown of the page adds is taken off it: only
// thinned, it went the color of the page.
export function songSwipe(title, albumColor) {
  const name = String(title).toLowerCase().replace(/ \(.*\)$/, ""), color = rgb(TITLE_COLOR[name] || albumColor || "#f7c948");
  const wash = thinned(color, 0.62, DAY, WASH), pool = thinned(color, 0.62, { ...DAY, paper: over(DAY.paper, color, wash) });
  const dark = AT_NIGHT[name] ? rgb(AT_NIGHT[name]) : color, reads = (c) => contrast(over(NIGHT.paper, c, NIGHTS), NIGHT.ink) >= READS;
  let lit = dark;
  for (let k = 1; light(lit) < 0.17 && k < 4; k += 0.05) lit = dark.map((v) => Math.min(255, Math.round(v * k)));
  if (!reads(lit)) {
    const rich = richer(lit, 1 + 10 * (NIGHTS - thinned(lit, NIGHTS, NIGHT)));
    for (let k = 1; !reads(lit = rich.map((v, i) => Math.max(0, Math.min(255, Math.round((v * k - NIGHT.paper[i] * (1 - NIGHTS)) / NIGHTS))))); k -= 0.01);
  }
  return [see(color, wash), see(lit, NIGHTS), see(color, pool)];
}
