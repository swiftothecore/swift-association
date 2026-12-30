/* ---------- The count's dots ----------
   "twenty-one songs do", and then the twenty-one songs: one dot per song that holds the page's
   word, in discography order, in its album's colour. Pure: it is handed the songs, the whole
   corpus in order, a colour for a song and the width it may take, and hands back an <svg>.
   The board this was picked from is scripts/ui/song-count-dots.html (option A), and the
   overflow from scripts/ui/song-count-dots-overflow.html (option 4).

   TWO SHAPES, ONE RULE. While the dots fit on the label's line they are a STRIP, each one as
   big as its song is long (lyric word count; the corpus carries no runtimes), with area rather
   than diameter carrying the length. A word like "love" holds well over a hundred songs, and a
   strip of those either wraps into a wall or shrinks to dust, so past one line the drawing
   turns into TRACKLISTS: every album that holds the word prints its whole running order as a
   block of faint rings, and inks the songs that sing it. The size gives way to the proportion,
   which is the true thing at that count ("nearly all of Red"), and the block can never be
   wider than the catalogue, so it is laid out to the width it is given (more rows when the
   page is narrow) instead of hoping it fits. Discography order holds in both shapes.

   Every dot is a flat circle of one colour, nudged a hair off the grid by a seeded hand so a
   row reads as placed ink rather than a chart, and the same word always draws the same way. */

import { mulberry32, fnv1a } from "./util.js";

const GAP = 2;              // between strip dots
const R_LO = 1.8, R_HI = 5.2;
const NAMED_PAD = 1.4;      // extra room either side of a ringed dot
const STRIP_H = 2 * R_HI + 1;
const TL_R = 1.7;           // a tracklist cell's dot
const TL_P = 4.3;           // its pitch
const TL_ALBUM_GAP = 4;     // between one album's block and the next
const TL_ROWS_MIN = 3, TL_ROWS_MAX = 12;

const wordCounts = new WeakMap();
function words(song) {
  let cached = wordCounts.get(song);
  if (!cached || cached.lyrics !== song.lyrics) {
    cached = { lyrics: song.lyrics, count: (song.lyrics.match(/\S+/g) || []).length };
    wordCounts.set(song, cached);
  }
  return cached.count;
}

function hand(seed) {
  const r = mulberry32(fnv1a(seed));
  return (amp) => (r() - 0.5) * amp;
}

// `tip` arrives escaped for an attribute. It goes on data-tip, the game's own bubble, and not
// on an SVG <title>, which the browser would show as its grey native tooltip. A `named` dot is
// one the player wrote on this page, ringed in ink on the dot itself (not a second circle), so
// the ring travels with it when the dots are tipped out.
// `night`, when there is one, is a second ink for the dark page: CSS picks, so a dot already drawn turns with it.
const inks = (day, night) => `--a:${day}${night ? `;--n:${night}` : ""}`;
function circle(cx, cy, r, fill, j, tip, named = false, night = "") {
  return `<circle${named ? ` class="cd-named"` : ""} cx="${(cx + j(0.6)).toFixed(2)}" cy="${(cy + j(0.8)).toFixed(2)}"` +
    ` r="${(r * (1 + j(0.12))).toFixed(2)}" fill="${fill}" style="${inks(fill, night)}" data-tip="${tip}"/>`;
}

// Group a corpus into its albums, keeping both the album order and each running order.
function albumsOf(corpus) {
  const groups = [], at = new Map();
  for (const s of corpus) {
    if (!at.has(s.album)) { at.set(s.album, groups.length); groups.push({ album: s.album, songs: [] }); }
    groups[at.get(s.album)].songs.push(s);
  }
  return groups;
}

const tracklistWidth = (groups, rows) =>
  groups.reduce((w, g) => w + Math.ceil(g.songs.length / rows) * TL_P + TL_ALBUM_GAP, -TL_ALBUM_GAP);

/* Lay the dots for `hits` out in `width` px, or as narrowly as they go. `fallbackWidth` is the
   room on a line of their own, for when even the tallest tracklist won't fit beside the label.
   Returns { svg, below }: `below` says the drawing wants its own line under the label.
   `named` (optional) says which of the hits the player wrote on this page, which are ringed. */
