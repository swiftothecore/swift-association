/* The picture of the bonus shelf: every zine standing cover out on the notebook's page (js/pictureframe.js), with the player's
   best under each. One not played yet is there too, paler, and says so where its best would be. Pure of app state:
   shelfPicture in js/app.js hands over the covers, which js/zine.js draws so that they can be lifted in whole. */

import { L, COL, TYPE, inks, hand, type, handFont, measureText, inkPast, fitSize, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { countCorner } from "./pictureparts.js";

const ACROSS = 5, GAP = 20, WIDE = (COL - GAP * (ACROSS - 1)) / ACROSS, TALL = WIDE * 4 / 3, DOWN = TALL + 64;
const placeOf = (i, top) => ({ x: L + (i % ACROSS) * (WIDE + GAP), y: top + Math.floor(i / ACROSS) * DOWN });

// A cleared game's stamp: a snug one, since on a full shelf there is one on nearly every cover. It lies across the middle, where no cover has its name,
// and no two in a row land at the same slant.
const SLANT = [-8, -4, -10, -6, -3, -9, -5];
const sweptStamp = (cx, cy, turn, night) => `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${turn})"><rect x="-37" y="-14" width="77" height="32" rx="2.5" fill="#1a140e" opacity=".3"/>` +
  `<rect x="-39" y="-16" width="77" height="32" rx="2.5" fill="${night ? "#d8d2c3" : "#fbf7ea"}"/><g filter="url(#stampInk)" opacity=".93"><rect x="-35.6" y="-12.6" width="70.2" height="25.2" rx="1.8" fill="none" stroke="#a8322e" stroke-width="1.8"/>` +
  type("SWEPT", -0.5, 5, TYPE, { fill: "#a8322e", bold: true, at: "middle", track: 1 }) + `</g></g>`;

// A best, and small beside it what it counts, where it is out of nothing. The two are centered as one.
function score({ best, unit = "" }, cx, y, fill, soft) {
  const px = fitSize(best, WIDE + 8, 35, 26), gap = 6 + Math.max(0, inkPast(best)) * px, wide = measureText(best, handFont(px)), more = unit ? gap + measureText(unit, handFont(24)) : 0;
  return !unit ? hand(best, cx, y, px, { fill, at: "middle" }) : hand(best, cx - (wide + more) / 2, y, px, { fill }) + hand(unit, cx + (wide + more) / 2, y, 24, { fill: soft, at: "end" });
}

export function buildShelfSVG(meta, fontCss) {
  const look = meta, ink = inks(look), { games } = meta;
  const played = games.filter((g) => g.played).length, swept = games.filter((g) => g.swept).length;
  const corner = countCorner(look, { v: played, of: games.length, label: `played${swept ? `, ${swept} swept` : ""}`, fill: meta.every ? ink.gold : "" });
  const head = pageHead(look, { shelf: "Bonus games", title: "My bonus shelf", says: [`${games.length} quick games about Taylor Swift songs, and my best at each.`], corner }), top = head.bottom + 34;
  const leaf = (x, y, more) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${WIDE.toFixed(1)}" height="${TALL.toFixed(1)}" rx="1.4" ${more}/>`;
  const covers = games.map((g, i) => {
    const { x, y } = placeOf(i, top), cx = x + WIDE / 2, cover = g.cover.replace("<svg ", `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${WIDE.toFixed(1)}" height="${TALL.toFixed(1)}" `);
    if (!g.played) return leaf(x, y, `fill="${ink.paper}"`) + `<g opacity="0.5">${cover}</g>` + type("not yet", cx, y + TALL + 32, TYPE, { fill: ink.soft, at: "middle" });
    // At night a printed cover is taken down whole, as the shelf's is (--print-lamp in styles.css).
    return leaf(x + 3, y + 4, `fill="${look.night ? "#000" : "#2b2722"}" opacity="${look.night ? 0.45 : 0.2}"`) + cover + (look.night ? leaf(x, y, 'fill="#000" opacity=".14"') : "") +
      score(g, cx, y + TALL + 36, g.swept ? ink.gold : ink.ink, ink.soft) +
      (g.swept ? sweptStamp(cx + (i * 5 % 7 - 3) * 0.8, y + TALL * 0.52 + (i * 3 % 5 - 2) * 1.2, SLANT[i % 7], look.night) : "");
  }).join("");

  const foot = pageFoot(look, inStep(top + Math.ceil(games.length / ACROSS) * DOWN + 14, [13, 40], head.typed[0]), { over: meta.footer, address: meta.address });
  return framePage(look, { h: foot.bottom, body: head.svg + covers + foot.svg, typed: [...head.typed, ...foot.typed], tape: meta.every ? "gold" : "plain", fontCss });
}

export const renderShelfPng = (meta) => pictureBlob(meta, (fontCss) => buildShelfSVG(meta, fontCss));
