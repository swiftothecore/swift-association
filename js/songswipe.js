/* The highlighter that goes behind a found song's title, for One Of A Kind's results page and for its picture, so the two
   agree. It is the color of the song's era, or the color in its title where it has one. Pure of app state. */

// A title that names a color takes that one. White is no highlighter, so White Horse and White Christmas keep their era's.
const TITLE_COLOR = {
  "maroon": "#97233f", "lavender haze": "#ab8fe0", "red": "#d3352d", "gold rush": "#ecb422", "pink clouding": "#f07fb2",
  "dark blue tennessee": "#2f519c", "opalite": "#8fd3cb", "the black dog": "#8a8a8a",
};
const DAY = { paper: [0xf5, 0xef, 0xe1], ink: [0x2b, 0x27, 0x22] }, NIGHT = { paper: [0x2a, 0x24, 0x1b], ink: [0xec, 0xe5, 0xd6] };
const READS = 5;   // the writing over it, which is large, is never fainter than this against it, to 1

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const light = (c) => c.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
export const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

// Thinned until the writing over it reads.
function thinned(color, most, { paper, ink }) {
  let alpha = most;
  while (alpha > 0.12 && contrast(mix(paper, color, alpha), ink) < READS) alpha -= 0.01;
  return `rgba(${color.join(",")},${alpha.toFixed(2)})`;
}
// [by day, at night]. A dark color is lifted first at night, or it would go out on the page.
export function songSwipe(title, albumColor) {
  const color = rgb(TITLE_COLOR[String(title).toLowerCase().replace(/ \(.*\)$/, "")] || albumColor || "#f7c948");
  let lit = color;
  for (let k = 1; light(lit) < 0.17 && k < 4; k += 0.05) lit = color.map((v) => Math.min(255, Math.round(v * k)));
  return [thinned(color, 0.62, DAY), thinned(lit, 0.5, NIGHT)];
}
