/* The picture of a month of Dailies: the punched pass on Stats (statsDailyPassHTML in js/app.js), taped to the notebook's page
   (js/pictureframe.js). It is the page's pass box for box, with the same punches in it, set large enough to read in a message.
   Its stub is not the page's. That one counts every month there has been, and this one only the month it is a picture of, so
   a picture of October says the same thing whenever it is taken. Pure of app state: passPicture in js/app.js fills it in, and
   a month with a sealed Daily in it never gets here. */

import { L, R, COL, MID, TYPE, inks, castOf, type, washiTape, pageHead, pageFoot, inStep, framePage, pictureBlob, typeFont, measureText } from "./pictureframe.js";

// The pass's stocks and inks (.stp-dp in styles.css: keep the two in step), by day, at night, and in high contrast.
const STOCK = {
  day: { card: "#dce5d4", pen: "#1f3d3d", soft: "#4c6461", hot: "#a84019", rule: "rgba(31,61,61,.34)", hatch: "rgba(31,61,61,.12)", stub: "#24504e", onStub: "#e8eedf", stubRule: "rgba(232,238,223,.36)" },
  night: { card: "#acb3a5", pen: "#182f2f", soft: "#304140", hot: "#752a0d", rule: "rgba(24,47,47,.36)", hatch: "rgba(24,47,47,.14)", stub: "#1c3e3d", onStub: "#c3c8bb", stubRule: "rgba(181,186,174,.34)" },
  strong: { pen: "#0d2424", soft: "#1c3331", hot: "#82300f", rule: "rgba(13,36,36,.7)", stub: "#123332", onStub: "#ffffff", stubRule: "rgba(255,255,255,.6)" },
};
const STUB = 158, TEAR = R - STUB, BITE = 13, EDGE = 8, GRID_L = L + 18, GRID_R = TEAR - 21, CELL = (GRID_R - GRID_L) / 7, ROW = 60;

const guilloche = (id, x, y, ink, op) => `<pattern id="${id}" patternUnits="userSpaceOnUse" x="${x}" y="${y}" width="44" height="18"><g fill="none" stroke="${ink}" stroke-opacity="${op}" stroke-width=".9">` +
  `<path d="M0 9C11 1 11 1 22 9S33 17 44 9"/><path d="M0 9C11 17 11 17 22 9S33 1 44 9"/><path d="M0 4C11 -2 11 -2 22 4S33 10 44 4"/><path d="M0 14C11 20 11 20 22 14S33 8 44 14"/></g></pattern>`;

