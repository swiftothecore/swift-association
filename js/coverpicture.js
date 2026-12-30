/* The picture of the closed notebook: the cover as the player has it, with its name, its silk, its title ink, and every
   sticker where it is stuck, lying on the desk.

   A picture cannot be handed the page's own HTML (Safari will not give one back off a canvas), so the cover is drawn again
   here from the recipe in styles.css, .nb-cover to .cover-sticker. KEEP THE TWO IN STEP: a change to how the cover looks has
   to be made in both. Everything that differs from one notebook to the next is read off the page instead (readCover): the
   size of the cover, where its parts and stickers are, the words on the label, and the inks. The two things on the picture that
   are not on the page are on the label, whose small type is set no smaller than a picture can be read at, and whose last line
   is the way to the game in the place of the tagline.

   At night the page dims each part of the cover with a filter. Here the colors themselves are dimmed (`lamp`), which comes to
   the same and keeps see-through things out of filters (js/pictureframe.js says why). */

import { TYPE, LABEL, ADDRESS, TAPE_DEFS, fitSize, handFont, measureText, pictureBlob, type, typeFont, typeMid, washiTape } from "./pictureframe.js";
import { holoBand, holoPrism } from "./stickercover.js";
import { TAPE_PRINTS } from "./tapeprints.js";

const MARGIN = 36, WIDE = 700, TALL = 1040;   // the desk round it, and the most the cover is drawn at
const n = (v) => +v.toFixed(2);

/* ---------- What is on the page ---------- */
export function readCover(cover) {
  const at = (sel) => { const e = cover.querySelector(sel); return { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }; };   // never a rect: the label is turned
  const css = (sel) => getComputedStyle(cover.querySelector(sel)), px = (v) => parseFloat(v) || 0, root = document.documentElement;
  // Any CSS color as a plain hex, since some are mixes only the page can work out.
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const hex = (color) => { ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return "#" + [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, "0")).join(""); };
  const plate = css(".nb-cover-plate"), title = css(".nb-cover-title");
  return {
    w: cover.offsetWidth, h: cover.offsetHeight, plate: at(".nb-cover-plate"), ribbonX: at(".nb-cover-ribbon").x, elasticX: at(".nb-cover-elastic").x,
    silk: hex(getComputedStyle(root).getPropertyValue("--cover-ribbon").trim() || "#b23a3a"),
    kicker: { ...at(".nb-cover-kicker"), text: cover.querySelector(".nb-cover-kicker").textContent, size: px(css(".nb-cover-kicker").fontSize), track: px(css(".nb-cover-kicker").letterSpacing), ink: hex(css(".nb-cover-kicker").color) },
    title: { ...at(".nb-cover-title"), size: px(title.fontSize), ink: hex(title.color), gold: hex(css(".nb-cover-gold").color), room: px(plate.width) - px(plate.paddingLeft) - px(plate.paddingRight) },
    sub: { ...at(".nb-cover-sub"), size: px(css(".nb-cover-sub").fontSize) }, star: { d: cover.querySelector(".nb-cover-star path").getAttribute("d"), ink: hex(css(".nb-cover-star").fill) },
    holo: root.hasAttribute("data-sticker-holo"),
    stickers: [...cover.querySelectorAll(".cover-sticker")].map((s) => ({ x: px(s.style.left), y: px(s.style.top), size: px(s.style.width), rot: px(s.style.getPropertyValue("--rot")), art: s.querySelector("svg").outerHTML })),
  };
}

/* ---------- The lamp ----------
   Brightness and saturation are sums over the three channels, and so is laying one see-through color over another, so dimming
   every color first and dimming the finished thing give the same answer. `k` and `sat` are the page's filter for the part. */
