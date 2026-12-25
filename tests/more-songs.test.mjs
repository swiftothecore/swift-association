import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { CHALLENGES, MODES, STUDIO_ALBUMS, NON_ALBUM_TRACKS } from "../js/config.js";
import { wordRegex } from "../js/match.js";
import { escapeHtml } from "../js/util.js";

// A small catalogue where every song sings the word, but only two titles do. Deal the page
// with the game's real filters so the link has to explain what those filters actually removed.
const songs = [
  ["Change", "Fearless"], ["Fifteen", "Fearless"], ["Hey Stephen", "Fearless"],
  ["Everything Has Changed", "Red"], ["Starlight", "Red"], ["State Of Grace", "Red"],
  ["Red", "Red"], ["Innocent", "Speak Now"], ["Back To December", "Speak Now"],
].map(([title, album]) => ({ title, album }));

function page(id, options = {}) {
  const challenge = CHALLENGES.find((c) => c.id === id);
  const env = {
    gameType: challenge ? "challenge" : id, currentChallenge: challenge, currentMode: MODES.medium,
    round: 0, forcedFirstWord: "change", usedWords: [], tourSetlist: ["Red"], focusAlbum: "Red",
    perkNoTitleOff: false, devilNoTitle: false, devilShortOnly: false, devilBannedAlbums: [],
    devilBannedInitials: [], chainLetter: "S", impostorRuleActive: () => false,
    commonRuleActive: () => false, bothRuleActive: () => false, isWildcardRound: () => false,
    effectiveStrict: () => false, wordRegex, shuffle: (list) => list,
    songsContainingWord: () => songs,
    validSongs: (word, strict, noTitle) => songs.filter((s) => !noTitle || !wordRegex(word, strict).test(s.title)),
    applyWildcardRound() {
      const rules = env.buildWildcardConstraints();
      env.roundWildcard = env.wildcard.split("+").map((id) => rules.find((r) => r.id === id)).reduce(env.fuseWildcard);
    },
    STUDIO_ALBUMS, NON_ALBUM_TRACKS, activeCorpus: "taylor", moreSongsAllowed: () => true, titleProofActive: () => false,
    moreSongRow: () => "", MORE_EXAMPLES_BATCH: 12, MORE_CHEV: "", CTA_ARROW: "", escapeHtml,
    ...options,
  };
  lift("../../js/app.js", ["advanceRound", "effectiveNoTitle", "titleWordCount", "firstAlphaLetter",
    "maxTitleWordsNow", "devilAllowsSong", "devilSongRestriction", "buildWildcardConstraints",
    "fuseWildcard", "oneVersionEach", "isAlbumAnswer", "albumInWords", "songExclusionReason", "moreSongsLabel", "moreSongsBlock"], env);
  env.advanceRound();
  return env;
}

test("the title rule includes word forms and the link explains each song only once", () => {
  assert.equal(page("classic").moreSongsLabel("change"), "2 more songs with “change” (word in the title)");
  assert.equal(page("album").moreSongsLabel("change"),
    "6 more songs with “change” (5 not on Red · 1 with the word in the title)");
  assert.equal(page("on-tour").moreSongsLabel("change"), "5 more songs with “change” (not on Red)");
});

test("the chain names the letter that applied before the answer advanced it", () => {
  const env = page("wrapped-chain");
  env.chainLetter = "T";
  assert.match(env.moreSongsLabel("change"), /start with S\)/);
  assert.equal(page("wrapped-chain", { chainLetter: "" }).moreSongsLabel("change"), "");
});

test("both title limits and all answer restrictions on Devil's Path explain their exclusions", () => {
  const short = CHALLENGES.find((c) => c.id === "short-title");
  assert.match(page(short.id).moreSongsLabel("change"), /two words/);
  assert.match(page(short.id, { currentChallenge: { ...short, ...short.hard } }).moreSongsLabel("change"), /one word/);
  for (const [options, reason] of [
    [{ devilNoTitle: true }, /word in the title/],
    [{ devilShortOnly: true }, /two words/],
    [{ devilBannedAlbums: ["Red"] }, /Red/],
    [{ devilBannedInitials: ["T", "S"] }, /T or S/],
  ]) assert.match(page("devils-path", options).moreSongsLabel("change"), reason);
});

test("every Wildcard filter explains itself, including stacked rules and display effects", () => {
  const label = (wildcard) => page("wildcard", { wildcard }).moreSongsLabel("change");
  for (const [id, reason] of Object.entries({
    oneword: /one-word/, twoword: /two-word/, long: /three words/, vowel: /vowel/,
    consonant: /consonant/, notitle: /word in the title/, titleword: /without the word/, album: /not on Fearless/,
  })) assert.match(label(id), reason, id);
  assert.equal(label("scramble"), "");
  assert.equal(label("notitle+vanish"), label("notitle"));
  assert.equal(label("notitle+album"), "7 more songs with “change” (2 with the word in the title · 5 not on Fearless)");
});

test("partial answers count as already shown, and title-only and guest pages have no search link", () => {
  const env = page("double-trouble");
  const rest = env.currentSongs.slice(1);
  const html = () => env.moreSongsBlock(rest, rest.slice(0, 3), "change");
  assert.match(html(), /aria-label="2 more songs with “change” \(word in the title\), in Swift to the Lyric"/);
  env.titleProofActive = () => true;
  assert.doesNotMatch(html(), /more-songs-all/);
  env.titleProofActive = () => false;
  env.activeCorpus = "guest";
  assert.doesNotMatch(html(), /more-songs-all/);
});