export function countDots(hits, corpus, { width, fallbackWidth, colour, night = () => "", title, seed, named = () => false }) {
  if (!hits.length || !corpus.length) return { svg: "", below: false };
  const order = new Map(corpus.map((s, i) => [s, i]));
  const sorted = hits.filter((s) => order.has(s)).sort((a, b) => order.get(a) - order.get(b));
  const j = hand(seed);

  const lens = corpus.map(words);
  const lo = Math.min(...lens), span = Math.max(1, Math.max(...lens) - lo);
  const radius = (s) => R_LO + (R_HI - R_LO) * Math.sqrt((words(s) - lo) / span);
  const radii = sorted.map(radius);
  // A ringed dot is given a little more room either side, so its ring never touches the next.
  const pad = sorted.map((s) => (named(s) ? NAMED_PAD : 0));
  const stripW = radii.reduce((w, r, i) => w + 2 * r + GAP + 2 * pad[i], -GAP);

  if (stripW <= width) {
    let x = 0, out = "";
    sorted.forEach((s, i) => {
      const r = radii[i];
      x += pad[i];
      out += circle(x + r, STRIP_H / 2, r, colour(s), j, title(s, words(s)), named(s), night(s));
      x += 2 * r + GAP + pad[i];
    });
    return { svg: wrap(Math.ceil(stripW + 1), STRIP_H, out), below: false };
  }

  const held = new Set(sorted);
  const groups = albumsOf(corpus).filter((g) => g.songs.some((s) => held.has(s)));
  let rows = TL_ROWS_MIN, below = false;
  while (rows < TL_ROWS_MAX && tracklistWidth(groups, rows) > width) rows++;
  if (tracklistWidth(groups, rows) > width) {
    below = true;
    rows = TL_ROWS_MIN;
    while (rows < TL_ROWS_MAX && tracklistWidth(groups, rows) > fallbackWidth) rows++;
  }
  // A shelf still too wide for a line of its own (the lineup's, on a common word) carries on along the next.
  let x = 0, y = 0, wide = 0, out = "";
  for (const g of groups) {
    const across = Math.ceil(g.songs.length / rows) * TL_P;
    if (below && x && x + across > fallbackWidth) { x = 0; y += rows * TL_P + TL_ALBUM_GAP; }
    wide = Math.max(wide, x + across);
    g.songs.forEach((s, i) => {
      const cx = x + Math.floor(i / rows) * TL_P + TL_R + 0.5;
      const cy = y + (i % rows) * TL_P + TL_R + 0.5;
      out += held.has(s)
        ? circle(cx, cy, TL_R, colour(s), j, title(s, words(s)), named(s), night(s))
        : `<circle class="cd-rest" cx="${cx}" cy="${cy}" r="${TL_R - 0.4}" stroke="${colour(s)}" style="${inks(colour(s), night(s))}"/>`;
    });
    x += across + TL_ALBUM_GAP;
  }
  return { svg: wrap(Math.ceil(wide + 1), y + rows * TL_P + 1, out), below };
}

function wrap(w, h, inner) {
  return `<svg class="count-dots" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inner}</svg>`;
}

/* ---------- How they arrive: tipped out and filed ----------
   The dots spill out of the label in a loose heap, out of order, then each rolls to its own
   place in the discography: the songs are seen before the shape, and the shape sorts itself
   out of them. Picked from scripts/ui/count-dots-arrive.html (option 4) and run about 15%
   quicker than the board. The heap is seeded off the word, so a word always spills the same
   way. On a tracklist the faint rings are only pencilled in once the inked dots are mostly
   home, so the empty slots don't sit waiting before anything has arrived. The caller skips
   this under reduced motion; the drawing is complete without it. */
export function tipOutCountDots(svg, seed) {
  if (!svg || typeof svg.animate !== "function") return;
  const r = mulberry32(fnv1a(`tip:${seed}`));
  const w = +svg.getAttribute("width"), h = +svg.getAttribute("height");
  const heapW = Math.min(60, w * 0.3);
  for (const c of svg.querySelectorAll("circle")) {
    if (c.classList.contains("cd-rest")) {
      c.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 550, duration: 255, fill: "both", easing: "ease-out" });
      continue;
    }
    const x = +c.getAttribute("cx"), y = +c.getAttribute("cy");
    const hx = w * 0.08 + r() * heapW - x, hy = (r() - 0.5) * (h + 14) - (y - h / 2);
    c.animate([
      { transform: `translate(${-x - 10}px, ${hy}px) scale(.4)`, opacity: 0 },
      { transform: `translate(${hx}px, ${hy}px) scale(1)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${hx}px, ${hy}px)`, offset: 0.45 },
      { transform: "translate(0, 0)" },
    ], { delay: r() * 170, duration: 935 + r() * 255, fill: "both", easing: "cubic-bezier(.35,0,.25,1)" });
  }
}