const BOARD = [0.62, 0.9], LABELLED = [0.76, 1], VINYL = [0.72, 0.94];   // the :root[data-theme="dark"] .nb-cover-* rules, and .cover-sticker
function dimmed([r, g, b], [k, s]) {
  const gray = 0.213 * r + 0.715 * g + 0.072 * b;
  return [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, k * (gray + s * (v - gray))))));
}
export function lamp(markup, light) {
  if (!light) return markup;
  const over = (r, g, b) => dimmed([r, g, b].map(Number), light);
  return markup.replace(/(["':])#([0-9a-f]{6}|[0-9a-f]{3})(?=["';])/gi, (_, q, h) => {
    const six = h.length === 3 ? h.replace(/./g, "$&$&") : h;
    return q + "#" + over(...[0, 2, 4].map((i) => parseInt(six.slice(i, i + 2), 16))).map((v) => v.toString(16).padStart(2, "0")).join("");
  }).replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g, (all, r, g, b) => all.slice(0, all.indexOf("(") + 1) + over(r, g, b).join(","));
}

/* ---------- CSS paint, as SVG ----------
   A stop is [offset, color, opacity]. `linear` runs at a CSS angle over a w by h box, its offsets a share of the line or, with
   `px`, pixels along it; `every` repeats it. `radial` is an ellipse at a point. Both give back their markup with the id in it. */
const stops = (list, long = 1) => list.map(([at, color, op = 1]) => `<stop offset="${+(at / long).toFixed(5)}" stop-color="${color}"${op === 1 ? "" : ` stop-opacity="${op}"`}/>`).join("");
function linear(id, angle, x, y, w, h, list, { px = false, every = 0 } = {}) {
  const a = angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), long = Math.abs(w * dx) + Math.abs(h * dy), run = every || long;
  const x1 = x + w / 2 - dx * long / 2, y1 = y + h / 2 - dy * long / 2;
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${(x1 + dx * run).toFixed(4)}" y2="${(y1 + dy * run).toFixed(4)}"${every ? ' spreadMethod="repeat"' : ""}>${stops(list, px || every ? run : 1)}</linearGradient>`;
}
const radial = (id, cx, cy, rx, ry, list) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${n(cx)} ${n(cy)}) scale(${n(rx)} ${n(ry)})">${stops(list)}</radialGradient>`;
const box = (x, y, w, h, fill, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}"${more}/>`;
// A box-shadow inside a box: everything round a hole the size of it, moved over and blurred. Whatever draws it clips it to the box.
const within = (x, y, w, h, [dx, dy, blur, spread], fill, op) =>
  `<path fill-rule="evenodd" d="M${n(x - 90)} ${n(y - 90)}h${n(w + 180)}v${n(h + 180)}h${n(-w - 180)}ZM${n(x + dx + spread)} ${n(y + dy + spread)}h${n(w - spread * 2)}v${n(h - spread * 2)}h${n(spread * 2 - w)}Z" fill="${fill}" opacity="${op}"${blur ? ` filter="url(#blur${blur})"` : ""}/>`;
