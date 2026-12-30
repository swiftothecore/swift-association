/* The Ruthless Game's two pictures, on the notebook's page (js/pictureframe.js, whose head says how a page is made).

     a run       the section it opened on, the time, and the metronome standing on the line beside them; under the line its ten
                 songs, each with the bead it put on the strand, how many words had been written, and its seconds.
     the sheet   the mode's own page: six sections in their own pens, each with its best time.

   Both are for somebody who has never seen the game, so each says what the clock was counting and that the lowest time wins.
   Pure of app state: buildRuthlessMeta and buildRuthlessSheetMeta in js/app.js say what goes on them. */

import { L, R, COL, TYPE, LABEL, measureText, handFont, typeFont, fitSize, inks, hand, type, pressedStamp, stampSize, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { swipe, beadAt, missesInked } from "./braceletcard.js";

const ADDRESS = "swiftassociation.com/ruthless";
const RULE_SAID = "A song writes itself out, a word a second, until you name it.";

/* The metronome (js/metronome.js) keeps its own colors. What the page does to it at night is said here too (.mm-rim, .mm-ground,
   and --print-lamp in styles.css: keep the two in step), and `pencil` is the grays of one nobody has played, off the page. */
const MM_W = 144, MM_H = 220;   // its drawing's shape
const metronomeCss = (night, pencil = {}) => `svg{${Object.entries(pencil).map(([k, v]) => `--mmp-${k}:${v}`).join(";")}}` +
  `.mm-rim{display:${night ? "inline" : "none"};fill:none;stroke:#8f8270;stroke-linecap:round;stroke-linejoin:round}.mm-ground{fill:${night ? "rgba(0,0,0,0.3)" : "rgba(43,34,30,0.2)"}}`;
const LAMP = `<filter id="printLamp" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".86"/><feFuncG type="linear" slope=".86"/><feFuncB type="linear" slope=".86"/></feComponentTransfer></filter>`;
function metronomeAt(markup, right, foot, h, lamp) {
  const w = h * MM_W / MM_H, art = markup.replace("<svg ", `<svg overflow="visible" x="${(right - w).toFixed(1)}" y="${(foot - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" `);
  return lamp ? `<g filter="url(#printLamp)">${art}</g>` : art;
}
const heading = (label) => `[${label.toUpperCase()}]`;   // a section, as every lyric sheet writes one, and the mode's page does

/* ---------- A run ---------- */
const STEP = 30, STAND = 252;   // a song a ruled line, and how tall the metronome stands
export function buildRuthlessSVG(meta, fontCss) {
  const look = meta, ink = inks(look), typed = [];
  const head = pageHead(look, { title: "Ruthless Game", says: [RULE_SAID] }), first = head.typed[0];
  typed.push(...head.typed);

  // ---- the section, the time, and what it was a time for
  const at = inStep(head.bottom + 44, [0, 158, 184], first), rule = at + 212;
  const mmLeft = R - STAND * MM_W / MM_H, room = mmLeft - L - 16, px = fitSize(meta.time, room, 158, 90);
  let body = head.svg + type(heading(meta.lens), L, at, 26, { fill: meta.lensInk, bold: true, track: 2.6 }) +
    hand(meta.time, L, at + 121, px, { fill: ink.ink }) +
    type(`${meta.songs.length} SONGS, LOWEST TIME WINS`, L, at + 158, LABEL, { fill: ink.ink, bold: true, track: 0.6 }) +
    type(meta.stand, L, at + 184, fitSize(meta.stand, room, TYPE + 1, TYPE, typeFont), { fill: ink.soft });
  if (meta.beat) body += pressedStamp(look, "new best", mmLeft - 8 - stampSize("new best").w / 2, at - 8);
  body += `<path d="M${L + 1} ${rule}H${R - 1}" stroke="${ink.soft}" stroke-width="2" stroke-linecap="round" opacity="${look.highContrast ? 1 : 0.7}"/>` +
    metronomeAt(meta.metronome, R + STAND * 0.047, rule + 1, STAND, look.night);
  typed.push(at, at + 158, at + 184);

  // ---- the ten songs, in the order they came. The quickest is written bigger, over the highlighter in its album's color.
  const wordsAt = R - Math.max(...meta.songs.map((s) => measureText(s.secs, typeFont(s.fast ? 22 : TYPE, true)))) - 26, X = L + 40;
  let y = inStep(rule + 38, [0], first) - STEP;
  meta.songs.forEach((s) => {
    const { fast, ok } = s, small = fast ? 22 : TYPE, words = ok ? `${s.words} word${s.words === 1 ? "" : "s"}` : "gave up";
    y += fast ? 48 : STEP;
    const free = wordsAt - measureText(words, typeFont(small, fast)) - (fast ? 30 : 20) - X, size = fitSize(s.title, free, fast ? 46 : 28, 18), w = measureText(s.title, handFont(size)), mid = y - 8;
    body += (s.bead ? beadAt(look.night ? s.bead : missesInked(s.bead, ink.ink), L + (fast ? 14.5 : 11), mid - (fast ? 2 : 0), fast ? 30 : 22) : "") +
      (fast ? swipe(X + 4 + w / 2, y, size, w, s.swipe, look.night) : "") +
      hand(s.title, fast ? X + 4 : X, y, size, { fill: ok ? ink.ink : ink.soft }) +
      // After the title, or over the time where a long title leaves no room for it.
      (!fast ? "" : w + measureText("fastest", typeFont(TYPE, true)) + 34 < free ? type("fastest", X + w + 34, y - 1, TYPE, { fill: meta.lensInk, bold: true }) : type("fastest", R, y - 24, TYPE, { fill: meta.lensInk, bold: true, at: "end" })) +
      type(words, wordsAt, y - 1, small, { at: "end", bold: fast, fill: !ok ? ink.red : fast ? ink.ink : ink.soft }) +
      type(s.secs, R, y - 1, small, { at: "end", bold: true, fill: ink.ink });
    typed.push(y - 1);
    if (fast) y += 12;   // three of the page's lines for that one, less the one the next takes
  });

  const foot = pageFoot(look, inStep(y + 34, [13, 40], first), { over: meta.footer, address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], defs: meta.beadDefs + (look.night ? LAMP : ""), css: metronomeCss(look.night), fontCss });
}

