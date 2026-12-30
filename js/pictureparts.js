/* Two things the pictures that are not of a bracelet share: the count in the corner of the head, and a drawing taken off the
   page as the page has it. js/setlistcard.js, js/quiltcard.js, and js/homecard.js are drawn with them, on js/pictureframe.js. */
import { L, R, COL, TYPE, handFont, typeFont, measureText, inks, hand, type } from "./pictureframe.js";

// A count for pageHead's corner: the figures as tall as the title and its shelf together, what they are out of small beside
// them, and what is being counted under them, level with the title.
export function countCorner(look, { v, of = 0, label, fill = "" }) {
  const ink = inks(look), PX = 82, big = String(v), unit = of ? `/ ${of}` : "", unitW = unit ? measureText(unit, handFont(34)) + 9 : 0, words = label.toUpperCase();
  return {
    w: Math.max(measureText(big, handFont(PX)) + unitW, measureText(words, typeFont(TYPE)) + words.length), h: 84,
    draw: (right, top) => hand(big, right - unitW, top + 50, PX, { fill: fill || ink.ink, at: "end" }) +
      (unit ? hand(unit, right, top + 50, 34, { fill: ink.soft, at: "end" }) : "") + type(words, right, top + 76, TYPE, { fill: ink.soft, at: "end", track: 1 }),
  };
}
// The part of the game over a title, in the fullest of these words that stops short of that corner.
export function shelfBeside(corner, ways) {
  const wide = (t) => measureText(t.toUpperCase(), typeFont(TYPE, true)) + t.length * 1.6;
  return ways.find((t) => wide(t) <= COL - corner.w - 24) || ways.at(-1);
}

/* A drawing off the page, for a picture to hold. A picture has no stylesheet, so whatever a class, a token, or a mixed color
   says about a shape is written on to the shape itself, as the page has it now: by day, at night, or in high contrast. That
   way no picture keeps a second list of colors. `cls` is what the page's own box round the drawing is called. */
const KEYS = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-linecap", "stroke-linejoin", "opacity"];
const LETTERS = ["font-family", "font-size", "font-weight", "letter-spacing"];
export function liftDrawing(markup, cls) {
  const box = document.createElement("div"), ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), known = new Map();
  // A mixed color comes back as color(srgb ...), which an older Safari will not draw.
  const plain = (color) => {
    if (!/^(color|okl|lab|lch)/.test(color)) return color;
    if (!known.has(color)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      known.set(color, `rgba(${r},${g},${b},${+(a / 255).toFixed(3)})`);
    }
    return known.get(color);
  };
  box.className = cls;
  box.style.cssText = "position:fixed;left:-9999px;top:0;width:800px";
  box.innerHTML = markup;
  document.body.append(box);
  const svg = box.querySelector("svg"), all = [...svg.querySelectorAll("*")];
  // All of it is read before any of it is written, or every shape would have the page worked out again.
  const said = all.map((el) => {
    if (el.closest("filter") || !(el.hasAttribute("class") || [...el.attributes].some((a) => a.value.includes("var(")))) return null;
    const style = getComputedStyle(el);
    return style.display === "none" ? "gone" : [...KEYS, ...(el.tagName === "text" ? LETTERS : [])].map((k) => [k, plain(style.getPropertyValue(k))]);
  });
  all.forEach((el, i) => {
    if (said[i] === "gone") { el.remove(); return; }
    said[i]?.forEach(([k, v]) => { if (v && v !== "normal") el.setAttribute(k, v); });
    for (const name of ["class", "role", "tabindex", "aria-label", "style"]) el.removeAttribute(name);
  });
  const out = new XMLSerializer().serializeToString(svg);
  box.remove();
  return out;
}
// A drawing's box, off its viewBox, and the drawing stood at x and y, w wide.
export const boxOf = (svg) => /viewBox="([^"]*)"/.exec(svg)[1].split(/[\s,]+/).map(Number);
export const stand = (svg, x, y, w, h) => svg.replace(/^\s*<svg\b[^>]*>/, (open) =>
  `<svg xmlns="http://www.w3.org/2000/svg" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="${/viewBox="([^"]*)"/.exec(open)[1]}"${/overflow="visible"/.test(open) ? ' overflow="visible"' : ""}>`);