// The strength is on the shape and not in its color, so what is blurred is solid: blurred faint, a shadow came out in bands of green and red.
const blurs = (list) => list.map((b) => `<filter id="blur${b}" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1400" height="1600" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${b / 2}"/></filter>`).join("");
// A drop-shadow: the shape alone, moved and blurred. In CSS its length is the blur's own deviation, where a box-shadow's is twice it.
const cast = (id, list) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%" color-interpolation-filters="sRGB">${list.map(([dx, dy, dev, color, op], i) =>
  `<feGaussianBlur in="SourceAlpha" stdDeviation="${dev}"/><feOffset dx="${dx}" dy="${dy}" result="o${i}"/><feFlood flood-color="${color}" flood-opacity="${op}"/><feComposite in2="o${i}" operator="in" result="s${i}"/>`).join("")}<feMerge>${list.map((_, i) => `<feMergeNode in="s${i}"/>`).join("")}</feMerge></filter>`;
const toward = (hex, share, other) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * share + parseInt(other.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, "0")).join("");   // color-mix

/* ---------- The parts ---------- */
const PALE = "#fff6e0", BROWN = "#4a3418";
function board({ w, h }) {
  const all = (id, more) => box(0, 0, w, h, `url(#${id})`, more), glow = (id, cx, cy, rx, ry, color, op, end) => radial(id, w * cx, h * cy, rx, ry, [[0, color, op], [end, color, 0]]);
  return `<defs>` + radial("bdBase", w * 0.3, h * 0.12, w * 1.2, h * 0.9, [[0, "#c9ae7e"], [0.46, "#bb9c69"], [1, "#a2824f"]]) +
    glow("bdPulp1", 0.12, 0.78, w * 0.4, h * 0.3, "#563c1a", 0.08, 0.66) + glow("bdPulp2", 0.56, 0.06, w * 0.46, h * 0.34, "#563c1a", 0.09, 0.66) +
    glow("bdPulp3", 0.74, 0.62, w * 0.52, h * 0.38, "#563c1a", 0.13, 0.64) + glow("bdPulp4", 0.22, 0.26, w * 0.7, h * 0.44, "#fff4d8", 0.16, 0.62) +
    linear("bdFibre1", 88.2, 0, 0, w, h, [[0, BROWN, 0.026], [1, BROWN, 0.026], [1, BROWN, 0], [5, BROWN, 0]], { every: 5 }) +
    linear("bdFibre2", 91.4, 0, 0, w, h, [[0, "#fffaec", 0.035], [1, "#fffaec", 0.035], [1, BROWN, 0.03], [2, BROWN, 0.03], [2, BROWN, 0], [3, BROWN, 0]], { every: 3 }) +
    linear("bdFore", 270, 0, 0, w, h, [[0, PALE, 0.15], [34, PALE, 0]], { px: true }) + glow("bdWear1", 1, 1, 70, 56, PALE, 0.26, 0.72) + glow("bdWear2", 1, 0, 62, 50, PALE, 0.3, 0.72) + `</defs>` +
    ["bdBase", "bdPulp1", "bdPulp2", "bdPulp3", "bdPulp4", "bdFibre1", "bdFibre2", "bdFore", "bdWear1", "bdWear2"].map((id) => all(id)).join("") +
    `<path d="${edge(w, h, 0.5)}" fill="none" stroke="#4a3418" stroke-opacity=".22"/>` + within(0, 0, w, h, [0, -30, 52, 0], "#4a3214", 0.16) + within(0, 0, w, h, [0, 2, 10, 0], "#fff6e1", 0.2) +
    within(0, 0, w, h, [0, -1, 0, 0], "#fff6dc", 0.2) + within(0, 0, w, h, [-1, 0, 0, 0], "#fff6dc", 0.28);
}
function spine({ h }) {
  const W = 32, stitch = (x) => [["#1c1105", 0.225, 1], ["#fff1d5", 0.5, 0]].map(([ink, op, dy]) => `<path d="M${x + 0.8} ${18 + dy}V${h - 18 + dy}" stroke="${ink}" stroke-opacity="${op}" stroke-width="1.6" stroke-dasharray="5 5"/>`).join("");
  return `<defs>` + linear("spCloth", 90, 0, 0, W, h, [[0, "#5b4324"], [0.2, "#795c36"], [0.52, "#83663d"], [0.82, "#6a5029"], [1, "#4e3a1e"]]) +
    linear("spWarp", 90, 0, 0, W, h, [[0, "#ffeece", 0.045], [1, "#ffeece", 0.045], [1, "#ffeece", 0], [3, "#ffeece", 0]], { every: 3 }) +
    linear("spWeft", 0, 0, 0, W, h, [[0, "#ffeece", 0.05], [1, "#ffeece", 0.05], [1, "#1e1408", 0.06], [2, "#1e1408", 0.06], [2, "#1e1408", 0], [3, "#1e1408", 0]], { every: 3 }) +
    `<clipPath id="spBox"><rect width="${W}" height="${h}"/></clipPath></defs>` +
    `<rect x="3" y="-20" width="${W}" height="${h + 40}" fill="#281a0a" opacity=".3" filter="url(#blur7)"/>` +   // the rolled joint stands off the board
    ["spCloth", "spWarp", "spWeft"].map((id) => box(0, 0, W, h, `url(#${id})`)).join("") +
    `<g clip-path="url(#spBox)">` + within(0, -40, W, h + 80, [-7, 0, 12, 0], "#261808", 0.34) + box(0, 0, 2, h, "#fff0d2", ' fill-opacity=".14"') + `</g>` + stitch(9) + stitch(21.5);
}
function elastic({ h, elasticX: x }) {
  return `<defs>` + linear("elCord", 90, x, 0, 13, h, [[0, "#1c1814", 0.5], [1, "#1c1814", 0.5], [2, "#4b423b"], [3, "#4b423b"], [13 * 0.34, "#2b2622"], [13 * 0.6, "#141210"], [13 * 0.86, "#332d28"], [13, "#1c1814", 0.5]], { px: true }) +
    linear("elRib", 0, x, 0, 13, h, [[0, "#ffffff", 0.055], [1, "#ffffff", 0.055], [1, "#ffffff", 0], [3, "#ffffff", 0]], { every: 3 }) + `</defs>` +
    `<rect x="${x + 6}" y="-40" width="13" height="${h + 80}" fill="#261808" opacity=".26" filter="url(#blur11)"/><rect x="${x - 5}" y="-40" width="13" height="${h + 80}" fill="#261808" opacity=".26" filter="url(#blur9)"/>` +
    box(x, 0, 13, h, "url(#elCord)") + box(x, 0, 13, h, "url(#elRib)");
}
function ribbon({ ribbonX: x, silk }, night) {
  const d = `M${x} -6h16v76l-8 ${n(-76 * 0.18)}l-8 ${n(76 * 0.18)}Z`, [near, far, dark] = night ? [0.5, 0.45, "#140a02"] : [0.4, 0.36, "#281808"];
  return `<defs>` + cast("rbShade", [[1, 3, 3, dark, far], [0, 1, 1, dark, near]]) + linear("rbSilk", 180, x, -6, 16, 76, [[0, toward(silk, 0.86, "#150404")], [0.6, silk], [1, toward(silk, 0.7, "#150404")]]) +
    linear("rbWeave", 90, x, -6, 16, 76, [[0, "#ffffff", 0.06], [1, "#ffffff", 0.06], [1, "#ffffff", 0], [3, "#ffffff", 0]], { every: 3 }) +
    linear("rbSheen", 90, x, -6, 16, 76, [[0, "#000000", 0.26], [2, "#000000", 0.26], [3, "#000000", 0.17], [3.4, "#ffffff", 0.07], [5, "#ffffff", 0.2], [7, "#ffffff", 0.2], [9, "#ffffff", 0], [9, "#000000", 0], [16, "#000000", 0.22]], { px: true }) + `</defs>` +
    `<path d="${d}" filter="url(#rbShade)"/>` + ["rbSilk", "rbWeave", "rbSheen"].map((id) => `<path d="${d}" fill="url(#${id})"/>`).join("");
}
function corners({ w, h }) {
  const one = (id, y, tri, angle, line) => {
    const x = w - 40, stitch = (ink, op, dy) => `<path d="M-36 0H36" transform="translate(${x + 26} ${y + line[0] + dy}) rotate(${line[1]})" stroke="${ink}" stroke-opacity="${op}" stroke-width="1.8" stroke-dasharray="4 4"/>`;
    return `<defs>` + linear(id, angle, x, y, 40, 40, [[0, "#8b6535"], [0.52, "#6d4c26"], [1, "#4d3416"]]) + linear(id + "Worn", angle, x, y, 40, 40, [[0, "#c49e66", 0.55], [0.34, "#c49e66", 0]]) +
      `<clipPath id="${id}Tip"><path d="${tri}"/></clipPath></defs><g clip-path="url(#${id}Tip)">` + box(x, y, 40, 40, `url(#${id})`) + box(x, y, 40, 40, `url(#${id}Worn)`) +
      `<rect x="${x + 0.5}" y="${y + 0.5}" width="39" height="39" rx="5.5" fill="none" stroke="#fff2d6" stroke-opacity=".16"/>` + stitch("#1e1206", 0.2, 1) + stitch("#ffeece", 0.5, 0) + `</g>`;
  };
  return one("cnTop", 0, `M${w} 0H${w - 40}L${w} 40Z`, 135, [14.75, 45]) + one("cnFoot", h - 40, `M${w} ${h - 40}V${h}H${w - 40}Z`, 45, [26.75, -45]);
}

