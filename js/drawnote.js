/* The dice's card: a picture of what they dealt, tucked under the corner of the card that explains it.

   Most deals already own a picture (a challenge's wax seal, a zine's cover, an album's print, the Ruthless stamp) and wear
   that one, handed in by app.js. These are the three that had none, plus the two that need cutting down to a card's corner.
   Pure strings, no state. They are objects with fixed colours, so a page of them stays paper at night. */
const INK = "#2b2722", PEN = `stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body, box = "0 0 88 88") => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/* A classic game: the page it is played on, with a word swiped in the difficulty's own highlighter. The colours are the
   difficulty tabs' washes (--tab-wash and --tab-grad in styles.css) and NOT MODE_COLORS, the Records page's older list, which
   has Ultra grey and Lyricist lavender. */
export const TAB_INK = {
  relaxed: "103,150,190", easy: "133,173,96", medium: "240,185,50", hard: "202,92,74", ultra: "122,98,182", lyricist: "212,108,152",
};
export const pageArt = (mode) => svg(
  `<path d="M15 5.4 73.4 4 75 82.6 16.4 84Z" fill="#f5efe1" ${PEN}/>` + line("M26.4 5.6 27.8 83.2", 1.4, "#d79e97") +
  [17, 27.5, 59.5, 69, 78].map((y, i) => line(`M17.4 ${y} 73.4 ${(y - 1 + (i % 2) * 0.3).toFixed(1)}`, 0.8, "#d3cdc0")).join("") +
  `<path d="M29.4 35.6Q42 31.8 55 33 66 31.6 72 33.4L71.4 39 72.8 50.6Q58 53.6 44 52 35 54 30.2 52.4L31 45Z" fill="rgba(${TAB_INK[mode] || TAB_INK.medium},.68)"/>` +
  `<text x="50" y="50" text-anchor="middle" font-family="Caveat" font-weight="700" font-size="23.5" fill="${INK}" transform="rotate(-3 51 44)">gold</text>` +
  line("M32 69.2 62 68.4", 1.9, INK));

// Infinite: the lives you get, three hearts or the one.
const HEART = "M0 13.4C-6.4 8.6-14.6 2.4-14.4-5-14.2-11.6-6.2-14.4-.2-7.4 5.2-14.6 14-11.8 14.2-5.2 14.4 2.2 6.8 8.4 0 13.4Z";
const heart = (x, y, s, turn, c) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">` +
  `<path d="${HEART}" fill="${c}" stroke="${INK}" stroke-width="${(1.8 / s).toFixed(2)}" stroke-linejoin="round"/>` +
  `<path d="M-10.6-4.6C-10.4-7.4-8.4-9-6-8.8" fill="none" stroke="#f0b3aa" stroke-width="${(2.4 / s).toFixed(2)}" stroke-linecap="round"/></g>`;
export const heartsArt = (lives) => svg(lives === 1 ? heart(44, 45, 2.5, -5, "#a8322e")
  : heart(25, 31, 1.42, -16, "#8f2b28") + heart(61, 29, 1.46, 13, "#c0544c") + heart(44, 59, 1.6, -3, "#a8322e"));

// The daily: the front page's ticket, down to its date panel and its stub.
export const ticketArt = ({ month, day, dow }) => svg(
  `<path d="M2 2H68V64H2V41A8 8 0 0 0 2 25Z" fill="#e7e0d0"/><path d="M68 2H102V25A8 8 0 0 0 102 41V64H68Z" fill="#9b2e2a"/>` +
  `<path d="M68 5V63" stroke="#fbf3df" stroke-width="2.2" stroke-dasharray=".1 5" stroke-linecap="round"/>` +
  `<path d="M13 7H63V59H13Z" fill="none" stroke="#2f2820" stroke-opacity=".38"/>` +
  `<g text-anchor="middle" font-family="Courier Prime" font-weight="700">` +
  `<text x="39" y="19" font-size="10" letter-spacing="2" fill="#a8322e">${month}</text>` +
  `<text x="37" y="44" font-family="Caveat" font-size="32" fill="#3a3630">${day}</text>` +
  `<text x="39" y="56" font-size="9" letter-spacing="2" fill="#605b53">${dow}</text>` +
  `<text transform="translate(88 33) rotate(90)" font-size="11.5" letter-spacing="2" fill="#f7ead0">START</text></g>`, "0 0 104 66");

// A guest: their shelf pass, without the strap, the song count or the stub, none of which reads this small.
export const passArt = (ink, nameHTML, starSVG) =>
  `<span class="guest-pass" style="--g-deep:${ink.deep};--g-accent:${ink.accent};--g-pen:${ink.pen}"><span class="guest-slot"></span>` +
    `<span class="guest-print"><span class="guest-band">guest${starSVG}</span><span class="guest-face">` +
      `<span class="guest-name">${nameHTML}</span>` +
      `<span class="guest-ticks">${ink.ticks.map((c) => `<i style="background:${c}"></i>`).join("")}</span></span></span></span>`;