/* ---------- The sheet ---------- */
const WRITING = 400, LINE = 17;   // the column the lines are written in, and how far apart they are
export function buildRuthlessSheetSVG(meta, fontCss) {
  const look = meta, ink = inks(look), typed = [], stand = 78, timeAt = R - stand * MM_W / MM_H - 18;
  const head = pageHead(look, { title: "Ruthless Game", lines: [RULE_SAID, "Best time for 10 songs, by where they start. Lowest wins."] }), first = head.typed[0];
  typed.push(...head.typed);
  let body = head.svg, y = inStep(head.bottom + 48, [0, 25], first);   // y is the heading's baseline, and the time's
  for (const s of meta.sections) {
    const pen = s.time ? s.ink : ink.soft;
    body += type(heading(s.label), L, y, 23, { fill: pen, bold: true, track: 2.4 });
    // The page's own writing, word for word: how long it is says how far in the title usually comes. In pencil until it is played.
    s.lines.forEach(({ len, words }, i) => {
      const k = LINE / 20, end = L + WRITING * Math.min(1, len / 82);   // a full line is 82 percent of the page's column (RL_LINE_FULL in js/app.js)
      let x = L;
      for (const { d, width } of words) {
        if (x + width * k > end) break;
        body += `<path transform="translate(${x.toFixed(1)} ${(y + 14 + i * LINE).toFixed(1)}) scale(${k})" d="${d}" fill="none" stroke="${pen}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity="${s.time ? 0.86 : 0.5}"/>`;
        x += (width + 6) * k;
      }
    });
    body += s.time ? type(s.time, timeAt, y + 3, 36, { fill: pen, bold: true, at: "end" }) + type(s.note, timeAt, y + 27, TYPE, { fill: ink.soft, at: "end" })
      : type("not yet", timeAt, y, TYPE, { fill: ink.soft, at: "end" });
    body += metronomeAt(s.metronome, R + 1, y + 58, stand, look.night && s.time);
    typed.push(y, ...(s.time ? [y + 27] : []));
    y += 120;   // four of the page's lines each, however much is written: the metronomes stand in one even column
  }
  const foot = pageFoot(look, inStep(y - 26, [13, 40], first), { over: meta.footer, address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], defs: look.night ? LAMP : "", css: metronomeCss(look.night, meta.pencil), fontCss });
}

export const renderRuthlessPng = (meta) => pictureBlob(meta, (fontCss) => buildRuthlessSVG(meta, fontCss));
export const renderRuthlessSheetPng = (meta) => pictureBlob(meta, (fontCss) => buildRuthlessSheetSVG(meta, fontCss));