const TAPED = [[[7.9,0],[90.2,0],[92.4,15.7],[91.5,29.2],[94.3,46.5],[91.6,60.4],[92.5,75.4],[96.4,84.2],[94.6,100],[6.4,100],[8.3,76.5],[7.3,53.1],[8.9,34],[9.6,17.5]],
  [[9.4,0],[95.4,0],[95.5,20.5],[92.4,33.3],[90.6,59.6],[92.5,73.5],[89.7,100],[2.7,100],[3.7,87],[4.5,74.7],[3.5,57.9],[8.4,47.1],[5.9,25.4],[10.1,12.7]]];
function label({ plate: p, kicker, title, sub, star }, tape, scale, night) {
  const mid = p.w / 2, room = p.w - 48, full = (id) => `<rect width="${p.w}" height="${p.h}" rx="2" fill="url(#${id})"/>`;
  const middle = (part) => part.y + part.h / 2, least = TYPE / scale;
  // Whose notebook it is. The tracking goes before the size does, as it does on the page.
  const who = kicker.text.toUpperCase(), wide = (px) => measureText(who, typeFont(px, true)), big = Math.max(kicker.size, fitSize(who, room, Math.max(kicker.size, least), kicker.size, (px) => typeFont(px, true)));
  const track = Math.max(0, Math.min(2.2, (room - wide(big)) / Array.from(who).length));
  // The game's name breaks where it breaks on the page, which is wherever it runs out of label.
  const lines = [[]], hand = handFont(title.size), across = (words) => measureText(words.join(" "), hand);
  for (const word of ["Swift", "to", "the", "Song", "Association"]) { if (lines.at(-1).length && across([...lines.at(-1), word]) > title.room) lines.push([]); lines.at(-1).push(word); }
  const names = lines.map((words, i) => {
    const said = words.join(" "), x = n(mid), y = title.y + title.size * (0.84 + 1.02 * i);
    const line = (gold, ink, dy, more = "") => `<text x="${x}" y="${n(y + dy)}" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="${n(title.size)}" fill="${ink}"${more}>${said.replace("Song", `<tspan fill="${gold}">Song</tspan>`)}</text>`;
    return line("#fff8e8", "#fff8e8", 1, ' fill-opacity=".5"') + line(night ? lamp(`"${title.gold}"`, [0.86, 1]).slice(1, -1) : title.gold, title.ink, 0);
  }).join("");
  // Both lines of type grow away from the name: the one over it upward, and the one under it downward, unless a second line of
  // the tagline has left it room already.
  const way = fitSize(ADDRESS, room, LABEL / scale, 8, (px) => typeFont(px, true)), below = middle(sub) + typeMid(way) + (sub.h < sub.size * 2 ? typeMid(way) - typeMid(sub.size) : 0);
  const tint = `rgba(185,143,69,${(TAPE_PRINTS[tape]?.ground?.day[0] || 36) / 100})`;
  const strip = (x, y, w, turn, tear) => `<g transform="translate(${x + w / 2} ${y + 10}) rotate(${turn})">${washiTape({ tape }, -w / 2, -10, w, 20, 0, { tint, tear, flat: true })}</g>`;
  return `<defs>` + linear("plStock", 180, 0, 0, p.w, p.h, [[0, "#f8f2e4"], [1, "#eadfc7"]]) + linear("plLaid", 0, 0, 0, p.w, p.h, [[0, "#786036", 0.028], [1, "#786036", 0.028], [1, "#786036", 0], [4, "#786036", 0]], { every: 4 }) +
    radial("plLight", mid, 0, p.w * 1.2, p.h * 0.8, [[0, "#ffffff", 0.5], [0.6, "#ffffff", 0]]) + cast("plShade", [[0, 5, 6, "#30200c", 0.22], [0, 1, 0.5, "#30200c", 0.22]]) + cast("stShade", [[0, 2, night ? 3 : 4, night ? "#140a02" : "#3a1e08", night ? 0.5 : 0.3]]) + `</defs>` +
    `<g transform="translate(${p.x} ${p.y}) rotate(-1.3 ${mid} ${p.h / 2})"><rect width="${p.w}" height="${p.h}" rx="2" filter="url(#plShade)"/>` + ["plStock", "plLaid", "plLight"].map(full).join("") +
      `<rect x=".5" y=".5" width="${p.w - 1}" height="${p.h - 1}" rx="1.5" fill="none" stroke="#785c30" stroke-opacity=".14"/><rect x="7.5" y="7.5" width="${p.w - 15}" height="${p.h - 15}" rx="1" fill="none" stroke="#785c30" stroke-opacity=".22"/>` +
      type(who, mid, middle(kicker) + typeMid(kicker.size), n(big), { fill: kicker.ink, bold: true, at: "middle", track: n(track) }) + names +
      type(ADDRESS, mid, below, n(way), { fill: title.ink, bold: true, at: "middle" }) +
      strip(-19, -8, 66, -31, TAPED[0]) + strip(p.w + 17 - 58, p.h + 8 - 20, 58, -19, TAPED[1]) +
      `<g transform="translate(${p.w - 20} -16) rotate(-12 16 16) scale(${32 / 24})"><path d="${star.d}" fill="#3a1e08" stroke="#3a1e08" stroke-width="1.1" filter="url(#stShade)"/>${night ? "" : `<path d="${star.d}" transform="translate(.16 .73)" fill="#fff8e8" stroke="#fff8e8" stroke-width="1.1" opacity=".5"/>`}` +
        `<path d="${star.d}" fill="${star.ink}" stroke="${star.ink}" stroke-width="1.1" stroke-linejoin="round"/></g></g>`;
}

