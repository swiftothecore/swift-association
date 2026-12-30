/* A player's home album as a picture, off the Stats page: the album they have answered with the most in its own sleeve, their
   top songs on the slip tucked under it, and the blotter with a drop of ink for every album, as far out as the songs they have
   named have carried it. Drawn on js/pictureframe.js. takeHomeAlbum in js/app.js lifts all three off the page, so the sleeve, the
   songs' inks, and the drops are the page's own.

   At night the three papers are dimmed whole, as the page dims them (--sheet-lamp in styles.css). It is done with a sheet of
   shade over each and not with a filter, which would gray the ink in Safari (the head of js/pictureframe.js). */
import { L, R, COL, MID, TYPE, LABEL, handFont, measureText, inks, hand, type, balance, fitSize, pageHead, pageFoot, inStep, framePage, pictureBlob, washiTape } from "./pictureframe.js";
import { countCorner, stand } from "./pictureparts.js";

const PEN = "#2b2722", ACROSS = 6, DROP = 84, DROP_H = 128;   // the twelve studio albums in two rows, and what is on none of them in the third
const sheet = (look, x, y, w, h, fill) => `<path d="M${x + 1.5} ${y + 3}h${w}v${h}h${-w}z" fill="#1a140c" opacity="${look.night ? 0.4 : 0.17}"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/><rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" fill="none" stroke="${PEN}" stroke-opacity=".15"/>`;
const shade = (look, x, y, w, h, much, r = 0) => (look.night ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#000" opacity="${much}"/>` : "");

export function buildHomeSVG(meta, fontCss) {
  const soft = meta.highContrast ? PEN : meta.night ? "#524b40" : "#6f675a", corner = countCorner(meta, meta.count);
  const head = pageHead(meta, { title: "My home album", says: meta.says, corner });
  let body = head.svg;

  // ---- the sleeve, and the slip under its edge
  const top = head.bottom + 34, SW = 330, SH = Math.round(SW * 104 / 160), sx = L + SW - 10, sw = R - sx, left = sx + 32, right = R - 18;
  const second = 26, TIGHT = 33, all = meta.songs.map((s) => {
    const n = "×" + s.count.toLocaleString("en-US"), room = right - left - measureText(n, handFont(25)) - 14, fits = fitSize(s.title, room, 31, 26);
    // One line if it will go on one, and two before three: a long title beside a count in the thousands is written a little smaller.
    const px = [fits, 25, 24, 23].find((n) => balance(s.title, handFont(n), room).length < 3) || 25;
    return { ...s, n, px, lines: balance(s.title, handFont(px), room) };
  });
  // Three songs at the least, and as many more as keep the slip near the sleeve's own height: a run of long titles made it
  // twice as tall, with a hole in the page beside it. Few songs, or short ones, are spread down it instead.
  const more = (list) => list.reduce((h, r) => h + (r.lines.length - 1) * second, 0), needs = (list) => 56 + list.length * TIGHT + more(list);
  let count = Math.min(3, all.length);
  while (count < all.length && needs(all.slice(0, count + 1)) <= SH + 24) count++;
  const rows = all.slice(0, count), slipH = Math.max(SH - 2, needs(rows)), each = Math.min(46, (slipH - 56 - more(rows)) / count), slipY = top + 7;
  let y = slipY + 30, songs = type("my top songs, any album", left, y, TYPE, { fill: soft }) + `<path d="M${left} ${y + 13}H${right}" stroke="${PEN}" stroke-opacity=".2"/>`;
  y += 12 - (each - TIGHT) * 0.3;
  for (const r of rows) {
    y += each;
    songs += r.lines.map((t, i) => hand(t, left, y + i * second, r.px, { fill: r.ink })).join("") + hand(r.n, right, y, 25, { fill: soft, at: "end" });
    y += (r.lines.length - 1) * second;
  }
  body += sheet(meta, sx, slipY, sw, slipH, meta.night ? "#faf2dc" : "#fdfcf8") + songs + shade(meta, sx, slipY, sw, slipH, 0.28) +
    `<rect x="${L + 2.5}" y="${top + 3.5}" width="${SW}" height="${SH}" rx="3" fill="#1a140c" opacity="${meta.night ? 0.45 : 0.24}"/>` +
    stand(meta.sleeve, L, top, SW, SH) + shade(meta, L, top, SW, SH, 0.2, 3) + washiTape(meta, L + SW / 2 - 48, top - 16, 96, 29, -2);

  // ---- the blotter
  const by = Math.round(Math.max(top + SH, slipY + slipH) + 40), wide = (COL - 20) / ACROSS, tall = 72 + Math.ceil(meta.drops.length / ACROSS) * DROP_H, found = String(meta.found);
  const drops = meta.drops.map((d, i) => {
    const row = Math.floor(i / ACROSS), inRow = Math.min(ACROSS, meta.drops.length - row * ACROSS), cx = MID + (i % ACROSS - (inRow - 1) / 2) * wide, at = by + 66 + row * DROP_H;
    return stand(d.art, cx - DROP / 2, at, DROP, DROP * 66 / 76).replace("<svg ", '<svg overflow="visible" ') +
      hand(d.name, cx, at + 91, fitSize(d.name, wide - 6, 25, TYPE), { fill: PEN, at: "middle" }) + type(d.got, cx, at + 113, LABEL, { fill: soft, at: "middle" });
  }).join("");
  body += sheet(meta, L, by, COL, tall, meta.night ? "#f6f0db" : "#f7f1ea") + `<rect x="${L}" y="${by}" width="${COL}" height="${tall}" filter="url(#blotFibre)" opacity=".11"/>` +
    hand(found, L + 18, by + 46, 44, { fill: PEN }) + type(meta.foundSays, L + 18 + measureText(found, handFont(44)) + 12, by + 45, TYPE, { fill: soft }) + drops +
    shade(meta, L, by, COL, tall, 0.28) + washiTape(meta, R - 150, by - 15, 96, 29, 2);

  // The count's label and the line under the title are close together on this page, so the foot is set for between the two.
  const foot = pageFoot(meta, inStep(by + tall + 30, [13, 40], head.typed[0] + 6), { over: meta.over });
  return framePage(meta, { h: foot.bottom, body: body + foot.svg, typed: [...head.typed, head.cornerTop + corner.under, ...foot.typed], defs: meta.dropDefs +
    `<filter id="blotFibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.3  0 0 0 -2.6 1.45"/></filter>`, fontCss });
}
export const renderHomePng = (meta) => pictureBlob(meta, (fontCss) => buildHomeSVG(meta, fontCss));
