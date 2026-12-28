/* The Mastery page's rewards, as postage. Pure and state-free, like passport.js: app.js reads the ledger
   and settings, hands this module one plain object `D` (see rewardBoardData in app.js), and gets markup
   back. Nothing here reads storage, and every choice is wired by app.js through data attributes:
   data-reward (+ data-variant), data-reward-reset, data-reward-random, data-title-wear, data-title-sign,
   data-brutal-view, data-december-snow, and the three doors (data-open-brutal, data-open-sticker-shelf,
   data-open-secret-charms).

   A reward you choose from is a sheet of stamps with one torn off. The one in use is stuck on the thing
   above the sheet: an envelope your bracelet is strung across, a card of tape, a page in a lined envelope,
   an official letter, a ticket, a postcard of the front page. So the sheet says what there is, the gap
   in it says what you took, and the piece of post shows it at work. The three rewards that open something
   instead (brutal challenges and the two kinds of hint) have no sheet, only their stamp, already used.

   What holds it together:
   - A piece of post takes its two inks from the stamp on it (INK), and nothing else gets a color.
   - It is canceled by the passport's own stamp for that level, or its pencil tracing while it is owed
     (passportStamp, passportTracing), so the two can never disagree.
   - Only the cancellation may cross anything, and only onto the stamp.
   - Everything is drawn at two widths, 572 and 342, and scaled by --pz (app.js measures it), so nothing
     moves on an odd screen.
   The stamps' pictures are baked files, postage/<id>.svg, asked for as the page nears them (D.art), and until
   one lands its name is in pencil. They were drawn in scripts/mastery/trinket-ideas, and a change to one belongs there. The styles are the
   POSTAGE block in styles.css. */
import { MASTERY_REWARDS, MASTERY_TILE_MARKS as HUE, MASTERY_TITLES, CTA_LABELS } from "./config.js";
import { passportStamp, passportTracing } from "./passport.js";
import { hangTrinket, trinketHoleY } from "./trinkets.js";
import { beadPreviewSVG } from "./bracelet.js";
import { stickerArt } from "./stickers.js";
import { tapeVars } from "./tapeprints.js";
import { numberInWords } from "./match.js";
import { escapeValue as esc } from "./util.js";
import { POSTAGE } from "./postagelist.js";
import { PI, P, arc, bump, circ, clamp, curve, cut, f1, mix, poly, row, ss, stroke } from "./engrave.js";

const ofKind = (k) => MASTERY_REWARDS.filter((r) => r.kind === k);
const TITLE_LEVELS = [...new Set(MASTERY_TITLES.map((t) => t.level))];
const capital = (s) => s[0].toUpperCase() + s.slice(1);
const wide = (phone) => (phone ? 342 : 572);
let uid = 0, area = "";
const pid = () => `rw-${area}${++uid}`;   // every id on the board. counted per reward, since they are drawn again one at a time
const clipTo = (d, inner) => { const id = pid(); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };

/* ---------------- stamps and sheets ---------------- */
const MARGIN = 6.6, PITCH = 7.6, HOLE = 2.45;   // the white border, and the perforations
const tall = (art, w) => { const [pw, ph] = POSTAGE[art]; return (w - MARGIN * 2) / pw * ph + MARGIN * 2; };
// the holes round one stamp. Neighbors share an edge, so each edge is cut to a whole number of them
function holes(x, y, w, h, n = 1) {
  let o = "";
  const c = (a, b) => { o += `M${f1(a - HOLE)} ${f1(b)}a${HOLE} ${HOLE} 0 1 0 ${HOLE * 2} 0a${HOLE} ${HOLE} 0 1 0 ${-HOLE * 2} 0Z`; };
  const nx = Math.round(w / n / PITCH) * n, ny = Math.round(h / PITCH);
  for (let i = 0; i <= nx; i++) { c(x + i * w / nx, y); c(x + i * w / nx, y + h); }
  for (let j = 1; j < ny; j++) { c(x, y + j * h / ny); c(x + w, y + j * h / ny); }
  return o;
}
// One printed stamp. An owed one is the plate pulled faint, before any color goes on.
function printed(D, art, open, x, y, w) {
  const [pw, ph, words] = POSTAGE[art], k = (w - MARGIN * 2) / pw;
  return `<g transform="translate(${f1(x + MARGIN)} ${f1(y + MARGIN)}) scale(${k.toFixed(4)})"><image class="${open ? "ps-ink" : "ps-ink owed"}" width="${pw}" height="${ph}" ${D.art(art)}/>${open ? `<rect class="ps-dim" width="${pw}" height="${ph}"/>` : ""}` +
    `<g class="${open ? "ps-nm" : "ps-nm owed"}">${words}</g></g>`;
}
// Fine line work that never changes with a choice, cut once at each width and kept.
const kept = new Map();
const keep = (key, make) => kept.get(key) ?? kept.set(key, make()).get(key);
// The line round a perforated edge: the straight runs between the holes, then the holes, kept to the paper's side.
// Drawn, and not a shadow thrown by a filter, because Safari ignores a CSS filter on anything inside an SVG.
const teeth = (mask, edge, paper, punched) => (edge ? `<path class="ps-cut" d="${edge}" mask="url(#${mask})"/>` : "") + clipTo(paper, `<path class="ps-cut" d="${punched}"/>`);
function stampOn(D, art, open, w) {
  const u = pid(), h = tall(art, w);
  return `<svg class="ps-used" viewBox="-1 -1 ${f1(w + 2)} ${f1(h + 2)}" style="width:${f1(w + 2)}px" aria-hidden="true"><mask id="${u}"><rect width="${f1(w)}" height="${f1(h)}" fill="#fff"/><path d="${holes(0, 0, w, h)}" fill="#000"/></mask>` +
    `<g mask="url(#${u})"><rect width="${f1(w)}" height="${f1(h)}" class="ps-stock"/>${printed(D, art, open, 0, 0, w)}</g>${teeth(u, box(0, 0, w, h), box(0, 0, w, h), holes(0, 0, w, h))}</svg>`;
}
// The name printed on a stamp, which is what's penciled in its gap once it is torn off.
const printedName = (art) => [...POSTAGE[art][2].matchAll(/>([^<]+)</g)].map((m) => m[1]).filter((t) => !/^\d+$/.test(t)).join(" ");
/* A choice: { art, name, attr, open, at, wide, one }. `wide` is a stamp three across, and `one` the art to
   stick on when the sheet's own is wide. */
// `rows` is a list of lists, and each row fills the sheet, so rows can hold different numbers.
function sheet(D, rows, on, note) {
  const W = wide(D.phone), mg = D.phone ? 11 : 14, cells = [], u = pid(); let y = mg;
  rows.forEach((r) => { const w = (W - mg * 2) / r.length, h = Math.max(...r.map((it) => tall(it.art, w))); r.forEach((it, j) => cells.push({ it, x: mg + j * w, y, w, h })); y += h; });
  const H = y + 22, gap = cells.find((c) => c.it === on), at = (n, of) => `${f1(n / of * 100)}%`;
  const punched = cells.map((c) => holes(c.x, c.y, c.w, c.h, c.it.wide ? 3 : 1)).join(""), said = on ? printedName(on.art) : "", lines = !on ? [] : said.length > 13 ? wrap(said, 13) : [said];
  return `<div class="ps-wrap"><svg class="ps-sheet" viewBox="0 0 ${W} ${f1(H)}" aria-hidden="true"><mask id="${u}"><rect width="${W}" height="${f1(H)}" rx="5" fill="#fff"/><path d="${punched}" fill="#000"/>` +
    (gap ? `<rect x="${f1(gap.x)}" y="${f1(gap.y)}" width="${f1(gap.w)}" height="${f1(gap.h)}" fill="#000"/>` : "") + `</mask>` +
    `<g mask="url(#${u})"><rect width="${W}" height="${f1(H)}" class="ps-stock"/>${cells.filter((c) => c !== gap).map((c) => printed(D, c.it.art, c.it.open, c.x, c.y, c.w)).join("")}<text class="ps-marg" x="${mg + 5}" y="${f1(H - 8)}">${note}</text></g>` +
    teeth(`${u}e`, "", `M0 0H${W}V${f1(H)}H0Z` + (gap ? `M${f1(gap.x)} ${f1(gap.y)}v${f1(gap.h)}h${f1(gap.w)}v${f1(-gap.h)}Z` : ""), punched) + (gap ? `<mask id="${u}e"><rect width="${W}" height="${f1(H)}" fill="#fff"/><path d="${punched}" fill="#000"/></mask><path class="ps-cut" d="${box(gap.x, gap.y, gap.w, gap.h)}" mask="url(#${u}e)"/>` : "") +
    `<rect x="1" y="1" width="${W - 2}" height="${f1(H - 2)}" rx="4.2" class="ps-edge"/>` +
    lines.map((l, i) => `<text class="ps-gone" x="${f1(gap.x + gap.w / 2)}" y="${f1(gap.y + gap.h / 2 + 5 + (i - (lines.length - 1) / 2) * 17)}">${l}</text>`).join("") + `</svg>` +
    cells.map(({ it, x, y: t, w, h }) => { const place = `style="left:${at(x, W)};top:${at(t, H)};width:${at(w, W)};height:${at(h, H)}"`;
      return it.open ? `<button type="button" class="ps-b" ${it.attr} aria-pressed="${it === on}" aria-label="${esc(it.name)}" ${place}></button>` : `<span class="ps-b" role="img" aria-label="${esc(`${it.name}, opens at Mastery ${it.at}`)}" ${place}></span>`; }).join("") + `</div>`;
}
const inRows = (its, n) => { const out = []; for (let i = 0; i < its.length; i += n) out.push(its.slice(i, i + n)); return out; };
// the passport's stamp for a level, or its tracing, inked round as far as the passport's own is
const reached = (D, L) => D.issued && D.level >= L;
const cancel = (D, L) => reached(D, L) ? passportStamp(L, D.dates[L] || "", pid()) : passportTracing(L, D.issued && L === D.level + 1 ? D.frac : 0, pid());
const section = (area, hue, inner) => `<section class="rw-obj rw-${area}" style="--t:${hue}">${inner}</section>`;