/* The stickers. The page's one filter cuts the border, casts the shadow, and prints the artwork back over them. Here it does the
   first two (#stickCut in index.html, less its last step) and the artwork goes over it plain. */
const FAT = `<feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="fat"/><feGaussianBlur in="fat" stdDeviation="1.5" result="soft"/>` +
  `<feComponentTransfer in="soft" result="mask"><feFuncA type="linear" slope="16" intercept="-4.6"/></feComponentTransfer>`;
const CUT = FAT + `<feFlood flood-color="#fbf6e9" result="paper"/><feComposite in="paper" in2="mask" operator="in" result="cut"/>` +
  `<feDropShadow in="cut" dx="0.7" dy="1.6" stdDeviation="1.2" flood-color="#2b2722" flood-opacity="0.3"/>`;
const filter = (id, inside) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">${inside}</filter>`;
/* The complete set's foil (ensureHolo in js/stickercover.js), laid on in the same order: the prism wherever the cut is not
   printed, the strip of light over that, the glint along the edges, and the light again where it crosses the print. */
const FOIL_CUTS = filter("cutShape", FAT + `<feFlood flood-color="#fff"/><feComposite in2="mask" operator="in"/>`) +
  ["#000", "#fff"].map((ink, i) => filter(i ? "printLit" : "printOut", `<feFlood flood-color="${ink}"/><feComposite in2="SourceAlpha" operator="in"/>`)).join("") + holoBand("foilCross", 1.5) +
  `<mask id="crossing" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#foilCross)"/></mask>`;
