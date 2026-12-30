/* The picture of the bonus shelf: every zine standing cover out on the notebook's page (js/pictureframe.js), with the player's
   best under each. One not played yet is there too, faded into the page with nothing written under it. Pure of app state:
   shelfPicture in js/app.js hands over the covers, which js/zine.js draws so that they can be lifted in whole. */

import { L, COL, TYPE, inks, hand, type, handFont, fitSize, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";

const ACROSS = 5, GAP = 20, WIDE = (COL - GAP * (ACROSS - 1)) / ACROSS, TALL = WIDE * 4 / 3, DOWN = TALL + 64;
const placeOf = (i, top) => ({ x: L + (i % ACROSS) * (WIDE + GAP), y: top + Math.floor(i / ACROSS) * DOWN });

// A cleared game's stamp: a snug one, since on a full shelf there is one on nearly every cover. It lies across the middle, where no cover has its name,
// and no two in a row land at the same slant.
const SLANT = [-8, -4, -10, -6, -3, -9, -5];
const sweptStamp = (cx, cy, turn, night) => `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${turn})"><rect x="-37" y="-14" width="77" height="32" rx="2.5" fill="#1a140e" opacity=".3"/>` +
  `<rect x="-39" y="-16" width="77" height="32" rx="2.5" fill="${night ? "#d8d2c3" : "#fbf7ea"}"/><g filter="url(#stampInk)" opacity=".93"><rect x="-35.6" y="-12.6" width="70.2" height="25.2" rx="1.8" fill="none" stroke="#a8322e" stroke-width="1.8"/>` +
  type("SWEPT", -0.5, 5, TYPE, { fill: "#a8322e", bold: true, at: "middle", track: 1 }) + `</g></g>`;

export function buildShelfSVG(meta, fontCss) {
  const look = meta, ink = inks(look), { games } = meta;
  const head = pageHead(look, { shelf: "Bonus games", title: "My bonus shelf", says: [`${games.length} quick games about Taylor Swift songs, and my best at each.`] }), top = head.bottom + 34;
  const leaf = (x, y, more) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${WIDE.toFixed(1)}" height="${TALL.toFixed(1)}" rx="1.4" ${more}/>`;
  const covers = games.map((g, i) => {
    const { x, y } = placeOf(i, top), cx = x + WIDE / 2, cover = g.cover.replace("<svg ", `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${WIDE.toFixed(1)}" height="${TALL.toFixed(1)}" `);
    if (!g.played) return leaf(x, y, `fill="${ink.paper}"`) + `<g opacity="${look.night ? 0.36 : 0.32}">${cover}</g>`;
    // At night a printed cover is taken down whole, as the shelf's is (--print-lamp in styles.css).
    return leaf(x + 3, y + 4, `fill="${look.night ? "#000" : "#2b2722"}" opacity="${look.night ? 0.45 : 0.2}"`) + cover + (look.night ? leaf(x, y, 'fill="#000" opacity=".14"') : "") +
      hand(g.best, cx, y + TALL + 36, fitSize(g.best, WIDE + 8, 35, 26), { fill: g.swept ? ink.gold : ink.ink, at: "middle" }) +
      (g.swept ? sweptStamp(cx + (i * 5 % 7 - 3) * 0.8, y + TALL * 0.52 + (i * 3 % 5 - 2) * 1.2, SLANT[i % 7], look.night) : "");
  }).join("");

  // The shelf's last place is empty, and the count stands in it. A fifteenth game would take it, and the count would need another home.
  const played = games.filter((g) => g.played).length, swept = games.filter((g) => g.swept).length, last = placeOf(games.length, top), cx = last.x + WIDE / 2;
  const typed = [...head.typed], said = `${played}/${games.length}`, from = last.y + TALL * 0.5 - (swept ? 8 : -4);
  const count = games.length % ACROSS === 0 ? "" : hand(said, cx, from, fitSize(said, WIDE - 4, 60, 40, handFont), { fill: ink.ink, at: "middle" }) +
    ["played", ...(swept ? [`${swept} swept`] : [])].map((words, i) => { typed.push(from + 28 + i * 23); return type(words, cx, from + 28 + i * 23, TYPE, { fill: ink.soft, at: "middle" }); }).join("");

  // A last row with nothing written under it leaves no room for writing.
  const rows = Math.ceil(games.length / ACROSS), bare = !games.slice((rows - 1) * ACROSS).some((g) => g.played);
  const foot = pageFoot(look, inStep(top + rows * DOWN + (bare ? -22 : 14), [13, 40], head.typed[0]), { over: meta.footer, address: meta.address });
  return framePage(look, { h: foot.bottom, body: head.svg + covers + count + foot.svg, typed: [...typed, ...foot.typed], tape: meta.every ? "gold" : "plain", fontCss });
}

export const renderShelfPng = (meta) => pictureBlob(meta, (fontCss) => buildShelfSVG(meta, fontCss));