/* ---------------- what the post is made of ---------------- */
// a heading cut like a banknote's: a solid shadow, a flat face, and the lower half of every letter ruled
const head = (s, x, y, size, face, dark, ruled) => {
  const id = pid(); let d = "";
  for (let i = 0; i < 11; i++) d += `M${x - 6} ${f1(y - size * .3 + i * size * .052)}h${size * s.length * .6 + 12}v${f1(.35 + i * .1)}h-${size * s.length * .6 + 12}Z`;
  const t = (dx, dy, c, w = 0) => `<text x="${f1(x + dx)}" y="${f1(y + dy)}" style="font-size:${size}px;fill:${c}${w ? `;stroke:${c};stroke-width:${w}px;stroke-linejoin:round` : ""}">${s}</text>`;
  return t(size * .042, size * .046, dark, 1.4) + t(0, 0, dark, 1.4) + t(0, 0, face) + `<clipPath id="${id}"><text x="${x}" y="${y}" style="font-size:${size}px">${s}</text></clipPath><g clip-path="url(#${id})">${P(ruled, d)}</g>`;
};
const say = (l, x, y, size, c, lh = 1.5) => l.map((s, i) => `<text class="ty" x="${x}" y="${f1(y + i * size * lh)}" style="font-size:${size}px;fill:${c}">${s}</text>`).join("");
// The name takes focus, never a Tab stop, when a passport stamp brings the page down to it.
const card = (cls, W, H, art, title, sub, mark, used) => `<div class="cv ${cls}" style="width:${W}px;height:${H}px"><svg class="cv-art" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${art}</svg><h4 class="rw-nm" tabindex="-1">${title}</h4><p class="cv-say">${sub}</p>${mark}${used}</div>`;
// a card's border is 2px and its HTML pieces are placed from inside it, so they step back to match the drawing
const put = (html, cls, x, y, w, h) => `<span class="cv-at ${cls}" style="left:${f1(x - 2)}px;top:${f1(y - 2)}px;${w ? `width:${f1(w)}px;` : ""}${h ? `height:${f1(h)}px` : ""}">${html}</span>`;
const V = { tk: "var(--c-tk)", st: "var(--c-st)", ti: "var(--c-ti)", ln: "var(--c-ln)", a: "var(--c-a)", dp: "var(--c-dp)", k: "var(--c-k)", hd: "var(--c-hd)", ct: "var(--c-ct)", tx: "var(--c-tx)" };
const tint = (html, [k, a]) => html.replace('style="', `style="--k:${k};--a:${a};`);
const box = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}Z`;
const line = (d, c, s, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${s}"${x}/>`;
const stampH = (w, p, q) => (w - 13.2) / p * q + 13.2;
const ty = (s, x, y, z, c, at = "") => `<text class="ty" x="${f1(x)}" y="${f1(y)}" style="font-size:${z}px;fill:${c};${at}">${s}</text>`;
const hw = (s, x, y, z, c, at = "") => `<text x="${f1(x)}" y="${f1(y)}" style="font-size:${z}px;fill:${c};${at}">${s}</text>`;
const words = (name, l1, l2, phone, x, y, sz) => head(name, x - sz * (name[0] === "T" ? .15 : .06), y, sz, V.hd, V.k, V.ct) + say(phone ? l2 : [l1], x, y + (/p/.test(name) ? (phone ? 25 : 30) : phone ? 20 : 24), phone ? 10.6 : 12.4, V.tx, 1.42);
function wrap(s, n) { const o = [""]; s.split(" ").forEach((w) => { const l = o.length - 1; if (o[l] && (o[l] + " " + w).length > n) o.push(w); else o[l] += (o[l] ? " " : "") + w; }); return o; }
// the way in: on a computer it fills the space under the name, on a phone it's the last thing on the card
const way = (door, x, y) => door ? put(door, "cv-door", x, y) : "";

const INK = {
  tape: { plain: ["#232747", "#4d7c66", ["#c9794e", "#e59f5e", "#edb94c", "#a3bd77", "#6f9a83", "#4c5a8e"]], dots: ["#16203f", "#2f5a9c", ["#d64a3e", "#e98a52", "#f1b945", "#8db4cc", "#5688bd", "#2f5a9c"]], gingham: ["#33180f", "#c23a35", ["#cf3f3a", "#e88b78", "#dba85a", "#b3c468", "#7fa656", "#3f7352"]], music: ["#2a1836", "#75457a", ["#f2c764", "#f0a35c", "#e07d5a", "#c65f63", "#93567c", "#5d4478"]] },
  paper: { plain: ["#12324a", "#2f6f86"], manila: ["#2b1526", "#a3486a"], parchment: ["#2f1c12", "#a0552f"], blush: ["#3b1230", "#9a3f6c"], slate: ["#141c3a", "#46659c"], sage: ["#12302c", "#2f7a70"] },
  finish: { gold: ["#2c1a10", "#b9483a"], ink: ["#191724", "#565872"], rose: ["#43142f", "#c24c6c"], sky: ["#133455", "#2f7da3"], meadow: ["#16321f", "#4b8246"], ivy: ["#2b1712", "#b4523a"], spring: ["#3d1f3a", "#c25c80"], summer: ["#123a4c", "#2a8294"], autumn: ["#40180f", "#c4582c"], winter: ["#15213f", "#4565a0"], random: ["#231337", "#7a4a9a"], "pride-rainbow": ["#3a2030", "#bf5a40"], "pride-trans": ["#1d3350", "#3f7f9c"], "pride-lesbian": ["#173b4c", "#b5552f"], "pride-gay-men": ["#1b3a55", "#2f8175"], "pride-bi": ["#4a2418", "#a8456a"], "pride-pan": ["#46173a", "#b8436f"], "pride-nonbinary": ["#26164a", "#7a52a0"], "pride-asexual": ["#111a3a", "#6b4a8c"] },
  brutal: { "ready-for-it": ["#1c1533", "#6d57ad"], "home-invasion": ["#0c1a33", "#2c62a3"], "thirty-one": ["#2b0f14", "#b13f2b"], "smallest-song": ["#0b2b33", "#1c7471"] },
  sticker: { hints: ["#1a2812", "#6d8c2c"] }, secret: { hints: ["#0f2932", "#a8731f"] },
};

const STOCK = { plain: ["Plain sheet", "#f5efe1", "#ddd3be"], manila: ["Manila pad", "#e8d9b8", "#cdbb93"], parchment: ["Aged parchment", "#f1e4c9", "#d8c59f"], blush: ["Blush leaf", "#f6e4e4", "#e0c4c5"], slate: ["Slate pad", "#dfe3e8", "#bcc5cf"], sage: ["Sage ledger", "#e2e8d8", "#c1cbb1"] };
// a snip of the real tape, print upright, its two cut ends pinked in even teeth
const snip = (worn, x, y, w, h, c) => { const z = h / 27, W = w / z, H = h / z, n = 7, p = []; for (let i = 0; i <= n * 2; i++) p.push(`${i % 2 ? 1.5 : 0}px ${f1(H * i / (n * 2))}px`); for (let i = n * 2; i >= 0; i--) p.push(`${f1(W - (i % 2 ? 1.5 : 0))}px ${f1(H * i / (n * 2))}px`); const st = Object.entries(tapeVars(worn === "plain" ? "" : worn)).filter(([, v]) => v != null).map(([k, v]) => `${k}:${v.replace(/"/g, "&quot;")}`).join(";");
  return put(`<i class="stp-tape cv-tp2" style="${st};--tape-color:${c};--tape-clip:polygon(${p.join(",")});zoom:${z.toFixed(4)};width:${f1(W)}px;height:${f1(H)}px!important;left:0;top:0"></i>`, "cv-strip2", x, y, w, h).replace('style="', `style="--cv-t:${c};`); };


