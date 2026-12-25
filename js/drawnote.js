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

/* Infinite: the lives you get, three hearts or the last one, already cracked. Each is cut out with a paper edge, so where they
   overlap one is plainly in front, and is modelled in flat tones of its own red (a shaded side, a lit shoulder) with an outline
   in the darkest of them. The first set were one squat blob three times over, outlined in black with a white dash for a shine. */
const HEART = "M0-10.4C-2.8-18.4-10.8-22.6-18-19.2-26.4-15.2-27.6-4.8-20.8 3.8-15.2 10.8-5.6 16.4-.4 25.6 4.6 16.8 14.6 11.2 20.6 3.6 27.2-4.8 26.2-15.8 18.2-19.4 10.8-22.6 3-18.6 0-10.4Z";
const heart = (x, y, s, turn, [base, shade, lit, edge], extra = "", outline = HEART) => {
  const w = (n) => (n / s).toFixed(2);
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" stroke-linejoin="round" stroke-linecap="round">` +
    `<path d="${HEART}" fill="#fbf6ea" stroke="#fbf6ea" stroke-width="${w(6.4)}"/><path d="${HEART}" fill="${base}"/>` +
    `<path d="M18.2-19.4C26.2-15.8 27.2-4.8 20.6 3.6 14.6 11.2 4.6 16.8-.4 25.6-3 21-6.8 17.2-10.6 13.8 3.8 13.4 19.4-.6 18.2-19.4Z" fill="${shade}"/>` +
    `<path d="M-20.4-6.2C-21.4-12.4-17-17.2-10.8-16.8-14.8-14.2-16.6-11-16.4-6.4-16.6-4-20-3.8-20.4-6.2Z" fill="${lit}"/>` +
    `<path d="M5.6-13.6C7.6-16 10-17 12.6-16.8 10.6-15.4 9.2-13.8 8.2-11.8 7.2-10.4 4.8-11.8 5.6-13.6Z" fill="${lit}"/>${extra}` +
    `<path d="${outline}" fill="none" stroke="${edge}" stroke-width="${w(1.7)}"/></g>`;
};
const REDS = [["#c5403c", "#9c2a2c", "#eda093", "#551519"], ["#a62c31", "#7f1c24", "#da7f78", "#430f15"], ["#d8635a", "#b2413d", "#f6bdb0", "#651d1e"]];
// The last one has split from the cleft down and stopped. The crack is part of its outline, so the pen never breaks at the top.
const GAP = "L-.4-5 5 .2-1 6.6 1.2 14.4-4.6 6.8 .4 .4-5.4-4.6";
const SPLIT = HEART.replace("M0-10.4C-2.8-18.4-10.8-22.6-18-19.2", "M-2.6-15.2C-6-20-12-22-18-19.2").replace(" 10.8-22.6 3-18.6 0-10.4Z", " 12-22 5.8-19.6 2.6-15.2" + GAP + "Z");
const crack = `<path d="M-2.6-15.2 0-15.6 2.6-15.2${GAP}Z" fill="#fbf6ea"/>`;
export const heartsArt = (lives) => svg(lives === 1 ? heart(44, 42.5, 1.5, -6, REDS[0], crack, SPLIT)
  : heart(22.8, 28.6, 0.88, -17, REDS[1]) + heart(66.4, 27.6, 0.84, 15, REDS[2]) + heart(45, 53.4, 1.14, -4, REDS[0]));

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
