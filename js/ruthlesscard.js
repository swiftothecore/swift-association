/* The Ruthless Game's two pictures, on the notebook's page (js/pictureframe.js, whose head says how a page is made).

     a run       the section it opened on, the time, and the metronome standing on the line beside them; under the line its ten
                 songs, each with the bead it put on the strand, how many words had been written, and its seconds.
     the sheet   the mode's own page: six sections in their own pens, each with its best time.

   Both are for somebody who has never seen the game, so each says what the clock was counting and that the lowest time wins.
   Pure of app state: buildRuthlessMeta and buildRuthlessSheetMeta in js/app.js say what goes on them. */

import { L, R, COL, TYPE, LABEL, measureText, handFont, typeFont, fitSize, inks, hand, type, pressedStamp, stampSize, pageHead, pageFoot, inStep, framePage, pictureBlob } from "./pictureframe.js";
import { swipe, beadAt, missesInked } from "./braceletcard.js";
import { LAMP, underLamp } from "./pictureparts.js";

const ADDRESS = "swiftassociation.com/ruthless";
const RULE_SAID = "A Taylor Swift song, a word a second, until you name it.";

/* The metronome (js/metronome.js) keeps its own colors. What the page does to it at night is said here too (.mm-rim and .mm-ground,
   in styles.css: keep the two in step), and `pencil` is the grays of one nobody has played, off the page. */
const MM_W = 144, MM_H = 220;   // its drawing's shape
const metronomeCss = (night, pencil = {}) => `svg{${Object.entries(pencil).map(([k, v]) => `--mmp-${k}:${v}`).join(";")}}` +
  `.mm-rim{display:${night ? "inline" : "none"};fill:none;stroke:#8f8270;stroke-linecap:round;stroke-linejoin:round}.mm-ground{fill:${night ? "rgba(0,0,0,0.3)" : "rgba(43,34,30,0.2)"}}`;
function metronomeAt(markup, right, foot, h) {
  const w = h * MM_W / MM_H;
  return markup.replace("<svg ", `<svg overflow="visible" x="${(right - w).toFixed(1)}" y="${(foot - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" `);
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
  const mmRight = R - STAND * 0.042, mmLeft = mmRight - STAND * MM_W / MM_H, room = mmLeft - L - 16, px = fitSize(meta.time, room, 158, 90);
  let body = head.svg + type(heading(meta.lens), L, at, 26, { fill: meta.lensInk, bold: true, track: 2.6 }) +
    hand(meta.time, L, at + 121, px, { fill: ink.ink }) +
    type(`${meta.songs.length} SONGS, LOWEST TIME WINS`, L, at + 158, LABEL, { fill: ink.ink, bold: true, track: 0.6 }) +
    type(meta.stand, L, at + 184, fitSize(meta.stand, room, TYPE + 1, TYPE, typeFont), { fill: ink.soft });
  if (meta.beat) body += pressedStamp(look, "new best", mmLeft - 8 - stampSize("new best").w / 2, at - 8);
  body += `<path d="M${L + 1} ${rule}H${R - 1}" stroke="${ink.soft}" stroke-width="2" stroke-linecap="round" opacity="${look.highContrast ? 1 : 0.7}"/>` +
    underLamp(look, metronomeAt(meta.metronome, mmRight, rule + 1, STAND));
  typed.push(at, at + 158, at + 184);

  // ---- the ten songs, in the order they came. The quickest is written bigger, over the highlighter in its album's color.
  const wordsAt = R - Math.max(...meta.songs.map((s) => measureText(s.secs, typeFont(s.fast ? 22 : TYPE, true)))) - 26, X = L + 40;
  let y = inStep(rule + 38, [0], first) - STEP;
  meta.songs.forEach((s) => {
    const { fast, ok } = s, small = fast ? 22 : TYPE, words = ok ? `${s.words} word${s.words === 1 ? "" : "s"}` : "gave up";
    y += fast ? 64 : STEP;
    const free = wordsAt - measureText(words, typeFont(small, fast)) - (fast ? 30 : 20) - X, size = fitSize(s.title, free, fast ? 46 : 28, 18), w = measureText(s.title, handFont(size)), mid = y - 8;
    body += (s.bead ? beadAt(look.night ? s.bead : missesInked(s.bead, ink.ink), L + (fast ? 14.5 : 11), mid - (fast ? 2 : 0), fast ? 30 : 22) : "") +
      (fast ? swipe(X + 4 + w / 2, y, size, w, s.swipe, look.night, s.pool) : "") +
      hand(s.title, fast ? X + 4 : X, y, size, { fill: ok ? ink.ink : ink.soft }) +
      // Under its time, close up to it, where even the longest title leaves it room.
      (fast ? type("fastest", R, y + 19, TYPE, { fill: meta.lensInk, bold: true, at: "end" }) : "") +
      type(words, wordsAt, y - 1, small, { at: "end", bold: fast, fill: !ok ? ink.red : fast ? ink.ink : ink.soft }) +
      type(s.secs, R, y - 1, small, { at: "end", bold: true, fill: ink.ink });
    typed.push(y - 1);
    if (fast) y += 26;   // four of the page's lines for that one, less the one the next takes, with a line passing between its time and the word under it
  });

  const foot = pageFoot(look, inStep(y + 34, [13, 40], first), { over: meta.footer, address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], defs: meta.beadDefs + (look.night ? LAMP : ""), css: metronomeCss(look.night), fontCss });
}