/* ---------------- the nine pieces of post ---------------- */
function envelope({ phone, worn, hue, hues, mark, used, todo }) {
  const W = wide(phone), H = phone ? 300 : 264, b = 12, usedW = phone ? 112 : 119, ux = W - usedW - (phone ? 38 : 42), uy = phone ? 38 : 42, st = curve(phone ? [[-6, 188], [60, 206], [150, 215], [250, 211], [W + 6, 194]] : [[-6, 152], [90, 171], [210, 180], [330, 177], [440, 165], [W + 6, 144]], 2);
  // the sky is ruled and the cloud bank is bare paper, so the bracelet hangs against the quiet half
  const bank = phone ? [[10, 224, 34], [56, 216, 32], [104, 226, 30], [150, 218, 32], [198, 226, 30], [244, 216, 34], [292, 226, 30], [336, 216, 34]] : [[16, 188, 42], [72, 180, 36], [124, 190, 34], [178, 181, 41], [236, 192, 36], [292, 183, 41], [350, 192, 35], [404, 181, 42], [460, 190, 35], [512, 180, 44], [564, 188, 40]], yb = phone ? 224 : 188, tw = phone ? 142 : 282, th = phone ? 108 : 108;
  const inC = (x, y) => bank.reduce((m, [a, q, r]) => Math.max(m, r - Math.hypot(x - a, y - q)), y - yb), clear = (x, y) => ss(4, phone ? 90 : 170, Math.max(x - tw, (y - th) * 2.6));
  const { L, E } = keep(`envelope${phone}`, () => {
    let L = "", E = ""; for (let y = b + 3; y < yb; y += 3.7) L += cut(row(b, W - b, () => y, 2), (x) => inC(x, y) > 0 ? 0 : 3.7 * clear(x, y) * clamp(.2 + .2 * ss(-60, -4, inC(x, y)) + .08 * Math.sin(x * .014 + y * .06)), .2, .08);
    bank.forEach(([a, q, r], k) => { E += cut(arc(a, q, r, -PI, 0, r, 0, 60), (x, y, t) => bank.some(([c, d, e], z) => z !== k && Math.hypot(x - c, y - d) < e - .5) || y > yb ? 0 : 1.5 * Math.sin(PI * mix(.12, .96, t)), .2); for (let i = 1; i < 4; i++) { const q2 = r - i * 3.4; E += cut(arc(a, q, q2, -PI * .42 + i * .1, -.08, q2, 0, 40), (x, y, t) => bank.some(([c, d, e], z) => z > k && Math.hypot(x - c, y - d) < e) ? 0 : (1.6 - i * .3) * Math.sin(PI * mix(.05, .95, t)), .2); } });
    return { L, E };
  });
  // the border: slanted bars, ruled down their far side
  let A = "", B = "", R = ""; for (let i = 0, x = -H; x < W + 20; x += 25, i++) { const bar = (o, w) => `M${f1(x + o)} ${H}L${f1(x + o + H * .72)} 0h${w}L${f1(x + o + w)} ${H}Z`; i % 2 ? A += bar(0, 15) : B += bar(0, 15); for (let k = 0; k < 4; k++) R += bar(15 - 1.6 - k * 2.5, 1.5 - k * .32); }
  const ring = `M0 0H${W}V${b}H0ZM0 ${H - b}H${W}V${H}H0ZM0 ${b}H${b}V${H - b}H0ZM${W - b} ${b}H${W}V${H - b}H${W - b}Z`, inner = `M${b + .5} ${b + .5}H${W - b - .5}V${H - b - .5}H${b + .5}Z`;
  // the strand itself is the real one, bead for bead
  // the colors run in the order the albums came out, not scattered
  const cnt = phone ? 6 : 8, x0 = phone ? 38 : 46, x1 = phone ? W - 38 : ux - 36, r = phone ? 18 : 19.5, mixd = ["heart", "moon", "star", "snake", "mirrorball", "note", "coupe", "lightning"], tl = [4, -3, 2, -4, 3, -2, 4, -3], yAt = (x) => st.reduce((m, p) => Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)[1];
  let bd = ""; for (let i = 0; i < cnt; i++) { const x = mix(x0, x1, i / (cnt - 1)), y = yAt(x), id = worn === "random" ? mixd[i] : worn, hy = trinketHoleY(id) * r; bd += `<path d="M${f1(x)} ${f1(y)}V${f1(y + 27)}" stroke="#7a6743" stroke-width="2.6"/><path d="M${f1(x)} ${f1(y)}V${f1(y + 27)}" stroke="#c8b28c" stroke-width="1.5"/><g style="--bead:${hues[i]}">${hangTrinket(id, x, y + 24 - hy, r, tl[i]).svg}</g>` + beadPreviewSVG("gloss", hues[i], i).replace("<svg ", `<svg x="${f1(x - 16)}" y="${f1(y - 17)}" width="32" height="34" `); }
  const cp = "M" + st.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L"), shade = P("var(--cv-shade)", cut(st.map(([x, y]) => [x + 2, y + 5]), () => 2.4));
  const art = `<rect width="${W}" height="${H}" fill="var(--cv-sky)"/>` + clipTo(inner, P("var(--cv-cloud)", bank.map(([a, q, rr]) => circ(a, q, rr)).join("")) + P("var(--cv-cloud)", `M0 ${yb}H${W}V${H}H0Z`) + P("var(--cv-line)", L + E)) + clipTo(ring, `<rect width="${W}" height="${H}" fill="var(--stock)"/>` + P(hue, A) + P("#3f5d8a", B) + P("#2b2722", R, ' opacity=".36"')) + `<path d="${inner}" fill="none" stroke="var(--pen)" stroke-width="1.1"/>` +
    head("Trinkets", phone ? 31 : 38, phone ? 70 : 82, phone ? 40 : 54, "var(--cv-hd)", "var(--cv-ink)", "var(--cv-cut)") + say(phone ? ["On every bead of", "your bracelet"] : ["On every bead of your bracelet"], phone ? 34 : 44, phone ? 89 : 104, phone ? 10.6 : 12.4, "var(--pen)", 1.42) +
    clipTo(inner, shade + `<path d="${cp}" fill="none" stroke="#7a6743" stroke-width="3.2"/><path d="${cp}" fill="none" stroke="#c8b28c" stroke-width="1.9"/>${bd}`);
  const ms = phone ? (todo ? 58 : 68) : todo ? 76 : 92;
  return card("cv-tr", W, H, art, "Trinkets", "On every bead of your bracelet", put(mark, `ps-mark${todo ? " todo" : ""}`, ux - ms + (todo ? -10 : 12), phone ? 109 : uy + 2, ms, ms), put(used, "", ux, uy));
}

function postcard({ phone, button, mark, used, todo }) {
  const W = wide(phone), H = phone ? 300 : 264, m = phone ? 8 : 10, ink = "#11303a", teal = "#3f8a88", pale = "#fff6e2", red = "#d8605a", rule = "#b9d3da", usedW = phone ? 164 : 177, ux = W - usedW - (phone ? 38 : 42), uy = phone ? 38 : 42, pt = phone ? 141 : 121, px = phone ? 22 : 30, pr = W - px, win = `M${m} ${m}H${W - m}V${H - m}H${m}Z`; let D = "", R = "", Sh = "";
  // the desk is one dark, even ground, a little lighter at the far end, so the gold reads
  for (let y = m - 2; y < H; y += 3.7) D += cut(row(m - 2, W - m + 2, (x) => y + 1.9 * Math.sin(x * .011 + y * .035) + .9 * Math.sin(x * .03 + y * .2), 4), (x) => 3.7 * clamp(.66 + .14 * Math.sin(y * .37 + Math.sin(x * .009) * 2) + .4 * ss(phone ? 190 : 400, phone ? 90 : 250, x)), .2);
  for (let y = pt + 32; y < H; y += 22) R += `M${px} ${y}H${pr}v1.100H${px}Z`; const page = `M${px} ${pt}H${pr}V${H + 5}H${px}Z`; Sh = `M${pr} ${pt + 6}h5V${H}h-5Z`;
  const step = 15.5, end = ux - 6, k = Math.floor((pr - px - 20) / step), off = (pr - px - k * step) / 2; let holes = "", wire = "", wl = ""; for (let i = 0; i <= k; i++) { const x = px + off + i * step; if (x > end - 5 && x < ux + usedW + 4) continue; holes += circ(x, pt + 10, 3.4, 3); const loop = curve([[x - 1.5, pt + 10], [x - 5, pt + 1], [x - 3, pt - 9], [x + 2, pt - 10], [x + 3.500, pt - 2], [x + 1, pt + 9]], 1); wire += cut(loop, () => 3.6); wl += cut(loop.slice(3, -2), (x, y, t) => 1.5 * Math.sin(PI * t) + .3); }
  const bw = phone ? 250 : 272, bx = phone ? (W - bw) / 2 : 58, by = phone ? 220 : 177, gold = "#ffe2a0", gcut = "#c4883a";
  const art = `<rect width="${W}" height="${H}" fill="var(--stock)"/>` + clipTo(win, `<rect width="${W}" height="${H}" fill="${teal}"/>` + P(ink, D + Sh) + P(pale, page) + P(rule, R) + P(red, `M${px + 13} ${pt}h1.300V${H}h-1.300Z`) + P(ink, holes + wire) + P("#e9dcbc", wl) + (phone ? head("Button", 31, 65, 36, gold, ink, gcut) + head("words", 31, 96, 36, gold, ink, gcut) + say(["What your start", "button says"], 33, 110, 9.6, pale, 1.32) : head("Button words", 38, 79, 52, gold, ink, gcut) + say(["What your start button says"], 42, 99, 12.4, pale))) + `<path d="${win}" fill="none" stroke="${ink}" stroke-width="1.2"/><path class="cv-pic" d="${win}"/>`;
  const ms = phone ? (todo ? 62 : 72) : todo ? 80 : 94, sh = (usedW - 13.2) / 322 * 212 + 13.2;
  return card("cv-wd", W, H, art, "Button words", "What your start button says", put(mark, `ps-mark${todo ? " todo" : ""}`, ux + usedW - ms + 2, uy + sh - (todo ? -2 : phone ? 13 : 16), ms, ms), put(used, "", ux, uy) + put(button, "cv-btn cta-try", bx, by, bw));
}

