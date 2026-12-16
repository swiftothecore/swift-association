// Keepsake polaroids, the collectible photo set: who they are, without their pictures.
// Each entry: { id, name, sub, how }, plus `art` once js/polaroids.js has loaded.
//   id   — kebab-case handle, matches the unlock trigger and the KEEPSAKES store key.
//   name — the polaroid's own lowercase caption (main line); also the toast subject.
//   sub  — the second caption line (a lyric/quip), fainter and smaller.
//   how  — what you did to develop it, in the achievement descs' voice. The unlock toast hangs
//          it off a hover tip, so a keepsake that arrives mid-run can explain itself.
//   art  : "" until js/polaroids.js is imported, which fills it in on these same objects.
//
// WHY THE PICTURES LIVE ELSEWHERE. The art is a megabyte of baked riso SVG, and the game needs
// none of it to start: the counts, the nav badge, the unlock triggers and the collection charm
// only ask which ids exist. So this file is imported at load and js/polaroids.js is imported
// when a picture is first wanted (loadPolaroidArt in js/app.js), which keeps the art off a first
// visit's critical path. Anything outside the game that wants the pictures (dev.js, the boards
// under scripts/) imports js/polaroids.js, which re-exports these with their art in place.
// Ordered as the 2026-07-03 design list. POLAROID_BY_ID is the lookup used by earnPolaroid.

export const POLAROIDS = [
  { id: "holiday-house", name: "the holiday house", sub: "sat quietly on that beach", how: "Discover the last great american dynasty", art: "" },
  { id: "paris", name: "paris", sub: "romance is not dead", how: "Finish a Relaxed game", art: "" },
  { id: "starbucks-lovers", name: "starbucks lovers", sub: "got a long list of ex-lovers", how: "Type “starbucks lovers” into any field in the game", art: "" },
  { id: "neighbors-dog", name: "the neighbor's dog", sub: "dyed it key lime green", how: "Sing the key lime green line word-perfect", art: "" },
  { id: "interview-um", name: "i think, for me, um...", sub: "every interview, ever", how: "Time out on three or more pages in one game", art: "" },
  { id: "debutation", name: "debutation", sub: "look what you made me do", how: "Name a debut song and a reputation song in the same game", art: "" },
  { id: "yes-whale", name: "yes, whale!", sub: "- taylor alison swift", how: "Catch the whale when its tail breaks the page", art: "" },
  { id: "cornelia-street", name: "cornelia street", sub: "i rent a place there", how: "Discover Cornelia Street", art: "" },
  { id: "getaway-car", name: "getaway car", sub: "nothing good starts in it", how: "Answer correctly with under a second left", art: "" },
  { id: "seven", name: "seven", sub: "picture me in the trees", how: "Answer seven pages in a row correctly", art: "" },
  { id: "christmas-tree-farm", name: "christmas tree farm", sub: "in my heart", how: "Finish a game in December", art: "" },
  { id: "typewriter", name: "the typewriter", sub: "left at my apartment", how: "Recall a whole verse, word-perfect", art: "" },
  { id: "not-a-lot", name: "not a lot going on", sub: "at the moment", how: "Finish a game on the 22nd", art: "" },
  { id: "hey-kids", name: "hey kids!", sub: "spelling is fun", how: "Sing three word-perfect lyric lines back to back", art: "" },
  { id: "getting-married", name: "getting married!", sub: "your english & gym teachers", how: "Discover every song with “love” in its title", art: "" },
  { id: "no-its-becky", name: "no its becky", sub: "(it was taylor swift)", how: "Flag an impostor word and be right", art: "" },
  { id: "traffic-lights", name: "will it be alright?", sub: "i asked the traffic lights", how: "Take a hint on ten or more pages of one game", art: "" },
  { id: "goat-remix", name: "the goat remix", sub: "i knew you were trouble", how: "Time out and snap a five-answer streak", art: "" },
  { id: "doughphelia", name: "doughphelia", sub: "a fate worse than bread", how: "Discover The Fate of Ophelia", art: "" },
  { id: "stars", name: "stars", sub: "do u like dem", how: "Score a perfect 13/13 on Hard", art: "" },
  { id: "message-in-a-bottle", name: "message in a bottle", sub: "washed up with a secret inside", how: "Catch the bottle drifting past the page", art: "" },
  { id: "blood-moon", name: "blood moonlit", sub: "it must be counterfeit", how: "Beat a dark side between midnight and 5am", art: "" },
  { id: "folklore-cabin", name: "the folklore cabin", sub: "floors creakin' under my step", how: "Discover every song on folklore", art: "" },
  { id: "out-of-the-woods", name: "out of the woods", sub: "are we in the clear yet", how: "Answer with Out of the Woods four games in a row", art: "" },
];

export const POLAROID_BY_ID = Object.fromEntries(POLAROIDS.map((p) => [p.id, p]));