/* ---------- The sheet ---------- */
const WRITING = 316, LINE = 15;   // the column the lines are written in, and how far apart they are
export function buildRuthlessSheetSVG(meta, fontCss) {
  const look = meta, ink = inks(look), typed = [], stand = 78, timeAt = R - stand * MM_W / MM_H - 20;
  const head = pageHead(look, { title: "My Ruthless best times", lines: [RULE_SAID, "My lowest time for 10 songs, by the part they start from."] }), first = head.typed[0];
  typed.push(...head.typed);
  let body = head.svg, y = inStep(head.bottom + 48, [0, 56], first);   // y is the heading's baseline
  for (const s of meta.sections) {
    const pen = s.time ? s.ink : ink.soft;
    body += type(heading(s.label), L, y, 20, { fill: pen, bold: true, track: 2 });
    // The page's own writing, word for word: how long it is says how far in the title usually comes. Faint, since the times are what
    // the sheet is for, and in pencil until it is played.
    let lines = "";
    s.lines.forEach(({ len, words }, i) => {
      const k = LINE / 20, end = L + WRITING * Math.min(1, len / 82);   // a full line is 82 percent of the page's column (RL_LINE_FULL in js/app.js)
      let x = L;
      for (const { d, width } of words) {
        if (x + width * k > end) break;
        lines += `<path transform="translate(${x.toFixed(1)} ${(y + 13 + i * LINE).toFixed(1)}) scale(${k})" d="${d}"/>`;
        x += (width + 6) * k;
      }
    });
    body += `<g fill="none" stroke="${pen}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="${look.highContrast ? 0.7 : 0.45}">${lines}</g>`;
    body += s.time ? hand(s.time, timeAt, y + 31, fitSize(s.time, 236, 70, 50), { fill: pen, at: "end" }) + type(s.note, timeAt, y + 56, TYPE, { fill: ink.soft, at: "end" })
      : type("not yet", timeAt, y + 26, TYPE, { fill: ink.soft, at: "end" });
    const metronome = metronomeAt(s.metronome, R + 1, y + 58, stand);
    body += s.time ? underLamp(look, metronome) : metronome;
    typed.push(y, y + (s.time ? 56 : 26));
    y += 120;   // four of the page's lines each, however much is written: the metronomes stand in one even column
  }
  const foot = pageFoot(look, inStep(y - 26, [13, 40], first), { over: meta.footer, address: ADDRESS });
  return framePage(look, { h: foot.bottom, body: body + foot.svg, typed: [...typed, ...foot.typed], defs: look.night ? LAMP : "", css: metronomeCss(look.night, meta.pencil), fontCss });
}

export const renderRuthlessPng = (meta) => pictureBlob(meta, (fontCss) => buildRuthlessSVG(meta, fontCss));
export const renderRuthlessSheetPng = (meta) => pictureBlob(meta, (fontCss) => buildRuthlessSheetSVG(meta, fontCss));