function letter({ phone, title, name, sign, mark, used, todo, last }) {
  const W = wide(phone), H = phone ? 324 : 264, g = phone ? 17 : 20, grn = "var(--cv-hd)", ink = "var(--cv-ink)";
  // lathe work round the edge, turned corner pieces, and a rosette under the name: how an engraver says "this is real"
  const e = g / 2 + 4, cx = phone ? W / 2 : 210, cy = phone ? 224 : 157;
  const { G, O, K, ros } = keep(`letter${phone}`, () => {
    const weave = (x0, y0, x1, y1, N, amp) => { let d = ""; const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len; for (let k = 0; k < 4; k++) { const p = []; for (let i = 0; i <= N * 10; i++) { const u = i / (N * 10), s = amp * Math.sin(u * N * 2 * PI + k * PI / 2); p.push([mix(x0, x1, u) + nx * s, mix(y0, y1, u) + ny * s]); } d += cut(p, () => .95, .1, .05); } return d; };
    const a = g / 2 - 2.6, nx = Math.round((W - 2 * e) / 15), ny = Math.round((H - 2 * e) / 15); const G = weave(e, e, W - e, e, nx, a) + weave(e, H - e, W - e, H - e, nx, a) + weave(e, e, e, H - e, ny, a) + weave(W - e, e, W - e, H - e, ny, a);
    const rs = (cx, cy, r0, r1, lobes, turns, kx = 1, wd = .8, steps = 220) => { let d = ""; for (let k = 0; k < turns; k++) { const p = []; for (let i = 0; i <= steps; i++) { const t = i / steps * 2 * PI, q = r0 + r1 * Math.cos(lobes * t + k * 2 * PI / turns); p.push([cx + Math.cos(t) * q * kx, cy + Math.sin(t) * q]); } d += cut(p, () => wd, .1, .05); } return d; };
    const cr = phone ? 13 : 15; let O = "", K = ""; [[e, e], [W - e, e], [e, H - e], [W - e, H - e]].forEach(([x, y]) => { K += circ(x, y, cr + 1.5); O += rs(x, y, cr * .55, cr * .38, 6, 6, 1, .85, 90) + cut(arc(x, y, cr + .6, 0, 2 * PI), () => 1.4) + circ(x, y, 1.8); });
    const ros = rs(cx, cy, phone ? 32 : 32, 12, 12, 12, phone ? 2.7 : 3.1, .75, 420) + rs(cx, cy, 15, 7, 9, 9, phone ? 3 : 3.5, .7, 300);
    return { G, O, K, ros };
  });
  // the title, on a ribbon
  const bw = phone ? 226 : 288, bh = phone ? 25 : 28, by = cy + 29, x0 = cx - bw / 2, x1 = cx + bw / 2, arch = (x) => -5 * bump(x, cx, bw * .36), top = row(x0, x1, (x) => by + arch(x), 4), bot = top.map(([x, y]) => [x, y + bh]), band = poly(top.concat(bot.slice().reverse()), .03);
  const tail = (s) => { const x = s < 0 ? x0 : x1, q = [[x - s * 20, by + 8], [x + s * 20, by + 9], [x + s * 11, by + 9 + bh / 2], [x + s * 21, by + 9 + bh], [x - s * 20, by + 8 + bh]], f = [[x, by + bh], [x - s * 20, by + bh], [x - s * 20, by + 8 + bh]]; let l = ""; for (let i = 0; i < 6; i++) l += cut([[x - s * 2, by + 12 + i * 4.6], [x + s * (i > 1 && i < 4 ? 12 : 17), by + 12.5 + i * 4.6]], (u, v, t) => 2.6 * (1 - t) + .5); return P("var(--cv-rb)", poly(q, 0)) + P(ink, l + cut(q.concat([q[0]]), () => 1.3) + poly(f, 0)); };
  let bl = ""; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const X = s < 0 ? x0 : x1, yy = (x) => by + arch(x) + 4 + i * (bh - 8) / 4; bl += cut(row(0, 26 - Math.abs(i - 2) * 3, (u) => yy(X - s * u), 2).map(([u, v]) => [X - s * u, v]), (x, y, t) => 2.3 * (1 - t) + .1); }
  const none = !title, signed = name || (sign ? "Sign your name" : "Your name"), rb = none ? `<g fill="none" stroke="var(--soft)" stroke-width="1.3" stroke-dasharray="5 4"><path d="${band}" fill="var(--stock)"/></g>` : tail(-1) + tail(1) + P("var(--cv-rb)", band) + P(ink, bl + cut(top, () => 1.4) + cut(bot, () => 1.9) + cut([top[0], bot[0]], () => 1.4) + cut([top.at(-1), bot.at(-1)], () => 1.6)), tid = `${pid()}t`, ts = phone ? (title?.length > 20 ? 11.4 : 13.4) : 14.6;
  const words = `<path id="${tid}" d="M${row(x0, x1, (x) => by + arch(x) + bh / 2 + ts * .3, 6).map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")}" fill="none"/><text class="ty${none ? " lt" : ""}" style="font-size:${none ? 11.5 : ts}px;fill:${none ? "var(--soft)" : "#fdf6e3"};letter-spacing:${none ? 0 : ".04em"}"><textPath href="#${tid}" startOffset="50%" text-anchor="middle">${title ? esc(title) : `first title at Mastery ${TITLE_LEVELS[0]}`}</textPath></text>`;
  const art = `<rect width="${W}" height="${H}" fill="var(--stock)"/>` + P("var(--cv-sky)", `M0 0H${W}V${2 * e}H0ZM0 ${H - 2 * e}H${W}V${H}H0ZM0 ${2 * e}H${2 * e}V${H - 2 * e}H0ZM${W - 2 * e} ${2 * e}H${W}V${H - 2 * e}H${W - 2 * e}Z`) + P(grn, G) + `<path d="M${2 * e} ${2 * e}H${W - 2 * e}V${H - 2 * e}H${2 * e}Z" fill="none" stroke="${grn}" stroke-width="1.4"/><path d="M${2 * e + 3.5} ${2 * e + 3.5}H${W - 2 * e - 3.5}V${H - 2 * e - 3.5}H${2 * e + 3.5}Z" fill="none" stroke="${grn}" stroke-width=".7"/>` + P("var(--stock)", K) + P(grn, O) + P("var(--cv-line)", ros) +
    head("Titles", phone ? 34 : 40, phone ? 70 : 82, phone ? 40 : 54, "var(--cv-hd)", ink, "var(--cv-cut)") + say(phone ? ["Under your name", "on Records"] : ["Under your name on Records"], phone ? 38 : 46, phone ? 89 : 104, phone ? 10.6 : 12.4, "var(--pen)", 1.42) +
    `<text x="${cx}" y="${cy + 13}" style="font-size:${f1(Math.min(phone ? 40 : 45, (phone ? 252 : 300) / Math.max(1, signed.length * .44)))}px;fill:var(${name ? "--pen" : "--soft"});text-anchor:middle;stroke:var(--stock);stroke-width:5px;paint-order:stroke;stroke-linejoin:round">${esc(signed)}</text>` + rb + words;
  // with no name signed there is nobody to give the title to, so the name's place is the way to sign
  const place = sign ? put(`<button type="button" class="cv-sign" data-title-sign aria-label="Sign your records"></button>`, "", cx - 110, cy - 26, 220, 50) : "";
  const usedW = phone ? 112 : 120, ux = W - usedW - (phone ? 38 : 42), uy = phone ? 38 : 42, mw = last ? (phone ? 108 : 146) : phone ? (todo ? 58 : 68) : todo ? 76 : 92, mh = last ? mw / 2 : mw;
  return card("cv-ti", W, H, art, "Titles", "Under your name on Records", put(mark, `ps-mark${todo ? " todo" : ""}${last ? " wide" : ""}`, ux - mw + (todo ? -10 : last ? (phone ? 7 : 14) : 12), phone ? (last ? 112 : 109) : uy + (last ? -4 : 2), mw, mh), place + put(used, "", ux, uy));
}

function swatches({ phone, worn, mark, used, todo }) {
  const W = wide(phone), b = phone ? 17 : 20, g = phone ? 16 : 22, x0 = b + g, x1 = W - b - g, uw = phone ? 112 : 120, uy = b + g - (phone ? 2 : 4), uh = stampH(uw, 250, 300), ry = uy + uh + (phone ? 25 : 20), n = 6, gap = phone ? 7 : 12, sw = (x1 - x0 - gap * (n - 1)) / n, sh = phone ? 54 : 58, H = Math.round(ry + sh + g + b), pal = INK.tape[worn];
  // the measure: four lengths, each cut to a whole number of marks, meeting at a riveted plate
  let T = "", N = ""; const side = (L, at, num) => { const c = Math.round(L / (phone ? 3.9 : 4.05) / 10) * 10, u = L / c; for (let i = 1; i < c; i++) T += at(i * u, i % 10 ? (i % 5 ? 3 : 4.6) : 6.4, i % 10 ? .8 : 1.2); if (num) for (let i = 10; i < c; i += 10) N += num(i * u, i / 10); };
  const nt = (x, y, s) => `<text class="ty" x="${f1(x)}" y="${f1(y)}" style="font-size:${phone ? 7.4 : 8.6}px;fill:${V.tk};text-anchor:middle">${s}</text>`;
  side(W - 2 * b, (t, L, w) => box(b + t - w / 2, b - 1.6 - L, w, L), (t, s) => nt(b + t, phone ? 7.4 : 8.8, s)); side(W - 2 * b, (t, L, w) => box(b + t - w / 2, H - b + 1.6, w, L), (t, s) => nt(b + t, H - (phone ? 2.6 : 3.4), s));
  side(H - 2 * b, (t, L, w) => box(b - 1.6 - L, b + t - w / 2, L, w)); side(H - 2 * b, (t, L, w) => box(W - b + 1.6, b + t - w / 2, L, w));
  let C = "", D = ""; for (const [x, y] of [[0, 0], [W - b, 0], [0, H - b], [W - b, H - b]]) { C += box(x, y, b, b); D += circ(x + b / 2 + (x ? -.6 : .6), y + b / 2 + (y ? -.6 : .6), b * .22); }
  const art = `<rect width="${W}" height="${H}" fill="${V.st}"/>` + P(V.a, `M0 0H${W}V${b}H0ZM0 ${H - b}H${W}V${H}H0ZM0 ${b}H${b}V${H - b}H0ZM${W - b} ${b}H${W}V${H - b}H${W - b}Z`) + P(V.tk, T) + N + P(V.k, C) + P(V.tk, D) + line(box(b, b, W - 2 * b, H - 2 * b), V.k, 1.5) + line(box(b + 4, b + 4, W - 2 * b - 8, H - 2 * b - 8), V.a, .8) + words("Tape", "On every strip of tape", ["On every strip", "of tape"], phone, x0, uy + (phone ? 33 : 43), phone ? 40 : 54);
  const ms = phone ? (todo ? 58 : 66) : todo ? 76 : 92, ux = x1 - uw;
  return tint(card("cv-n cv-sw", W, H, art, "Tape", "On every strip of tape", Array.from({ length: n }, (_, i) => snip(worn, x0 + i * (sw + gap), ry, sw, sh, pal[2][i])).join("") + put(mark, `ps-mark${todo ? " todo" : ""}`, ux - ms + (todo ? -10 : 12), uy + (phone ? 70 : 2), ms, ms), put(used, "", ux, uy)), pal);
}

