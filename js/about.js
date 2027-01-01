// The About page: what the game is, in words, for somebody who has never seen it. Pure, and written once for two readers:
// app.js draws it in the notebook, and .github/build/links.mjs prints it into the page at /about, which is the one address of
// the game's (bar the front page) that a search engine can list. Its numbers are the game's own, so they can't go stale.
// How to play teaches, card by card; this only says what there is, so the two never explain the same thing twice.
import { CHALLENGES, MODES, MODE_ORDER, TOTAL_ROUNDS } from "./config.js";
import { verdictMark } from "./verdictmark.js";

export const ABOUT_TITLE = "About the Taylor Swift Song Association Game";
export const ABOUT_DESC = `What Swift to the Song Association is: a free Taylor Swift lyric game with a Daily Challenge, six difficulties, and ${CHALLENGES.length} challenges. See which songs count.`;

const LEVELS = {
  relaxed: "No clock, and hints if you get stuck.",
  easy: "Common words.",
  medium: "",
  hard: "Rarer words.",
  ultra: "The rarest words, and no suggestions.",
  lyricist: "Type a lyric line, not a title.",
};
const WAYS = [
  ["Classic", `${TOTAL_ROUNDS} words, at any difficulty. Start here.`],
  ["Daily Challenge", "The same 13 words for everybody, new each day. You get one go."],
  ["Infinite", "Keep naming songs until you run out of lives."],
  ["Album Focus", "Every answer comes from one album."],
  ["Challenges", `${CHALLENGES.length} games that bend the rules. Unlock more as you play.`],
  ["Ruthless Game", "A song’s lyrics appear one word a second. Name it as fast as you can."],
  ["Bonus games", "Quick lyric puzzles and track list quizzes."],
  ["Guest shelf", "The same game with other artists’ songs, including Olivia Rodrigo, Sabrina Carpenter, and Beyoncé."],
];
const ASKED = [
  ["Is it free?", "Yes. There’s no account and nothing to download. It runs in your browser on a phone or a computer, and your progress is saved on that device. Once it has loaded, it works offline too."],
  ["Which songs count?", "Nearly 300 Taylor Swift songs: all twelve studio albums, the vault tracks, holiday songs, soundtrack songs, collaborations, and a few unreleased songs."],
  ["Does it have to be the exact word?", "No. The same word with a different ending counts too, so a song that sings “loved” works for “love”."],
  ["What if I only know the lyric?", "Type the line with the word in it. That works on every difficulty."],
  ["Can I play with friends?", "Yes. Finish a Classic game and you can send a friend the same 13 words. You can also compare Daily Challenges."],
  ["Where can I look up a lyric?", `<a href="/search/">Swift to the Lyric</a> searches every line of every Taylor Swift song in the game. You can also <a href="/words/">browse the words, A to Z</a>.`],
  ["Is this an official Taylor Swift game?", `No, it’s made by a fan. If something looks wrong or you have an idea, <a href="/feedback/">tell me here</a>.`],
];

const section = (title, body) => `<section class="about-sec"><h3 class="about-head">${title}</h3>${body}</section>`;
const list = (rows) => `<dl class="about-list">${rows.map(([name, what]) => `<div class="about-row"><dt>${name}</dt><dd>${what}</dd></div>`).join("")}</dl>`;

/* The game shown rather than told: a word in the prompt's own hand, and under it the line a right answer writes. The welcome
   card opens on the same one. */
export const exampleHTML = () =>
  `<div class="fr-demo" role="img" aria-label="You'll see a word, like golden. Name a Taylor Swift song that has it somewhere in the lyrics, like Daylight.">` +
    `<div class="fr-demo-word" aria-hidden="true"><span class="word">golden</span></div>` +
    `<p class="vw-say good fr-demo-say" aria-hidden="true">${verdictMark("good")}<span class="vw-title">Daylight</span> ` +
      `<span class="vw-verb">sings</span> <mark class="vw-word"><span>golden</span></mark></p>` +
  `</div>`;

/* `play` is the way into the game, under the opening and again at the foot: its own button in the notebook, a plain link where
   there is no game yet. */
export function aboutHTML(play) {
  return `<p class="about-lead">A free Taylor Swift song association game. You get a word, and you type the name of one of her songs with that word in its lyrics.</p>` +
    exampleHTML() +
    `<p>If you know ELLE’s Song Association videos, it’s the same idea with one artist, and you don’t have to sing.</p>` +
    `<div class="about-play">${play}</div>` +
    section("Ways to play", list(WAYS)) +
    section("Difficulties", `<p>The time is for each word.</p>` +
      list(MODE_ORDER.map((id) => [MODES[id].label, [MODES[id].seconds ? `${MODES[id].seconds} seconds.` : "", LEVELS[id]].filter(Boolean).join(" ")])) +
      `<p class="about-rule">On Relaxed and Easy, the word can be in the song’s title. On Normal, Hard, and Ultra, it can’t.</p>`) +
    section("Questions", ASKED.map(([q, a]) => `<h4 class="about-q">${q}</h4><p class="about-a">${a}</p>`).join("")) +
    `<div class="about-play">${play}</div>`;
}
