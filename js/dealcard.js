/* What the dice's card says about each thing they can deal: one sentence of rule, the terms that are not a difficulty's own, and
   the ink the card is written in. Pure words and numbers, no state. A challenge is not here, because it already has all three
   (its `desc`, its `win` and its levers), and the card for one is its own briefing.

   The card's job is that nobody is caught out by page one. So every sentence says what the page will show you and what it wants
   back, and anything with a clock, a penalty, or a last life says so before it is running. */

const CLASSIC = {
  relaxed: "Each page gives you a word. Name a song that sings it, and take as long as you need.",
  easy: "Each page gives you a word. Name a song that sings it. Sometimes the word is sitting right there in the title.",
  medium: "Each page gives you a word. Name a song that sings it, as long as the word isn't in the title.",
  hard: "Rarer words and a shorter clock. Name a song that sings each one before the page runs out.",
  ultra: "The rarest words she's ever sung, and nobody's coming to help. Name a song that sings each one.",
  lyricist: "Each page gives you a word. Sing back a line that has it in. A title won't count.",
};
const INFINITE = {
  "3lives": "The pages never run out, but your lives do. Three misses and it's over.",
  sudden: "The pages never run out. The first one you miss ends it.",
};
// Two of the shelf's own blurbs talk about the shelf: a corner to turn, and a record to pick, which the dice have already picked.
const BONUS = {
  "spot-the-slip": "One word in the lyric has been swapped for an impostor. Catch it before the clock runs out.",
};
const OPENS_AT = {
  "from-the-top": "the very first word", "verse-2": "the second verse", chorus: "the chorus",
  bridge: "the bridge", "pre-chorus": "the pre-chorus", "post-chorus": "the post-chorus",
};

export function dealBody(entry, { blurb = "", pageNext = 0, album = null } = {}) {
  switch (entry.cat) {
    case "difficulty": return CLASSIC[entry.mode];
    case "infinite": return INFINITE[entry.variant];
    case "album": return "Every word comes from this album, and so does every answer. A song from any other one won't count.";
    case "guest": return "Every word and every answer comes from this catalogue. Taylor's sitting this one out.";
    case "bonus": if (entry.album) return `Write out all of ${entry.album === "Taylor Swift" ? "her debut album" : entry.album} in order, from track one to the last. The only way past track nine is to know track nine.`;
      return BONUS[entry.bonus] || blurb;
    case "ruthless": return `The song writes itself out a word at a time, starting from ${OPENS_AT[entry.lens]}. Name it as soon as you know it.`;
    case "daily": return pageNext ? `You left today's open on page ${pageNext}. Pick it up where you stopped.`
      : `The same 13 words ${entry.friends > 1 ? "your friends had" : entry.friends ? "your friend had" : "for everyone today"}, and you only get one go at them.`
        + (album ? ` They all come from ${album}. Any of her songs can answer them.` : "");
    default: return "";
  }
}

// How a zine is answered, which is the thing a blurb leaves out and a hand needs to know first.
const BONUS_HOW = {
  "spot-the-slip": "tap the wrong word", "then-what": "tap your answer", "only-here": "tap your answer", "aaron-or-jack": "tap your answer",
  "who-held-the-pen": "tap your answer", nashville: "tap your answer", "sing-it-back": "type the missing word",
  "track-by-track": "type the titles, no suggestions",
};
export function bonusDealTerms(g, { pages, seconds }) {
  const how = BONUS_HOW[g.id] || "type the title, with suggestions";
  if (g.timed) return ["one clock for the whole album", how, "lowest time wins"];
  return [`${pages} pages`, `${seconds}s a page`, how, ...(g.points ? [`up to ${g.points} points a page`] : [])];
}
export const ruthlessDealTerms = ({ pages, penalty }) =>
  [`${pages} pages`, "a new word every second", "type the title, with suggestions", `giving up a page adds ${penalty}s`];

/* The goal line, whose first figure gets the pen loop. A best on this exact game always wins, because it is the number you are
   about to be measured against; without one the line says what a run is, or what beating it takes. */
export function dealGoal({ best = null, unit = "", first }) {
  return best == null ? first : `Your best is ${best}${unit}.`;
}

// The day ink of each kind of card. The caller darkens it until it reads on the paper, and again for the night page.
const CLASSIC_INK = { relaxed: "#3f749c", easy: "#5d7f3a", medium: "#9a6c0c", hard: "#a83c2b", ultra: "#63499f", lyricist: "#ad4478" };
export function dealInk(entry, { album, guest, tint } = {}) {
  return { difficulty: CLASSIC_INK[entry.mode], infinite: "#a8322e", album, guest, bonus: tint, ruthless: "#8c2425", daily: "#9b2e2a" }[entry.cat] || "";
}