function lined({ phone, worn, mark, used, todo }) {
  const W = wide(phone), m = phone ? 18 : 30, pt = phone ? 16 : 22, uw = phone ? 158 : 177, uh = stampH(uw, 322, 212), px1 = W - m, ux = px1 - uw - (phone ? 14 : 20), uy = pt + (phone ? 16 : 20), [nm, pap, rule] = STOCK[worn], pal = INK.paper[worn], mr = m + (phone ? 13 : 20), x0 = mr + (phone ? 9 : 13), e = phone ? 224 : 196, dip = phone ? 270 : 252, H = phone ? 318 : 300, cx = W / 2; let F = "", R = "", S = "";
  // the lining: rows of fans, each laid over the one behind
  const r = phone ? 13 : 15, seen = (x, y) => (x < m + r || x > px1 - r || y < pt + r) && y < e + 40; let fans = ""; for (let j = 0, y = -r * .2; y < e + 40; y += r * .62, j++) for (let x = j % 2 ? r : 0; x < W + r; x += 2 * r) if (seen(x, y)) { const d = [[1, V.a], [.88, V.ti], [.66, V.a], [.54, V.ti], [.32, V.a]]; fans += d.map(([k, c]) => P(c, circ(x, y + r, r * k))).join(""); }
  const y1 = uy + (phone ? 33 : 42), base = phone ? 200 : 178, gap = phone ? 24 : 23; for (let y = base + 8; y > y1 + (phone ? 40 : 34); y -= gap) R += box(m, y, px1 - m, 1); for (let y = base + 8 + gap; y < H; y += gap) R += box(m, y, px1 - m, 1);
  // the pocket: two sides folded in, and the bottom folded up over them to a rounded point
  const lip = (x) => { const t = Math.abs(x - cx) / cx; return mix(dip, e, t ** 1.18); }, tip = dip - (phone ? 9 : 10), flap = (x) => { const t = Math.abs(x - cx) / cx; return tip + (H + 6 - tip) * (Math.sqrt(t * t + .006) - .0775) * 1.02; };
  const L = row(0, W, lip, 2), B = row(0, W, flap, 2), pocket = poly(L.concat([[W, H + 4], [0, H + 4]]), .03), fl = poly(B.concat([[W, H + 8], [0, H + 8]]), .03); let bs = ""; for (let i = 0; i < 7; i++) { bs += cut(B.map(([x, y]) => [x, y - 2.4 - i * 2.7]), () => 1.9 * (1 - i / 7.6), .1, .05); }
  for (let i = 0; i < 4; i++) S += cut(L.map(([x, y]) => [x, y - 1.6 - i * 2.4]), () => 1.8 * (1 - i / 4.6), .1, .05); 
  const art = `<rect width="${W}" height="${H}" fill="${V.ti}"/>` + fans + P(V.k, box(m + 4, pt + 4, px1 - m, H), ' opacity=".5"') + P(V.k, box(m - 1.3, pt - 1.3, px1 - m + 2.6, H)) + P(pap, box(m, pt, px1 - m, H)) + P(rule, R) + P("#c0564e", box(mr, pt, 1.2, H), ' opacity=".6"') + clipTo(box(m, pt, px1 - m, H), P(V.k, S, ' opacity=".42"')) + `<path class="cv-lamp" d="${box(m, pt, px1 - m, H)}"/>` +
    P(V.ti, pocket) + clipTo(pocket, line("M" + L.map(([x, y]) => `${f1(x)} ${f1(y + 6)}`).join("L"), V.a, 1.2) + P(V.ti, poly(B.map(([x, y]) => [x, y - 18.5]).concat([[W, H + 8], [0, H + 8]]), .03)) + P(V.dp, bs)) + P(V.k, cut(L, () => 1.7)) + P(V.st, fl) + clipTo(fl, line("M" + B.map(([x, y]) => `${f1(x)} ${f1(y + 6)}`).join("L"), V.a, 1.5) + line("M" + B.map(([x, y]) => `${f1(x)} ${f1(y + 9.6)}`).join("L"), V.a, .7)) + P(V.k, cut(B, () => 1.7)) +
    words("Paper", "Every page you write on", ["Every page", "you write on"], phone, x0, y1, phone ? 36 : 54) + `<text x="${x0}" y="${base}" style="font-size:${phone ? (nm.length > 12 ? 34 : 38) : 44}px;fill:var(--cv-pen)">${nm}</text>`;
  const ms = phone ? (todo ? 56 : 66) : todo ? 74 : 90;
  return tint(card("cv-n cv-li", W, H, art, "Paper", "Every page you write on", put(mark, `ps-mark${todo ? " todo" : ""}`, ux - ms + (todo ? -8 : 12), uy + (phone ? 77 : 14), ms, ms), put(used, "", ux, uy)), pal);
}

function ticket({ phone, worn, button, mark, used, usedW: uw, todo }) {
  const W = wide(phone), q = phone ? 8 : 10, o = phone ? 6 : 8, t = phone ? 7 : 8, pad = phone ? 10 : 13, a = q + o, uh = uw > 150 ? stampH(uw, 322, 212) : stampH(uw, 250, 220), uy = a + t + pad, ux = W - uy - uw, H = phone ? 304 : 276, pal = INK.finish[worn], nr = phone ? 9 : 10, tear = phone ? Math.round(H * .655) : ux - pad - t - o; let G = "", D = "", M = "";
  for (let y = 1; y < H; y += 3.2) G += box(0, y, W, 1.3);
  const c = phone ? 7 : 8, Y = H - q, X = W - q, shape = phone ? `M${q + c} ${q}H${X - c}A${c} ${c} 0 0 1 ${X} ${q + c}V${tear - nr}A${nr} ${nr} 0 0 0 ${X} ${tear + nr}V${Y - c}A${c} ${c} 0 0 1 ${X - c} ${Y}H${q + c}A${c} ${c} 0 0 1 ${q} ${Y - c}V${tear + nr}A${nr} ${nr} 0 0 0 ${q} ${tear - nr}V${q + c}A${c} ${c} 0 0 1 ${q + c} ${q}Z`
    : `M${q + c} ${q}H${tear - nr}A${nr} ${nr} 0 0 0 ${tear + nr} ${q}H${X - c}A${c} ${c} 0 0 1 ${X} ${q + c}V${Y - c}A${c} ${c} 0 0 1 ${X - c} ${Y}H${tear + nr}A${nr} ${nr} 0 0 0 ${tear - nr} ${Y}H${q + c}A${c} ${c} 0 0 1 ${q} ${Y - c}V${q + c}A${c} ${c} 0 0 1 ${q + c} ${q}Z`;
  // each half has its own milled frame, with a turned rosette let into every corner
  const panel = ([x, y, w, h]) => { let l = "", s = "", ro = "", rb = ""; const run = (L, at) => { const n = Math.round(L / 2.9), u = L / n; for (let i = 0; i < n; i++) l += at((i + .5) * u); }; run(w - 2 * t, (v) => box(x + t + v - .65, y, 1.3, t) + box(x + t + v - .65, y + h - t, 1.3, t)); run(h - 2 * t, (v) => box(x, y + t + v - .65, t, 1.3) + box(x + w - t, y + t + v - .65, t, 1.3));
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = i ? x + w - t : x, Z = j ? y + h - t : y; s += box(X - 1, Z - 1, t + 2, t + 2); rb += circ(X + t / 2, Z + t / 2, t * .34); ro += circ(X + t / 2, Z + t / 2, t * .14); }
    return P(V.ti, `M${x} ${y}h${w}v${h}h${-w}ZM${x + t} ${y + t}v${h - 2 * t}h${w - 2 * t}v${-(h - 2 * t)}Z`) + P(V.a, l) + line(box(x, y, w, h), V.a, 1.3) + line(box(x + t, y + t, w - 2 * t, h - 2 * t), V.a, 1.3) + P(V.a, s) + P(V.st, rb) + P(V.a, ro); };
  const A = phone ? [a, a, W - 2 * a, tear - o - a] : [a, a, tear - o - a, H - 2 * a], B = phone ? [a, tear + o, W - 2 * a, H - a - tear - o] : [tear + o, a, W - a - tear - o, H - 2 * a];
  // the band the button sits on: one woven repeat, mirrored about its middle and stopped by a rule
  const bd = phone ? [B[0] + t, B[1] + t, B[2] - 2 * t, B[3] - 2 * t] : [A[0] + t, phone ? 0 : 128, A[2] - 2 * t, H - a - t - 128], mx = bd[0] + bd[2] / 2, my = bd[1] + bd[3] / 2, rows = Math.round(bd[3] / 11), rp = bd[3] / rows, per = bd[2] / Math.round(bd[2] / 44); for (let i = -1; i <= rows; i++) for (const s of [1, -1]) M += cut(row(bd[0], bd[0] + bd[2], (x) => bd[1] + (i + .5) * rp + s * rp * .98 * Math.cos((x - mx) / per * PI * 2 / 2), 2), () => .9, .1, .06);
  const n = Math.round(((phone ? W : H) - 2 * q - 2 * nr - 6) / 7), L0 = q + nr + 3, L1 = (phone ? W : H) - q - nr - 3; for (let i = 0; i <= n; i++) { const v = mix(L0, L1, i / n); D += phone ? circ(v, tear, 1.5) : circ(tear, v, 1.5); }
  const bw = Math.min(phone ? 250 : 288, bd[2] - (phone ? 30 : 34)), bh = phone ? 46 : 55, hx = a + t + (phone ? 11 : 17);
  const art = `<rect width="${W}" height="${H}" fill="${V.a}"/>` + P(V.dp, G) + `<g transform="translate(1.6 2.2)">${P(V.k, shape, ' opacity=".75"')}</g>` + P(V.st, shape) + line(shape, V.k, 1.3) + P(V.ti, box(...bd), ' opacity=".62"') + clipTo(box(...bd), P(V.ln, M)) + (phone ? "" : P(V.a, box(bd[0], bd[1], bd[2], 1.3) + box(bd[0], bd[1] + 3, bd[2], .7))) + panel(A) + panel(B) + P(V.k, D) + words("Finishes", "What your start button wears", ["What your start", "button wears"], phone, hx, uy + (phone ? 31 : 42), phone ? 35 : 52);
  const ms = phone ? (todo ? 56 : 64) : todo ? 74 : 84;
  return tint(card("cv-n cv-tk", W, H, art, "Finishes", "What your start button wears", put(button, "cv-btn cta-try", mx - bw / 2, my - bh / 2, bw) + (phone ? put(mark, `ps-mark${todo ? " todo" : ""}`, ux - ms + (todo ? -8 : 12), uy + 74, ms, ms) : put(mark, `ps-mark${todo ? " todo" : ""}`, ux + uw / 2 - ms / 2, uy + uh + (todo ? 5 : -3), ms, ms)), put(used, "", ux, uy)), pal);
}

