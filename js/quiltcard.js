/* The Album Focus quilt as a picture: the blanket the page hangs (js/quilt.js), the whole width of the writing, on
   js/pictureframe.js. Everybody's is the wide cut, a phone's too, so two quilts can be held side by side. takeQuilt in
   js/app.js lifts it off the page. `last` is the run that finished it, in one line under it. */
import { L, COL, inks, hand, fitSize, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { countCorner, boxOf, stand } from "./pictureparts.js";

export function buildQuiltSVG(meta, fontCss) {
  const ink = inks(meta), corner = countCorner(meta, { ...meta.count, fill: meta.perfect ? ink.gold : "" });
  const head = pageHead(meta, { shelf: "Album Focus", title: meta.title, lines: meta.says, corner });
  const [, , w, h] = boxOf(meta.quilt), top = head.bottom + 24, tall = COL * h / w;
  let body = head.svg + stand(meta.quilt, L, top, COL, tall), y = top + tall;
  if (meta.last) { y += 42; body += hand(meta.last, L, y, fitSize(meta.last, COL, 34, 22), { fill: ink.ink }); }
  const foot = pageFoot(meta, inStep(y + (meta.last ? 30 : 24), [13, 40], head.typed[0]), { over: meta.over });
  return framePage(meta, { h: foot.bottom, body: body + foot.svg, typed: [...head.typed, ...foot.typed], tape: meta.perfect ? "gold" : "plain", fontCss });
}
export const renderQuiltPng = (meta) => pictureBlob(meta, (fontCss) => buildQuiltSVG(meta, fontCss));