const FOIL = filter("glint", FAT + `<feGaussianBlur in="mask" stdDeviation="1" result="bump"/>` +
    `<feSpecularLighting in="bump" surfaceScale="2.6" specularConstant="1" specularExponent="14" lighting-color="#ffffff" result="lit"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting>` +
    `<feComposite in="mask" in2="SourceAlpha" operator="out" result="ring"/><feComposite in="lit" in2="ring" operator="in"/>`) + holoPrism("foilPrism") + holoBand("foilFlash", 2);
function stuck({ stickers, holo }, night) {
  const light = night ? VINYL : null;
  return `<defs>${lamp(filter("cut", CUT) + (holo ? FOIL : ""), light)}${holo ? FOIL_CUTS : ""}</defs>` + stickers.map((s, i) => {
    const use = (id) => `<use href="#stuck${i}"${id ? ` filter="url(#${id})"` : ""}/>`, half = s.size / 2;
    const sheet = (fill, more = "") => `<rect x="${n(-0.3 * s.size)}" y="${n(-0.3 * s.size)}" width="${n(1.6 * s.size)}" height="${n(1.6 * s.size)}" fill="url(#${fill})"${more}/>`;
    // The empty square is the artwork's own box: what a filter reaches is measured from it, and a thin sticker's border was cut short.
    const art = `<g id="stuck${i}"><rect width="${s.size}" height="${s.size}" fill="none"/><g transform="rotate(${s.rot} ${half} ${half})">${lamp(s.art, light).replace(/^<svg /, `<svg width="${s.size}" height="${s.size}" overflow="visible" `)}</g></g>`;
    return `<g transform="translate(${s.x} ${s.y})"><defs>${art}${holo ? `<mask id="ring${i}">${use("cutShape")}${use("printOut")}</mask><mask id="print${i}">${use("printLit")}</mask>` : ""}</defs>${use("cut")}` +
      (holo ? `<g mask="url(#ring${i})">${sheet("foilPrism")}${sheet("foilFlash")}</g>${use("glint")}` : "") + use() +
      (holo ? `<g mask="url(#print${i})" style="mix-blend-mode:screen">${sheet("foilPrism", ' mask="url(#crossing)"')}</g>` : "") + `</g>`;
  }).join("");
}