function insert({ phone, tracks, on, mark, used, todo, door, level }) {
  const W = wide(phone), m = phone ? 18 : 26, uw = phone ? 112 : 120, uh = stampH(uw, 250, 300), uy = phone ? 18 : 22, F = Math.round(uy + uh + uy) + (phone ? 0 : 5), sp = phone ? 27 : 30, rh = phone ? 31 : 38, n = tracks.length, beaten = tracks.filter((c) => c.beaten).length, rows = phone ? n : Math.ceil(n / 2), H = F + sp + rows * rh + (phone ? (door ? 78 : 21) : 28), x0 = m, x1 = W - m, ux = x1 - uw, gut = 28, cw = phone ? x1 - x0 : (x1 - x0 - gut) / 2; let T = "", G = "", K = "";
  tracks.forEach((c, i) => { const cx = phone ? x0 : x0 + Math.floor(i / rows) * (cw + gut), y = F + sp + (phone ? 9 : 12) + (i % rows) * rh, b = y + rh - (phone ? 9 : 11), won = c.beaten;
    // each track is a button: press it and its stamp goes on the insert, which takes the stamp's color
    if (!todo) K += put(`<button type="button" class="cv-trk" data-brutal-view="${c.id}" aria-pressed="${c.id === on}" aria-label="${esc(c.name)}${won ? ", beaten" : ""}"></button>`, "", cx, y + 1, cw, rh - 2);
    if (c.id === on && !todo) T += P(V.ti, box(cx, y + 2, cw, rh - 3));
    T += P(V.ln, box(cx, y + rh - 1.2, cw, 1.2)) + ty(`A${i + 1}`, cx + 6, b, phone ? 11 : 12.4, "var(--c-no)") + hw(esc(c.name), cx + (phone ? 34 : 38), b + 1, phone ? 20 : 23, V.tx) + (won ? P(V.hd, stroke([[cx + cw - 24, b - 7], [cx + cw - 18, b - .5], [cx + cw - 5, b - 15]], 4.4, 1.4, .36)) : ""); });
  // four little tapes, which is how the game rates them
  const g = phone ? 1.12 : door ? 1.2 : 1.5, tape = (x, y) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${g})">${P(V.a, "M2.200 0h19.600a2.200 2.200 0 0 1 2.200 2.200v11.600a2.200 2.200 0 0 1-2.200 2.200h-19.600a2.200 2.200 0 0 1-2.200-2.200v-11.600a2.200 2.200 0 0 1 2.200-2.200Z")}${P(V.tk, "M3 2.400h18v7.400h-18Z")}${P(V.k, "M6.200 4h11.600a2.300 2.300 0 0 1 0 4.600h-11.600a2.300 2.300 0 0 1 0-4.600Z")}${P(V.tk, circ(7.2, 6.3, 1.25) + circ(16.8, 6.3, 1.25) + "M6.400 16l1.200-3.600h8.800l1.200 3.600Z")}</g>`;
  for (let i = 0; i < 4; i++) G += tape(x0 + i * (phone ? 31 : door ? 34 : 43), phone ? 122 : door ? 107 : 128);
  const spine = box(0, F, W, sp); let L = ""; for (let i = 0; i < 4; i++) L += box(0, F + 3.4 + i * 2.6, W, 1.3) + box(0, F + sp - 4.7 - i * 2.6, W, 1.3);
  const lab = [todo ? "sealed" : "side A", todo ? `opens at Mastery ${level}` : beaten ? `${beaten} of ${n} beaten` : `${n} tracks`], z = phone ? 10.6 : 12, tw = (s) => s.length * z * .6;
  const art = `<rect width="${W}" height="${H}" fill="${V.st}"/>` + P(V.a, spine) + P(V.k, box(0, F - .9, W, 1.8) + box(0, F + sp - .9, W, 1.8)) + P(V.tk, L, ' opacity=".5"') + P(V.a, box(x0 - 8, F + 1.4, tw(lab[0]) + 16, sp - 2.8) + box(x1 - tw(lab[1]) - 8, F + 1.4, tw(lab[1]) + 16, sp - 2.8)) + ty(lab[0], x0, F + sp / 2 + z * .33, z, V.tk) + ty(lab[1], x1, F + sp / 2 + z * .33, z, V.tk, "text-anchor:end") +
    head("Brutal", x0 - 2, uy + (phone ? 34 : 44), phone ? 42 : 56, V.hd, V.k, V.ct) + say(phone ? ["The four hardest", "challenges"] : ["The four hardest challenges"], x0, uy + (phone ? 55 : 70), phone ? 10.6 : 12.4, V.tx, 1.42) + G + T;
  const ms = phone ? (todo ? 52 : 60) : todo ? 76 : 92;
  return tint(card("cv-n cv-jc", W, H, art, "Brutal", "The four hardest challenges", put(mark, `ps-mark${todo ? " todo" : ""}`, ux - ms + (todo ? -8 : 11), uy + (phone ? 52 : 4), ms, ms) + way(door, x0, phone ? H - 57 : 139) + K, put(used, "", ux, uy)), INK.brutal[on] || INK.brutal["ready-for-it"]);
}

function album({ phone, mark, used, todo, slots, door }) {
  const W = wide(phone), bind = phone ? 26 : 36, e = phone ? 9 : 11, fx = bind, fy = e, fw = W - bind - e, uw = phone ? 142 : 172, uh = stampH(uw, 322, 212), pad = phone ? 13 : 22, x0 = fx + pad, x1 = fx + fw - pad, ux = x1 - uw, uy = fy + pad + (phone ? 9 : 2), its = slots, g = phone ? 12 : 18, cw = (x1 - x0 - g * (its.length - 1)) / its.length, ms = phone ? 84 : 78, hz = phone ? 15.6 : 15.4, says = its.map(({ s, got }) => wrap(got ? s.name : s.hint || "No clue for this one.", Math.floor(cw / (hz * .4)))), all = its.every((o) => o.got), tall = Math.max(...says.map((l) => l.length)) - (phone ? 3 : 4), extra = all ? tall * 15 + (phone ? -14 : 17) : Math.max(0, tall) * 15, my = uy + uh + (phone ? 28 : 20), H = Math.round(my + ms + (phone ? 70 : 76) + extra + e + (phone ? (todo ? 38 : 64) : 8)), fh = H - 2 * e; let A = "", D = "", M = "";
  // binder holes, two ruled frames (with every sticker found there are names here and no clues, so the page is cut shorter), and a sprig in each corner
  const holes = [.2, .5, .8].map((k) => [bind / 2 - 1, H * k]), hr = phone ? 5.4 : 7;
  holes.forEach(([x, y]) => { A += P("var(--cv-desk)", circ(x, y, hr)) + clipTo(circ(x, y, hr), P(V.k, `${circ(x, y, hr + 1)}`, ' opacity=".32"') + P("var(--cv-desk)", circ(x + 1.2, y + 1.8, hr))) + line(circ(x, y, hr), V.k, 1.2); });
  const q = phone ? 13 : 17, inn = [fx + 4.5, fy + 4.5, fw - 9, fh - 9], notch = `M${inn[0] + q} ${inn[1]}h${inn[2] - 2 * q}v${q}h${q}v${inn[3] - 2 * q}h${-q}v${q}h${-(inn[2] - 2 * q)}v${-q}h${-q}v${-(inn[3] - 2 * q)}h${q}Z`;
  const leaf = (x, y, r, l) => { const c = Math.cos(r), s = Math.sin(r), p = (u, v) => [x + u * c - v * s, y + u * s + v * c], d = [[0, 0], [l * .35, -l * .26], [l * .72, -l * .2], [l, 0], [l * .72, l * .2], [l * .35, l * .26], [0, 0]].map(([u, v]) => p(u, v)); return P(V.a, "M" + curve(d, 1).map((o) => f1(o[0]) + " " + f1(o[1])).join("L") + "Z") + P(V.st, stroke([p(l * .16, 0), p(l * .5, .1), p(l * .84, 0)], 1.1, 1)); };
  const zc = q * .86; for (const [cx, cy, r] of [[fx, fy, 0], [fx + fw, fy, PI / 2], [fx + fw, fy + fh, PI], [fx, fy + fh, PI * 1.5]]) { const c = Math.cos(r), s = Math.sin(r), o = 5.4, X = cx + o * c - o * s, Y = cy + o * s + o * c; for (const a of [.12, PI / 4, PI / 2 - .12]) D += leaf(X, Y, r + a, a === PI / 4 ? zc * 1.12 : zc); }
  // a gap for each: a shaded picture of what goes there, and what the catalogue says about it
  const hl = phone ? 15 : 14.6; its.forEach(({ s, got }, i) => { const cx = x0 + i * (cw + g), bx = cx, by = my; A += P(V.ti, box(bx, by, cw, ms)) + line(box(bx, by, cw, ms), V.a, 1.3) + line(box(bx + 3.4, by + 3.4, cw - 6.8, ms - 6.8), V.a, .7);
    if (todo && !got) for (let k = 0; k < 2; k++) A += P(V.ln, box(cx, by + ms + 19 + k * 16, k ? cw * .6 : cw, 1.2)); else says[i].forEach((t, k) => { A += hw(esc(t), cx, by + ms + 17 + k * hl, hz, V.tx); });
    const z = ms - (phone ? 20 : 18); M += put(stickerArt(s), got ? "cv-got" : "cv-sil", cx + cw / 2 - z / 2, by + (ms - z) / 2, z, z); });
  const art = `<rect width="${W}" height="${H}" fill="${V.st}"/>` + line(box(fx, fy, fw, fh), V.a, 1.5) + line(notch, V.a, .9) + D + A + head("Sticker hints", x0 - 2, uy + (phone ? 28 : 38), phone ? 26 : 43, V.hd, V.k, V.ct) + say(phone ? ["A nudge toward", "what's missing"] : ["A nudge toward what's missing"], x0, uy + (phone ? 47 : 64), phone ? 10.6 : 12.4, V.tx, 1.42);
  const mk = phone ? (todo ? 48 : 54) : todo ? 66 : 78, mh = mk;
  return tint(card("cv-n cv-al", W, H, art, "Sticker hints", "A nudge toward what's missing", M + put(mark, `ps-mark${todo ? " todo" : ""}`, ux - mk + (todo ? -6 : 10), uy + uh - mh + (phone ? 19 : 8), mk, mh) + way(door, x0, phone ? my + ms + extra + (todo ? 50 : all ? 78 : 66) : uy + 82), put(used, "", ux, uy)), INK.sticker.hints);
}

// The letter is written out in full, and the only words gone are the secrets' names. A name's bar can be any
// length, so the bars take up each line's slack and the writing keeps a straight right edge.
let pen; const span = (t, z) => { if (typeof document === "undefined") return t.length * z * .42; pen ||= document.createElement("canvas").getContext("2d"); pen.font = `700 ${z}px ${getComputedStyle(document.documentElement).getPropertyValue("--hand")}`; return pen.measureText(t).width; };
const OPEN = ["For", "To earn", "For", "And for"];
function write(lines, todo, z, w, said) {
  const sp = span("a a", z) - span("aa", z), out = [[]]; let x = 0;
  const add = (o) => { if (x && x + sp + o.w > w) { out.push([]); x = 0; } o.x = x ? x + sp : 0; x = o.x + o.w; out[out.length - 1].push(o); };
  if (said) said.split(" ").forEach((t) => add({ t, w: span(t, z) }));
  lines.forEach(([name, how], i) => { OPEN[i % 4].split(" ").forEach((t) => add({ t, w: span(t, z) })); const nw = span(name, z) * 1.06, end = todo ? "" : ","; let bw = nw + (end ? span(end, z) + 1 : 0); const room = w - x - sp;
    // a name too long for what's left of the line runs on to the next one, as it would have when it was written
    if (x && bw > room && room > 44 && bw - room > 34) { add({ bar: 1, end: "", w: room - .01 }); bw -= room; } add({ bar: 1, end, w: bw });
    const s = how[0].toLowerCase() + how.slice(1) + "."; s.split(" ").forEach((t) => add(todo ? { bar: 1, end: "", run: 1, w: span(t, z) } : { t, w: span(t, z) })); });
  // slack goes into the bars, or between the words where a line has no bar and is nearly full
  out.forEach((l, k) => { if (k === out.length - 1) return; const e = l[l.length - 1], slack = w - e.x - e.w, bars = l.filter((o) => o.bar && !o.run); if (bars.length && slack < 90) { let d = 0; l.forEach((o) => { o.x += d; if (o.bar && !o.run) { o.w += slack / bars.length; d += slack / bars.length; } }); } else if (slack < sp * (l.length - 1) * .9) l.forEach((o, j) => { o.x += slack * j / (l.length - 1); }); });
  return out;
}

