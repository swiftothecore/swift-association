/* A player's word scarf as a picture, off the Songbook's Words tab: the same knitting twice as tall in stitches, the count of words
   answered in the corner, and a swatch of its wool beside how many are gold, started, and still to come. It names no word and
   prints no lyric. Drawn on js/pictureframe.js. scarfPicture in js/app.js hands over the knitting (js/scarf.js) with the colors the
   page has it in, so by day, at night, and in high contrast it is the page's own. */
import { L, COL, TYPE, handFont, measureText, inks, hand, type, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { countCorner, stand, boxOf } from "./pictureparts.js";

const SWATCH = 46, BESIDE = SWATCH + 12, FIGURES = 36;

export function buildScarfSVG(meta, fontCss) {
  const ink = inks(meta), every = meta.gold === meta.of;
  const corner = countCorner(meta, { v: meta.filed, of: meta.of, label: "words", fill: every ? ink.gold : "" });
  const head = pageHead(meta, { shelf: "Songbook", title: "My word scarf", lines: ["Every word I answer is a stitch.", "It turns gold with its last song."], corner });

  const [, , w, h] = boxOf(meta.scarf), top = head.bottom + 26, high = COL * h / w;

  // The kinds of stitch on it, from edge to edge. One with none of its kind is left out.
  const y = inStep(top + high + 44, [0, 26], head.typed[0]), kinds = meta.kinds.filter((k) => k.n);
  const key = kinds.map((k, i) => {
    const n = k.n.toLocaleString("en-US"), wide = BESIDE + Math.max(measureText(n, handFont(FIGURES)), k.says.length * TYPE * 0.6);
    const x = L + (COL - wide) * i / Math.max(1, kinds.length - 1), [, , sw, sh] = boxOf(k.swatch);
    return stand(k.swatch, x, y - 19, SWATCH, SWATCH * sh / sw) + hand(n, x + BESIDE, y, FIGURES, { fill: k.gold ? ink.gold : ink.ink }) +
      type(k.says, x + BESIDE, y + 26, TYPE, { fill: ink.soft });
  }).join("");

  const foot = pageFoot(meta, inStep(y + 56, [13, 40], head.typed[0]), { over: meta.footer });
  return framePage(meta, { h: foot.bottom, body: head.svg + stand(meta.scarf, L, top, COL, high) + key + foot.svg,
    typed: [...head.typed, y + 26, ...foot.typed], tape: every ? "gold" : "plain", fontCss });
}
export const renderScarfPng = (meta) => pictureBlob(meta, (fontCss) => buildScarfSVG(meta, fontCss));
