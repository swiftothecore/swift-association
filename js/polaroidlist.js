// Keepsake polaroids, the collectible photo set: who they are, without their pictures.
// Each entry: { id, name, sub, how }, plus `art` once js/polaroids.js has loaded.
//   id:   kebab-case handle, matches the unlock trigger and the KEEPSAKES store key.
//   name: the polaroid's own lowercase caption (main line); also the toast subject.
//   sub:  the second caption line (a lyric/quip), fainter and smaller.
//   how:  what you did to develop it, in the achievement descs' voice. The unlock toast prints
//          it, so a keepsake that arrives mid-run can explain itself.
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
  { id: "holiday-house", name: "the holiday house", sub: "sat quietly on that beach", how: "Answer with “the last great american dynasty”", art: "" },
  { id: "paris", name: "paris", sub: "romance is not dead", how: "Finish a Relaxed game", art: "" },
  { id: "starbucks-lovers", name: "starbucks lovers", sub: "got a long list of ex-lovers", how: "Type “starbucks lovers” into any field in the game", art: "" },
  { id: "neighbors-dog", name: "the neighbor's dog", sub: "dyed it key lime green", how: "Sing the line about the key lime green dog, word for word", art: "" },
  { id: "interview-um", name: "i think, for me, um...", sub: "every interview, ever", how: "Time out on three or more pages in one game", art: "" },
  { id: "debutation", name: "debutation", sub: "look what you made me do", how: "Name a song from her debut album and one from reputation in the same game", art: "" },
  { id: "yes-whale", name: "yes, whale!", sub: "- taylor alison swift", how: "Catch the whale when its tail breaks the page", art: "" },
  { id: "cornelia-street", name: "cornelia street", sub: "i rent a place there", how: "Answer with “Cornelia Street”", art: "" },
  { id: "getaway-car", name: "getaway car", sub: "nothing good starts in it", how: "Answer correctly with under a second left", art: "" },
  { id: "seven", name: "seven", sub: "picture me in the trees", how: "Get seven pages in a row right", art: "" },
  { id: "christmas-tree-farm", name: "christmas tree farm", sub: "in my heart", how: "Finish a game in December", art: "" },
  { id: "typewriter", name: "the typewriter", sub: "left at my apartment", how: "Recall a whole verse, word-perfect", art: "" },
  { id: "not-a-lot", name: "not a lot going on", sub: "at the moment", how: "Finish a game on the 22nd", art: "" },
  { id: "hey-kids", name: "hey kids!", sub: "spelling is fun", how: "Sing three word-perfect lyric lines back to back", art: "" },
  { id: "getting-married", name: "getting married!", sub: "your english & gym teachers", how: "Name every song with “love” in its title", art: "" },
  { id: "no-its-becky", name: "no its becky", sub: "(it was taylor swift)", how: "Flag a fake word in the Impostor challenge", art: "" },
  { id: "traffic-lights", name: "will it be alright?", sub: "i asked the traffic lights", how: "Take a hint on ten or more pages of one game", art: "" },
  { id: "goat-remix", name: "the goat remix", sub: "i knew you were trouble", how: "Run out of time and break a streak of five", art: "" },
  { id: "doughphelia", name: "doughphelia", sub: "a fate worse than bread", how: "Answer with “The Fate of Ophelia”", art: "" },
  { id: "stars", name: "stars", sub: "do u like dem", how: "Score a perfect 13/13 on Hard", art: "" },
  { id: "message-in-a-bottle", name: "message in a bottle", sub: "washed up with a secret inside", how: "Catch the bottle drifting past the page", art: "" },
  { id: "blood-moon", name: "blood moonlit", sub: "it must be counterfeit", how: "Beat a dark side between midnight and 5am", art: "" },
  { id: "folklore-cabin", name: "the folklore cabin", sub: "floors creakin' under my step", how: "Name every song on folklore", art: "" },
  { id: "out-of-the-woods", name: "out of the woods", sub: "are we in the clear yet", how: "Answer with “Out Of The Woods” four games in a row", art: "" },
];

// The clue to each, for the scrap that hangs on one empty peg a day (cluePeg and keepClueHTML in js/app.js). It says where to
// look, never the whole of how, and never more than a few words of a song. A new polaroid needs its line here.
export const POLAROID_CLUES = {
  "holiday-house": "A house by the sea, and the woman who had it first. Name the song.",
  "paris": "Relax. Finish a game that has no clock.",
  "starbucks-lovers": "What everybody mishears in Blank Space. Type it.",
  "neighbors-dog": "Somebody dyed a dog. Sing that line.",
  "interview-um": "Let the clock win. Then twice more, in the same game.",
  "debutation": "Her first album and her angriest, in one game.",
  "yes-whale": "Something very big comes up for air. Catch it.",
  "cornelia-street": "She rented a place there once. Name the street.",
  "getaway-car": "Leave it to the very last second.",
  "seven": "One folklore song is an age. Get that many in a row.",
  "christmas-tree-farm": "Finish a game in the month of her birthday.",
  "typewriter": "Don’t stop at one line. Sing the whole verse.",
  "not-a-lot": "One song on Red is a date, too. Finish a game on it.",
  "hey-kids": "Sing three lines in a row, and get every word right.",
  "getting-married": "Name every title with that one four-letter word in it. The nice one.",
  "no-its-becky": "One challenge slips in fake words. Catch one.",
  "traffic-lights": "Keep asking for help, page after page.",
  "goat-remix": "Get five in a row, then freeze.",
  "doughphelia": "A girl from Hamlet. Name her song.",
  "stars": "The Hard way, and not one miss.",
  "message-in-a-bottle": "Something is floating past. Catch it.",
  "blood-moon": "Beat a dark side while everybody else is asleep.",
  "folklore-cabin": "Every song on one album. Bring a cardigan.",
  "out-of-the-woods": "The same song, four games running. Are you out yet?",
};

export const POLAROID_BY_ID = Object.fromEntries(POLAROIDS.map((p) => [p.id, p]));