function censored({ phone, mark, used, todo, lines, said, to, door, level }) {
  const W = wide(phone), lb = phone ? 30 : 44, m = phone ? 16 : 26, uw = phone ? 112 : 120, uh = stampH(uw, 250, 300), uy = phone ? 18 : 22, x0 = lb + m, x1 = W - m, ux = x1 - uw, z = phone ? 20 : 23, rh = phone ? 26 : 29, bh = phone ? 14 : 16, text = write(lines, todo, z, x1 - x0, said), ly = Math.round(uy + uh + (phone ? 26 : 25)), n = text.length + 2, H = Math.round(ly + (n - 1) * rh + (phone ? (door ? (todo ? 56 : 80) : 24) : 24)); let N = "", L = "", R = "";
  // the examiner's label down the edge: perforated along one side, ruled on the slant
  const px = lb, per = 7, k = Math.round(H / per), u = H / k; let lab = `M0 0H${px}`; for (let i = 0; i < k; i++) lab += `V${f1(i * u + u * .22)}A${f1(u * .28)} ${f1(u * .28)} 0 0 0 ${px} ${f1(i * u + u * .78)}`; lab += `V${H}H0Z`;
  for (let y = -lb; y < H; y += 5) L += `M0 ${f1(y)}L${lb} ${f1(y + lb)}v1.700L0 ${f1(y + 1.7)}Z`;
  const tx = `OPENED BY EXAMINER ${level}`, tz = phone ? 11.4 : 13.4, tl = tx.length * tz * .6 + (tx.length - 1) * tz * .12, bx = lb / 2 - (phone ? 9 : 11) - 1, bw = phone ? 18 : 22;
  const label = P(V.a, lab) + clipTo(lab, P(V.dp, L)) + P(V.st, box(bx, H / 2 - tl / 2 - 11, bw, tl + 22)) + line(box(bx, H / 2 - tl / 2 - 11, bw, tl + 22), V.k, 1.1) + `<text class="ty" transform="translate(${f1(bx + bw / 2 + tz * .32)} ${f1(H / 2 + tl / 2)}) rotate(-90)" style="font-size:${tz}px;fill:${V.tx};letter-spacing:.12em">${tx}</text>`;
  const bar = (x, b, w) => { const y = b - bh + 2.4; return "M" + [[0, 1.1], [w * .3, .2], [w * .7, .7], [w, 0], [w + 1.2, bh * .5], [w - .4, bh], [w * .6, bh - .6], [w * .25, bh + .2], [.6, bh - .3], [-1, bh * .55]].map(([p, q]) => f1(x + p) + " " + f1(y + q)).join("L") + "Z"; };
  const word = (t, x, b) => hw(esc(t), x, b, z, V.tx);
  for (let i = 0; i < n; i++) R += box(x0, ly + i * rh + 5.5, x1 - x0, 1);
  let T = word(`Dear ${to},`, x0, ly); text.forEach((l, i) => { const b = ly + (i + 1) * rh; let run = null; T += `<g>`;
    // before it's earned the censor has gone along the whole line without lifting the pen
    l.forEach((o, j) => { if (!o.bar) T += word(o.t, x0 + o.x, b); else if (o.run) { run ??= o.x; if (!l[j + 1]?.run) { N += bar(x0 + run, b, o.x + o.w - run); run = null; } } else { const e = o.end ? span(o.end, z) + 1 : 0; N += bar(x0 + o.x, b, o.w - e); if (e) T += word(o.end, x0 + o.x + o.w - e + 1.5, b); } }); T += "</g>"; });
  const by = ly + (n - 1) * rh, yw = span("Yours, ", z); T += word("Yours,", x0, by); N += bar(x0 + yw + 4, by, phone ? 74 : 92);
  const art = `<rect width="${W}" height="${H}" fill="${V.st}"/>` + P(V.k, lab, ' opacity=".28" transform="translate(1.6 1.2)"') + label + head("Secret hints", x0 - 2, uy + (phone ? 28 : 40), phone ? 29 : 47, V.hd, V.k, V.ct) + say(phone ? ["How to earn the", "secret charms"] : ["How to earn the secret charms"], x0, uy + (phone ? 48 : 66), phone ? 10.6 : 12.4, V.tx, 1.42) + P(V.ln, R) + T + P(V.k, N);
  const ms = phone ? (todo ? 52 : 62) : todo ? 70 : 84;
  return tint(card("cv-n cv-sc", W, H, art, "Secret hints", "How to earn the secret charms", put(mark, `ps-mark${todo ? " todo" : ""}`, ux - ms + (todo ? -8 : 11), uy + uh - ms - (phone ? 6 : 4), ms, ms) + way(door, x0, phone ? H - (todo ? 46 : 57) : uy + 86), put(used, "", ux, uy)), INK.secret.hints);
}

/* ---------------- the nine rewards ---------------- */
function tape(D) {
  const its = [{ id: "plain", name: "Plain tape", attr: `data-reward-reset="tape"`, open: true, at: 0 },
    ...ofKind("tape").map((r) => ({ id: r.payload.tape, name: r.name, attr: `data-reward="${r.id}"`, open: D.has(r.id), at: r.level }))].map((it) => ({ ...it, art: `tape-${it.id}` }));
  const on = its.find((it) => it.id === (D.wear.tape || "plain")) || its[0], owed = its.find((it) => !it.open), had = its.filter((it) => it.open).at(-1).at;
  return section("tape", HUE.tape, swatches({ phone: D.phone, worn: on.id, todo: !had, mark: cancel(D, on.at || had || 1), used: stampOn(D, on.art, true, D.phone ? 112 : 120) }) +
    sheet(D, D.phone ? inRows(its, 2) : [its], on, owed ? `One more at Mastery ${owed.at}` : `${capital(numberInWords(its.length))} forever stamps`));
}

function paper(D) {
  const rs = ofKind("paper"), L = rs[0].level, open = D.has(rs[0].id);
  const its = [{ id: "plain", name: "Plain paper", attr: `data-reward-reset="paper"`, open: true }, ...rs.map((r) => ({ id: r.payload.paper, name: r.name, attr: `data-reward="${r.id}"`, open: D.has(r.id) }))].map((it) => ({ ...it, art: `paper-${it.id}`, at: L }));
  const on = its.find((it) => it.id === (D.wear.paper || "plain")) || its[0];
  // a stock shows by day only, so the sheet says so before six presses at night do nothing
  return section("paper", HUE.paper, lined({ phone: D.phone, worn: on.id, todo: !open, mark: cancel(D, L), used: stampOn(D, on.art, true, D.phone ? 158 : 177) }) +
    sheet(D, inRows(its, D.phone ? 2 : 3), on, open ? `${capital(numberInWords(its.length))} forever stamps, for light mode` : `${capital(numberInWords(rs.length))} more at Mastery ${L}`));
}

const TRINKET_ORDER = ["star", "moon", "mirrorball", "heart", "snake", "pick", "coupe", "note", "lightning"];
const HUES = ["Taylor Swift", "Fearless", "Speak Now", "Red", "1989", "reputation", "Lover", "folklore"];
function trinkets(D) {
  const rs = ofKind("trinket"), L = rs[0].level, open = D.has(rs[0].id), reward = (id) => rs.find((r) => r.payload.trinket === id);
  const its = TRINKET_ORDER.filter((id) => id === "star" || reward(id)).map((id) => { const r = reward(id), name = r ? r.name : "Star trinket";
    return { id, art: `trinket-${id}`, name, attr: r ? `data-reward="${r.id}"` : `data-reward-reset="trinket"`, open: !r || D.has(r.id), at: L }; });
  its.push({ id: D.RANDOM, art: D.phone ? "trinket-random-wide" : "trinket-random", one: "trinket-random", wide: D.phone, name: "A different trinket on every bead", attr: `data-reward-random="trinket"`, open, at: L });
  const on = its.find((it) => it.id === (D.wear.trinket || "star")) || its[0];
  return section("trinket", HUE.trinket, envelope({ phone: D.phone, worn: on.id, hue: HUE.trinket, hues: HUES.map((a) => D.albumColors[a]), todo: !open, mark: cancel(D, L), used: stampOn(D, on.one || on.art, true, D.phone ? 112 : 119) }) +
    sheet(D, D.phone ? [...inRows(its.slice(0, -1), 3), its.slice(-1)] : inRows(its, 5), on, open ? `${capital(numberInWords(its.length))} forever stamps` : `${capital(numberInWords(rs.length))} more at Mastery ${L}`));
}

function brutal(D) {
  const open = D.superHard, c = D.brutal.find((x) => x.id === D.brutalView) || D.brutal[0];
  const door = open ? `<button type="button" class="cv-go" data-open-brutal="${c.id}">${c.beaten ? `play ${esc(c.name)} again` : `take on ${esc(c.name)}`} ${D.arrow}</button>` : "";
  return section("hard", HUE.hard, insert({ phone: D.phone, tracks: D.brutal, on: c.id, level: D.superHardLevel, todo: !open, door, mark: cancel(D, D.superHardLevel), used: stampOn(D, POSTAGE[`brutal-${c.id}`] ? `brutal-${c.id}` : "brutal-ready-for-it", open, D.phone ? 112 : 120) }));
}

