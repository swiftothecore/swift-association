/* One So Many Signs clue as a picture, for a friend to answer: the row of pictures, large, on the pale card it lies on in the game,
   the question over it, and a line to write the song on. It asks and does not tell, so nothing it is handed says what the song is
   (wireClueRow in js/app.js). The page is every picture's (js/pictureframe.js).

     meta   a look, and { pics: [mark], story, address }: `story` for a row that pictures a whole song and not one line of it */

import { L, R, COL, MID, TYPE, measureText, handFont, fitSize, inks, hand, type, wordmark, washiTape, pageFoot, framePage, pictureBlob } from "./pictureframe.js";
import { signSheet } from "./signs.js";

const ASKS = "Which Taylor Swift song is this?", CARD = { ink: "#2b2722", soft: "#594f41", stock: "#fbf7ea" };   // the card stays pale at night, under a shade (.bg-sign-card in styles.css)

export function buildClueSVG(meta, fontCss) {
  const ink = inks(meta), n = meta.pics.length, gap = n > 4 ? 16 : 26, size = Math.min(190, Math.floor((COL - 64 - (n - 1) * gap) / n));
  const titleY = 178, top = 224, h = size + 124, left = MID - (n * size + (n - 1) * gap) / 2, line = top + h + 86, its = "It’s", stock = meta.highContrast ? "#fdfbf4" : CARD.stock;
  const box = `x="${L}" y="${top}" width="${COL}" height="${h}" rx="4"`, blank = L + measureText(its, handFont(46)) + 16;
  const card = `<g transform="rotate(-0.7 ${MID} ${top + h / 2})"><rect ${box} fill="${meta.night ? "#000" : "#3c3223"}" opacity="${meta.night ? 0.5 : 0.3}" filter="url(#clueShadow)" transform="translate(0 3)"/>` +
    `<rect ${box} fill="${stock}" stroke="#2b2722" stroke-opacity="${meta.highContrast ? 1 : 0.16}"/><g color="${CARD.ink}">` +
    meta.pics.map((art, i) => `<svg class="sign-mark" x="${(left + i * (size + gap)).toFixed(1)}" y="${top + 42}" width="${size}" height="${size}" viewBox="0 0 24 24" overflow="visible">${art}</svg>`).join("") + `</g>` +
    type(meta.story ? "a song’s story, in pictures" : "one line of the song, in pictures", MID, top + h - 34, 19, { fill: CARD.soft, at: "middle" }) +
    (meta.night ? `<rect ${box} fill="#000" opacity="0.14"/>` : "") + `</g>`;
  const foot = pageFoot(meta, line + 34, { address: meta.address, ...(meta.signature ? { over: "Play So Many Signs at" } : { lead: "play it at" }) });
  return framePage(meta, { h: foot.bottom, typed: foot.typed, fontCss, defs: signSheet(stock) + `<filter id="clueShadow" x="-4%" y="-8%" width="108%" height="118%"><feGaussianBlur stdDeviation="3.4"/></filter>`,
    body: wordmark(meta) + hand(ASKS, L, titleY, fitSize(ASKS, COL, 72, 40), { fill: ink.ink }) + card +
      washiTape(meta, MID - 56, top - 18, 112, 32, -2.2, { tint: "rgba(226,178,28,0.36)" }) + hand(its, L, line, 46, { fill: ink.ink }) +
      // Ruled by hand, so not quite straight.
      `<path d="M${blank.toFixed(1)} ${line + 6} C${blank + 170} ${line + 4.6}, ${R - 240} ${line + 7}, ${R} ${line + 5.4}" fill="none" stroke="${ink.ink}" stroke-width="2.4" stroke-linecap="round"/>` + foot.svg });
}
export const renderCluePng = (meta) => pictureBlob(meta, (fontCss) => buildClueSVG(meta, fontCss));