export function buildPassSVG(meta, fontCss) {
  const look = meta, c = { ...STOCK[look.night ? "night" : "day"], ...(look.highContrast ? { ...STOCK.strong, ...(look.night ? { hot: "#6b2408" } : {}) } : {}) };
  const head = pageHead(look, { title: meta.title, says: ["The same 13 words for everyone. A Taylor Swift song for each."] });
  const Y = head.bottom + 42, ruleY = Y + 58, dowY = ruleY + 25, top = dowY + 12, rows = Math.ceil((meta.first + meta.days.length) / 7), gridB = top + rows * ROW, H = gridB + 42 - Y;
  const line = (x1, y1, x2, y2, ink, more = "") => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${ink}"${more}/>`;

  // The boxes. A blank one, and a day from before there was a Daily, is hatched, as a pass is printed where it cannot be used.
  let boxes = "", punched = "";
  for (let i = 0; i < rows * 7; i++) {
    const x = GRID_L + (i % 7) * CELL, y = top + Math.floor(i / 7) * ROW, day = i - meta.first;
    if (day < meta.from || day >= meta.days.length) boxes += `<rect x="${x.toFixed(1)}" y="${y}" width="${CELL.toFixed(1)}" height="${ROW}" fill="url(#passHatch)"/>`;
    if (day < 0 || day >= meta.days.length) continue;
    boxes += type(String(day + 1), x + 6, y + 17, TYPE, { fill: c.soft });
    if (meta.days[day]) punched += meta.days[day].replace(/<svg [^>]*>/, `<svg x="${(x + CELL / 2 - 20).toFixed(1)}" y="${y + 17}" width="40" height="40" viewBox="0 0 26 26" overflow="visible">`);
  }
  for (let r = 0; r <= rows; r++) boxes += line(GRID_L, top + r * ROW, GRID_R, top + r * ROW, c.rule);
  for (let i = 0; i <= 7; i++) boxes += line(GRID_L + i * CELL, top, GRID_L + i * CELL, gridB, c.rule);
  const week = Array.from({ length: 7 }, (_, i) => type("SMTWTFS"[(i + meta.weekFrom) % 7], GRID_L + (i + 0.5) * CELL, dowY, TYPE, { fill: c.soft, bold: true, at: "middle" })).join("");

  // The stub.
  const sl = TEAR + 25, sr = R - 22, played = meta.days.filter(Boolean).length, rowsOn = [["STREAK", meta.streak], ...(meta.stars ? [[meta.stars === 1 ? "STAR" : "STARS", meta.stars]] : [])];
  const tall = 128 + rowsOn.length * 40, at = Y + (H - tall) / 2, on = { fill: c.onStub };
  const stub = type(String(played), sl, at + 54, 84, { ...on, bold: true }) + type(`OF ${meta.outOf}`, sl, at + 86, TYPE, { ...on, track: 0.8 }) + type(meta.outOf === 1 ? "DAY" : "DAYS", sl, at + 107, TYPE, { ...on, track: 0.8 }) +
    line(sl, at + 124, sr, at + 124, c.stubRule) + rowsOn.map(([label, n], i) => { const y = at + 156 + i * 40;
      return type(label, sl, y, TYPE, { ...on, track: 0.8 }) + type(String(n), sr, y, 24, { ...on, bold: true, at: "end" }) + (i ? line(sl, y - 29, sr, y - 29, c.stubRule, ' stroke-dasharray="1.5 3"') : ""); }).join("");

  let tear = "";   // the holes it tears along, through to the page
  for (let y = Y + BITE + 6; y < Y + H - BITE - 2; y += 8) tear += `<circle cx="${TEAR}" cy="${y.toFixed(1)}" r="2"/>`;
  const year = measureText(meta.year, typeFont(TYPE)) + 12;
  const pass = `<g transform="rotate(-0.45 ${MID} ${(Y + H / 2).toFixed(1)})"><path d="${outline(Y, H)}" filter="url(#passFalls)"/><g mask="url(#passCut)">` +
      `<rect x="${L}" y="${Y}" width="${COL - STUB}" height="${H}" fill="${c.card}"/><rect x="${L}" y="${Y}" width="${COL - STUB}" height="${H}" fill="url(#passWaves)"/>` +
      `<path d="M${L} ${Y + H}V${Y}H${TEAR}" fill="none" stroke="#fffdf6" stroke-width="2.4" stroke-opacity="${look.night ? 0.25 : 0.7}"/>` +
      `<rect x="${TEAR}" y="${Y}" width="${STUB}" height="${H}" fill="${c.stub}"/><rect x="${TEAR}" y="${Y}" width="${STUB}" height="${H}" fill="url(#stubWaves)"/></g><g fill="${inks(look).paper}">${tear}</g>` +
    `<rect x="${L + EDGE}" y="${Y + EDGE}" width="${COL - STUB - EDGE - 11}" height="${H - EDGE * 2}" fill="none" stroke="${c.rule}"/><rect x="${TEAR + 11}" y="${Y + EDGE}" width="${STUB - EDGE - 11}" height="${H - EDGE * 2}" fill="none" stroke="${c.stubRule}"/>` +
    type("DAILY CHALLENGE", GRID_L, Y + 42, 22, { fill: c.pen, bold: true, track: 1.4 }) + type(meta.year, GRID_R, Y + 42, TYPE, { fill: c.soft, at: "end" }) +
    type(meta.month.toUpperCase(), GRID_R - year, Y + 42, 20, { fill: c.hot, bold: true, at: "end", track: 1.6 }) +
    line(GRID_L, ruleY, GRID_R, ruleY, c.rule) + week + boxes + `<g class="punched">${punched}</g>` + type("STAR PUNCH FOR 13/13", GRID_L, gridB + 24, TYPE, { fill: c.soft, track: 0.4 }) + stub + `</g>` +
    washiTape(look, MID - 60, Y - 18, 120, 34, -2);

  const defs = `<filter id="passFalls" x="-4%" y="-4%" width="108%" height="110%">${castOf([{ dx: 1, dy: 1.4, blur: 0.8, ink: "#2b2722", op: look.night ? 0.5 : 0.2 }, { dx: 2, dy: 5, blur: 3.6, ink: look.night ? "#000" : "#2b2722", op: look.night ? 0.5 : 0.2 }])}</filter>` +
    `<mask id="passCut" maskUnits="userSpaceOnUse" x="${L}" y="${Y}" width="${COL}" height="${H}"><rect x="${L}" y="${Y}" width="${COL}" height="${H}" fill="#fff"/><circle cx="${TEAR}" cy="${Y}" r="${BITE}"/><circle cx="${TEAR}" cy="${Y + H}" r="${BITE}"/></mask>` +
    `<pattern id="passHatch" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)"><rect width="1.3" height="10" fill="${c.hatch}"/></pattern>` +
    guilloche("passWaves", L, Y, c.pen, 0.055) + guilloche("stubWaves", TEAR, Y, "#e8eedf", 0.09);
  // A hole shows the page the pass lies on, and is never dimmed (.stp-dp-hole in styles.css).
  const css = `.punched .sh{fill:rgba(28,40,38,.44)}.punched .pg{fill:${inks(look).paper}}.punched .cut{fill:none;stroke:rgba(31,61,61,.5);stroke-width:.6;stroke-linejoin:round}`;

  const foot = pageFoot(look, inStep(Y + H + 34, [13, 40], head.typed[0]), { over: meta.footer });
  return framePage(look, { h: foot.bottom, body: head.svg + pass + foot.svg, typed: [...head.typed, ...foot.typed], tape: meta.every ? "gold" : "plain", defs, css, fontCss });
}
// The pass's own shape, for its shadow to fall from: the bites are let through it as well.
const outline = (y, h) => `M${L} ${y}H${TEAR - BITE}A${BITE} ${BITE} 0 0 0 ${TEAR + BITE} ${y}H${R}V${y + h}H${TEAR + BITE}A${BITE} ${BITE} 0 0 0 ${TEAR - BITE} ${y + h}H${L}Z`;

export const renderPassPng = (meta) => pictureBlob(meta, (fontCss) => buildPassSVG(meta, fontCss));