/* ---------- What is still hiding (the Songbook) ----------
   The count's dots turned on the player: one dot per song they have never named, in its
   album's colour, grouped into a block per album in discography order. The meter above
   already shows what was found, so only the gaps are drawn and a finished album drops out.
   Every dot carries its own bubble (`tip(song, group)`), widened for the pointer by a clear
   stroke, and its album's block carries the click: a transparent rect behind the block holds
   `data-album`. The block holds the ink a second time as --alb, for the night page to lift
   (.cg-album in styles.css). A few songs make one row; more take rows until the blocks fit
   `width`, and past GL_ROWS_MAX the albums carry on along another line instead. A screen reader
   is given none of it: the count and each album's own band say the same in words, and the blocks
   came across as a run of nameless groups. */
const GL_R = 3, GL_P = 8.4, GL_GAP = 9, GL_ROWS_MAX = 8, GL_LINE = 13;   // GL_LINE stands between one line of albums and the next
const glanceWidth = (groups, rows) =>
  groups.reduce((w, g) => w + Math.ceil(g.songs.length / rows) * GL_P + GL_GAP, -GL_GAP);

// Where even that is too wide (a phone, with most of a catalogue hiding), the rows are the ones that leave the whole
// drawing shortest. Squeezed onto one line, the dots shrank and stood in a hole.
const glanceTall = (groups, rows, width) => {
  let x = 0, lines = 1;
  for (const g of groups) {
    const across = Math.ceil(g.songs.length / rows) * GL_P;
    if (x && x + across > width) { x = 0; lines++; }
    x += across + GL_GAP;
  }
  return lines * (rows * GL_P + GL_LINE);
};
const glanceWrapped = (groups, width) => {
  let best = 2;
  for (let rows = 3; rows <= GL_ROWS_MAX; rows++) if (glanceTall(groups, rows, width) < glanceTall(groups, best, width)) best = rows;
  return best;
};

export function catalogueDots(missing, corpus, { width, colour, tip, seed }) {
  const held = new Set(missing);
  const groups = albumsOf(corpus)
    .map((g) => ({ album: g.album, all: g.songs, songs: g.songs.filter((s) => held.has(s)) }))
    .filter((g) => g.songs.length);
  if (!groups.length) return "";
  const j = hand(seed);
  let rows = 1;
  while (rows < GL_ROWS_MAX && glanceWidth(groups, rows) > width) rows++;
  if (glanceWidth(groups, rows) > width) rows = glanceWrapped(groups, width);
  const h = Math.ceil(rows * GL_P);
  let x = 0, y = 0, wide = 0, out = "";
  for (const g of groups) {
    const cols = Math.ceil(g.songs.length / rows);
    if (x && x + cols * GL_P > width) { x = 0; y += rows * GL_P + GL_LINE; }
    const ink = colour(g.album);
    let dots = "";
    g.songs.forEach((s, i) => {
      const cx = x + Math.floor(i / rows) * GL_P + GL_P / 2;
      const cy = y + (i % rows) * GL_P + GL_P / 2;
      dots += `<circle cx="${(cx + j(0.5)).toFixed(2)}" cy="${(cy + j(0.6)).toFixed(2)}" r="${(GL_R * (1 + j(0.1))).toFixed(2)}" fill="${ink}" data-tip="${tip(s, g)}"/>`;
    });
    out += `<g class="cg-album" style="--alb:${ink}" data-album="${g.album.replace(/"/g, "&quot;")}">` +
      `<rect class="cg-hit" x="${x - GL_GAP / 2}" y="${(y - 3).toFixed(1)}" width="${cols * GL_P + GL_GAP}" height="${h + 6}"/>${dots}</g>`;
    x += cols * GL_P + GL_GAP;
    wide = Math.max(wide, x - GL_GAP);
  }
  const w = Math.ceil(wide), tall = Math.ceil(y + rows * GL_P);
  return `<svg class="cat-glance" width="${w}" height="${tall}" viewBox="0 0 ${w} ${tall}" aria-hidden="true">${out}</svg>`;
}