function titles(D) {
  const picked = D.title.picked, worn = MASTERY_TITLES.find((t) => t.payload.title === D.title.worn), L0 = TITLE_LEVELS[0];
  const its = MASTERY_TITLES.map((t) => ({ id: t.payload.title, art: `title-${t.payload.title}`, name: `${t.name}. ${t.desc}`, attr: `data-title-wear="${t.payload.title}"`, open: D.has(t.id), at: t.level }));
  const newest = { id: "", art: D.phone ? "title-newest-wide" : "title-newest", one: "title-newest", wide: D.phone, name: "Always wear my newest rank's title", attr: `data-title-wear=""`, open: !!worn, at: L0 };
  const on = !worn ? null : picked ? its.find((it) => it.id === D.title.worn) : newest, next = TITLE_LEVELS.find((l) => !reached(D, l)), more = next && numberInWords(MASTERY_TITLES.filter((t) => t.level === next).length);
  const top = letter({ phone: D.phone, title: worn ? worn.name : "", name: D.title.name, sign: !!worn && !D.title.name, todo: !worn, last: !!worn && worn.level === TITLE_LEVELS.at(-1), mark: cancel(D, worn ? worn.level : L0),
    used: on ? stampOn(D, on.one || on.art, true, D.phone ? 112 : 120) : `<span class="cv-place">your first<br>title goes<br>here</span>` });
  return section("title", HUE.title, top + sheet(D, D.phone ? [...inRows(its, 3), [newest]] : inRows([...its, newest], 4), on,
    !next ? `${capital(numberInWords(its.length + 1))} forever stamps` : next === L0 ? `First ${more} at Mastery ${next}` : `${capital(more)} more at Mastery ${next}`));
}

function finishes(D) {
  const rs = ofKind("button"), L = rs[0].level, open = D.has(rs[0].id), its = [];
  const add = (r, id, name, variant) => its.push({ id, art: `finish-${id}`, name, attr: id === "gold" ? `data-reward-reset="button"` : `data-reward="${r.id}"${variant ? ` data-variant="${id}"` : ""}`, open: id === "gold" || D.has(r.id), at: L });
  const one = (id) => { const r = rs.find((x) => x.id === id); add(r, r.payload.button, r.name); };
  ["btn-gold", "btn-ink", "btn-blush", "btn-sky", "btn-meadow", "btn-ivy"].forEach(one);
  for (const id of ["btn-seasons", "btn-pride"]) { const r = rs.find((x) => x.id === id); r.variants.forEach((v) => add(r, v.id, v.name, true)); }
  const random = { id: D.RANDOM, art: D.phone ? "finish-random" : "finish-random-wide", one: "finish-random", wide: !D.phone, name: "A different finish every visit", attr: `data-reward-random="button"`, open, at: L };
  const cutAt = (...ends) => ends.map((e, i) => its.slice(ends[i - 1] || 0, e));
  const rows = D.phone ? cutAt(2, 4, 6, 8, 10, 13, 16, 18) : cutAt(3, 6, 10, 14, 18); if (D.phone) rows.at(-1).push(random); else rows.push([random]);
  const on = [...its, random].find((it) => it.id === (D.wear.button || "gold")) || its[0], small = its.indexOf(on) > 5 || on === random, uw = D.phone ? (small ? 134 : 158) : small ? 138 : 177;
  return section("button", HUE.button, ticket({ phone: D.phone, worn: on.id, button: D.button, usedW: uw, todo: !open, mark: cancel(D, L), used: stampOn(D, on.one || on.art, true, uw) }) +
    sheet(D, rows, on, open ? `${capital(numberInWords(its.length + 1))} forever stamps` : `${capital(numberInWords(its.length))} more at Mastery ${L}`) + (D.december ? december(D) : ""));
}
// Snow day is not a pick. It goes over whichever finish is worn, all December (decemberFinishFor in app.js),
// so it is its own slip under the sheet, a switch (settings.decemberSnow), open at every level because it
// reaches every player's button, and only here in the one month it does anything. The dated finishes (13
// December, Christmas Day, and the rest) go over both, so neither of its lines says "all month".
function december(D) {
  const on = D.decemberSnow;
  return `<button type="button" class="ps-dec cta-try${on ? " on" : ""}" data-december-snow aria-pressed="${on}"><span class="ps-dec-b">${D.snowButton}</span><span class="ps-dec-t"><b>Every December</b><span>${on ? "Snow day, except on special days." : "Your own button, except on special days."}</span><i>${on ? "tap to turn it off" : "tap to turn it back on"}</i></span></button>`;
}

function stickers(D) {
  const L = D.stickerLevel, open = D.stickerHints, left = [...D.stickersLeft.filter((s) => s.hint), ...D.stickersLeft.filter((s) => !s.hint)], n = D.phone ? 2 : 4;
  // when fewer are missing than there is room for, the gaps close up with ones already found
  const slots = [...left.slice(0, n).map((s) => ({ s })), ...D.stickersFound.map((s) => ({ s, got: true }))].slice(0, n), more = left.length - Math.min(n, left.length);
  const door = !open ? `<span class="cv-wait">opens at Mastery ${L}</span>` : left.length ? `<button type="button" class="cv-go" data-open-sticker-shelf>${more ? `${more} more in the drawer` : "open the drawer"} ${D.arrow}</button>` : `<span class="cv-wait">every sticker found</span>`;
  return section("stick", HUE.stick, album({ phone: D.phone, slots, todo: !open, door, mark: cancel(D, L), used: stampOn(D, "sticker-hints", open, D.phone ? 142 : 172) }));
}
function secrets(D) {
  const L = D.secretLevel, open = D.secretHints, all = !D.secrets.length;
  const door = !open ? `<span class="cv-wait">opens at Mastery ${L}</span>` : all ? "" : `<button type="button" class="cv-go" data-open-secret-charms>read the hints ${D.arrow}</button>`;
  return section("hint", HUE.hint, censored({ phone: D.phone, to: D.title.name || "you", level: L, todo: !open, door, said: all ? "that was all of them. You found every secret charm there is, so there's nothing left to cross out." : "",
    lines: all ? [] : pickSecrets(D.secrets, D), mark: cancel(D, L), used: stampOn(D, "secret-hints", open, D.phone ? 112 : 120) }));
}
// Which secrets the letter gives away: ones you're still missing, a few at a time and different each day
// (D.seed). Of a dozen handfuls it takes the first that fits and doesn't leave a word alone on the last line.
function pickSecrets(list, D) {
  const n = D.phone ? 3 : 4, short = list.filter((s) => s.desc.length < 62), from = short.length >= n ? short : list;
  const w = D.phone ? 280 : 476, z = D.phone ? 20 : 23; let best = null;
  for (let t = 0; t < 12; t++) {
    const start = (D.seed + t * 5) % from.length, got = Array.from({ length: Math.min(n, from.length) }, (_, i) => from[(start + i) % from.length]).map((s) => [s.name, s.desc]);
    const ls = write(got, false, z, w), last = ls.at(-1).at(-1), end = (last.x + last.w) / w, fits = ls.length <= (D.phone ? 7 : 5);
    if (fits && end > .5) return got;
    const score = (fits ? 1 : 0) + end; if (!best || score > best.score) best = { got, score };
  }
  return best.got;
}

function buttonWords(D) {
  const rs = ofKind("label"), L = rs[0].level, open = D.has(rs[0].id);
  const its = [{ id: "start", name: "Start writing", attr: `data-reward-reset="label"`, open: true }, ...rs.map((r) => ({ id: r.payload.label, name: CTA_LABELS[r.payload.label].text, attr: `data-reward="${r.id}"`, open: D.has(r.id) }))].map((it) => ({ ...it, art: `words-${it.id}`, at: L }));
  const random = { id: D.RANDOM, art: D.phone ? "words-random" : "words-random-wide", one: "words-random", wide: !D.phone, name: "Different words every visit", attr: `data-reward-random="label"`, open, at: L };
  const on = [...its, random].find((it) => it.id === (D.wear.label || "start")) || its[0];
  return section("words", HUE.cta, postcard({ phone: D.phone, button: D.button, todo: !open, mark: cancel(D, L), used: stampOn(D, on.one || on.art, true, D.phone ? 164 : 177) }) +
    sheet(D, D.phone ? inRows([...its, random], 2) : [...inRows(its, 3), [random]], on, open ? `${capital(numberInWords(its.length + 1))} forever stamps` : `${capital(numberInWords(rs.length))} more at Mastery ${L}`));
}

/* D: { issued, level, frac, dates, has(id), phone, art(id), wear: { tape, paper, trinket, button, label }, RANDOM,
        albumColors, button, snowButton, december, decemberSnow, arrow, seed, title: { worn, picked, name },
        superHard, superHardLevel, brutal: [{ id, name, beaten }], brutalView, stickerHints, stickerLevel,
        stickersLeft: [sticker], stickersFound: [sticker], secretHints, secretLevel, secrets: [charm], earned, total } */
const EACH = { tape, paper, trinket: trinkets, hard: brutal, title: titles, button: finishes, stick: stickers, hint: secrets, words: buttonWords };
// What each reward is drawn from, over and above how far the passport has got. app.js draws a reward again only
// when its key changes: drawing all nine takes a fifth of a second, and a press only ever changes one or two.
const FROM = {
  tape: (D) => D.wear.tape, paper: (D) => D.wear.paper, trinket: (D) => [D.wear.trinket, D.albumColors],
  hard: (D) => [D.superHard, D.brutal, D.brutalView], title: (D) => D.title,
  button: (D) => [D.wear.button, D.button, D.december, D.decemberSnow],
  stick: (D) => [D.stickerHints, D.stickersLeft.map((s) => s.id)], hint: (D) => [D.secretHints, D.title.name, D.seed, D.secrets.map((s) => s.id)],
  words: (D) => [D.wear.label, D.button],
};
export const REWARD_AREAS = Object.keys(EACH);
export function rewardKey(name, D) {
  return JSON.stringify([D.phone, D.issued, D.level, D.frac, D.dates, MASTERY_REWARDS.filter((r) => D.has(r.id)).length, FROM[name](D)]);
}
export function rewardHTML(name, D) {
  area = name; uid = 0;
  return EACH[name](D);
}
export function rewardBoardHTML(D) {
  return `<div class="rw"><div class="rw-head"><span class="mpp-kick" role="heading" aria-level="3">Rewards</span><span class="msc-note">what each stamp opens<i>&nbsp;·</i> <i>${D.earned} of ${D.total} in hand</i></span></div>${REWARD_AREAS.map((name) => rewardHTML(name, D)).join("")}</div>`;
}