/* ---------- The picture ---------- */
const edge = (w, h, i = 0) => `M${3} ${i}H${w - 6}Q${w - i} ${i} ${w - i} 6V${h - 6}Q${w - i} ${h - i} ${w - 6} ${h - i}H3Q${i} ${h - i} ${i} ${h - 3}V3Q${i} ${i} 3 ${i}Z`;
export function coverSVG(look, cover, fontCss = "") {
  const { w, h } = cover, night = look.night, scale = Math.min(WIDE / w, TALL / h), dark = night ? BOARD : null;
  const W = Math.round(w * scale) + MARGIN * 2, H = Math.round(h * scale) + MARGIN * 2, ink = lamp('"#2b2722"', night ? VINYL : null).slice(1, -1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><style>${fontCss}.ln{stroke:${ink};stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}.ln.t{stroke-width:1.4}.ln.h{stroke-width:1.7}</style>` +
    blurs([7, 9, 10, 11, 12, 52]) + lamp(TAPE_DEFS, night ? LABELLED : null) + `<clipPath id="book"><path d="${edge(w, h)}"/></clipPath>` +
    `<filter id="onDesk" x="-10%" y="-10%" width="120%" height="122%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="${night ? "#000" : "#3c3223"}" flood-opacity="${night ? 0.6 : 0.34}"/><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="${night ? "#000" : "#3c3223"}" flood-opacity="${night ? 0.6 : 0.4}"/></filter></defs>` +
    `<g transform="translate(${MARGIN} ${MARGIN}) scale(${scale.toFixed(5)})"><path d="${edge(w, h)}" fill="#7d6239" filter="url(#onDesk)"/><g clip-path="url(#book)">` +
      lamp(board(cover) + spine(cover), dark) + stuck(cover, night) + lamp(ribbon(cover, night) + corners(cover), dark) + lamp(label(cover, look.tape, scale, night), night ? LABELLED : null) + lamp(elastic(cover), dark) + `</g></g></svg>`;
}
export const coverPng = (look, cover) => pictureBlob(look, (fontCss) => coverSVG(look, cover, fontCss));
