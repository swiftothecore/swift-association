// Pure constants & data tables. No state, no DOM: safe to import anywhere.

export const TOTAL_ROUNDS = 13;
// The daily ticket's serial: how many days the game has been public. Derived, never
// stored, so the same date carries the same serial for everybody. Launch day is No. 0001.
// The number is in every copied result ("Daily No. 16"), so this date can never move.
export const LAUNCH_DATE = "2026-12-13";    // the day the game went public
export const SERIAL_DIGITS = 4;     // "No. 0001"

/* ---------- The streak mark and its glitter ----------
   A run's correct-in-a-row count, penciled small in the notebook's outer margin below the
   page register, and thrown across the page as that many copies of itself each time an
   answer is locked in. Purely a flourish: nothing here is scored, stored or ranked, and
   `correctStreak` was already being kept for the charms long before this drew anything.

   Two readings carry the number at once. Under about eight you count the scraps; past that
   you cannot, but every scrap is legibly the numeral itself, so the burst gets MORE readable
   as it gets denser rather than less. That handover is the whole idea, which is why the cap
   below throttles the scrap count and never the numeral.

   The ladder is the pencil case, not a rarity table: pencil, graphite, the notebook's own
   era pen, then gold. Two rungs were tried and cut. RED, because red is the miss and a
   reward drawn in the colour that means wrong is a contradiction. HIGHLIGHTER, because a
   wash behind a 20px numeral has no line of text to travel along and comes out a blob, and
   a dozen blobs at a dozen angles read as stickers stuck to the page. */
export const STREAK_FLOOR = 2;    // streaks below this land quietly; a lone "1" is a weak burst
export const STREAK_CAP = 31;     // ceiling on scraps thrown. The numeral keeps climbing past it
export const STREAK_SALT = 0.30;  // share of scraps borrowed from the rung above, so a new tier
                                  // arrives by winning the burst rather than by switching it
export const STREAK_TIERS = [
  { at: 0,  ink: "var(--ink-soft)" },     // pencil
  { at: 6,  ink: "var(--ink)" },          // graphite
  { at: 12, ink: "var(--ink-accent)" },   // the era's own pen: no two notebooks climb alike
  { at: 25, ink: "var(--brand-gold)" },   // gold
];
// Flight. The scrap is two nested elements: the outer carries the outward throw on an ease-out,
// the inner the fall on an ease-in, and the two easings compose into an arc for no per-frame JS.
export const STREAK_THROW = 210;  // px, before the per-scrap jitter
export const STREAK_DROP = 120;   // px of gravity over the flight
export const STREAK_SPIN = 160;   // max degrees of tumble, either way
export const STREAK_MS = 1150;    // flight time, before the per-scrap jitter
export const STREAK_SIZE = 21;    // px, before the per-scrap jitter
export const STREAK_CONE = 200;   // degrees, aimed rightward ACROSS the page. A full 360 throws
                                  // a third of the burst off the left edge onto the desk.
export const RECENT_WINDOW = 5;
// Normal-mode coverage bias: in a Normal (classic · medium) run each draw favours prompt
// words the player hasn't been shown yet, so playing Normal trends toward meeting the whole
// catalogue instead of re-rolling the same familiar words forever. This is how many times
// likelier an un-encountered word is than an already-seen one, per word. A soft nudge, not a
// forced march: early on nearly everything is unseen so it plays like uniform random, and once
// every word has been encountered all weights equalise and it reverts to plain random. Only the
// Normal pool ("normal") reads this; the rarity-tiered modes draw uniformly. See pickWord / pickNovel.
export const NOVELTY_BOOST = 6;
// Normal deals what Hard deals and everything commoner (words a page can answer with at least
// Hard's floor of songs, three on Taylor's catalogue). Relaxed and Lyricist share the pool, as
// they always have (though Relaxed deals Easy's words for a notebook's first games: poolOf), and Custom offers it as a rarity stop. The rarer tail, one- and two-song words, is not cut but held back: each page has this
// chance of being dealt from it, and a run gets at most one such page, so a perfect run is
// never decided by drawing two or three words almost nobody knows. 0.05 is about one tail page
// every other run, close to the rate Normal dealt them at before October 2026's rare-word batch
// tripled the tail. The front page calls the pool "normal words", as the Custom form does: "all words"
// is Custom's name for the pool that deals the tail on any page.
export const NORMAL_TAIL_CHANCE = 0.05;
// On an album's anniversary, the daily challenge draws its prompt words from the words that
// recur across that album's songs. Per round this is the chance of drawing from that album's
// pool, and at 1.0 that is every round: the run already wears the album's colours on all thirteen
// pages, so a partial lean was the odd one out. Only the prompt side is constrained; every song
// in the catalogue stays a legal answer, which is what keeps this from being an Album Focus clone.
// The draw is weighted by distinctiveness. Consumed through the seeded dailyRng so it stays
// identical for everyone on the day. See pickWord / startDaily.
export const DAILY_ALBUM_SKEW = 1.0;
// How many of the anniversary album's own songs must answer a word before it can be an
// anniversary daily page: counted once per song (a remix is not a second answer), under Normal's
// no-title rule, with stem matching both on and off. A hard floor, never relaxed; see
// scoreDailyAlbumPool. __dev.daily.audit() checks it across a century of anniversaries.
export const DAILY_ALBUM_MIN_ANSWERS = 3;
// The first day the anniversary daily leaves out its album's previous anniversary's words (see
// anniversaryPool). Days before it deal with nothing left out, which is where the chain of
// previous anniversaries bottoms out and why no daily already played changes its words. Moving
// it re-deals every anniversary after it, so it stays put.
export const DAILY_ALBUM_SKIP_FROM = "2026-10-29";
// The daily is Normal in everything but its clock: one go a day, on the same words as everybody
// else, so a missed page should mean "I didn't know one" and not "I couldn't type it in time".
// Dated, because a shared result only compares if everyone played that day on the same clock, and
// a daily from before it, reopened from the calendar, still says the ten seconds it was played on.
export const DAILY_SECONDS = 15;
export const DAILY_SECONDS_FROM = "2026-12-24";
// The exponent the anniversary daily's distinctiveness score is raised to when it becomes a draw
// weight (see weightedAlbumWord). Steeper means the album's signature words surface more often at
// the cost of variety between one anniversary and the next. Re-derived against the score's units,
// not carried over from the raw song count this used to weight: across all 12 albums x 5 years,
// exponent 1 lands 27% of the draw in the album's 25 most distinctive words and repeats 1.6 of 13
// words year-to-year; 2 gives 38% / 1.9; 3 gives 49% / 2.5. 3 buys the strongest album character
// for about one extra repeated word a year, which is invisible on a prompt a player meets once
// every 365 days. Word difficulty is flat across all three, so this trades character for variety
// and nothing else. Re-measure with __dev.daily.years if the score changes again. Those figures
// predate DAILY_ALBUM_MIN_ANSWERS: on the narrower three-answer pools (50-132 words), averaged
// over 12 albums x 20 years, exponent 1 repeats 2.4 of 13 words year-to-year, 2 repeats 2.9 and
// 3 repeats 3.6, with folklore, reputation and the debut near 5. Since DAILY_ALBUM_SKIP_FROM
// no word repeats from one anniversary to the next at any exponent, so the measure that is left
// is two anniversaries apart (100 years, all albums): 1 repeats 2.8, 2 repeats 3.3, 3 repeats
// 4.0, and a signature word like reputation's "drama" lands every other year at 3 (44 of 100
// at 2). The narrow pools bound that more than the weighting does, so 3 stays.
export const DAILY_ALBUM_WEIGHT_EXP = 3;

/* ---------- Address-bar routes ---------- */
// The notebook is a single page, but its standing panels each get a URL of their own, so
// /records is a link you can send someone and a place the browser's back button understands.
// Slug -> the `screens` key in app.js that the slug opens. The test for belonging here is that
// the slug never starts a run and never restores run state: landing on one shows a board, and
// the player still has to press play. That takes in the mode boards (Album Focus, Ruthless)
// alongside the shelves, since a board with a play button on it is still a board: /bonus and
// /challenges have one too. What stays out is anything that IS a run: the game screen, a bonus
// board mid-play, a results page.
//
// GitHub Pages has no server-side rewrite, so this list is duplicated, on purpose, in two
// places that cannot import a module: the bounce script in 404.html and the navigation
// branch in sw.js. Add a slug here and it must be added to both, or the deep link 404s. It also
// needs its words for a link card in .github/build/links.mjs, or the site won't publish.
export const PANEL_ROUTES = {
  records: "records",
  charms: "achievements",
  stats: "stats",
  mastery: "mastery",
  challenges: "challenges",
  bonus: "bonus",
  guests: "guests",
  songbook: "songbook",
  "album-focus": "albumfocus",
  ruthless: "ruthless",
  "how-to-play": "howto",
  glossary: "glossary",
  graveyard: "graveyard",
  credits: "credits",
  about: "about",
};

/* The lineup's door. While this is false the all-access laminate hangs on the guest shelf
   stamped "coming soon" and cannot be opened, so no player can reach the felt. Nothing else
   about the mode is switched off: its code, its board and any stored deal are untouched, and
   __dev.lineup.play / __dev.lineup.deal still open the felt for testing. Flip it to true to
   open the mode, and put its line back in README's Standout features. Two charms then need the
   lineup named beside Ruthless as a run that doesn't count: finish-run-in-5-game-types and
   finish-3-game-types-one-day. */
export const LINEUP_OPEN = false;

/* ---------- localStorage keys ---------- */
export const HS_KEY = "swiftSongAssociation.highscores";        // legacy fake-celebrity board (dormant; kept for old backups)
export const RECORDS_KEY = "swiftSongAssociation.records";      // personal best runs per mode: { score, date }[]
export const HISTORY_KEY = "swiftSongAssociation.history";      // chronological log of every finished run (capped)
// The take count: { n, since }, how many runs have ever gone into the history log and the ISO
// time of the first. The records page numbers every run as a take, and it cannot count the log
// itself, because the log is capped and numbering from its oldest row would renumber every take
// the day rows start falling off the end. Seeded from the log the first time it is read.
export const TAKES_KEY = "swiftSongAssociation.takes";
export const LAST_BACKUP_KEY = "swiftSongAssociation.lastBackup"; // the last export, its day and the take count then: { day, takes }
export const STATS_KEY = "swiftSongAssociation.stats";
export const ACH_KEY = "swiftSongAssociation.achievements";
export const DIFF_KEY = "swiftSongAssociation.difficulty";
export const DAILY_KEY = "swiftSongAssociation.daily";
export const DAILY_PROGRESS_KEY = "swiftSongAssociation.dailyProgress";  // in-progress daily run, so a refresh/exit resumes instead of restarting
export const DAILY_BOARD_KEY = "swiftSongAssociation.dailyBoard";
export const DAILY_STREAK_KEY = "swiftSongAssociation.dailyStreak";
export const DAILY_FRIEND_KEY = "swiftSongAssociation.friendBracelet";  // up to four friends’ results a day, as the links they sent, until that day is over (takeFriendFromAddress)
export const DAILY_OWNER_KEY = "swiftSongAssociation.dailyOwner";  // which tab holds today's daily run: see claimDailyRun (storage.js)
// The claim is a heartbeat rather than a flag, so a tab that goes away without releasing frees
// the day by going stale. The TTL sits above a minute on purpose: a backgrounded tab's timers
// are throttled to roughly one tick a minute, and alt-tabbing away is not abandoning a run.
export const DAILY_OWNER_TTL_MS = 120000;  // a claim goes stale this long after its last beat
export const DAILY_OWNER_BEAT_MS = 20000;  // how often a live daily run renews its claim
export const TYPES_KEY = "swiftSongAssociation.typesPlayed";   // { [type]: true }: every game type ever finished, for Hits Different and the breadth rungs above it (see SHELF_TYPES)
export const DAY_TYPES_KEY = "swiftSongAssociation.dayTypes";  // { d: "YYYY-MM-DD", types: {…} }: TODAY's game types only, for A Busy Day Today. One day deep on purpose: the charm asks about a sitting, so yesterday's is dead weight.
// Curious charms found off the game's own page, waiting for it to be opened: { lost, neverSang, nemesis, missed, unsaid }.
// Written by 404.html (as a literal, it cannot import), search/search.js, and a game nobody finished (leaveGrudgesSettled),
// cleared once earned.
export const FOUND_KEY = "swiftSongAssociation.found";
export const OWN_LINKS_KEY = "swiftSongAssociation.ownLinks";   // the last links copied or shared from here (noteOwnLink in app.js)
export const DICE_KEY = "swiftSongAssociation.dicePicks";      // { n }: how many runs the randomiser has dealt you, for the two dice charms
export const TALLY_KEY = "swiftSongAssociation.songTally";     // lifetime per-song/per-word tally: Favourite Song, Songs Discovered, Nemesis Word, I Hate It Here
export const WORD_SONGS_KEY = "swiftSongAssociation.wordSongs"; // which songs have answered which word: { [word]: { [title]: count } }
export const WORD_RECENT_KEY = "swiftSongAssociation.wordRecent"; // the last few songs each word was answered with, oldest first: { [word]: [title, …] }, for Change Of Heart
export const WORD_CAUGHT_KEY = "swiftSongAssociation.wordCaught"; // how many misses a word had against it when it was last answered: { [word]: misses }, which is how the nemesis moves on
export const SETTINGS_KEY = "swiftSongAssociation.settings";   // user preferences (see DEFAULT_SETTINGS)
export const METRICS_KEY = "swiftSongAssociation.metrics";    // lifetime cross-game counters: fastest/avg answer, accuracy, lyric lines, daily totals
export const CHALLENGES_KEY = "swiftSongAssociation.challenges";        // per-challenge progress: { [id]: {unlocked, defeated, attempts, best} }
export const BASE_WIN_KEY = "swiftSongAssociation.baseWin";              // the challenge just beaten, until the next game starts (I Search For Your Dark Side)
export const CHALLENGE_TOKENS_KEY = "swiftSongAssociation.challengeTokens"; // { balance }: tokens spent to unlock challenges
export const ALBUM_FOCUS_KEY = "swiftSongAssociation.albumFocus";       // per-album best/beaten board: { [album]: {best, bestDiff, beaten, beatenDiff, perfected, perfectedDiff} }
// Retired: the Adaptive mode board. Named here only so purgeAdaptive (storage.js) has one
// place to read the dead key from; nothing writes it any more.
export const ADAPTIVE_LEGACY_KEY = "swiftSongAssociation.adaptive";
// Retired: the Stats tab last looked at, for a setting that chose which tab opened first. Named here for
// purgeStatsTab alone.
export const STATS_TAB_LEGACY_KEY = "swiftSongAssociation.lastStatsTab";
export const GUEST_SONGS_KEY = "swiftSongAssociation.guestSongs";      // the songs named on the guest shelf, kept apart from hers: { [guestId]: { words: { [word]: { [title]: count } }, old? } }
export const GUEST_KEY = "swiftSongAssociation.guests";                 // guest shelf board: { [guestId]: {best, bestDiff, admitted, admittedDiff} }
export const BONUS_KEY = "swiftSongAssociation.bonus";                  // bonus games shelf: { [gameId]: {best, plays, last} }
export const LINEUP_KEY = "swiftSongAssociation.lineup";                // the lineup's goal board: { [cardId]: {held, won, at} }
export const LINEUP_DEAL_KEY = "swiftSongAssociation.lineupDeal";       // the five on the felt, per difficulty, until played: { [diff]: [cardId x5] }
export const RUTHLESS_KEY = "swiftSongAssociation.ruthless";            // Ruthless mode board, one best per lens: { [lensId]: {best, bestGaveUp, plays, last, date} }
export const TRACKS_KEY = "swiftSongAssociation.tracks";                // Track by Track board, one best per album: { [album]: {best, plays, last, date} }
export const SEARCH_KEY = "swiftSongAssociation.search";                // Swift to the Lyric searcher: { mode, view, recent:[] }
export const MASTERY_KEY = "swiftSongAssociation.mastery";              // skills + mastery progression: { skills:{...xp}, masteryXp, unlocked:{[rewardId]:isoDate} }
export const CUSTOM_KEY = "swiftSongAssociation.custom";               // player-authored modes: { v:2, draft, from, saved:[{id,name,mode}] } (see storage.js)
export const KEEPSAKES_KEY = "swiftSongAssociation.keepsakes";         // earned collectibles: { [polaroidId]: isoDate } (unlock time, mirrors achievements)
export const WOODS_KEY = "swiftSongAssociation.woodsRun";            // out of the woods polaroid: how many games in a row have answered with Out of the Woods (a bare count)
export const STICKERS_KEY = "swiftSongAssociation.stickers";           // earned stickers: { [stickerId]: isoDate }, same shape as the keepsakes store
// When the whole sticker set was first stuck down (an isoDate, or absent). Kept rather than
// recomputed so the holographic finish it pays for is never taken back when a new sticker is
// appended to the set: see syncStickerFinish in js/stickercover.js.
export const STICKER_HOLO_KEY = "swiftSongAssociation.stickerHolo";
// What the player has actually looked at in the keepsakes drawer: { polaroids:{[id]:true},
// stickers:{[id]:true} }. Deliberately a set of ids rather than a count: the count can go down
// (dev tools remove a keepsake) and a stored number would then leave the badge stuck or silent.
export const KEEPSAKES_SEEN_KEY = "swiftSongAssociation.keepsakesSeen";
// The print on the desk (skill: desk-print): { eased, opened: "YYYY-MM-DD"|null, ball: id|null,
// kept: id|null }. Which print is out is never stored: it is worked out from the date and the set.
export const DESK_PRINT_KEY = "swiftSongAssociation.deskPrint";
export const BREADTH_KEY = "swiftSongAssociation.modesSeen";           // { [token]: true }: every mode/difficulty combination ever finished, for "Down Different Roads"
export const WEEKDAYS_KEY = "swiftSongAssociation.weekdaysPlayed";     // { [0-6]: true }, which weekdays you have finished a game on, for "Seven"
// The calendar ledger: { days: { [YYYY-MM-DD]: true }, months: { [1-12]: true } }. Deliberately
// its own key rather than derived from HISTORY_KEY, which is capped at HISTORY_CAP runs: a heavy
// year can push January off the end before December arrives, so a derived answer would be wrong
// exactly for the player who earned it. Uncapped on purpose: a year of daily play is ~5KB.
export const DATES_KEY = "swiftSongAssociation.datesPlayed";
export const RANDOM_KEY = "swiftSongAssociation.randomSeen";           // { [token]: true }: everything the randomiser has already shown you (see RANDOM_CATEGORIES)
export const GOAL_KEY = "swiftSongAssociation.pinnedGoal";             // { id, pinned }: the one charm pinned as a goal on the Charm Collection page
// Which themed sections of the Charm Collection are folded shut. Only the FOLDED ids are
// stored, so a section added later opens by default and an empty record means "all open".
export const ACH_FOLD_KEY = "swiftSongAssociation.charmFolds";         // [sectionId]: theme ids plus "fam:<family>", e.g. ["core", "secret", "fam:craft"]

// Keepsakes: the collectible polaroid set (subjects + SVGs live in js/polaroids.js).
// A polaroid develops like real instant film: solid black on unlock, the photo fading
// in POLAROID_DEVELOP_MS later. "developed" is derived from unlock+this at render time,
// never a running timer, so it survives reloads and self-heals. POLAROID_TOTAL is the
// counter denominator, and it sits at the true count of the drawn set because You Took A
// Polaroid Of Us fires off POLAROIDS.length: a denominator running ahead of the set would hand
// the player "every polaroid found" over a short count. It goes up by one with every polaroid
// added, including one that hangs without a trigger yet.
export const POLAROID_DEVELOP_MS = 13 * 60 * 1000;   // 13 real minutes
export const POLAROID_TOTAL = 24;

// Stickers, the die-cut vinyl set (objects + SVGs live in js/stickers.js). A second
// collectible beside the polaroids, never mixed into their grid: polaroids develop, stickers
// are printed and arrive finished. STICKER_TOTAL is the drawer's counter denominator and sits
// at the true count of the drawn set, for the same reason POLAROID_TOTAL does: a denominator
// running ahead of what exists would report "every sticker found" over a short count.
export const STICKER_TOTAL = 37;
export const ERA_STICKER = "your-era";   // the one sticker that is twelve: it is drawn for whichever era the player has picked
export const COVER_STICKER_LIMIT = 15;

// Every persisted key shares this namespace; export/import and "clear everything"
// sweep all keys under it.
export const APP_PREFIX = "swiftSongAssociation.";

/* ---------- User settings (the settings panel) ---------- */
// One flat record. loadSettings merges this over whatever's stored, so adding a
// new key here gives existing players a sensible default with no migration.
// The objects on the desk, as the Custom desk setting lists them, one word each so the list
// fits four across. `id` is the `.di-<id>` class
// in index.html; the print stands for its ball and sheet too, since they are one object at
// three ages. Quiet and Bare are named here as the hidden sets they amount to, so picking
// Custom starts from whichever preset the desk was already wearing.
// says: what the small desk in Settings says of a thing while it is pointed at. One line of the row, with Large text on
// too, so 32 characters at most. ball: the same for the print while it is still crushed.
// holiday: the same for the beads on the two days they spell a greeting (DESK_HOLIDAYS).
export const DESK_PROPS = [
  { id: "glasses", label: "Glasses", says: "the glasses are for small print" },
  { id: "mug", label: "Mug", says: "press the mug and it ripples" },
  { id: "lyric", label: "Lyric slip", says: "the slip has a new line daily" },
  { id: "calendar", label: "Calendar", says: "the calendar marks album days" },
  { id: "floss", label: "Floss", says: "the floss matches the beads" },
  { id: "beads-r", label: "Beads", says: "the beads are a song, mixed up", holiday: "the beads spell out the day" },
  { id: "cassette", label: "Cassette", says: "the cassette has today's song" },
  { id: "print", label: "Print", says: "press the print to pick another", ball: "the ball opens at five polaroids" },
];
export const DESK_PRESET_HIDDEN = {
  full: [],
  quiet: ["glasses", "mug", "cassette"],
  bare: DESK_PROPS.map((p) => p.id),
};

export const DEFAULT_SETTINGS = {
  // motion & animation
  reduceMotion: "auto",     // "auto" (follow OS) | "on" | "off"
  animSpeed: "normal",      // "normal" | "fast" | "instant"
  pageTurn: true,           // page-flip between rounds
  penCircle: true,          // pen-circle confirm before the verdict
  sparkles: true,           // sparkle burst on a correct answer, and the few for a finished lyric line
  timerTension: true,       // vignette / word tremor / red margin tally / countdown tick in the final seconds
  reducedFlashing: false,   // no sparks on the clock, no sparkles, no star shower
  // gameplay pacing
  autoAdvance: true,        // auto-advance countdown after a correct answer
  countdownSecs: 3,         // 3..8, the length of that countdown; a verdict with more to read gets VERDICT_LONGER more
  countdownMoved: true,     // the old 5, saved by everybody who never chose it, has been taken to 3 (loadSettings)
  enterOnMiss: true,        // Enter advances past the miss screen
  showExamples: true,       // show example songs after a wrong answer
  stemMatching: true,       // match word variants (love→loving, gold→golden); off = exact word only
  openKeyboard: true,       // phones only: focus the answer line when each new round opens
  confirmLeave: true,       // require a second tap before abandoning an in-progress run

  enableHints: true,        // show progressive hints wherever the mode permits (the record notes how many were taken)
  censorExplicit: false,    // mask general profanity (fuck→f**k) in shown lyrics/titles; the racial slur is always masked regardless

  defaultGameType: "last",  // "last" | "classic" | "infinite" | "custom"
  defaultDifficulty: "last",// "last" | a MODES id
  // display & accessibility
  theme: "light",           // page theme: "light" | "system" (follow OS) | "dark" (a dark notebook for low light)
  textSize: "standard",     // "small" | "standard" | "large"
  highContrast: "auto",     // "auto" (follow OS) | "on" | "off"
  colorBlindAlbums: false,  // swap ALBUM_COLORS for a colour-blind-friendly palette
  deskDensity: "full",      // "full" | "quiet" | "bare" | "custom" decorative desk dressing
  deskHidden: [],           // DESK_PROPS ids left off the desk; read only on the Custom setting
  seasonalEffects: true,    // calendar-driven falling snow and autumn leaves
  settledSnow: true,        // the snow that builds up on the desk through December (js/snowcap.js)
  hideDailyScore: false,    // hide the daily score until "reveal & copy"
  timezone: "auto",         // daily-reset zone: "auto" (detect) | an IANA id e.g. "America/New_York"
  weekStart: "mon",         // first row/column of week-based views (the records and desk calendars, the Daily's monthly pass): "mon" | "sun"
  clock: "12",              // time-of-day format wherever a clock time is shown: "12" (4:31 PM) | "24" (16:31)
  // onboarding / first-run. The shared state every "first impressions" feature hangs off
  firstRunDone: false,      // has the player finished the first-run welcome flow (gates the intro)
  firstDesk: false,         // took "Start me in Relaxed" and has not finished a run yet: the front page shows only Start writing and the daily
  coverStickerSlots: null,  // null = first 15 earned; otherwise [{ anchor, id }], with null id for an empty spot
  favouriteAlbum: "",       // era chosen in the first-run question ("" = never asked or skipped); surfaced on the profile
  firstMatchDone: false,    // has the player ever landed a correct answer (guards the one-time first-match celebration)
  seenCoachmarks: {},       // { [coachmarkId]: true }: just-in-time tips already shown, so each fires once
  typingHintsSeen: {},      // { [segmentId]: pages shown }: the typing hint under the answer line fades per segment (see applyInputHints)
  // meta
  sound: false,             // opt-in; the recorded palette lives in js/sound.js
  soundFeedback: true,      // correct, wrong and hint sounds
  soundPaper: true,         // page turns, pen strokes, stamps, cards, dice, the closing book
  soundTimer: true,         // final-seconds clock ticks
  soundUnlocks: true,       // charms, stickers, polaroids, mastery levels
  lastGameType: "classic",  // runtime memory backing defaultGameType: "last", the last type clicked (not shown in UI)
  playerName: "",           // notebook signature: set once, reused on every personal record
  avatar: "",               // profile polaroid: a center-cropped data-URL, stays on this device
  masteryTape: "",          // chosen washi tape print, unlocked via Mastery ("" = the plain tape)
  masteryPaper: "",         // chosen paper stock, unlocked via Mastery ("" = the default cream page)
  titleInk: "",             // chosen masthead ink, unlocked by beating that album in Album Focus
                            // (a MAST_INKS slug; "" = the house brand gold). See MAST_INKS.
  masteryTrinket: "",         // chosen bracelet trinket, unlocked via Mastery ("" = the default star)
  masteryTitle: "",         // chosen prestige title, unlocked via Mastery ("" = follows your mastery: the highest tier's default)
  masteryButton: "",        // chosen "start writing" button finish ("" = the default gold marker; the rest unlock via Mastery)
  decemberSnow: true,       // Snow day worn over the chosen finish all December; switched off under the finishes on the Mastery page
  masteryLabel: "",         // chosen start-button words (a CTA_LABELS key), unlocked via Mastery ("" = the default "Start writing")
};

/* Difficulty modes: each just re-tunes existing levers (timer, dropdown,
   word-rarity pool, matching strictness, wrong-answer help). Gameplay code is
   shared; the mode object sets the parameters. */
export const MODES = {
  // Easy is the rung BETWEEN Relaxed and Normal, so it has to differ from both. What it keeps
  // from the soft end is the thing Normal takes away first and misses most: the prompt word may
  // sit in the title (noTitle: false), which turns half the pages into a gimme you still have to
  // spot. What it gives up is the hint ladder; that is Relaxed's alone now, the one place the
  // page will answer for you, which is also what stops Relaxed reading as Easy with the clock off.
  easy:   { id: "easy",   label: "Easy",   seconds: 15, dropdown: true,  pool: "easy",  strict: false, noTitle: false, examples: 3, hint: false },
  medium: { id: "medium", label: "Normal", seconds: 10, dropdown: true,  pool: "normal",   strict: false, noTitle: true,  examples: 3, hint: false },
  // Hard's suggestions are LATE (`dropdown: "late"`, see DROPDOWN_LATE_MIN), and that is a
  // deliberate softening of the Normal→Hard step. Three levers move at once on that step:
  // the clock drops 10s→7s, the pool goes rare, and the list used to vanish outright, and the
  // list was the cruellest of the three for the wrong reason: it tests typing speed, not the
  // association the game is about, and it punishes hardest exactly when you are most right,
  // because the long titles are the distinctive ones. Seven seconds is not enough to spell
  // "The Smallest Man Who Ever Lived" from a standing start however well you know it.
  // A late list is autocomplete rather than a lookup: it stays shut until you have written
  // enough to prove you already have the answer, and it only completes a title from its FIRST
  // word, so it can finish your sentence but never start it. That keeps three real rungs:
  // Normal completes from the first letter and matches mid-title, Hard waits and only ever
  // completes a beginning, Ultra never helps at all.
  // `stampMost` is the most songs a page can have and still be given the rarity stamp (renderRarityStamp).
  hard:   { id: "hard",   label: "Hard",   seconds: 7,  dropdown: "late", pool: "hard",  strict: false, noTitle: true,  examples: 3, hint: false, stampMost: 3 },
  // Missed pages show up to three answers, as in the other modes. Ultra's difficulty lives
  // in the timed page; the reveal afterwards lets the player learn from the miss.
  // strict: false is deliberate even though the "rarest words" pool is counted on the exact
  // word: see the note on the ultra line in indexPlayableWords before changing either side.
  ultra:  { id: "ultra",  label: "Ultra",  seconds: 5,  dropdown: false, pool: "ultra", strict: false, noTitle: true,  examples: 3, hint: false, moreExamples: true, stampMost: 1 },
  // Lyric-only: no title input (lyricOnly), longer clock. You answer by typing a lyric
  // line (a few words around the prompt word are enough; the matcher is fuzzy).
  lyricist: { id: "lyricist", label: "Lyricist", seconds: 20, dropdown: false, pool: "normal", strict: false, noTitle: false, examples: 3, hint: false, lyricOnly: true },
  // No-timer practice mode (seconds: 0 → startTimer takes the no-timer path). Normal's word
  // pool and suggestions, with two things neither Normal nor Easy has: no clock at all, and
  // the hint ladder, which lives here and nowhere else on the difficulty ladder.
  relaxed: { id: "relaxed", label: "Relaxed", seconds: 0, dropdown: true, pool: "normal", strict: false, noTitle: false, examples: 3, hint: true },
};
/* How many additional proof rows each press on a result page reveals. The player can keep
   pressing until the already-scoped answer pool is exhausted. */
export const MORE_EXAMPLES_BATCH = 12;
export const MODE_ORDER = ["relaxed", "easy", "medium", "hard", "ultra", "lyricist"];
// The start-screen picker presents two groups. The ladder (relaxed→ultra) is one axis:
// naming the song, tuned harder or softer. Lyricist is a different MODALITY (answer by a
// lyric line, not a title), so the main picker sets it apart rather than implying it's a
// sixth, "harder than Ultra" rung. MODE_ORDER keeps all six for stats, records, and Album
// Focus, where lyricist legitimately ranks as the top "by heart" tier.
export const DIFFICULTY_LADDER = ["relaxed", "easy", "medium", "hard", "ultra"];
export const MODALITY_MODES = ["lyricist"];
// "Down Different Roads": every way the main game can be played, written as the breadth tokens
// markModeSeen stores. The whole ladder in classic and in BOTH infinite variants (sudden
// death is a different game from three lives, not a setting), a neat fifteen. Lyricist is
// deliberately absent: MODALITY_MODES keeps it apart from the ladder, and it already carries
// its own charms. Daily is absent too: it forces Normal and is one play a day, so it would gate
// Down Different Roads behind the calendar. So is Custom, which can be shut (CUSTOM_OPEN) and has the
// shelf ladder below asking for it.
export const EXPLORER_TOKENS = [
  ...DIFFICULTY_LADDER.map((m) => "classic:" + m),
  ...DIFFICULTY_LADDER.map((m) => "inf-3lives:" + m),
  ...DIFFICULTY_LADDER.map((m) => "inf-sudden:" + m),
];
/* The seven game types the notebook itself can be played as: the breadth ladder in The whole
   notebook (id core: five of them, then all seven) counts these and nothing else. Different axis from
   EXPLORER_TOKENS, which walks the DIFFICULTY ladder inside two of them; this walks the shelf.
   Two deliberate absences:
   - bonus, because the shelf's sandbox is explicit that nothing a bonus run does may satisfy a
     main-game charm. It has play-every-bonus-game of its own and that is where its breadth lives.
   - ruthless, for the same reason as the shelf and not because it is hard to reach: it is
     sandboxed the same way, folding no run progress at all (see foldRunProgress). It IS a
     first-class gameType and a door on the front page; that is not what this ladder is
     counting. */
export const SHELF_TYPES = ["classic", "infinite", "daily", "album", "challenge", "custom", "guest"];
/* The inked marks drawn beside each inside page's title (the `.page-mark.mark-*` spans in
   index.html). Fourteen kinds across seventeen spans: the guest shelf and a guest's catalogue page
   share one mark, as do the album pages, so the set is by KIND, not by element. Settings and
   keepsakes are modals rather than screens but count all the same. On a phone keepsakes is a
   settings divider with no title, but a phone turned sideways gets the desk button back, so it
   is still a page everyone can reach. Tapping every kind is a secret charm (tap-every-page-mark),
   so a new inside page with a new mark makes that charm cost one more tap. Add the kind here
   only when the page is a permanent fixture everyone can reach. */
export const PAGE_MARK_KINDS = [
  "stats", "records", "charms", "mastery", "challenges",
  "bonus", "album", "ruthless", "guests", "songbook", "howto",
  "glossary", "keepsakes", "settings",
];
// Per-mode accent for the index-card record tiles (label + tape tint). Keyed by mode id;
// infinite tokens borrow the colour of their underlying difficulty.
export const MODE_COLORS = {
  relaxed:  "#5f87a8",   // denim
  easy:     "#7a9e5e",   // green
  medium:   "#c6912b",   // gold
  hard:     "#bb5640",   // coral-red
  ultra:    "#5a5a66",   // graphite
  lyricist: "#8a78b0",   // lavender
};
// The pace a perfect run's time is inked in on the "your best" line. Average seconds a page,
// ceilings, fastest first; a time slower than the last rung stays in pencil. Only a 13/13
// earns a colour, because a fast run with misses in it was fast partly by giving up pages.
// The ladder is the streak mark's pencil case (STREAK_TIERS above), so "you did well" is one
// colour language across the notebook, and gold is the only rung with a mark of its own.
// Normal's gold IS Perfect Storm (average under 3s), so the charm and the ink agree on fast;
// every other mode is moved off Normal by how much help its pages give, not by its clock.
// Easy sits stricter than Normal (common words, suggestions), Hard looser (rarer words, late
// suggestions), Ultra's rungs are tight because a 5s clock means any perfect run averages
// under 5s already, and Lyricist is long because the answer is a typed line, not a title.
// Relaxed has no clock and Custom is a workshop, so neither has a row and neither is inked.
export const PACE_TIERS = {
  easy:     { gold: 2.5, pen: 3.5,  graphite: 5 },
  medium:   { gold: 3,   pen: 4.25, graphite: 6 },
  hard:     { gold: 3.5, pen: 4.5,  graphite: 5.5 },
  ultra:    { gold: 2.5, pen: 3,    graphite: 3.75 },
  lyricist: { gold: 7,   pen: 9.5,  graphite: 12 },
};

/* ---------- Album Focus mode ----------
   "Quiz me on one album": every prompt word and valid answer come from a single studio
   album, played at a chosen difficulty. Sandboxed in its own board (ALBUM_FOCUS_KEY).
   The album list is STUDIO_ALBUMS (the 12; pseudo-groups are never offered). */
// Every playable mode is offered (in MODE_ORDER). Ultra's rarity bucket can be thin within a
// single album, but pickAlbumWord falls back to the album's full word list, so a 13-round run
// always fills; lyricist answers by lyric line and is album-gated by the soft-reject path.
export const ALBUM_FOCUS_DIFFS = ["relaxed", "easy", "medium", "hard", "ultra", "lyricist"]; // MODES ids the sub-picker offers
export const ALBUM_FOCUS_TARGET = 9;                           // score ≥ this beats an album; === TOTAL_ROUNDS perfects it
// Hardness ranking: the completed-album look scales with the toughest difficulty it was
// beaten/perfected at, so re-beating on a harder mode upgrades the keepsake (see
// recordAlbumFocusRun). Lyricist (recall by lyric line) ranks top as the "by heart" flex.
export const DIFF_RANK = { relaxed: 0, easy: 1, medium: 2, hard: 3, ultra: 4, lyricist: 5 };

/* ---------- Guest shelf ----------
   Other artists as opt-in catalogues, NEVER blended into Taylor's pool: a blended second
   catalogue makes every prompt easier (more valid answers), invalidates the rarity tunings
   words.json derives from Taylor's corpus, and turns "not in the catalogue" from a reliable
   "not a Taylor song" into an ambiguous shrug. So a guest is its own catalogue, played on its
   own, the way Album Focus already points the same machinery at a 12-song pool.

   A guest's SONGS AND WORDS ARE NOT HERE. They live in one file per guest under data/guests/,
   fetched on demand by loadGuest (app.js) the first time their pass is opened:
   songs.json is already ~1MB, and a player who never opens the shelf should never pay for it.
   This list carries only what the shelf and the page behind it must draw before the file arrives:
   the name, where to fetch it, the ink, the song count, and the records by name (in the file's order). Colour and mood only: no album art, ever.

   `ink` is the PASS's hardware and nothing else. The bead palette is a separate thing living
   in the catalogue file (`palette: {axis, colors}`, see guestPalette in app.js), because four
   record ticks cannot colour a nine-record shelf and because a catalogue like Wicked is not
   divided by record at all. The ticks are still picked to rhyme with that palette; they are
   just no longer the source of it.

   GUEST_SHELF_SLOTS is how many hangers the rail holds. Planned catalogues can occupy a hanger
   without entering GUESTS, which keeps unavailable artists out of every playable guest path. */
export const GUEST_SHELF_SLOTS = 10;
// The house artist. Named once because two things will read it and must agree: a song
// stamped with its own artist by installCorpus, and any rule that talks about "not Taylor"
// (the lineup's No Home Team bans her outright, Quiet Half shuts her after six pages).
// NOT the same string as her debut record, which is also "Taylor Swift" and which the
// notebook renders as "Self-Titled"; one is an album, this is a performer.
export const HOME_ARTIST = "Taylor Swift";

/* The lineup's bead palette: the colours one GUEST strings in, which is most of the reason the
   mode exists. A lineup strand cannot be coloured by record the way every other strand is,
   because a blended album name ("Sabrina Carpenter · Short n' Sweet") is in none of the colour
   maps and because "which records did I touch" is not the question the mode asks. Thirteen
   beads have to come out as a picture of who you played.

   TWO COLOURS EACH, not one, and that is the design rather than a flourish. One colour per
   artist puts everybody on one wheel and makes every near-miss fatal: two of the passes are
   the same rose and two more the same sand, so somebody has to be moved off the colour they
   are actually remembered in to make room. A PAIR is a signature instead of a point, and near
   neighbours stop colliding because they never appear alone: Wicked's rose is always beside
   emerald, Ariana's blush always beside cocoa, Hannah's royal purple always beside the star,
   so three pinks and three purples can share one shelf. It also lets the artists who genuinely
   are two colours be both: Wicked stops having to choose between Elphaba and Glinda, and
   Billie keeps the acid green next to the near-black instead of losing one of them.

   HOME IS NOT IN HERE, and that is the point rather than an omission. She is not a voice on
   the shelf, she is the catalogue the shelf hangs off, and no sleeve can stand for her when
   twelve of them already carry a colour each. So home is strung in ALL TWELVE at once, cut as
   a cake rather than banded (lineupBeadTint in app.js, wedgePattern in js/bracelet.js): a
   different kind of object from every guest bead, which is the truthful thing for it to be.
   It is resolved at answer time rather than written down here for two reasons: it has to
   follow the colour-blind album palette when that setting is on, and ALBUM_COLORS is declared
   further down this file than this constant is.

   ONE MAP for the guests, keyed by the artist name as installCorpus stamps it, rather than a
   colour field on each GUESTS entry. The only thing that matters about these seven is that
   they are distinguishable FROM EACH OTHER on one strand, which is a property of the set:
   scattered across seven entries the clash you cannot see is the one that ships. They are
   deliberately NOT the pass inks either: those were drawn to sit alone on a hanger, where
   nothing is ever beside them. See scripts/lineup/artist-palette.html, where every candidate
   is dealt through real runs by the game's own renderer.

   Literal #rrggbb only, never a token: the keepsake PNG rasterises the strand outside the
   page's CSS, so a var() here would export as black. A guest with no colours falls through to
   the page's era tint, which reads as a rendering bug, so __dev.lineup.palette() flags one. */
export const LINEUP_INKS = {
  "Olivia Rodrigo": ["#7a55b0", "#2b1c3f"],      // violet over the near-black plum under it
  "Wicked": ["#3f8f63", "#d98cae"],              // Elphaba and Glinda, which is the whole show
  // The show's own wordmark, which is a yellow star on violet. Olivia is the other purple on
  // the shelf and they stay apart on two counts: this one is a saturated royal against her
  // dusty one, and it never appears without the star, while hers never appears without the
  // near-black. Neither bead can be mistaken for the other; a single-colour palette could not
  // have afforded to let both of them be purple at all.
  "Hannah Montana": ["#e2b63d", "#6b4291"],
  "Billie Eilish": ["#1e2622", "#b6d62b"],       // the near-black of the sleeves and the acid
  // Yours Truly's blush against the latex black of Dangerous Woman. The cocoa this started as
  // was the one mud colour in the set and was never hers: it came off the pass hardware, which
  // was drawn to sit alone on a hanger. Billie also leads on a near-black, and that is fine for
  // the same reason three pinks are fine: neither black ever appears on its own, so one bead
  // is always pink-and-black and the other always black-and-acid, and no glance confuses them.
  "Ariana Grande": ["#d5a2b4", "#1b191d"],
  "Harry Styles": ["#5aa8d6", "#dcc39b"],        // the Fine Line sky and the fourth record's sand
  "Sabrina Carpenter": ["#6b4426", "#e3cba9"],   // espresso and cream
  // Honey off the hive and the COWBOY CARTER sash. Hannah also leads on a warm yellow, and they
  // stay apart the way the two near-blacks do: hers never appears without the violet, this one
  // never without the red, which nobody else on the shelf wears.
  "Beyoncé": ["#c47f1c", "#a82a30"],
  // Denim and the Plastic Hearts pink. Harry is the other blue, and his is a pale sky that
  // never appears without sand; this one is a deep denim that never appears without the pink.
  "Miley Cyrus": ["#2f5a92", "#e3418a"],
};

// Rarity thresholds for the BLENDED lineup corpus (Taylor plus every guest, ~1000 songs).
// MEASURED, not scaled: see scripts/lineup/blend-lab.html, which counts with the game's own
// wordRegex. Easy rises with the shelf because abundance scales with it; hard and ultra keep
// Taylor's ranges untouched because scarcity does NOT: three songs is three songs whether the
// shelf holds 291 or 749. Do not "fix" this by matching Taylor's bucket shares: that slides
// ultra out to a window of 18-54 songs, which is not rare, it is just a different word.
// `rare` keeps Taylor's 5 for the same reason: the stamp line only comes down for a catalogue
// too SMALL to have many words below it, and the blend is the biggest one there is.
export const BLEND_BUCKETS = { easy: 49, hard: [3, 9], ultra: [1, 3], rare: 5 };

// The counts and the record names draw the shelf, and a guest's page while its songs are on the way,
// without fetching a catalogue. tests/mobile-loading.test.mjs checks these.
export const GUESTS = [
  {
    id: "olivia-rodrigo",
    name: "Olivia Rodrigo",
    file: "data/guests/olivia-rodrigo.json",
    songCount: 54,
    records: ["SOUR", "GUTS", "you seem pretty sad for a girl so in love", "Soundtracks", "Singles"],
    // pass ink: band gradient (deep → accent), the strap, the name, and the three
    // record ticks. Violet, which is SOUR/GUTS as a mood and nothing more.
    ink: { deep: "#2f1c47", accent: "#7a55b0", strap: "#5b3c88", pen: "#4a2f6b",
           ticks: ["#8e7bbf", "#6b4a95", "#3d2a5c"],
           card: "#553a88" },
    // Once they have let you in: `ink.card` is the color their pass is reprinted in, and `stick` lays their
    // souvenir sticker on it, measured off the drawing at the pass's full 128px so that every one weighs the
    // same, hangs 6px past the card, and stands 5px off the colors below it. `turn` is its tilt, `w` the
    // width of its square, `right` and `up` how far that square's empty edge is taken off each side.
    stick: { turn: 9, w: 51.1, right: -5.1, up: -10.9 },
    // The wash a guest run wears for all thirteen pages: its OWN, "guest-" + id, drawn from
    // this pass's ink in styles.css beside Taylor's ten. Borrowing one of hers (this pass
    // wore lavender, Wicked wore evermore brown) dressed someone else's catalogue in her
    // records, which is the blending the shelf exists to avoid. __dev.guest.eras() checks
    // every guest's wash has its rules.
    era: "guest-olivia-rodrigo",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#b99ae0",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<path class="gm-b" stroke-width="1.5" d="M9.3 10C8.5 7 5.7 3.9 3.3 3.7C1.4 3.6 1.4 5.8 2 7.9C2.6 9.7 3.7 10.9 5.3 11.3C4 12.2 3.5 13.6 4.1 15.2C5 17.2 7.5 16.8 8.5 14.8C8.9 13.9 9.1 13 9.3 12"/><path class="gm-s" stroke-width="1.2" d="M5.3 11.3C6.7 11.6 8.2 11.3 9.3 10.8"/><path class="gm-b" stroke-width="1.5" d="M10.7 10C11.5 6.9 14.4 3.8 16.8 3.6C18.6 3.5 18.6 5.7 18 7.8C17.4 9.6 16.3 10.8 14.8 11.3C16 12.1 16.6 13.4 16 15.1C15.2 17 12.6 16.7 11.6 14.7C11.1 13.8 10.9 13 10.7 12"/><path class="gm-s" stroke-width="1.2" d="M14.8 11.3C13.3 11.6 11.8 11.3 10.7 10.8"/><path class="gm-s" stroke-width="1.7" d="M10 9.1V15.3"/><path class="gm-s" stroke-width="1.05" d="M9.8 8.1C9.5 5.9 8.7 4.4 7.4 3.6M10.2 8.1C10.5 5.8 11.4 4.3 12.8 3.5"/>',
    // The middle of that mark's own ink in its box, line weight included. guestStampHTML centers the
    // stamp on it, so measure it again if the mark is redrawn.
    markMid: [10, 10],
  },
  {
    id: "wicked-soundtrack",
    name: "Wicked",
    file: "data/guests/wicked.json",
    songCount: 22,
    records: ["Wicked", "Wicked: For Good"],
    // Two shades each of emerald and rose keep the pass rooted in Elphaba and Glinda.
    ink: { deep: "#234b3f", accent: "#c5799b", strap: "#527a50", pen: "#315746",
           ticks: ["#4f8b63", "#c5799b", "#315746", "#a85e82"],
           card: "#356350" },
    stick: { turn: 6, w: 40.7, right: -3.7, up: -2.4 },
    // Elphaba is the ink and Glinda the highlighter; the beads already split by singer.
    era: "guest-wicked-soundtrack",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // pen lifted to a lit green, by night: the accent is Glinda's rose, and the hat is Elphaba's.
    stampNight: "#8cc49c",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<path class="gm-b" d="M5.6 15.2C7.4 11.4 8.6 7.6 10.6 4.2C11.4 2.8 12.6 2 14.3 2.7C12.8 3.4 12.4 4.7 12.6 6.4C13 9.4 13.8 12.4 14.8 15Z"/><path class="gm-b" d="M1.8 15.9C5.6 14.4 14.2 14.1 18.4 15.6C17.6 17.5 4.6 17.9 1.8 15.9Z"/><path class="gm-s" d="M6.7 13.1C9 12.5 11.7 12.5 14.1 12.9"/>',
    markMid: [10.1, 9.85],
  },
  {
    id: "hannah-montana",
    name: "Hannah Montana",
    file: "data/guests/hannah-montana.json",
    songCount: 46,
    records: ["Hannah Montana", "Hannah Montana 2", "Hannah Montana 3", "Hannah Montana: The Movie", "Hannah Montana Forever"],
    // The show's violet wordmark and warm yellow star translated into the pass hardware.
    ink: { deep: "#56346f", accent: "#e2b63d", strap: "#76528e", pen: "#5a3971",
           ticks: ["#8a63a2", "#e2b63d", "#c78b35", "#6a4c88"],
           card: "#6b4585" },
    stick: { turn: -8, w: 40.7, right: -3.9, up: -1.8 },
    // Violet wordmark as the ink, the yellow star as the highlighter.
    era: "guest-hannah-montana",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#e5c15f",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<path class="gm-b" d="M10.3 1.7L12.4 7.3L18.5 7.7L13.7 11.4L15.5 17.6L10.1 14L4.7 17.4L6.6 11.3L1.7 7.9L7.8 7.2Z"/>',
    markMid: [10.1, 9.65],
  },
  {
    id: "billie-eilish",
    name: "Billie Eilish",
    file: "data/guests/billie-eilish.json",
    songCount: 62,
    records: ["dont smile at me", "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", "Happier Than Ever", "Guitar Songs", "HIT ME HARD AND SOFT", "Soundtracks", "Collaborations", "Singles"],
    // Near-black, acid green, and cold grey-green: a nocturnal palette translated into pass ink.
    ink: { deep: "#101512", accent: "#b6d62b", strap: "#26332b", pen: "#17211c",
           ticks: ["#b6d62b", "#6f8d37", "#26332b", "#899788"],
           card: "#1c2620", tone: "#374039" },
    stick: { turn: 7, w: 39.3, right: -2.1, up: -2.1 },
    // Near-black ink with the acid green softened into the highlighter: full acid green is
    // a good bead and a harsh mark.
    era: "guest-billie-eilish",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#c3da51",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<path class="gm-s" stroke-width="1.3" d="M10.2 .4C10.1 2.4 10.3 4 10.1 5.9"/><path class="gm-s" stroke-width="1.5" d="M7.6 9.6C5.6 8 4.4 7.6 2.6 8.7M7.3 11C5 10.4 3.4 10.9 2 12.1M7.4 12.6C5.4 13.1 4 14.1 3.2 15.9M8 14.2C6.8 15.4 6.2 16.6 6 18.4M12.4 9.7C14.2 7.7 15.8 7.4 17.6 8.3M12.7 11.1C15 10.6 16.8 11.3 18 12.5M12.6 12.8C14.6 13.4 15.8 14.7 16.4 16.3M12 14.4C13 15.6 13.8 16.9 13.9 18.6"/><ellipse class="gm-b" cx="10" cy="11.7" rx="2.9" ry="3.6"/><circle class="gm-d" cx="10.1" cy="7.3" r="1.7"/>',
    markMid: [10, 9.55],
  },
  {
    id: "ariana-grande",
    name: "Ariana Grande",
    file: "data/guests/ariana-grande.json",
    songCount: 159,
    records: ["Yours Truly", "My Everything", "Dangerous Woman", "Sweetener", "thank u, next", "Positions", "eternal sunshine", "petal", "Christmas Songs", "Soundtracks", "Collaborations", "Singles"],
    // Cocoa, rose and champagne translate the catalogue's warm neutrals and pinks
    // into pass hardware while the full nine-record palette stays in the data file.
    // The ticks are four rungs off that palette: blush, mauve, caramel, near-black.
    ink: { deep: "#533747", accent: "#d5a2b4", strap: "#8a6574", pen: "#654454",
           ticks: ["#e5b9bb", "#a48c96", "#8a5f3c", "#1b191d"],
           card: "#835468" },
    stick: { turn: -6, w: 42.7, right: -4.7, up: -3.5 },
    era: "guest-ariana-grande",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#dbb1bb",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<path class="gm-s" d="M9.3 11.3C8.1 13.6 6.9 15.7 5.3 17.6M11 11.4C12 13.7 12.9 15.7 14.7 17.7"/><path class="gm-b" d="M10 9.4C7.4 6.6 3.8 4.6 2.4 6.2C1.4 7.8 1.8 11.4 2.8 12.6C4.4 13.6 7.6 11.6 10 10.4Z"/><path class="gm-b" d="M10.2 9.3C12.4 6.8 16 5.3 17.6 6.7C18.4 8.3 18.2 11.6 17 12.8C15.4 13.6 12.4 11.8 10.2 10.6Z"/><ellipse class="gm-b" cx="10.1" cy="9.9" rx="1.7" ry="2.1"/>',
    markMid: [9.95, 11.65],
  },
  {
    id: "harry-styles",
    name: "Harry Styles",
    file: "data/guests/harry-styles.json",
    songCount: 47,
    records: ["Harry Styles", "Fine Line", "Harry's House", "Kiss All the Time. Disco, Occasionally"],
    // The band runs dusk to sand, which is the sky on the fourth record's sleeve. Four
    // albums means the ticks can simply BE the palette, one rung per record, which no
    // other guest on the shelf is small enough to do.
    ink: { deep: "#2f3646", accent: "#dcc39b", strap: "#6f7891", pen: "#3a4353",
           ticks: ["#c07f7a", "#5fb9e0", "#dcc39b", "#545c72"],
           card: "#4d5a78" },
    stick: { turn: 8, w: 39.7, right: -3.2, up: -1.5 },
    // The coral and sky ticks: coral ink, a sky highlighter.
    era: "guest-harry-styles",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#e0cba8",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<path class="gm-s" d="M6.6 10.6C7.6 7 9.6 4.4 12.6 2.9M13.4 11.7C13 8 12.8 5.4 12.6 2.9"/><path class="gm-b" d="M12.6 2.9C14.8 1.4 17.6 1.8 18.5 3.6C16.4 4.7 14.2 4.3 12.6 2.9Z"/><circle class="gm-b" cx="6.3" cy="14.2" r="3.6"/><circle class="gm-b" cx="13.7" cy="15" r="3.2"/><path class="gm-s" stroke-width="1.2" d="M4.6 12.9C5 12.1 5.6 11.7 6.3 11.6M12.3 13.6C12.7 12.9 13.2 12.6 13.8 12.5"/>',
    markMid: [10.6, 10.1],
  },
  {
    id: "sabrina-carpenter",
    name: "Sabrina Carpenter",
    file: "data/guests/sabrina-carpenter.json",
    songCount: 113,
    records: ["Eyes Wide Open", "EVOLution", "Singular: Act I", "Singular: Act II", "emails i can’t send fwd:", "fruitcake", "Short n’ Sweet", "Man’s Best Friend", "Soundtracks", "Collaborations", "Singles"],
    // Espresso brown, cream and a lipstick accent give the pass its own hardware, and the
    // espresso now answers Man's Best Friend directly. The ticks take the four corners of
    // the nine-record palette: cobalt, burnt orange, pale sky, dark brown.
    ink: { deep: "#4b3429", accent: "#b87767", strap: "#8b6a52", pen: "#5c4032",
           ticks: ["#3a63ae", "#a75124", "#bcd8e2", "#472e22"],
           card: "#9a4a40" },
    stick: { turn: -9, w: 43.4, right: -1.4, up: -5.8 },
    // Lipstick ink, a latte highlighter and an espresso bead.
    era: "guest-sabrina-carpenter",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#c48f7f",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML).
    mark: '<g transform="translate(10 10.6) rotate(-6) scale(.98)"><path class="gm-b" stroke-width="1.55" d="M-9 .2C-6.4 -1.4 -4.6 -4.2 -2.4 -4.4C-1.2 -4.5 -.5 -3.6 0 -3C.5 -3.6 1.2 -4.5 2.4 -4.4C4.6 -4.2 6.4 -1.4 9 .2C6 .6 3 .2 0 .5C-3 .2 -6 .6 -9 .2ZM-9 .6C-6 1 -3 .9 0 1.1C3 .9 6 1 9 .6C7 3.6 4.4 5.2 0 5.3C-4.4 5.2 -7 3.6 -9 .6Z"/></g>',
    markMid: [10.05, 10.95],
  },
  {
    id: "beyonce",
    name: "Beyoncé",
    file: "data/guests/beyonce.json",
    songCount: 221,
    records: ["Dangerously in Love", "B'Day", "I Am... Sasha Fierce", "4", "Beyoncé", "Lemonade", "EVERYTHING IS LOVE", "The Lion King: The Gift", "RENAISSANCE", "COWBOY CARTER", "Soundtracks", "Collaborations", "Singles"],
    // Honey off the hive, which is where her stamp's ink came from. The ticks are four rungs
    // of the bead palette, each measured off a sleeve: the pink of the self-titled type, the
    // RENAISSANCE chrome, The Gift's amber and the COWBOY CARTER sash.
    ink: { deep: "#3a2508", accent: "#d9a033", strap: "#8a5a1a", pen: "#6e4a12",
           ticks: ["#d79ab9", "#c3cbd3", "#b0701a", "#a82a30"],
           card: "#8f5a06" },
    stick: { turn: 10, w: 35.4, right: -1.3, up: -2.1 },
    // A browner honey than Fearless's gold, so the run never reads as one of her records.
    era: "guest-beyonce",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#ddb14e",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML): a Lemonade
    // lemon, since the hive is already her birthday's.
    mark: '<path class="gm-b" d="M1.6 10.9C2.6 10.6 3.2 9.6 3.6 8.6C5 5.8 7.6 4.6 10.4 4.6C13.6 4.6 16.4 6.4 17.2 9C17.5 9.6 18.2 9.9 18.8 10C18.2 10.2 17.6 10.6 17.3 11.4C16.4 14.2 13.6 16.2 10 16.2C6.8 16.2 4.2 14.6 3.4 12.4C3 11.6 2.4 11.1 1.6 10.9Z"/><path class="gm-b" d="M10.6 4.7C11.4 2.6 13.4 1.4 15.8 1.6C15 3.6 13 4.8 10.6 4.7Z"/><path class="gm-s" stroke-width="1.3" d="M5.6 9C6.8 7.4 8.6 6.6 10.6 6.6"/>',
    markMid: [10.2, 8.9],
  },
  {
    id: "miley-cyrus",
    name: "Miley Cyrus",
    file: "data/guests/miley-cyrus.json",
    songCount: 165,
    records: ["Meet Miley Cyrus", "Breakout", "The Time of Our Lives", "Can't Be Tamed", "Bangerz", "Miley Cyrus & Her Dead Petz", "Younger Now", "SHE IS COMING", "Plastic Hearts", "Endless Summer Vacation", "Something Beautiful", "Bass Persuades", "Soundtracks", "Collaborations", "Singles"],
    // Denim, which is where her stamp's ink came from. The ticks are four rungs of the bead
    // palette, each taken off a sleeve: the Endless Summer Vacation sky, the Plastic Hearts
    // pink, the Younger Now lime and the Bangerz violet.
    ink: { deep: "#14243f", accent: "#6f93c4", strap: "#34527f", pen: "#1f3b6b",
           ticks: ["#4f86c0", "#e3418a", "#c8d93a", "#8a72c0"],
           card: "#2c4f86" },
    stick: { turn: -7, w: 43.2, right: -8.5, up: -0.6 },
    // Deep denim ink under a Plastic Hearts pink highlighter. Taylor's own denim era is blue
    // ink under a blue highlighter, so the pink is what keeps a run from reading as hers.
    era: "guest-miley-cyrus",
    // The ADMIT ONE stamp in the detail panel prints in the pen by day and in this, the
    // accent lifted a little toward the paper, by night: the pen vanishes on the night desk.
    stampNight: "#a4bedb",
    // The mark cut into that stamp, drawn in a 20x20 box (see guestStampHTML): a flower, for
    // Flowers, since the wrecking ball is her sticker's.
    mark: '<path class="gm-s" stroke-width="1.6" d="M9.8 12.1C9.6 14.9 10.1 17.3 9.7 19.8"/><path class="gm-b" stroke-width="1.4" d="M9.7 18.9C8.1 16.1 4.9 15.5 2.9 17.1C4.6 19.6 7.4 20.1 9.7 18.9Z"/><path class="gm-b" stroke-width="1.4" d="M9.9 17.1C11.4 14.5 14.6 13.9 16.7 15.3C15.1 17.8 12.4 18.6 9.9 17.1Z"/><path class="gm-b" stroke-width="1.5" d="M7.8 5.1A2.2 2.2 0 1 1 11.8 5.1A2.2 2.2 0 1 1 13 8.9A2.2 2.2 0 1 1 9.8 11.3A2.2 2.2 0 1 1 6.6 8.9A2.2 2.2 0 1 1 7.8 5.1"/><circle class="gm-b" stroke-width="1.2" cx="9.8" cy="7.8" r="1.3"/>',
    markMid: [9.8, 10.95],
  },
];
// Names announced on the shelf before their catalogue data is ready. These deliberately have no
// file, ink, or era, so nothing can mistake them for playable guests.
export const GUESTS_COMING_SOON = [
  // Each carries its ADMIT ONE stamp (js/gueststamp.js) ready made: the mark, and the stamp's
  // two inks, picked off scripts/guests/guest-go-buttons.html. A playable guest's stamp prints in
  // its pass's pen, so when the catalogue lands, design the pass around stampPen (it becomes
  // ink.pen) and move mark, markMid, and stampNight across to the GUESTS entry. These are deliberately
  // not an `ink` object: that is the pass's whole hardware, and it is not designed yet.
];
// Everybody the lineup deals from: every playable guest, plus home. It lives here rather than
// in js/lineupdeck.js so that app.js can ask for it without pulling the whole goal deck into
// every page load, and it is READ LIVE rather than written down, because "every artist on the
// shelf" has to mean the shelf as it is the day the card is dealt, which is also why no card
// counting artists can ever be a charm.
export const SHELF = GUESTS.length + 1;
// A guest is played at a chosen difficulty, from the same ladder Album Focus offers:
// deliberately the same list, since a guest round IS Album Focus pointed at another corpus.
export const GUEST_DIFFS = ALBUM_FOCUS_DIFFS;
// What admits a guest to the shelf. Album Focus beats at 9/13 and perfects at 13/13; a guest
// has only the one mark, set at a perfect run. A 42-song catalogue is small enough that 9/13
// arrives quickly once you know it, and ADMITTED should mean you know the whole shelf.
export const GUEST_TARGET = TOTAL_ROUNDS;
// The bucket thresholds Taylor's 291-song corpus is tuned to. A guest carries its own in its
// file (see loadGuest / indexPlayableWords) because these numbers do not survive the trip: at
// 42 songs `easy >= 18` matches nine words and `ultra` swallows most of the vocabulary.
// `rare` is the stamp's line, not a pool's: a page whose word is in 3 to `rare` songs is
// stamped "rare find" (see rarityTier in app.js). The two stamps below it stay literal counts
// in every catalogue ("scarce" is two songs, "one of one" is one), because they are facts and
// a fact cannot be scaled. "rare find" is the relative one, so it is set per catalogue, by
// hand like the rest of this line: chosen so it lands on about a third of the pages Normal
// deals, which is what 3-5 songs gives Taylor (36%). Fixed at 5 everywhere, it stamped 57-64%
// of a small guest's pages and every page of Wicked's.
export const TAYLOR_BUCKETS = { easy: 18, hard: [3, 9], ultra: [1, 3], rare: 5 };

/* ---------- Custom mode (player-authored "workshop" modes) ----------
   A sandboxed gameType. The player fills in a MODES-shaped lever object on the Change modal's
   working copy, can file it as a named, locked mode (CUSTOM_KEY), and plays the working copy. It folds skill XP
   + achievements ONLY, never ranked stats/records/history/tally/play-counts (like Challenges).
   The one lever the base MODES lack is `hintBudget`: the total number of hint reveals allowed
   across the whole run (each tier-tap spends one; app.js enforces it). `hint` is derived
   (hintBudget > 0), so a budget of 0 turns hints off entirely. */
// Off while the mode is being reworked: its tab stands greyed on the front page, Settings doesn't offer
// it, and no charm of its own is pinned as a goal (typeOpen in app.js). Everything saved is left alone,
// so true puts it all back. __dev.custom.open() opens it for one visit.
export const CUSTOM_OPEN = false;
// Each lever has a SLIDER range (the comfortable drag range shown in the modal) and a wider
// TYPED max: clicking the value number lets you type an exact amount past the slider's end,
// clamped only to the typed max. hintBudget also carries an "unlimited" state, stored as the
// sentinel -1 (the hint slider's top stop, one past its finite max).
export const CUSTOM_SECONDS_MIN = 0;     // 0 = no clock (like Relaxed)
export const CUSTOM_SECONDS_MAX = 60;    // slider's top; typing can go higher
export const CUSTOM_SECONDS_TYPED_MAX = 600;
export const CUSTOM_HINT_MAX = 13;       // slider's finite top (0 = no hints); one stop past = unlimited (-1)
export const CUSTOM_HINT_TYPED_MAX = 99; // typed finite hint budgets can climb this high
export const CUSTOM_HINT_UNLIMITED = -1; // sentinel: hints never run out this run
// Word-rarity stops the picker offers, each pinning one bucket for the whole run. A preset
// filed while the retired "float" stop existed normalises back to the default on use.
export const CUSTOM_POOLS = ["normal", "easy", "all", "hard", "ultra"];
export const CUSTOM_EXAMPLES_MAX = 3;    // example songs shown after a miss (0..3)
export const CUSTOM_MAX_PRESETS = 12;    // keep the saved list manageable
export const MEAN_GRUDGE = 5;            // times a word must have beaten you before answering it right earns "The Cycle Ends"
export const CUSTOM_PRESET_SHELF = 5;    // presets kept at once to earn "Mine" (well short of the cap, so it rewards tuning rather than hoarding)
export const CUSTOM_ENDLESS_MILESTONE = 50;  // rounds into an endless custom run for "Forever & Always"
export const CUSTOM_NAME_MAX = 24;       // preset name length cap
// Form 13's carbonless stock: each filed copy is printed on one of these, in the order a real pad
// runs, and keeps it (CUSTOM_KEY stores the index), so voiding a copy never recolours the rest.
export const CUSTOM_STOCKS = ["canary", "pink", "blue", "green", "goldenrod", "lilac"];
export const CUSTOM_ROUNDS_MIN = 1;      // shortest finite run
export const CUSTOM_ROUNDS_MAX = 30;     // slider's finite top (one tick past this = infinite, stored as rounds:0)
export const CUSTOM_ROUNDS_TYPED_MAX = 500; // typed finite run lengths can climb this high
export const CUSTOM_LIVES_MIN = 1;       // fewest lives in an infinite run (1 = sudden death)
export const CUSTOM_LIVES_MAX = 5;       // slider's top; typing can go higher
export const CUSTOM_LIVES_TYPED_MAX = 99;
export const CUSTOM_ANSWER_MODES = ["title", "lyric", "either"];   // how a page may be answered
// The lever object a first-time player's seed preset starts from, and the per-lever fallback
// normalizeCustomMode drops back to when a stored preset holds nonsense. Both jobs want the
// same thing: a starting point to edit, not a curated mode. So every lever sits somewhere a
// player can move in either direction, and the two levers that show off why Custom exists at
// all are the ones set away from the ladder's defaults, `answer: "either"` (no difficulty
// mode lets you answer with a title OR a sung line) and a scarce hint budget of 3, which is
// exactly one full ladder for a whole run, so "budget" explains itself the first time you
// spend it. 12s sits between Easy (15) and Normal (10). Cloned on use. `answer` is the
// canonical answering lever; `lyricOnly`/`dropdown`/`hint` are derived.
export const CUSTOM_DEFAULT_MODE = {
  id: "custom", label: "Custom", seconds: 12, dropdown: true, pool: "normal",
  strict: false, noTitle: true, examples: 3, hint: true, hintBudget: 3, lyricOnly: false,
  answer: "either", rounds: 13, lives: 3,
};

/* Challenges mode: discrete rule-bending puzzles, unlocked with tokens and "defeated".
   Pure data: each entry declares a `rule` token; app.js dispatches on it (round modifier,
   per-answer judge, win check). Sandboxed like daily: a challenge run never folds into the
   difficulty boards/stats/history/tally/achievements. `mode` fixes the MODES levers it runs
   under (without persisting DIFF_KEY). `free` challenges start unlocked; the rest cost a token. */
/* ---------- Dark sides ----------
   A challenge's `hard` block is a set of parameter overrides for its "dark side": the same
   challenge, same seal, same rule, tightened. It is NOT a separate CHALLENGES entry, so the
   roster stays 27 cards and a dark side is something a challenge grows into rather than
   another row on the wall.

   Resolution happens once, in app.js's `resolveChallenge(c, dark)`, which returns
   `{...c, ...c.hard, dark:true}` and hands THAT to `currentChallenge`. Every existing read
   site (`currentChallenge.target`, `c.revealMs`, `c.forks`, …) therefore picks up the dark
   value with no per-site changes. `id` is preserved, so id-keyed achievements and labels are
   unaffected, the same trick startChallenge already uses when cloning a mode.

   Only levers that already flow through existing code live here. Dark behaviours that need
   NEW rule logic are deliberately absent rather than added as inert data that silently does
   nothing; they are listed in DARK_SIDE_TODO below. */
// BONUS GAMES: a shelf of quick, self-contained mini-games that sit apart from the
// main association loop. This is the roster the shelf draws from. Each game is authored
// one at a time; until then it's a "shell": `ready:false` renders a coming-soon card that
// launches nothing. Flip `ready` true and wire the launcher in `selectBonusGame` when the
// game is built. Keep `name` short and `blurb` to a single sentence so the cards stay even.
//
// A game's face is its ZINE COVER, a torn-paper collage drawn in js/zine.js and keyed on
// the id, so ADDING A GAME HERE MEANS DRAWING ONE THERE, and a roster entry with no
// cover falls back to the blank kraft an unwritten game wears (`__dev.bonus.covers()`
// says which are drawn). Nothing about the cover lives on this roster, deliberately: the
// covers share no furniture, no palette and no silhouette, which is the whole reason the
// shelf is legible, and a `mark`-style field here would be the first step back towards six
// objects told apart by a colour.
// `tint` survives that change because it is not the cover: it is the game's colour on the
// back-cover keepsake and the tape that pins it down.
// Two descriptions, deliberately, and they are not the same sentence at two lengths.
// `blurb` is written for the open zine, where there is room to say how a game FEELS.
// `line` is written for the shelf, where a closed zine is a picture and a name: it never
// appears on screen there, but it is read out in the tile's accessible name, so a shelf that says only
// "Redacted" out loud is a shelf with nothing in it. Keep it near 45 characters.
// The kicker is the open zine's, not the shelf's.
// `endlessTip` is on the four games whose endless side means something else by a miss than the
// shelf's ordinary rule; the rest take the default in renderBonusPage.
/* `sweep: true` is the SECOND AXIS for a game whose ceiling is reachable. The three games
   scored right/wrong over ten pages top out at 10/10 and then have nothing left to chase, so
   clearing all ten additionally stamps a TIME and best clean-sweep time becomes the chase.
   The clock scores the SWEEP and not the run: below the ceiling nothing changes at all, which
   is what keeps it off a player still learning the game.

   It is deliberately NOT on the three points games, and the reason is not that they don't need
   it (they don't; 60/50/60 are unreachable by design and Then What already grew a second axis
   in its longest chain) but that a clock would DELETE them. Only Here's 20s exists to force
   judgement over recall, and Redacted is a game about deliberating over which strip to buy.
   Nor is it on Ruthless, which is scored in seconds already. */
/* THE ORDER OF THIS ARRAY IS THE ORDER OF THE SHELF, and it is a designed order rather than
   the order the games were written in. There is no second list the way the challenges have
   one (CHALLENGE_SHELF): eight zines fit in a single row with no tiers to sort into, so the
   roster IS the reading order and a game is placed by being moved here.

   The sort key, so a ninth game can be placed without re-arguing it: what the page asks you
   to PRODUCE, cheapest first: a tap, then a word, then a title. Inside each family, order by
   how much of the catalogue you have to already carry to answer at all.

     you tap      the answer is somewhere on the page and you point at it
     you write a word   the song is named; one word of it is missing
     you write a title  the song is the answer, and the families differ by how much of its
                        own writing you are given to find it with

   The title family is the shelf's real ramp and it should stay in this order: a clean line,
   then a verse you have to buy a word at a time, then the song's words with the order and the
   singing taken out of them, then no words at all. Each one takes away the thing the last one
   was leaning on, which is a sentence a player never reads but can feel by the fourth cover.

   Two practical consequences of the order, both intentional. The first ready game is the zine
   that lies open when the shelf is first opened, so the front of the list has to be the one
   that explains what a bonus game IS in a single glance. And the back cover's keepsake reads
   the roster straight, so a run's record card walks the same ladder the shelf does. */
/* THE BLURB IS FOUR LINES ON THE OPEN SPREAD AND EVERY ONE OF THEM IS THE SAME LENGTH BY
   AGREEMENT: 121 to 133 characters, which is the band the first nine were written into. It is
   not a style rule. The shelf's open zine sizes its right leaf off this text, so a blurb 50%
   over the band pushes the Play sticker down and makes one game's spread visibly taller than
   its neighbours' -- which reads as that game being more important rather than as it being
   wordier. Aaron or Jack (171) and Track by Track (197) both broke it and were cut back on
   2026-09-21. Count the characters before adding a game; the copy is what gives, not the
   layout. */
export const BONUS_GAMES = [
  // Tap: the whole line is in front of you and nothing has to be recalled, only heard.
  { id: "spot-the-slip", name: "Spot the Slip", ready: true, sweep: true, endless: true,
    kicker: "find the wrong word", tint: "#bf5340",
    line: "One word in the lyric is an impostor. Catch it.",
    blurb: "One word in the lyric has been swapped for an impostor. Catch it before the clock runs out, and trust the ear that says it's wrong." },
  // Four picks down one song, a point each: every decoy is off the same song (see
  // buildChainPuzzle), so no pick is easier than another and none is paid more.
  // The four is CHAIN_PAGE written out; the two must stay in step.
  { id: "then-what", name: "Then What", ready: true, points: 4, endless: true,
    kicker: "what comes next?", tint: "#4c3f8a",
    line: "Three lines. Pick the one that comes next.",
    endlessTip: "No last page: one wrong line ends it",
    blurb: "One line of the song, and three more of its lines that might come next. Tap the right one, then do it again, four times a page." },
  /* ITS ENDLESS SIDE MOVES THE BAR RATHER THAN ADDING ONE: the page is cleared only by the
     RAREST card, so anything else ends the run. On the ten-page side every pick still pays and
     the page is never failed - the two sides ask different questions of the same hand, which is
     the sharpest example on the shelf of what an endless side is for. `best` is already the
     flag judgeOnly settles on, so nothing about the judging changes; what changes is that a
     run is now over when it comes back false. Ties still count as one answer between them
     (see `optimal`), so a hand the catalogue sings equally rarely can never kill a run. */
  // The one game on the shelf with no fail state: every card in the hand is really in the song,
  // so every pick pays, and the rarity is what the five points are for. See buildOnlyHerePuzzle.
  // Last of the tap games because it is the only one that asks about songs you are not being
  // shown: a card is priced by the rest of the catalogue, not by the song at the top.
  { id: "only-here", name: "Only Here", ready: true, points: 5, endless: true,
    kicker: "pick the rarest word", tint: "#1c7371",
    line: "Six words from the song. Pick the rarest.",
    endlessTip: "No last page: pick the rarest word every time, or it ends",
    blurb: "Here is the song, and here are six of its own words. Tap the one you think fewest other songs sing: the rarer, the more it pays." },
  /* AARON OR JACK: the end of the tap family, and the only game on the shelf that asks about
     something OUTSIDE the songs. A title is written on the page and you say which of the two
     producers made it: Aaron Dessner, Jack Antonoff, or both of them.

     It sits here for the shelf's own sort key: the page asks you to PRODUCE a tap, so it is in
     the tap family, and inside a family the order is how much you must already be carrying.
     Only Here prices a card by every song you are NOT being shown, which is the deepest ask
     the catalogue itself can make; this one is deeper still, because what it asks for is not in
     the catalogue at all. It WAS the last thing you could answer with one finger, until
     Nashville went a step further out still: past the credits on a record, out to songs that
     were never on one.

     THE POOL IS FOUR RECORDS (PRODUCER_ALBUMS) and that is a fairness decision rather than a
     scoping one. Across the whole twelve, "always say Jack" scores 57% while knowing nothing;
     across folklore, evermore, Midnights and TTPD, the four where both men actually worked,
     the split measures 50.6 / 44.8 / 4.6 and the meta stops paying. Widen the pool and the game
     starts grading whether you know which producer is busier rather than whether you know the
     record.

     THE PAGE NEVER PRINTS THE ALBUM, and must not be given it later. Midnights is nearly all
     Jack and evermore is nearly all Aaron, so naming the record hands over each record's prior
     before the player has thought about the song. The album is a hint you earn by recognising
     the title, which is the shelf's own register, and it goes on the page at the reveal where
     it costs nothing.

     ONE POINT A PAGE, "both" INCLUDED. A joint song paid extra once, and as only four songs in the
     pool are joint, a perfect run came to 10, 12, 14, or 16 by the luck of the deal, and a best off a
     generous one could not be matched on most of the rest. "both" has its two inks, its own verdict, and
     two charms instead, and `sweep` is what is left to beat after a ten. */
  { id: "aaron-or-jack", name: "Aaron or Jack", ready: true, sweep: true, endless: true,
    kicker: "name the producer", tint: "#3f9fb5",
    line: "Name the producer: Aaron, Jack, or both.",
    blurb: "One title from folklore, evermore, Midnights, or Tortured Poets. Who produced it: Aaron Dessner, Jack Antonoff, or both of them?" },
  /* WHO HELD THE PEN: Aaron or Jack's sibling, one axis over: that game asks which of two men
     made the record, this one asks how many people were in the room when the song was written.
     A title and nothing else again, and three cards: she wrote it ALONE, she wrote it with ONE
     other person, or a room of three or more put their names on it.

     It sits immediately after Aaron or Jack because the sort key puts it there and not because
     it arrived next. Both are taps, both ask for something that is not in the songs, and inside
     a family the order is how much you must already be carrying: that one is two names over
     four records, this one is the shape of a whole credit line over eight. Nashville still ends
     the family, because it steps off the records altogether.

     SHE IS A CREDITED WRITER ON ALL 259 SONGS, so the question is only ever how many names are
     beside hers, and the three cards are the only three answers there are. That is also why the
     data is stored as names rather than as a solo flag: see data/writers.json.

     THE POOL IS THE THREE COUNTRY RECORDS PLUS AN AUTHORED HANDFUL (PEN_ALBUMS + PEN_GUESTS),
     and it is Aaron or Jack's fairness decision in a different disguise. Solo writing is
     clustered by era far harder than production is: Speak Now is 22 songs for 22, reputation
     is none out of 15 and The Life of a Showgirl one out of 16. Deal the whole catalogue and a
     player who knows nothing but each record's habit scores 61% against a blind 33%: the game
     answered without being played. On this pool that falls to 38%: five points of edge for having
     learned every record's habit perfectly, against sixty-one on the open catalogue, which is
     the shortcut gone. `__dev.bonus.penPool()` re-measures it, and anything much above 38 means
     a record has been added that had already made its mind up.

     THE PAGE NEVER PRINTS THE ALBUM, for the reason above and for Aaron or Jack's. The record is
     most of the answer, and it goes into the meta at the reveal where it costs nothing.

     A FLAT PAGE, like Aaron or Jack's, and here the DEAL is balanced as well (see buildPenPuzzle:
     a page picks its bucket first and its song second), so all three answers come up equally
     often. Right or wrong out of ten, and `sweep` for Running Order's reason: the ceiling is reachable, so once 10/10
     stops being the question the clock is what is left to beat. */
  { id: "who-held-the-pen", name: "Who Held The Pen", ready: true, sweep: true, endless: true,
    kicker: "how many names?", tint: "#7a2230",
    line: "Alone, with one, or with a room?",
    blurb: "A title and nothing else on the page. Did she write it alone, with one other person, or in a room of three or more, herself included?" },
  /* NASHVILLE: built to the spec below (opened 2026-09-21).

     A title is written on the page and you say whether it is HERS, one of roughly seventy
     unreleased songs, verified, never on a record, or SOMEBODY ELSE'S. The decoys are real
     country songs from the same few years, so that nothing on the page is invented: an invented
     title can only be written in a register, and a register is a tell the player learns instead
     of learning the songs. Never a charting single, for that reason in reverse: recognising a
     hit is general radio memory rather than knowledge of her.

     THE THIRD DOOR IS THE GAME. Two doors and a right answer is a coin, and ten coins say
     nothing about the player who flipped them. So a wrong page costs TWO points (NASHVILLE_WRONG)
     and a run is allowed to finish BELOW ZERO. Floor it at zero and a player sitting on zero
     guesses for free, which is the correction falling over exactly where it was working hardest.
     The PASS door is what keeps that from being a tax on not-knowing: it pays nothing and costs
     nothing, so the page stops asking do you know this and starts asking do you know WHETHER you
     know this. Across a deal of obscure titles those are different questions, and the second is
     the better game. Two points and not one, because at one the door never paid: a blind guess
     came out level with a pass, and any hunch at all came out ahead of it. At two, a call you
     would get right two times in three breaks even, and passing is the better play below that.

     PASSING MUST BE CHOSEN. An expired clock is a wrong answer, not a free pass, or letting the
     eight seconds run out becomes the cheapest pass on the page and the clock stops mattering on
     precisely the pages it was put there for.

     NO ALBUM, NO YEAR, NO ARTIST ON THE PAGE: Aaron or Jack's rule for Aaron or Jack's reason.
     All three are the answer wearing a hint's clothes.

     THE DEAL MUST BE ERA-BOUNDED ON BOTH SIDES, and this is a fairness rule rather than a
     tidiness one: if her titles span a wider stretch of years than the decoys do, then a player
     who cannot place a title can still smell the later one, and the spread hands over the answer
     for free.
     BUT IT IS NOT ENFORCED BY A YEAR FIELD, AND MUST NOT BE GIVEN ONE. The decoy side is dated
     and verified, 2002 to 2006. Her side is not datable: most of these were never released, so
     the years either do not exist or are the internet's guesses, and a guessed year used as a
     bar would silently throw out good titles on bad evidence. What is enforced instead is the
     thing the rule was always actually about: no title may READ as later than the window. A
     player has no dates either; what leaks is a title that sounds modern beside a 2004 album
     cut, and that is caught by looking, not by a table. The scan was run over the pool on
     2026-09-21 and nothing failed it; the cultural markers in there (Britney, Brad Pitt, a six
     pack, a cowboy) all sit mid-decade.
     So the honest statement of this rule is: nothing in the pool obviously breaks the bound,
     which is weaker than proving it holds. Anything ADDED to her side later gets read against
     the decoys before it is let in, and a title that cannot pass that read does not get dealt:
     the ruthlessBar pattern, where a song can exist in the data and still be undealable.

     NO RAMP, AND THE CONSTANT THAT PROMISED ONE IS GONE (2026-09-21). It was specified as the
     easy end of both pools first and both sides tightening after, and there is no such end in
     the data: which of her titles are fan-famous, and which decoys sit slightly off her
     register, are judgements nobody has written down, and adding a `hard` flag by feel would be
     the era-tell coming back as a field. What the page balances instead is its DEAL: the side
     is chosen before the title (buildNashvillePuzzle), which pins a blind guess at exactly half
     whatever the two pools happen to be doing, on page three hundred as much as on page one.

     ITS ENDLESS SIDE DROPS BOTH THE PASS DOOR AND THE PENALTY: a wrong page ends the run, so
     there is nothing left for a minus to do and nothing to protect by passing. Ten pages is the
     calibration game and the endless side is the nerve game: the Only Here relationship, two
     questions off one hand, rather than the same game with the lid off. */
  { id: "nashville", name: "Nashville", ready: true, sweep: true, endless: true,
    kicker: "hers, or somebody else's?", tint: "#a8642c",
    line: "One title. Hers, not hers, or pass.",
    endlessTip: "No last page and no passing: one wrong call ends it",
    blurb: "A song she wrote and never released, or somebody else's record from the same few years. Wrong costs two. Passing costs nothing." },
  // The hinge of the shelf: the song is still named, but the answer is now written rather than
  // pointed at, which is the last page before every game below asks for a title.
  { id: "sing-it-back", name: "Sing It Back", ready: true, sweep: true, endless: true,
    kicker: "fill the gap", tint: "#8d4064",
    line: "A word is missing from the line. Write it back.",
    blurb: "A word has been lifted out of one of the song's own lines, and the song is named above it. Write the missing word back into the gap." },
  // Title family, gentlest: a whole line of the song's own writing, unmarked.
  { id: "name-that-song", name: "Name That Song", ready: true, sweep: true, endless: true,
    kicker: "lyric in, title out", tint: "#33628f",
    line: "Read the line, name the song, beat the clock.",
    blurb: "One line of a lyric and nothing else: no album, no word to start from, no second line. Write the title before the clock runs out." },
  /* ON ITS ENDLESS SIDE THE TITLE IS EVERYTHING: a page is cleared by naming the song and lost by
     naming the wrong one, and what it cost stops being scored. A strip is paid for off the clock
     instead (REDACT_PEEL_MS), because with free strips the best play was to buy the whole verse. */
  // The one game on the shelf scored in POINTS rather than pages cleared: `points` is what a
  // page opens worth, and every other surface reads its maximum off it (see bonusMaxScore).
  // Any future game that scores a page on a scale rather than right/wrong sets the same field.
  // Six rather than ten: a page cleared blind is the best thing that happens in this game, and
  // at ten it paid so far above a normally-peeled page that the sensible play was to sit and
  // stare rather than spend. Six keeps the same shape (a strip a point, floored at one) with a
  // shorter drop, so peeling the two or three you actually need is not a ruined page.
  { id: "redacted", name: "Redacted", ready: true, points: 6, endless: true,
    kicker: "how little do you need?", tint: "#3b4d31",
    line: "Peel the tape off a verse, and name it cheap.",
    endlessTip: "No last page: each peel costs two seconds, and one wrong title ends it",
    blurb: "A verse with its telling words taped over. Name the song for six points, less one for each strip you peel, but never less than one." },
  // The one game on the shelf with no lines on the page at all. See buildCloudPuzzle for why
  // the words are CHOSEN by rarity and SIZED by frequency, which are deliberately two
  // different signals doing two different jobs.
  { id: "word-cloud", name: "Word Cloud", ready: true, sweep: true, endless: true,
    kicker: "the song, out of order", tint: "#6b7a50",
    line: "A scatter of a song's own words. Name it.",
    blurb: "A song's own words scattered across the page, written biggest where it sings them most. Name the song they were all taken from." },
  /* SO MANY SIGNS: a row of drawn pictures with a song hiding in it. Every page carries TWO
     clues (data/signs.json, built from scripts/bonus/clue-list.md and the drawn marks by
     scripts/bonus/signs/build.py): it opens on a picture of a line or the song's story, says which
     it is (everybody knows picture puzzles as titles spelled out, and read the first row as one), and the
     title spelled out in pictures (or a second line, where the title will not draw) is held
     back as the rescue. Named off the first clue it pays 2; turned over, by the button or by a
     wrong guess, it pays 1. That is the game's one spendable resource, Redacted's peel in a
     single step. Placed after Word Cloud and before Running Order on the title ramp: the
     cloud took the order and the singing away, this takes the words themselves and leaves
     only what they pictured, and Running Order takes even that. The pictures are our own
     marks in the charm pen, every one coloured, never real emoji. */
  { id: "so-many-signs", name: "So Many Signs", ready: true, points: 2, endless: true,
    kicker: "pictures in, title out", tint: "#d8a21e",
    line: "One line of a song, in pictures. Name the song.",
    blurb: "One line of a song, drawn as a row of little pictures. Name the song for two points, or turn up a second row of them for one." },
  // The one game on the shelf that asks nothing about the words: a page is a track number and
  // an album, and ten seconds. Right or wrong like the tap and gap games, so a run is out of
  // ten and it takes `sweep` for their reason too, the reachable ceiling: at 10/10 an eleventh
  // perfect run would tie the tenth forever, and the clock is what it goes on to beat.
  // The end of the ramp: every other title game hands you some of the song's own writing.
  { id: "running-order", name: "Running Order", ready: true, sweep: true, endless: true,
    kicker: "name it from its number", tint: "#9c6b21",
    line: "An album and a track number. Name the song, fast.",
    blurb: "Track eight on Fearless. Track five on folklore. The album and the number are all you get, and ten seconds to put a name to it." },
  /* THE CAPITALS: the message hidden in the lyric booklet, and which song it was printed under.
     The only game on the shelf whose question was never on the record at all: a secret message
     is printed matter, not audio, so a player who has heard every song a thousand times and
     never opened a booklet cannot reach a single page of this by listening harder.

     It sits AFTER Running Order and before Track by Track, which is the title ramp's own sort
     key rather than the arrival date. The ramp is each game taking away what the last was
     leaning on: a clean line, a verse bought a word at a time, the words with the order and the
     singing stripped out, then no words at all, only a fact about the record. This is the step
     past that, a fact about the PAPER the record came in, and the album is not handed over with
     it the way Running Order hands one over. Track by Track still ends the shelf, because
     asking for a whole running order is further than asking for one title however deep.

     SEVENTY-TWO PAGES IN THE POOL, AND THAT IS THE WHOLE DESIGN CONSTRAINT. Five records carry
     messages (the debut through 1989) and nothing after, because she stopped hiding them, so
     unlike every other zine here the pages are AUTHORED DATA and they run out. The file holds
     seventy-three and the shelf deals seventy-two: "Forever & Always (Piano Version)" carries a
     message of its own and is barred shelf-wide as a second cut (RUTHLESS_SKIP_TITLES), which is
     the right answer here as well as everywhere else; the album's other Forever & Always is in
     the pool too, and a page whose honest answer is a variant of another page's is the trap
     TRACK_ALT_TAKES exists to keep out of Running Order. At ten a run it takes seven runs to see
     the pool, which on any other game would be the exhaustion bug that makes a generated puzzle
     worthless. Here it is the point: this is the one game whose
     answers are a finite set of facts, and learning all seventy-three is called knowing them.
     The run is therefore built to be PERFECTED rather than survived, `sweep` for the reachable
     ceiling's reason exactly as Running Order takes it, so that once 10/10 stops being the
     question the clock is what is left to beat. Do not price it as though the pool were deep.

     NO ALBUM ON THE PAGE, decided rather than inherited. Naming the record cuts the field from
     seventy-two to at most eighteen and turns the deepest ask on the shelf into a placement
     exercise, which is Aaron or Jack's rule and Nashville's for the same reason: the album is
     the answer in a hint's clothes. It goes into the meta at the reveal, where it is free.

     THE PAGE IS THE MESSAGE AND NOTHING ELSE, in the `bg-sheet`'s title slot where Running
     Order stands its question, so the reveal writes the real title over it and the page finishes
     as the lyric-sheet heading every reveal here ends on. That is also why it needs no answer
     card: the heading names the song and the album an inch above where a card would repeat them.
     Four of them are a single proper noun ("Toby.", "SAG.") and one runs to twelve words, so the slot has to hold both without being laid out around either. */
  { id: "the-capitals", name: "The Capitals", ready: true, sweep: true, endless: true,
    kicker: "which song hid this?", tint: "#8c745b",
    line: "A message from the liner notes. Name the song.",
    blurb: "Her first five records hid messages in the lyric booklets, spelled out in mismatched letters. Here is one. Name the song that hid it." },
  /* THE END OF THE SHELF AND THE END OF THE RAMP: every other game hands you something of the
     song's, and Running Order takes even the words away but still asks for one title at a time.
     This one asks for a whole record in order and is the only game here scored purely in
     SECONDS, so it carries `timed` for the Ruthless Game's reason; everything that reads a
     score reads that flag rather than assuming a run counts upward.
     No `points` (a track is early or late, never worth more or less), no `sweep` (the time IS
     the score rather than a second axis beside it) and no `endless` (the album already bounds
     the run, so an endless side would only be playing again). */
  { id: "track-by-track", name: "Track by Track", ready: true, timed: true,
    kicker: "the whole record, in order", tint: "#5e3184",
    line: "One album, top to bottom, against the clock.",
    blurb: "Pick a record and write its running order out from track one against the clock. The only way past track nine is to know track nine." },
];
/* ---------- The Ruthless run descriptor ----------
   NOT a bonus game and no longer in the roster above (2026-08-18). It is the object the Ruthless
   MODE hands to `startBonusGame`, because the mode still plays on the shelf's machinery: the same
   loop, drip, clock, verdict, countdown and give-up. Only the lens and the ending differ.

   It sat in BONUS_GAMES behind a `shelf: false` flag while the mode was being built, which cost
   every player-facing surface and the randomiser a filter (`shelfGames()`) to keep a card off the
   deck that was not a card any more. The mode owns its end path now, so the flag and the filter
   are both gone and the roster is the shelf again.

   `timed` is the flag that matters and it stays: this run is scored in SECONDS and a LOW number
   is the good one. Everything that reads a score reads that flag rather than assuming a run
   counts upward. See bonusScoreText / bonusPageScore / bonusTimed.

   Why it left the shelf at all: the mode's From the Top lens opens on the song's own first word,
   which was this card's stream exactly. Two identical puzzles under two scoring rules is the
   worst of both, so the whole-song version lives in the mode now, where a time is kept per lens.
   That is also why nothing was lost when the card went: From the Top IS the shelf game. */
export const RUTHLESS_GAME = {
  id: "ruthless-game", name: "Ruthless Game", ready: true, timed: true,
  kicker: "a word a second", tint: "#7d2b34",
  line: "A word a second until you name it.",
  blurb: "The song writes itself out from its very first word, one word every second, and the clock never stops. Guess as often as you like, because a wrong answer costs nothing but the seconds it took.",
};
// A bonus run is short by design; these sit beside the main game, they don't replace it.
export const BONUS_ROUNDS = 10;
export const BONUS_SLIP_SECONDS = 20;   // reading a whole line takes longer than naming a title
export const BONUS_NAME_SECONDS = 15;
/* Three cards and no reading: the page is a title you either place or you don't, and the honest
   answer arrives long before fifteen seconds do. Long enough to picture the record and talk
   yourself out of the wrong one, short enough that the page is a recall rather than a study. */
export const BONUS_WHO_SECONDS = 12;
/* Who Held The Pen gets the same twelve, and for the same reason rather than by copying the
   number: three cards, no reading, and a title you either place or you do not. It is if
   anything the slower of the two to think through. "how many names" has no single famous
   person to reach for the way "Jack or Aaron" does, but the extra time would be spent
   second-guessing a recognition that already happened, which is the deliberation the clock is
   here to cut off. */
export const BONUS_PEN_SECONDS = 12;
/* Nashville's clock is the tightest on the shelf, and deliberately tighter than Aaron or Jack's
   twelve. Twelve is bought there by a real slow path: picture the record, and the record implies
   the producer. There is no such path here; you place the title or you do not, so every second
   past recognition goes on hunting a tell in the writing rather than on remembering a song,
   which is the one skill this game must not pay. Eight is a title read twice and a decision. */
export const BONUS_NASHVILLE_SECONDS = 8;
// What a wrong page costs, against the one a right page pays, and the reason a pass is worth taking.
// See the roster entry, whose blurb says the number too: a run is NOT floored at zero, and a pass
// scores 0 rather than this.
export const NASHVILLE_WRONG = -2;
/* Now That I Know Better's floor: how many pages a clean Nashville run must have called RIGHT. Without one
   the charm for calling only what you know is ten taps on pass, which knows nothing. Six is most
   of the run, so the passes it allows are a few pages honestly declined, not a run sat out. */
export const NASHVILLE_KNOW_BETTER = 6;
/* Fifteen, Name That Song's budget, cut from twenty after a playtest. The line and the song are
   both on the page, so a player who knows it has the word in a few seconds and twenty left the
   clock with nothing to do. Not lower: the slack is for typing one word on a phone, and for
   singing up to the gap from the top of the section, which is honest recall rather than stalling. */
export const BONUS_BLANK_SECONDS = 15;
// Redacted's clock is a backstop rather than a pressure: the cost of thinking here is already
// the strips you peel while you think, so a tight clock would charge you twice for the same
// hesitation. Long enough to read two or three lines, weigh the blocks and write a title (cut from 30 after
// playtesting found 30 more generous than it needed to be);
// short enough that sitting on a page you can't place is a decision rather than a free wait.
export const BONUS_REDACT_SECONDS = 25;
// A correct answer never scores nothing, however much of the verse was uncovered; otherwise a
// page you have over-peeled becomes pointless to finish, which is the one thing the scoring
// must not do. Peels past the floor are simply free.
export const REDACT_MIN_POINTS = 1;
// On the endless side a page is worth one page however it was named, so a strip is paid for off the
// clock. A page hides about seven words: all of them come to fourteen of the twenty-five seconds,
// which leaves too little to read and type in, and one or two are worth it. With REDACT_FREE_MS or
// less on the clock a strip is free, so a peel never runs a page out. The page and the zine's tip
// both say "two seconds" in words.
export const REDACT_PEEL_MS = 2000;
export const REDACT_FREE_MS = 3000;
// Only Here's clock is not decoration. Without one the optimal play is to sit and mentally scan
// the song's whole lyric sheet, which is the free-recall failure the hand of six was built to
// cure coming back in through the side door. Long enough to read six words and commit, short
// enough that agonising is expensive. Down from the 30 the typed version needed.
export const BONUS_ONLY_SECONDS = 20;
// Pages 1 to ONLY_WIDE_PAGES deal a WIDE hand with an obvious outlier; after that the hand is
// COMPRESSED, with several words in the same one-to-three band and a false exotic among them.
// One wide page, to show how the game works: its outlier can be read off how common a word is
// anywhere, so somebody who knows no Taylor at all clears nearly every one. Hand composition is
// the only ramp this game has, since there is nothing else left to move.
export const ONLY_WIDE_PAGES = 1;
// Then What's clock is ONE POOL FOR THE WHOLE PAGE, spent across all four picks, and it is
// load-bearing rather than decoration: without it the optimal play is to sit and reason about
// three lines, which drains the sing-it-forward instinct the whole game exists to test. It was
// eleven seconds PER PICK, and that clock never asked a question: a song you know is tapped in
// two seconds and the other nine are thrown away, and one you don't is not saved by more of
// them. A shared pool turns the lines you know at once into time for the ones you have to sing
// your way to, and a hesitation on pick 1 is paid for on pick 4. No pick is easier than another
// by design: every decoy is off this same song and every pick pays one (CHAIN_PAY, js/bonus.js).
// The clock stops during the beat between picks, so only reading costs time.
// Twenty-two is a fan reading four sets of three lines with a little to spare; a half-known
// song runs dry. Tune it with __dev.bonus.chainClock(s).
export const BONUS_CHAIN_SECONDS = 22;
// Pages 1 to CHAIN_EASY_PAGES keep the chain inside one section; after that it is allowed to
// cross a section boundary, which asks a harder question: does the verse hand off to the
// chorus, the pre-chorus, the bridge?, and tests the song's architecture rather than its lines.
export const CHAIN_EASY_PAGES = 3;

/* ---------- Running Order ----------
   Naming a track from its number is instant recall or it is nothing: you either have the
   running order in your head or you are counting up from track one, and the whole game is the
   difference. TEN SECONDS is the entire scoring mechanism, which is why it is a round number
   rather than a tuned one. It is long enough to type a title you already have, and nowhere
   near long enough to walk an album up to track fourteen.

   An earlier build made the page worth six and decayed it a point at a time, so a run came out
   of sixty. It was cut for being two pressures doing one job: the clock was already the whole
   question, and a second falling number beside it gave the page a running total to read, a
   sentence of chrome to carry it, and a charm priced in a currency the game did not need. The
   page is right or wrong now, and the clock is the only thing on it that moves. */
export const BONUS_TRACK_SECONDS = 10;
/* The run's ramp: which track numbers a ten-page run asks for as it goes on, the opening tracks
   first, then the middle of the record, then the deep ones. By the number and nothing else, so any
   album long enough can come up in any stretch, and the ten seconds never change. Every stretch
   holds dozens of songs, so a run always has a fresh one to deal. An endless run has no ramp. */
export const TRACK_CLIMB = [
  { pages: 4, from: 1, to: 7 },
  { pages: 7, from: 8, to: 13 },
  { pages: 10, from: 14, to: Infinity },
];
/* The Capitals' clock, and it is Name That Song's fifteen rather than Running Order's ten even
   though this page is by far the shortest thing to READ on the shelf; four of the messages are
   one word. The number is not paying for reading time, it is paying for the one route the page
   leaves open. With no album printed there is nothing to place the message against except its
   own voice, and the honest play is to hear which record talks like that and then walk its
   running order; a ten-second page cuts that off and leaves only the pages you already had cold,
   which is Only Here's warning exactly: a clock set below the thinking DELETES the thinking
   rather than adding pressure to it. Fifteen is long enough to take that walk once and far too
   short to take it twice, so a message you cannot place is still a decision to let go of. */
export const BONUS_CAPS_SECONDS = 15;
/* ---------- The endless side of a game ----------
   A second way to play a game carrying `endless`: the same pages off the same clock, dealt
   until one is missed. There is no last page, so a run is not out of anything; the score is
   how many were cleared in a row, and the ten-page run's whole vocabulary of sweeps, clean
   sweeps and maximums is meaningless here and deliberately never shown.

   NO DIFFICULTY RAMP, AND THAT IS THE DESIGN RATHER THAN AN OMISSION. The obvious move is to
   shave the clock every few pages, and it was rejected: a clock that keeps tightening has a
   point past which the honest answer is impossible, and from there the number stops saying how
   far a player got and starts saying where the clock gave out, which is the same figure for
   everyone. The flat ten seconds is already the pressure. What ends a run is a page the player
   could have had and didn't.

   The rungs are shelf-wide rather than per game, because what they are about is depth in an
   endless run and not which zine it was played out of. Thirteen is the notebook's own number;
   twenty-five is roughly twice as far and needs a chunk of the running order held cold. */
export const BONUS_ENDLESS_RUNGS = [13, 25];
/* Word Cloud's clock. Longer than Name That Song's fifteen because a cloud is READ rather
   than scanned: the eye has to travel the whole page and weigh what it finds, and a line can
   be taken in at once. Short enough that a page you cannot place is a decision to move on
   rather than a free wait, which is the same bar Only Here's clock is set by. */
export const BONUS_CLOUD_SECONDS = 20;
/* The run's ramp, and the only one it has: pages 1 to CLOUD_WIDE_PAGES deal a WIDE cloud and
   everything after it a SPARE one. Nothing about the rules changes: the late pages simply
   give you less of the song to recognise, which is felt rather than announced. The two counts
   are what a page is dealt, not what it must fill; a song with a thin vocabulary hands over
   what it has and is re-rolled below CLOUD_MIN_WORDS (see buildCloudPuzzle). */
/* So Many Signs' clock: ONE budget for the page, across both rows. Turning over gives no
   time back, so the rescue is a trade of a point AND some of the clock. Longer than Word Cloud's
   twenty because a picture row is decoded rather than read, and a second row may still have to
   be read after it. */
export const BONUS_SIGNS_SECONDS = 25;
/* Its ramp: a ten-page run opens on this many rows that every reader shown them cold could name (marked in
   the data), then deals from everything. The endless side has none, since its number is a distance. */
export const SIGNS_EASY_PAGES = 3;
export const CLOUD_WIDE_PAGES = 5;
export const CLOUD_WORDS_WIDE = 25;
export const CLOUD_WORDS_SPARE = 15;
// What counts as spotting the impostor on sight (the Saw It Coming charm). Read against the
// page's own baseline, not the clock's remaining seconds, so it stays honest if a game's clock
// is ever retuned under it.
export const BONUS_SNAP_MS = 2000;

/* ---------- Aaron or Jack ----------
   THE FOUR RECORDS THE TWO OF THEM SHARE, and the only pool this game deals from. Named by the
   album key songs.json uses, and read through `bonusSongs()` like every other game here, so the
   shelf's own bars (second cuts, unheard demos) still apply on top of it.

   Measured off data/producers.json when the pool was chosen: over all twelve studio albums the
   credits run 53 Aaron / 75 Jack / 4 both, so a player who knows only that Jack is the busier
   of the two scores 57% having read nothing. Over these four it is 44 / 39 / 4, a coin flip,
   because Aaron owns folklore and evermore almost outright and Jack owns Midnights almost
   outright, and pooling them cancels each record's prior out. THAT CANCELLATION IS THE GAME'S
   WHOLE DEFENCE, so adding a fifth record means re-measuring rather than appending a string.
   The four joint ones are betty, Hits Different, But Daddy I Love Him, and thanK you aIMee. */
export const PRODUCER_ALBUMS = ["folklore", "evermore", "Midnights", "The Tortured Poets Department"];

/* ---------- Who Held The Pen ----------
   THE THREE RECORDS SHE ACTUALLY WENT BOTH WAYS ON. Measured over data/writers.json: the debut
   is 35% solo, Fearless 44%, Red 47%. Everything else in the catalogue has made its mind up:
   Speak Now is 22 of 22, and reputation, 1989, folklore, evermore, Midnights and The Life of a
   Showgirl are between 0% and 6%. A pool of decided records is a pool where the album IS the
   answer, which is the meta this game has to survive (see the roster note for the 61%). */
export const PEN_ALBUMS = ["Taylor Swift", "Fearless", "Red"];

/* THE OUTSIDERS, and they are authored rather than filtered because the filter is the problem.
   Three records alone would make the pool itself a tell in reverse: every title on the page
   would be a country-era one, and a player would stop reading the catalogue and start reading
   the pool. So a handful come from further up the catalogue.

   THEY ARE CHOSEN IN BOTH DIRECTIONS AND THAT IS THE WHOLE RULE. Taking only the surprising late
   solos, the five on The Tortured Poets Department, Vigilante Shit, my tears ricochet, would
   hand over a worse shortcut than the one it fixed: any title you did not recognise as country
   would be solo. So every record here brings co-writes and rooms along with its solos, and four
   of them bring exactly one of each. Measured, the outsiders run 41% solo against the three
   records' 43%, so recognising a title as late tells you nothing at all.

   A RECORD CAN ONLY JOIN IF IT CAN ANSWER BOTH WAYS. Speak Now is absent for that reason and not
   by an oversight: it has no co-writes to pair its solos with, so any Speak Now page is a solo
   page and a player who knows one fact about her catalogue knows it. reputation is absent from
   the other side, having no solos at all, and The Life of a Showgirl for the same reason in all
   but name: one solo in sixteen, and not a single co-write to pair it with.

   Spelled exactly as songs.json spells them, and validated at load (see installWriterCredits);
   a title that does not match does not throw, it silently stops being a page. */
export const PEN_GUESTS = [
  // one of each, from a record that made its mind up: the solo, a co-write, a room.
  "This Love", "Out Of The Woods", "Blank Space",
  "my tears ricochet", "cardigan", "exile",
  "no body, no crime", "champagne problems", "coney island",
  "Vigilante Shit", "Anti-Hero", "Lavender Haze",
  // Lover carries three solos, so it brings four others to sit beside them.
  "Lover", "Cornelia Street", "Daylight",
  "The Archer", "You Need To Calm Down", "Cruel Summer", "ME!",
  // The Tortured Poets Department is the one late record with a real spread of its own: five
  // songs she signed alone, which are the pages most likely to be got wrong for the right
  // reasons, and five more so that a Poets title is not a tell by itself.
  "My Boy Only Breaks His Favorite Toys", "Who's Afraid of Little Old Me?", "The Black Dog",
  "Peter", "The Manuscript",
  "Down Bad", "Florida!!!", "So Long, London", "Fortnight", "I Look in People's Windows",
];

/* ---------- Ruthless Game ----------
   The one game here with no clock to beat, because the clock IS the score: a page runs until
   it is named, and the run is the seconds it took, lowest wins. So there is no per-page budget
   in this block, only the pace the song comes out at and the price of walking away.

   A word a second, from the song's own first word. Deliberately NOT player-paced: a "pull the
   next word now" key was specified and cut, because pulling a word early either costs nothing
   (and then mashing it is the correct play, which turns the game into a reading-speed test) or
   costs exactly the second it saves (and then it is a comfort feature that hands the player the
   metronome). The whole character of the thing is that the metronome does not care about you.

   The give-up is an anti-deadlock valve rather than a fail state, and the price is set high on
   purpose: above what a bad honest page costs, so it is never a shortcut, only a mercy for a
   player who can already tell they are going to sit through another forty words to get there.
   It unlocks only after a real attempt so it can never be a reflex. */
export const RUTHLESS_WORD_MS = 1000;
export const RUTHLESS_OPEN_WORDS = 1;    // on the page before the first tick, so it never opens blank
// The give-up's two numbers are NOT constants any more and must not come back as a pair: six
// lenses whose medians run from 22 to 79 words cannot share one price. They are derived per lens
// from its own median by `ruthlessGiveUp` in js/bonus.js, holding the two ratios instead.
// What the gauge fills over. Nothing happens when it fills: there is no deadline here, it is
// purely a read on how expensive this page is getting, which a bar can say faster than a number.
export const RUTHLESS_PACE_SECONDS = 45;
/* The board ladder: a run total, in seconds, that every one of the six lenses has to come in
   under. Deliberately FLAT rather than scaled off each lens's median, which is the one place
   this mode breaks its own house rule and does so knowingly: the give-up and the snap are
   priced per lens because they are offers the mode makes to the player, and an offer has to be
   fair on the lens it is made on. A standard is not an offer. Verse 2 at a 79-word median is
   genuinely harder to bring under 45 seconds than Chorus at 22, and that gap IS the ladder:
   the top rung is meant to be a lens you dread, and knowing your second verses is what the
   mode is for. Absolute numbers also survive a lens being retuned, which per-lens rungs
   would not. */
export const RUTHLESS_RUN_RUNGS = [90, 60, 45];

/* ---------- The randomiser: one draw across everything the notebook can play ----------
   A launcher, not a game type. It picks a configuration and calls the same start function the
   player would have reached by hand, so a random run reports into its own mode's stats exactly
   as if it had been chosen from the shelf. Nothing here is sandboxed, because nothing here is
   new: the draw only decides WHICH existing run happens.

   Two rules shape the draw, and they pull in opposite directions.

   CATEGORY BALANCE. The leaves are wildly uneven: 33 challenges and 27 dark sides against two
   Infinite variants, so a flat roll over every playable configuration would be a challenge machine
   that mentions Infinite twice a year. Each category therefore carries its own share of the draw and
   splits it between its own entries, which is why `weight` below is a share of the whole and not
   a per-entry multiplier. The shares are an editorial hand, not a formula: they say roughly how
   much of the notebook each shelf is, damped so the big shelves can't drown the small ones.

   THE UNPLAYED LEAN. An entry you have never played counts RANDOM_UNPLAYED_WEIGHT times over
   inside its category (Classic swells as a shelf but splits by THE LEVEL LEAN, below). Because a category's total weight is the sum of its entries', a shelf you
   have barely touched also swells against one you have exhausted, so the lean works between
   categories as well as within them without a second rule to say so. It is a lean and never a
   filter: a played entry keeps a real share of the draw throughout. Once everything playable has
   been seen once, every multiplier is 1 and the draw settles into the category shares alone,
   which is the "completely random" end state.

   Playedness is tracked per token by the RANDOM_KEY ledger (storage.js), NOT per configuration.
   Album Focus is the reason: playing Midnights once is knowing Midnights, so it marks
   `album:midnights` and every difficulty of it counts as seen. Guests and Infinite variants
   follow the same reading. A plain difficulty run is the exception where the difficulty IS the
   thing drawn, so it tokenises per mode. */
export const RANDOM_UNPLAYED_WEIGHT = 4;

/* THE GOAL LEAN. A pinned charm is the one thing the player has said out loud that they are
   chasing, so the dice tilt toward the shelves that could actually close it: every pool entry
   the goal card would send them to counts RANDOM_GOAL_WEIGHT times over. Deliberately weaker
   than the unplayed lean, and deliberately a lean rather than a filter: the dice are for
   surprise, and a draw that quietly became "go and do your goal" would be the goal card's
   button wearing a disguise. The two leans multiply, so an unplayed goal entry is the fattest
   thing in the pool, which is the right answer to "I have pinned something I have never
   played". A goal that is already earned, or that has no open destination, leans nothing. */
export const RANDOM_GOAL_WEIGHT = 3;

/* THE LEVEL LEAN. Where the dice also choose a difficulty (Classic, Infinite, Album Focus and the
   guests) they lean toward the one the player is comfortable on: the hardest rung they have a
   strong run on (randomLevel in app.js). Without it the unplayed lean did the reverse, and dealt
   a player who had only met Relaxed and Easy something from Hard up two Classic draws in three.

   The numbers are shares, read by how many rungs a difficulty sits from the player's own. One
   rung up is the second likeliest thing, so the dice still nudge. Further up is rare and never
   zero, because a difficulty the dice refuse to deal is a lock nobody was told about. Once Ultra
   is comfortable the ladder is level again (`flat`).

   Lyricist is not a rung. It is another way of answering, so it goes by whether it has been
   played at all.

   There is no setting for this on purpose: the deal card names the difficulty before anything
   starts, and rolling again is free. */
export const RANDOM_LEVEL_LEAN = {
  home: 4,
  up: [3, 0.5, 0.1],     // one rung above, two, three or more
  down: [2, 1],          // one rung below, two or more
  flat: 2,
  lyricist: { played: 2, unplayed: 0.5 },
};

// `weight` is a share of the draw; the numbers are relative and don't need to total anything.
// `empty` categories (no unlocked entries yet, no guest fetched, today's daily already played)
// simply contribute nothing and the rest re-normalise around them.
// Custom is weight 0: the dice never deal it. A mode the player wrote themselves is no surprise,
// and a notebook that has never opened the workshop was being dealt "Unsaved mode". It keeps its
// row, and buildRandomPool keeps its entries, because the goal card finds its doors in the same pool.
export const RANDOM_CATEGORIES = [
  { id: "difficulty", weight: 12, label: "a Classic run" },
  { id: "infinite",   weight: 8,  label: "Infinite" },
  { id: "album",      weight: 14, label: "Album Focus" },
  { id: "guest",      weight: 5,  label: "a guest" },
  { id: "challenge",  weight: 22, label: "a challenge" },
  { id: "dark",       weight: 14, label: "a dark side" },
  { id: "bonus",      weight: 12, label: "a bonus game" },
  { id: "ruthless",   weight: 8,  label: "the Ruthless Game" },
  { id: "custom",     weight: 0,  label: "your own rules" },
  { id: "daily",      weight: 8,  label: "the daily" },
];

/* ---------- Challenge returns ----------
   Tokens only mint on a first-ever defeat, so a player who cannot beat what is in front of
   them needs a route back out. After seven completed base runs, an undefeated token-bought
   challenge can be returned to the locked shelf for its token. The challenge keeps its
   history and can be unlocked again later; quitting and dark-side runs never count. */
export const CHALLENGE_RETURN_RUNS = 7;
// Below this many distinct prompt words in the lifetime tally, a challenge's `thinAside` shows.
// Roughly eight runs of new words. Confidence Wager is the one challenge that gets easier
// the more you have played, and with 857 words its record stays mostly blank for dozens of
// runs, so this marks the newcomer stretch rather than the point the record becomes useful.
export const THIN_RECORD_WORDS = 100;

/* `tagline`: what the masthead says after the challenge's name while it is being played. Most
   challenges leave it out and the line reads the run's terms (pages and clock, see
   challengeTagline in app.js). A challenge sets it when its GOAL is the thing worth knowing
   and the terms say nothing about it: Deep Cut is "5 answers from one album", not "13 pages".
   It is also set where the terms would be untrue, as on the sudden-death runs, which only
   last thirteen pages if you survive them. `{field}` is filled from the dark-resolved entry,
   so a dark side that moves the number moves the line; one that changes the goal's shape
   sets its own `tagline` in `hard`.

   `desc` is the rule, `win` is the goal in one line ("Clear 9 of 13 pages."), and the terms
   under them (clock, suggestions, the word in the title) are written off the levers by
   challengeTermList in app.js, so a card cannot forget one or misstate it. `extra` is the one
   term a lever can't say, and a dark side with nothing to add sets it to null. A number written
   into `desc`, `win` or `extra` still has to move with its lever: tests/challenge-copy.test.mjs
   holds each one to it, in a table by card.

   `offer`, on every `hard`, is what the results page says to tempt you over to a dark side not
   tried yet. It has to stay true when the numbers beside it move: tests/results-challenges.test.mjs. */
export const CHALLENGES = [
  { id: "vanishing-word", name: "Vanishing Word", rule: "vanishing", mode: "medium",
    tagline: "{target} of 13 to win",
    // Nine, as the other one-tape cards ask: this is the free doorway, and beating it is where the
    // first token comes from. The dark side keeps ten.
    free: true,  cost: 1, target: 9, revealMs: 1500, tapes: 1,
    // Dark: less time AND less to read. `wordScale` is the fraction of normal size the prompt
    // renders at. It stays a DIFFERENT thing to Smallest Song, though: small and centred, and
    // it keeps its highlighter swipe. This one isn't asking you to hunt for the word, only to
    // read it before it's gone.
    // Playtested 2026-09-03 and retuned: at 600ms and 0.3 the word was still perfectly
    // legible at a glance, and once it has been READ the vanish costs nothing; you already
    // have the word. So the lever that matters here is not the timer, it is how expensive the
    // first read is. `wordFlip` turns the prompt 180 degrees (a familiar word inverted has to
    // be worked out rather than recognised), the scale drops again, and the blink shortens on
    // top of both. Small + upside down + gone is three obstacles to one act of reading, which
    // is the challenge the card has always claimed to be. The flip is deliberately carrying
    // most of the new weight: the scale and the timer move one notch each rather than two,
    // because 10/13 is still the bar and three hard nerfs at once would move the target as
    // well as the difficulty. Retune the three numbers together, never one alone.
    // Playtested again 2026-09-04: the flip was doing its job, but 0.26 still read as merely
    // small, so the scale alone moved on to 0.18, around 9-14px against the base clamp, which
    // is a word you have to lean into rather than one you take in at a glance. The timer and
    // the flip stayed where they were, since the finding was about the size and nothing else.
    hard: { offer: "the word is tiny, upside down, and gone in half a second",
      target: 10, revealMs: 500, wordScale: 0.18, wordFlip: true, win: "Clear 10 of 13 pages.",
      desc: "The word is tiny, upside down, and gone in half a second." },
    desc: "The word is gone after a second and a half. Read it fast and answer from memory.",
    win: "Clear 9 of 13 pages." },
  { id: "deep-cut", name: "Deep Cut", rule: "album5", mode: "easy",
    tagline: "{need} answers from one album",
    free: false, cost: 1, album: null /* any single album */, need: 5, tapes: 1,
    hint: false, extra: "common words",
    // Dark: the album is DEALT, not chosen. `randomAlbum` makes startChallenge pick a studio
    // album at run start and pin it to `album`, so the run can't be steered onto whichever
    // album happens to be going well, and it wants six, not five.
    // The copy is overridden too, unlike most dark sides: this card's wording states the
    // number out loud ("five"), so reusing it on a dark run would misstate the win condition.
    // It counts ANSWERS, not different songs: one song named on five pages is five of them. So the
    // card and every line about it say answers, and none of them says five songs.
    hard: { offer: "six answers this time, and the album is picked for you",
      tagline: "{need} answers from the album you're dealt", need: 6, randomAlbum: true,
      desc: "Six this time, and the album is dealt to you. Songs from any other album clear the page but don't count.",
      win: "Get 6 answers from the dealt album in 13 pages." },
    desc: "Get five right answers off one album. Any of the twelve will do, as long as all five come from the same one.",
    win: "Get 5 answers from one album in 13 pages." },
  { id: "word-modifiers", name: "Word Games", rule: "wordfx", mode: "medium",
    free: false, cost: 1, target: 9, noTitle: false, tapes: 2,
    // `fxFrom` starts the ladder partway up (page 1 is already warped, no gentle opening) and
    // `fxRamp` climbs it twice as fast, so the run tops out at full nonsense by the halfway mark.
    hard: { offer: "letters missing, then backwards, then jumbled as well",
      dropdown: false, fxFrom: 2, fxRamp: 2,
      desc: "The word is missing letters on page one, backwards on page two, and jumbled as well by page four." },
    desc: "The word gets more warped every few pages. Can you still read it once it's nonsense?",
    win: "Clear 9 of 13 pages." },
  { id: "one-of-a-kind", name: "One Of A Kind", rule: "newsong", mode: "easy",
    tagline: "the named song in {guesses} guesses",
    free: false, cost: 1, guesses: 3, tapes: 1,
    // The run ENDS on the named song, and the page it landed on is the score: low wins, and
    // it is the one card on the shelf scored that way (see markChallengeDefeated's `lower`).
    // Playtested 2026-09-04: the old run played all thirteen pages whether or not the song had
    // already been found, so the last nine pages could not change the outcome and the number
    // the card kept was a page tally that had nothing to do with the win. Ending on the answer
    // makes the record "found it on page four", a thing to beat rather than a thing to sit out.
    // One guess, not three. The copy states the number out loud, so it has to move with it.
    // `pool` deals the other pages from Normal's words. Among common words alone the hunted song's
    // page, which is dealt the rarest word it sings, gave itself away.
    hard: { offer: "one guess instead of three",
      tagline: "the named song in one guess", guesses: 1, pool: "normal", extra: "rarer words",
      desc: "You're handed one song you've never answered. A page it fits is coming, so save it for then. Name it on a page it doesn't fit and the run is over.",
      win: "Name that song with your 1 guess. The earlier the page, the better." },
    desc: "You're handed one song you've never answered. A page it fits is coming, so save it for then. Name it on a page it doesn't fit and you lose a guess.",
    win: "Name that song within 3 guesses. The earlier the page, the better." },
  { id: "choose-your-path", name: "Choose Your Path", rule: "path", mode: "medium",
    tagline: "{target} of 13 to win",
    free: false, cost: 1, target: 9, forks: [4, 8], tapes: 1,
    desc: "After pages 4 and 8 you pick one of two perks to keep: more time, a second go, a clue, or kinder words.",
    win: "Clear 9 of 13 pages." },
  { id: "wildcard", name: "Wildcard", rule: "wildcard", mode: "medium",
    tagline: "a new rule every page",
    free: false, cost: 1, target: 9, noTitle: false, tapes: 2,
    // Dark: two sub-rules at once. `stack` is read by applyWildcardRound, which only offers
    // PAIRS whose intersection still has a valid answer, and never pairs two visual gimmicks
    // (one is instant, one is timed: stacking them would start the vanish behind the curtain).
    hard: { offer: "two rules on every page instead of one",
      stack: 2, tagline: "two new rules every page",
      desc: "Two rules at once on every page now, and both change before the next one." },
    desc: "Every page brings its own rule: only one album, only titles that start with a vowel, or a word that vanishes. Read it before you answer.",
    win: "Clear 9 of 13 pages." },
  { id: "revolving-door", name: "Revolving Door", rule: "revolving", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 20, rotateMs: 5000, noTitle: true, tapes: 1,
    // Dark: the word goes sooner, five of them in fifteen seconds. Two seconds a word was tried, and
    // reading it and typing half a title took longer than that, so the keyboard decided the run.
    hard: { offer: "the word swaps every 3 seconds instead of 5",
      seconds: 15, rotateMs: 3000,
      desc: "The word swaps every 3 seconds now, and whatever you've typed still goes with it. Answer the word that's showing." },
    desc: "The word swaps every 5 seconds, and whatever you've typed gets wiped with it. Answer the word that's showing.",
    win: "Clear 9 of 13 pages." },
  { id: "shrinking-timer", name: "Shrinking Timer", rule: "accelerate", mode: "medium",
    free: false, cost: 1, target: 9, noTitle: true, pool: "easy", tapes: 2,
    // `accelTo` is reached on page nine and held (ACCEL_PAGES in app.js). The dark side stops at 4,
    // not 3: five pages in a row at three seconds would sink nearly everyone.
    accelFrom: 16, accelTo: 5,
    hard: { offer: "12 seconds to start, 4 by page nine, and rarer words",
      accelFrom: 12, accelTo: 4, pool: null,
      extra: null,
      desc: "You start on 12 seconds this time, you're down to 4 by page nine, and the words are rarer." },
    extra: "common words",
    desc: "You get 16 seconds on page one, and less every page. From page nine on, it's 5.",
    win: "Clear 9 of 13 pages." },
  { id: "title-in", name: "Title...?", rule: "titleHas", mode: "medium",
    tagline: "{target} titles with the word in them",
    // Twelve seconds, as On Tour!'s dark side: with no suggestions the whole title is typed.
    free: false, cost: 1, target: 9, seconds: 12, noTitle: false, dropdown: false, tapes: 2,
    // Titles are judged strictly here whatever the notebook's stem setting says (see the
    // titleHas branch in refreshRound): "crazy" wants a title with "crazy" in it, not
    // "Crazier". The pool is built strictly to match, so every page still has an answer.
    desc: "Flip the script: name a song with the word in its title, exactly as printed.",
    win: "Clear 9 of 13 pages." },
  { id: "short-title", name: "Short n' Sweet", rule: "shorttitle", mode: "medium",
    tagline: "{target} short titles",
    free: false, cost: 1, target: 9, pool: "easy", noTitle: false, tapes: 1,
    // `maxTitleWords: 1` drops the two-word allowance. The word pool tightens with it, so a
    // page always has a one-word title available to win with.
    hard: { offer: "one-word titles only",
      pool: null, dropdown: false, maxTitleWords: 1, tagline: "{target} one-word titles",
      extra: "rarer words",
      desc: "One-word titles only now. Two words is one too many." },
    extra: "common words",
    desc: "Only songs with one- or two-word titles count. Keep it short and sweet.",
    win: "Clear 9 of 13 pages." },
  { id: "lyric-lover", name: "Lyric Lover", rule: "verse", mode: "lyricist",
    tagline: "{target} whole lines",
    free: false, cost: 1, target: 6, tapes: 3,
    hard: { offer: "8 whole lines instead of 6",
      target: 8,
      desc: "The same again, with two more lines to find. Part of a line still doesn't count.",
      win: "Write 8 whole lines in 13 pages." },
    desc: "Answer with the whole lyric line, not the title. One word wrong or missing is forgiven, two aren't. Part of a line clears the page but doesn't count.",
    win: "Write 6 whole lines in 13 pages." },
  { id: "lyric-ink", name: "Long Story Long", rule: "ink", mode: "medium",
    tagline: "{ink} characters in 13 pages",
    free: false, cost: 1, ink: 900, seconds: 20, noTitle: false, dropdown: true, tapes: 3,
    // The only challenge scored in CHARACTERS rather than pages. Clearing a page and scoring
    // it are deliberately different things here: the lyric path already accepts any contiguous
    // run of four words that sings the prompt word, so the cheapest legal answer is about 18
    // characters and a page can always be passed for almost nothing. What the run asks is how
    // much of the passage around the word you dare write out before the clock takes the page
    // off you. Thirteen cheap answers is a spotless 13/13 and a lost run.
    //
    // NOT `mode: "lyricist"`, though it is a lyric challenge. Lyricist is lyricOnly, and that
    // shuts the title path, which is the whole reason the suggestions are on. Naming the song
    // banks its title's length (~14), a fast page you barely have to think about. Medium keeps
    // both paths open, and a typed line long enough to matter can't collide with the dropdown
    // anyway (titleMatchScore wants the query INSIDE a title, so a phrase past title length
    // ranks nothing). `noTitle: false` because a banned title would fight the rule: widening
    // validSongs is what puts more lyric on the page to write from.
    //
    // THE NUMBER WAS 400/600 AND IT WAS WRONG BY A FACTOR OF THREE. It was calibrated on ~2.5
    // characters a second, assuming recall and typing interleave: remember a bit, type it,
    // remember the next bit, which reads 400 as "about a median line (34 chars) every page".
    // Playtested 2026-09-02: 450 banked in THREE pages, ~150 a page, ~8 characters a second.
    // Somebody who holds the passage whole is not remembering while they type, they are
    // reciting, and they go at their ordinary touch-typing speed. So recall stops being the
    // constraint and the clock becomes the only one, which is the typing test the original
    // 23s dark side was written to avoid.
    //
    // WHICH IS WHY DARK NO LONGER BUYS MORE CLOCK. At 8 chars/sec five seconds is worth ~40
    // characters of headroom a page, more than the jump from one target to a higher one takes
    // away, so the old `seconds: 23` made the dark side EASIER per page than the base in
    // relative terms. Dark is the number alone now, on the same clock as the base.
    //
    // 900 is ~70 a page (1200, ~93, on the dark side). It was 1100 until 2026-12-25, off those three
    // pages by one very fast typist. Counted the way the game counts, over 1,500 passages, with three
    // seconds to read and remember and one to send, 1100 took 66 words a minute with no page missed.
    // The big typing studies put the average at 52 on a keyboard and 36 on a phone, so knowing every
    // lyric still lost it. 900 takes 54, or 64 with two pages missed: still a tough card. 800 is the
    // number for an average typist to just make it.
    hard: { offer: "1200 characters instead of 900",
      ink: 1200,
      desc: "More ink on the same clock. Titles still count, but long lyric passages are what will fill this page.",
      win: "Write 1200 characters in 13 pages. That's about 93 a page." },
    // Pencilled beside the goal on the card (renderChallengeDetail; *stars* mark the highlighter
    // swipe). The paragraph above is why: past recall, this run is a typing test, and a player
    // who knows the passage but types slowly loses it to the clock rather than to the lyric.
    // Dictation takes the fingers out and leaves the memory. Nothing here needs mic code: the
    // phone keyboard's mic and the OS's own dictation already type into the answer box, and the
    // ink count runs on normalized text, so dictation's stray capitals and commas cost nothing.
    aside: "Can't type that fast? Tap the mic on your keyboard and *say the line* instead.",
    desc: "Write as much of the lyric around the word as you can, because every word counts. A song title only banks its own length. Run out of time and the page banks nothing.",
    win: "Write 900 characters in 13 pages. That's about 70 a page." },
  { id: "wrapped-chain", name: "Wrapped Like A Chain", rule: "chain", mode: "medium",
    tagline: "a chain of {target} songs",
    free: false, cost: 1, target: 6, noTitle: false, pool: "easy", tapes: 3,
    // Dark, REWORKED 2026-09-01 after playtest (fun 1/5, fairness 2/5). The first version took
    // the suggestions away, and that turned out to be the wrong thing to take. rankMatches
    // filters the dropdown through roundAcceptsSong, so on the base run the suggestions ARE
    // the list of legal links: pulling them leaves you spelling a full title blind against a
    // letter you are holding in your head, on a 10s clock, with no way of clawing back a page
    // once one goes wrong. It read as unwinnable rather than hard, and a player reaching for a
    // dropdown that is not there is not making a decision, they are just stuck.
    // So the suggestions come back and the dark side takes TIME and the easy bucket instead:
    // 8 seconds to find a link, Normal's words, and eight links to make rather than six.
    // The dropdown still has to be READ and chosen from inside 8s, which is a real squeeze
    // without ever being a blank page. `pool: null` compounds with the letter; a rarer word
    // holds fewer songs, so fewer of them start with the letter you need, and pickChainWord
    // still guarantees an extendable word every page, a guard a WIDER bucket makes more
    // reliable, not less. `noTitle` stays off for the reason it always was.
    hard: { offer: "8 songs in the chain, 8 seconds a link, and rarer words",
      target: 8, pool: null, seconds: 8, tagline: "{target} links",
      extra: null,
      desc: "The same chain on a shorter fuse. Eight seconds a link, rarer words, and two more links to make.",
      win: "Link 8 songs in 13 pages." },
    extra: "common words",
    desc: "Each title has to start with the last letter of the one before. A miss doesn't break the chain, you just carry on from the same letter.",
    win: "Link 6 songs in 13 pages." },
  { id: "on-tour", name: "On Tour!", rule: "setlist", mode: "medium",
    free: false, cost: 1, target: 9, noTitle: false, tapes: 2,
    // Dark: roundAcceptsSong filters the dropdown to tonight's album, so the base run's
    // suggestions ARE a live tracklist of the album you were dealt. Take them away and you
    // have to recall the album unaided, which is the thing this challenge claims to test.
    //   The clock went 10s -> 12s on 2026-09-01 after playtest. The old note here said 10s was
    // deliberate because seconds would make a typed full title a typing race (the call Name
    // Three made), but that reasoning was written for a page WITH suggestions, where the
    // dropdown does most of the typing. With them gone the player is recalling the tracklist
    // AND spelling the title out inside the same ten seconds, and the long titles this
    // catalogue is full of ran out of clock on recall the player already had. The extra two
    // seconds are paid to the typing, not to the remembering.
    //   `studioOnly` restricts the setlist to the twelve studio albums (STUDIO_ALBUMS). The
    // full album list runs to sixteen groups, and the extra ones are the deluxe and Taylor's
    // Version tails: the nights that deal the one-of-one words and the songs nobody has the
    // running order of. It was a dark-side lever first, on the reasoning that the base run's
    // dropdown covers for a night you don't know; playtesting says it doesn't. Being handed a
    // deluxe tail is a night you scroll a tracklist you have never heard rather than a night
    // you play, whether or not the list is in your hand, so it is a BASE lever now and the
    // dark side simply inherits it. Twelve albums over thirteen stops means exactly one album
    // comes round twice, which buildTourSetlist already handles by cycling.
    //   `noTitle: true` was considered and dropped. albumWordMap is built with
    //   validSongs(w, false, false), so a word can be in an album's pool ONLY because of a
    //   title-match song; with noTitle on, that page would have no legal answer. Fixing it means
    //   one map per noTitle setting (the shortTitleWordLists shape), and albumWordMap is both
    //   Deep Cut's pool and part of the guest-shelf corpus snapshot, two halves to keep in
    //   step for a modest gain on top of a lever that already carries the dark side.
    studioOnly: true,
    hard: { offer: "no setlist to read from, and 10 pages to clear",
      dropdown: false, target: 10, seconds: 12,
      desc: "Same tour, no setlist in your hand. You have to know each album's songs yourself. Initials will do for a long title.",
      win: "Clear 10 of 13 pages." },
    desc: "You're going on tour! Thirteen nights through the twelve studio albums, and every answer has to come from that night's album.",
    win: "Clear 9 of 13 pages." },
  { id: "its-a-clock", name: "It's A Clock!", rule: "combo", mode: "medium",
    free: false, cost: 1, target: 9, noTitle: false, pool: "easy", tapes: 2,
    // The shared-clock economy. comboBonus IS the break-even pace: a correct answer refunds
    // it, so answering faster than it nets time and slower bleeds it. The dark side drops
    // that pace 5s -> 3s, thins the opening cushion and lowers the ceiling so good play can
    // never bank a buffer to coast on. Suggestions deliberately stay ON: typing a title blind
    // costs 3-5s on its own, so removing them here would put break-even out of reach outright.
    comboStart: 20, comboBonus: 5, comboCap: 30,
    hard: { offer: "14 seconds to start, and only 3 back for a right answer",
      comboStart: 14, comboBonus: 3, comboCap: 20, pool: null,
      extra: "rarer words",
      desc: "The shared clock starts on 14 seconds now, and a right answer only adds 3. Hit zero and it's over." },
    extra: "common words",
    desc: "Per-page timers. Who needs them? One 20-second clock runs through the whole game, and every right answer adds 5 seconds. Hit zero and it's over.",
    win: "Clear 9 of 13 pages." },
  { id: "switch-up", name: "Switch-Up", rule: "switchup", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 12, noTitle: false, tapes: 1,
    extra: "suggestions on title pages",
    desc: "Some pages want the song's title, some want a sung lyric line. It switches at random, so read the page before you answer.",
    // Dark: `flips` of the thirteen change what they want while the clock runs, somewhere between
    // `flipFrom` and `flipTo` seconds in. The goal and the clock are the base card's on purpose.
    hard: { offer: "five pages change their mind while you answer",
      flips: 5, flipFrom: 3, flipTo: 5,
      desc: "Every page still wants a title or a sung lyric line, but five of them change their mind while you're answering. Get in before the switch and it counts." },
    win: "Clear 9 of 13 pages." },
  { id: "double-trouble", name: "Double Trouble", rule: "multi", mode: "medium",
    tagline: "{target} of 13, {need} songs each",
    free: false, cost: 1, target: 8, need: 2, pool: "easy", seconds: 18, tapes: 2,
    // Dark: still TWO songs a page, on rarer words and a tighter clock, with a higher bar.
    // Deliberately not `need: 3`, which lands on Name Three's headline. `multi` is the only
    // rule the roster runs twice, so the two cards have to differ by axis and not just by
    // number: Name Three owns "more songs a page", this one owns "harder words to find them on".
    // It used to spend every song named for the rest of the run (`noRepeats`), and the
    // 2026-10-15 playtest found it never bit: two titles a page is about twenty-six of 250+ by page thirteen, so
    // the catalogue never thinned enough to matter. The goal went from 8 to 9 instead.
    // `minSongs: 4` is the fair floor Name Three has, set lower on purpose. At the bare `need`
    // the rarer words could deal a page with exactly two songs, which asks the player to name
    // every song the word is in. Four leaves two spare choices and keeps 578 of Normal's 715
    // words; three is the next lever to pull if 9 still plays soft.
    hard: { offer: "rarer words, a tighter clock, and 9 pages to clear",
      tagline: "{target} of 13, {need} songs each, rarer words", seconds: 15, pool: null,
      target: 9, minSongs: 4,
      extra: null,
      desc: "Still two songs a page, on rarer words and a tighter clock.",
      win: "Clear 9 of 13 pages." },
    extra: "common words",
    desc: "One song isn't enough! Name two different songs for every word. One wrong song loses the page.",
    win: "Clear 8 of 13 pages." },
  { id: "devils-path", name: "Devil's Path", rule: "devil", mode: "medium",
    tagline: "{target} of 13 to win",
    free: false, cost: 1, target: 9, forks: [4, 8], tapes: 2,
    // Four forks instead of two, early enough that the last curse bites on two pages. Curses are
    // permanent and stack, so this relies on the one-`time`-curse-per-run cap in the offer
    // pool: two time curses already bottom the page clock at its 3s floor, and In The Dark
    // landing on top of that (typing full titles blind in 3s) makes the run unwinnable by draw
    // rather than by play. The cap is live for BASE Devil's Path too, which is why base can no
    // longer draw crunch+drain.
    hard: { offer: "twice as many curses, and you keep them all",
      forks: [2, 5, 8, 11],
      desc: "Twice as many curses. After pages 2, 5, 8, and 11 you have to take one of two, and they all haunt you to the end." },
    desc: "Choose Your Path's alter ego. After pages 4 and 8 you're offered two curses and have to take one. It haunts you for the rest of the run.",
    win: "Clear 9 of 13 pages." },
  { id: "ready-for-it", name: "…Ready For It???", rule: "flashwarp", mode: "medium",
    mastery: 6, target: 9, revealMs: 1200, noTitle: true, tapes: 4,
    desc: "The word is backwards, jumbled, and missing letters. You get about a second, then it's gone.",
    win: "Clear 9 of 13 pages." },
  { id: "home-invasion", name: "Home Invasion", rule: "spite", mode: "medium",
    // Four thefts of three empty twelve seconds exactly, so the last page a player is left with is
    // three seconds long. From ten it was one, which nobody can answer in.
    mastery: 6, target: 9, seconds: 12, penalty: 3, tapes: 4,
    desc: "You start with 12 seconds a page. Every miss is a home invasion that steals 3 of them for good, so the fourth one ends the run.",
    win: "Clear 9 of 13 pages." },
  // `mode` is a DIFFICULTY (a MODES key), never a gameType. This entry once said "infinite",
  // which is not one: the run fell back to Normal while the card read every lever as off and
  // promised no suggestions, no clock and the word allowed in the title.
  { id: "thirty-one", name: "Thirty-One", rule: "survive", mode: "medium",
    tagline: "clear page {target}",
    mastery: 6, target: 31, tapes: 4,
    desc: "Normal's rules, but you only get one life. One miss and it's over.",
    win: "Clear 31 pages in a row." },
  { id: "smallest-song", name: "The Smallest Song", rule: "tiny", mode: "medium",
    mastery: 6, target: 9, tapes: 4,
    desc: "The word shrinks to almost nothing, tilts, and drifts around the page. Good luck finding it.",
    win: "Clear 9 of 13 pages." },
  // ---- Tier C minigames (own input / lose-state). ----
  { id: "impostor", name: "Impostor", rule: "impostor", mode: "medium",
    tagline: "{target} real words, every fake flagged",
    free: false, cost: 1, target: 6, seconds: 15, tapes: 2,
    // Dark: more fakes, and cannier ones. `impostorCount` lifts the fakes from 4 to 5 (read
    // through impostorCountNow, one more chance to mis-flag), `impostorHardWords` swaps the
    // decoy pool for DARK_IMPOSTOR_WORDS (the hardest-to-dismiss tier), and the clock drops
    // 15s->10s. The target is pinned at 7 real answers rather than inherited from the base 6:
    // flags never count toward it, so the base leaves three of its nine real pages spare and
    // the dark side one of its eight. Inheriting 6 would hand the dark side a second one.
    hard: { offer: "more impostors, less time, and better fakes",
      seconds: 10, impostorCount: 5, impostorHardWords: true, target: 7,
      win: "Catch every impostor and answer 7 real words.",
      desc: "More impostors, less time, and the fakes are words you could swear you've heard her sing. One wrong flag or one missed impostor still ends the run." },
    desc: "Some of these words are impostors no Taylor song sings. Flag those and answer the rest. A wrong flag or a missed impostor ends the run. A wrong song only costs the page.",
    win: "Catch every impostor and answer 6 real words." },
  { id: "sea-of-songs", name: "Sea of Songs", rule: "sea", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 10, noTitle: false, tapes: 3,
    // Dark: fewer needles AND less time. `seaMinValid`/`seaMaxValid` (read through
    // seaMinValidNow/seaMaxValidNow) cut the genuine answers per grid from 2-4 down to 1-2, so
    // the same 16-tile sea hides as little as a SINGLE right song, and the clock drops 10s->7s.
    //   NOTE ON TRAPS: the original plan seeded "trap" tiles, titles that hold the word but
    //   whose lyrics don't. A full-corpus scan found only 2 such (word, song) pairs across the
    //   word list (all "Mary's Song"), so a per-word trap can essentially never be drawn; it would
    //   be inert. The looser alternative (a title that merely LOOKS like the word, e.g. "star"
    //   vs "Starlight") is a word-perception gotcha, a design lane we deliberately avoid. So the
    //   dark side leans on the honest, plentiful squeeze instead of a trap that can't fire.
    hard: { offer: "only one or two right titles a page, and less time",
      seconds: 7, seaMinValid: 1, seaMaxValid: 2,
      desc: "The same sea of titles, but only one or two of them are right now, and you have less time to find them." },
    extra: "no typing",
    desc: "Sixteen song titles on every page. Tap one whose lyrics hold the word. Two to four of them do, the rest are decoys, and one wrong tap loses the page.",
    win: "Clear 9 of 13 pages." },
  { id: "common-thread", name: "Common Thread", rule: "common", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 3.5, noTitle: false, dropdown: false, tapes: 2,
    // Dark: a fourth line AND a tighter thread. `commonLines` (read through commonLinesNow) shows
    // four lyrics instead of three, so there's more to scan and a fourth constraint on the shared
    // word; `commonMaxAccept: 1` (commonMaxAcceptNow) makes the generator hunt for a page where
    // only the intended word threads every line, so lucky near-answers dry up. The clock drops to
    // 3s. Both are fair: the intended word is always accepted, and any genuine thread still
    // counts, so a rare page that can't reach a unique thread doesn't reject a legitimate answer.
    hard: { offer: "four lines instead of three, and 3 seconds to type it",
      seconds: 3, commonLines: 4, commonMaxAccept: 1,
      desc: "Four lines from four songs now, and one word runs through every one of them. You get 3 seconds to type it." },
    desc: "Throw everything you know about this game out the window. Three lines from three songs, and you type the one word they all share. You get 3.5 seconds.",
    win: "Clear 9 of 13 pages." },
  // ---- Knowledge-flex batch. tapes:0 (unrated) until they've been played enough to
  //      rate honestly; seals are placeholders pending real motifs. ----
  { id: "odd-one-out", name: "Odd One Out", rule: "oddone", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 12, noTitle: false, dropdown: false, tapes: 2,
    // Dark: a wider grid AND a shorter clock. `tiles` (read everywhere through oddTilesNow)
    // widens the board to 6, so the odd one hides among five genuine holders rather than
    // three: nearly twice the songs to rule out, in two thirds of the time. The word picker
    // filters to words with enough holders to fill the wider grid, so it can't quietly
    // collapse back to a four-tile page. All three copy sites state the count, so all three
    // move with it.
    hard: { offer: "six songs instead of four, and less time",
      seconds: 8, tiles: 6,
      desc: "Six songs now, and the word hides in the lyrics of five of them. Only one never sings it, and you have less time to find it." },
    extra: "no typing",
    desc: "Four songs, and the word hides in the lyrics of three of them. Tap the odd one out, the only song that never sings it.",
    win: "Clear 9 of 13 pages." },
  { id: "whose-line", name: "Whose Line?", rule: "whoseline", mode: "medium",
    free: false, cost: 1, target: 10, seconds: 5, noTitle: false, dropdown: false, tapes: 1,
    // Dark: a thinner line AND a shorter clock. `hardLines` drops the song's hook (any line it
    // repeats: the chorus names the track on sight) and draws from the WHOSE_HARD_POOL
    // shortest distinct lines rather than any of them, and `minWords` lowers the floor so
    // those shorter lines are in the draw at all. buildWhosePuzzle falls back to the base draw
    // if the corpus can't produce a hook-free line, so this never costs a playable page. The
    // clock was long held at the base eight on the theory that four songs couldn't be read any
    // faster; playtesting said otherwise on both sides, so the base moved to five and the dark
    // side to three, where reading speed is deliberately part of what's being tested.
    hard: { offer: "no choruses, and 3 seconds instead of 5",
      hardLines: true, minWords: 4, seconds: 3, target: 11,
      desc: "Still no prompt word, and no chorus to lean on. One short line, four titles, three seconds.",
      win: "Clear 11 of 13 pages." },
    extra: "no typing",
    desc: "No prompt word at all. You get a single line of lyric and four songs, five seconds to place it, and no second guesses.",
    win: "Clear 10 of 13 pages." },
  { id: "both-of-us", name: "Both Of Us", rule: "bothwords", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 20, noTitle: false, pool: "easy", tapes: 2,
    extra: null,
    // `bothMinSongs` is the winnability floor: a pair is only served if at least this many
    // songs hold every word on the page, so no page can be drawn unanswerable. Base asks for
    // four: at two, half the pages had three songs or fewer, and knowing both words well could
    // still lose the page. The dark side drops to one, where the page really is that single song.
    bothMinSongs: 4,
    // Dark: a THIRD word, the last of the slack gone, and less time. `words` (read everywhere
    // through bothWordCountNow) is what the partner draw builds to, so the guard, the prompt
    // display, the soft reject and the reveal all widen together. All three copy sites state
    // the count, so all three move with it.
    // Playtested 2026-09-04 and the target came down with it. Three rare words sharing a single
    // song is a far narrower page than two, and nine of them was a ceiling you could play well
    // for a whole run and still not reach; the run stopped being about reading the pages and
    // started being about the arithmetic. Six of thirteen leaves room to lose the pages that
    // genuinely are unfindable and still win on the ones you can read. The bar moves; the page
    // itself is untouched, because the page was never the problem.
    // `bothMaxSongs` keeps "don't" and "now" off this side, which promises rarer words: a word in
    // more songs than this is never dealt.
    hard: { offer: "three words on the page, and rarer ones",
      seconds: 15, words: 3, bothMinSongs: 1, bothMaxSongs: 60, pool: null, target: 6,
      desc: "A third word joins the page, and the words are rarer. One song has to hold all three, and it's usually the only one that does.",
      win: "Clear 6 of 13 pages." },
    desc: "Two words on the page instead of one. Name one song that sings both. Half right, and you can try again. Neither one, and the page is gone.",
    win: "Clear 9 of 13 pages." },
  { id: "name-three", name: "Name Three", rule: "multi", mode: "medium",
    tagline: "{target} of 13, {need} songs each",
    free: false, cost: 1, target: 8, need: 3, seconds: 30, noTitle: false, tapes: 3,
    minSongs: 9, missCost: 5,
    // Double Trouble's rule, taken deeper: three songs a page instead of two, and drawn from
    // the whole word pool rather than the common one. `need` already drives the banner, the
    // soft reject and the winnability filter, so this is a registry entry, not new machinery.
    // `noTitle: false` overrides Normal's usual ban: finding three songs for one word is hard
    // enough without also ruling out the ones that wear it on the cover, and the titles are
    // the rung that gets a player from two songs to three.
    // `minSongs` is the room a word has to have, counted in songs off the twelve albums (one
    // per song, not per pressing). The bare `need` floor was a winnability guard, not a fair
    // page: "grass" passed it with four holders, two of them strays from outside the albums,
    // which asks the player to name nearly every song the word is in. Three times `need`
    // leaves a page of genuine choices: 318 of Normal's 715 words on this side, 259 on the dark.
    // `missCost` is what a title that never sings the word costs: seconds, not the page. A
    // sung line can only ever land on a song that holds the word, so lines were free to try
    // and titles were a gamble that could throw away three good answers at once.
    // Dark: a fourth song on the same thirty-second clock, the titles taken back off the
    // table, and a target lowered to keep the run survivable; four different songs for one
    // word is the wall, not the page count. Seven pages of it was measured in play as a wall
    // on top of the wall, so it asks for five. The clock deliberately does NOT tighten: naming
    // a fourth song is already the whole difficulty, and taking seconds away on top would make
    // it a typing race instead.
    hard: { offer: "four songs a page, and none with the word in its title",
      need: 4, target: 5, noTitle: true, minSongs: 12,
      extra: null,
      desc: "Four different songs for every word now, and none of them with the word in its title. A wrong song still costs 5 seconds.",
      win: "Clear 5 of 13 pages." },
    extra: null,
    desc: "Name three different songs for every word. A wrong song costs 5 seconds, not the page.",
    win: "Clear 8 of 13 pages." },
  // ---- Risk batch. Four challenges over one shared bead economy: answering is ordinary,
  //      the difficulty is the DECISION you make around each answer. The currency is beads
  //      (`score`, the correct-answer count), so `challengeWinCheck`'s score >= target keeps
  //      working untouched: a wager just moves the number up or down. Two consequences the
  //      rest of the code has to respect: a run can END on more beads than it has pages (so
  //      nothing may render "20 / 13", see riskProgressText), and the bracelet still strings
  //      exactly one bead per page (a bead won at stake wears a horseshoe trinket instead).
  //      ONE RULE FOR EVERY DARK SIDE HERE: never tighten the answer. These rules multiply
  //      risk (a Press pot at depth n survives with p^n, an Insurance run needs p^13), so a
  //      dropped answer probability doesn't make the decision harder, it deletes the decision.
  //      Each dark side below moves the ECONOMY or the INFORMATION instead. Their targets are
  //      also the one place a dark number is pinned to a base that is still a first guess, so
  //      if a base target moves, move its dark one by the same delta rather than leaving it. ----
  { id: "press-your-luck", name: "Press Your Luck", rule: "press", mode: "medium",
    tagline: "bank {target} beads",
    free: false, cost: 1, target: 20, seconds: 12, noTitle: false, tapes: 2,
    // Dark: no shallow banking, and a target the base's dominant line can't reach. That line is
    // "ride to three, bank, repeat": four cycles of three pages at a pot of 6 is 24, past the
    // base's 20, and never more than three answers of exposure at a time. The target is what does
    // the hardening (see below). `pressMinRide` (read through pressMinRide(), which gates the
    // between-pages offer) keeps the pot shut until it is that deep, so the first two pages of
    // every ride are committed before you see them and the least a bank can pay is 3, not 1. The
    // run-end settle still banks whatever is riding, which is the honest escape valve on the
    // closing pages and stays exactly as it is.
    //   Target went 26 -> 30 on 2026-09-01 after playtest (fun 4/5, fairness 4/5. The shape is
    // right, the bar was low: a clean run banked 34). Re-derived against pages, not EV. Riding
    // three at a time is worth 6 a cycle: four of them fills twelve pages for 24, and the
    // thirteenth rides alone into the settle for 25. 26 therefore asked for one ride of four
    // (3+3+3+4 = 28) and nothing more. At 30 that line falls short too, so the run has to carry
    // either three rides of four (4+4+4+1 = 31) or a ride of five (3+3+2+5 = 30), a pot of 10 or
    // 15 exposed to a single miss, which is the decision the challenge is actually for. Base + 10.
    //   The lock went 3 -> 2 on 2026-12-25. This card is one decision, bank or ride, and at three
    // more than half of those offers were gone, with two wiped pots in three lost on a page the
    // player had no say in. That is dull rather than hard. At two there are about six offers a run
    // instead of four, and the sums above don't move, because none of them banks before two.
    hard: { offer: "no banking until the pot is two pages deep",
      target: 30, pressMinRide: 2,
      desc: "The same pot, but you can't bank it until it's two pages deep, and one miss still wipes it. Whatever's in the pot after page 13 is yours.",
      win: "Bank 30 beads in 13 pages." },
    desc: "Right answers fill a pot: 1 bead, then 2, then 3, and so on. Bank it whenever you like and start again. One miss wipes it. Whatever's in the pot after page 13 is yours.",
    win: "Bank 20 beads in 13 pages." },
  { id: "confidence-wager", name: "Confidence Wager", rule: "wager", mode: "medium",
    tagline: "finish on {target} beads",
    free: false, cost: 1, target: 26, seconds: 12, noTitle: false, maxStake: 3, startBeads: 3, tapes: 2,
    // Target went 20 -> 26 on 2026-11-05, and the card moved from easy to tricky with it. A hit
    // pays stake + 1 and a miss loses the stake, so a flat stake of s over thirteen pages needs:
    // s=1, 12 right; s=2, 10 right; s=3, 9 right. Staking nothing tops out at 16. At 20 the
    // cautious flat 1 won on ten pages; at 26 it is all but dead, so you have to actually bet,
    // and that is what moved the tier. It still sits below Press Your Luck, where one miss can
    // take a whole pot: here a miss only ever costs the stake.
    // Dark: the axis here is INFORMATION, so that is what it takes. wagerTease sells two
    // readings of a face-down word: the rarity band worded, and your own lifetime record with
    // it. `wagerTeaseSelf` drops the objective half and leaves you betting on self-knowledge
    // alone, which is the thing the challenge is named after; a word you have never had says
    // exactly that, and with nothing beside it that reads as the warning it always was. Note it
    // REMOVES a fact rather than adding one, so the standing rule (never hand over anything the
    // word itself could be deduced from) is respected by construction.
    // `startBeads: 1` is a throttle, not flavour: the stake cap is min(maxStake, score), so
    // page one you can stake a single bead and the ceiling `maxStake: 4` opens only once you
    // have built a bankroll. adjustBeads floors at zero with no debt, so a big early miss
    // leaves you grinding +1 a page, which cannot reach the target: the run is decided in its
    // first four pages, which is the point.
    //   Target went 24 -> 30 on 2026-09-01 after playtest (fun 4/5. The bet is right, the bar
    // was low: a run that cleared only ten of thirteen pages still finished on 39). Opening on
    // one bead the bankroll doubles at best each page it is fully staked, so 1 -> 2 -> 4 -> 8
    // reaches the old 24 inside six pages of confident play with the back half spare. 30 wants
    // the ceiling of four staked and landed deep into the run rather than banked away from once
    // the arithmetic is safe, which is the page this challenge is named after.
    //   Then 30 -> 36 on 2026-11-05 with the base's 20 -> 26. Staking the most you can every
    // page, 30 fell to ten right with the misses last; 36 wants eleven (ten stops on 35).
    // Misses first need fewer, nine, because losses stop at an empty bankroll. Base + 10.
    // One page a run, 4 to 12, deals a word sung in only one or two songs (pickWagerRareWord), or the
    // card's two reddest lines could never be read. Only on this side, where the slip gives the warning.
    hard: { offer: "you bet without being told how rare the word is",
      startBeads: 1, maxStake: 4, target: 36, wagerTeaseSelf: true,
      extra: "start with 1 bead, stake up to 4",
      desc: "Only your own record to go by this time. Right, you win your stake plus a bead. Wrong, you lose it.",
      win: "Finish on 36 beads after 13 pages.",
      thinAside: "This one rewards a *long memory*. With a thin notebook, you'll be betting blind." },
    thinAside: "This one rewards a *long memory*. With a thin notebook, you'll mostly be betting on rarity alone.",
    extra: "start with 3 beads, stake up to 3",
    desc: "Bet on a word before you see it, going by how rare it is and your record with it. Right, you win your stake plus a bead. Wrong, you lose it.",
    win: "Finish on 26 beads after 13 pages." },
  /* SHELVED (2026-07-28, second time): Double Or Nothing is off the roster because it and Press
     Your Luck have converged into one challenge. They share the pot, the bank-or-ride offer, the
     wipe on a miss, 13 pages and a target of 20, and differ only in whether the pot escalates by
     adding or by doubling. That is a tuning difference wearing two seals, and it is not what the
     player experiences as a separate rule. This is NOT the scale-invariance problem that shelved
     the first version: the target fixed that, and the doubling rule below is sound in isolation.
     To bring it back, give it an axis Press Your Luck does not have rather than a steeper curve
     on the same one. The likeliest is escalating DIFFICULTY instead of stake, so the odds fall as
     the payout climbs: each step of a chain drawing a rarer word on a shorter clock, suggestions
     gone by depth three. Press Your Luck would then be how many pages you let ride, and this how
     deep you dare run one chain. Retarget from scratch if so, since p is no longer flat.
     The pot machinery in app.js is SHARED with Press Your Luck and stays live; only
     `doubleRuleActive()` goes permanently false. See PLAN.md.
  { id: "double-or-nothing", name: "Double Or Nothing", rule: "doubleup", mode: "medium",
    free: false, cost: 1, target: 20, seconds: 12, noTitle: false, tapes: 1,
    blurb: "12s · suggestions · let a page ride and the next one is worth double",
    desc: "Clear a page and it's worth one bead. Take it, or let it ride: the next page you clear is worth double, and the one after that double again. Miss while a chain is riding and every bead in it goes, and banking a page at a time can never reach 20.",
    win: "Finish the run on 20 beads." },
  */
  { id: "insurance", name: "Insurance", rule: "insurance", mode: "easy",
    tagline: "survive all {target} pages",
    free: false, cost: 1, target: 13, seconds: 15, tokens: 3, tapes: 1,
    // REWORKED 2026-09-01 after playtest (fairness 1/5, both sides). The bead economy is GONE
    // from this challenge, no tokenValue, no end-of-run cash-in for shields you never spent,
    // and `target: 13` now means the thirteen PAGES, read off roundResults rather than off a
    // bead total. Insurance is the one risk rule with no bet in it: every page is answer-or-die
    // and the only decision is whether to spend a shield, so a second currency laid over the
    // top was fluff at best. At worst it was a lie. The old sums made a shielded rescue cost
    // more beads than it saved, so the winning line was "answer all thirteen and cash the
    // shields in", which is a rule telling you not to use the mechanic it is named after; and
    // a page-one death still paid out three unspent shields, so the results screen congratulated
    // a run that lasted one page with six beads.
    // What is left is the rule as stated: survive all thirteen pages. A shield takes a miss for
    // you and nothing else does, so shields are pure survival and spending one is a straight
    // trade of a future rescue for this page. Untouchable (win with every shield unspent) is
    // what still rewards not needing them, a charm, where it belongs, rather than a tax on
    // the win condition.
    // Dark: sharpen the trade, never the answer. This is sudden death over 13 pages, so p
    // compounds savagely: taking the suggestions away would turn it into a lottery rather than
    // a harder challenge. So the dark side carries two shields where the base carries three,
    // and pays three seconds for them. 15s -> 12s is the only pressure on the answer itself, small
    // enough to leave the survival curve intact.
    hard: { offer: "two shields instead of three, and 3 seconds less a page",
      tokens: 2, seconds: 12,
      desc: "One unshielded miss still ends the run. You only get two shields this time, and three seconds less on every page." },
    extra: "common words",
    desc: "One miss ends the run, unless you shielded that page first. You have three shields, and you spend one before you answer, so it's gone even if you get the page right.",
    win: "Survive all 13 pages." },
  // Named for the opening track of folklore, and for the rule: one song, and no second choice.
  // The words are ONE_SONG_WORDS, never a rarity pool, so `pool` is not a lever here. Twenty
  // seconds, not Normal's ten, because the page is a search of the whole catalogue with nothing
  // to narrow it, and the pleasure is in the placing. `noTitle: false` because no title holds any
  // of these words, so the ban would be a rule with nothing to do.
  // Tapes 3 was reasoned, not played: it is the only card where a page has a single right answer
  // and a wrong title ends it. Both Of Us keeps four songs in hand, and Name Three wants a word
  // with nine and charges a wrong song five seconds. The target is nine because seven was a soft
  // ask for a tough card. The dark side keeps the nine and takes the help away instead.
  { id: "the-1", name: "The 1", rule: "onesong", mode: "medium",
    free: false, cost: 1, target: 9, seconds: 20, noTitle: false, tapes: 3,
    // Dark: the same words, because there is no rarer page than one song. What goes is the list,
    // which was catching a title half remembered, and with it most of the thinking time.
    hard: { offer: "12 seconds a page, and no suggestions",
      seconds: 12, dropdown: false,
      desc: "Every word is still sung in just one song. Now you have twelve seconds and no suggestions, so the title has to come from you. Initials will do for a long title." },
    desc: "Every word in this run is sung in just one song. There's one right answer a page, so name it.",
    win: "Clear 9 of 13 pages." },
];
/* Both Of Us: the multi-word page. BOTH_WORDS prompt words are drawn per page (the dark side
   carries a wider `words`), and a set is only served once at least BOTH_MIN_SONGS songs hold
   every one of them (the entry's `bothMinSongs` raises that floor), so a page can never be
   drawn without an answer. BOTH_PARTNER_TRIES caps the partner scan so a hopeless anchor word
   can't stall the page turn. */
export const BOTH_WORDS = 2;
export const BOTH_MIN_SONGS = 1;
export const BOTH_PARTNER_TRIES = 400;
/* How many songs a missed page reveals. Each one is shown holding every word on the page, so
   two songs is already four or six lines of proof: the ceiling is the reveal staying readable,
   not the supply (a page is only served once bothMinSongs songs hold every word). Falls back to
   one song on a page that only had one. */
export const BOTH_REVEAL_SONGS = 2;
/* The risk batch's shared economy. Beads are `score`; these are the only numbers the four
   rules add on top of the per-challenge entries above.
   PRESS_RIDE_STEP: Press Your Luck's pot escalates; the first answer you ride is worth 1
   bead, the second 2, the third 3, and so on. Riding four deep is therefore a pot of 10 and
   banking every single page caps you at 13, which is what forces the gamble at a target of 20.
   RISK_MAX_STAKE / RISK_TOKENS are the fallbacks for the per-entry `maxStake` / `tokens`
   levers. (`startBeads` has no shared default: a run opens on nothing unless its own entry
   says otherwise.) There is no shield VALUE any more: Insurance's shields buy survival and
   nothing else since the 2026-09-01 rework; see its entry above. */
export const PRESS_RIDE_STEP = 1;
/* How deep a ride has to be before the bead that banks it earns the horseshoe trinket. Riding
   three pages is a pot of 6 against a target of 20, so it's a real commitment, not a shrug. */
export const PRESS_TRINKET_RIDE = 3;
/* And how deep before it earns the CHARM (Bonnie And Clyde). Kept separate from
   PRESS_TRINKET_RIDE on purpose: the horseshoe marks a bead worth marking and wants to be
   reachable most runs, while the charm is a flourish and should ask for a ride that is
   genuinely reckless. Five deep is a pot of 15 against a base target of 26, so banking it
   is most of a win riding on one page. Move the two independently. */
export const PRESS_FLOURISH_RIDE = 5;
export const RISK_MAX_STAKE = 3;
export const RISK_TOKENS = 3;
/* Long Story Long: how few pages the target may be filled in before The Ink Bleeds fires.
   The run is always thirteen pages, so this is a PACE, not an early finish: the remaining
   pages still play, and anything written on them is spare.

   THE NUMBER IS BOUNDED ABOVE BY THE CLOCK, not by taste, so it can be worked out rather
   than guessed. A page pays what you TYPE (lyricInk caps the credit at the span you actually
   matched), the page is 20 seconds (18 until a 2026-10-16 retune), and the playtest that forced the 400 -> 1200 retune put a
   reciting player at ~8 characters a second. That is a hard ceiling of ~160 characters a
   page, and only if the typing starts the instant the word lands. Measured 2026-09-02: the
   median lyric line holding a prompt word is ~37 characters, so the base target's 70 a page
   is about two lines, and each page of this flourish is two and a half.
     8 pages  -> 113 a page. 14.1s of typing out of 20, 5.9s to read the word and find it.
     9 pages  -> 100 a page. 12.5s of typing.
    10 pages  -> 90 a page. 11.3s of typing, and 30% over the pace the win asks for.
    11 pages  -> 82 a page. Barely more than the win.
   It has stayed at 10 while the target came down to 900, so the charm is easier than it was, for a
   fast typist well inside reach. Move it here and the charm's desc follows; the charm id carries no
   number for that reason.
   On the dark side 1200 in ten pages asks 120 a page: 15s of unbroken typing out of 20. */
export const INK_FLOURISH_PAGES = 10;
/* Odd One Out: the reject grid. Each page shows ODD_TILES songs, of which exactly one is the
   odd one: the word appears in NEITHER its lyrics nor its title (so the tile isn't an unfair
   "title matched but it's wrong" trap). Tapping the odd one scores; tapping any of the genuine
   ones loses the page. Built at runtime from currentSongs + allSongs, like the Sea grid. */
export const ODD_TILES = 4;
/* Words Odd One Out and Sea of Songs never deal. Typed, a plain word is a gift, because any song you
   like will do. On a board the game picks the songs, and nobody remembers which one says "those". */
export const TAP_SKIP_WORDS = new Set(("again another around away back because before could down enough maybe much must " +
  "nothing now out outside should something somewhere those through too where while who would").split(" "));

/* The songs somebody who only knows the singles is likely to know: singles, and the album tracks everybody ended up singing. The
   hint ladder describes one of these where it can (likeliestKnown in app.js), because help that points at a deep cut is no help. It
   only leans the hint: it never decides what counts. Picked by hand, and worth a look whenever an album comes out. */
export const WELL_KNOWN = new Set(["Tim McGraw", "Teardrops On My Guitar", "Our Song", "Picture To Burn", "Should've Said No",
  "Love Story", "You Belong With Me", "Fearless", "Fifteen", "White Horse",
  "Mine", "Back To December", "Mean", "Enchanted", "Speak Now", "Dear John", "Long Live", "Sparks Fly", "The Story Of Us",
  "I Knew You Were Trouble", "22", "We Are Never Ever Getting Back Together", "Red", "All Too Well", "Begin Again", "Everything Has Changed", "State Of Grace",
  "Shake It Off", "Blank Space", "Style", "Bad Blood", "Wildest Dreams", "Out Of The Woods", "Welcome To New York", "Clean", "New Romantics", "Is It Over Now?",
  "...Ready For It?", "End Game", "Look What You Made Me Do", "Delicate", "Gorgeous", "Getaway Car", "Don't Blame Me", "Call It What You Want", "New Year's Day",
  "Cruel Summer", "Lover", "The Man", "The Archer", "Paper Rings", "Cornelia Street", "Miss Americana & The Heartbreak Prince", "You Need To Calm Down", "ME!", "Daylight",
  "cardigan", "august", "exile", "betty", "the 1", "my tears ricochet",
  "willow", "champagne problems", "no body, no crime", "'tis the damn season", "marjorie", "evermore",
  "Anti-Hero", "Lavender Haze", "Bejeweled", "Karma", "Midnight Rain", "Maroon", "Mastermind", "You're On Your Own, Kid",
  "Fortnight", "I Can Do It With a Broken Heart", "But Daddy I Love Him", "Down Bad", "Who's Afraid of Little Old Me?",
  "The Fate of Ophelia", "Opalite", "Elizabeth Taylor"]);

/* Whose Line? The line-placement grid. One line is drawn from a source song and shown alone;
   WHOSE_TILES songs are offered, one of them the source. Lines are vetted: at least
   WHOSE_MIN_WORDS long (a three-word line is a coin flip), and never a line that contains its
   own song's title (which would hand the answer over). WHOSE_GEN_ATTEMPTS tries before we
   settle for the best line we saw. */
export const WHOSE_TILES = 4;
export const WHOSE_MIN_WORDS = 5;
export const WHOSE_GEN_ATTEMPTS = 24;
/* Dark side only: how many of a song's shortest distinct legal lines the draw picks from. Five
   because a corpus scan showed 99% of songs can fill a pool that size, and widening it from
   three costs only about a third of a word of average line length: nearly free variety. */
export const WHOSE_HARD_POOL = 5;
/* Common Thread: the "type the shared word" inversion. Each page shows COMMON_LINES lyric
   lines from different songs; the answer is the word running through all of them. Puzzles are
   generated at runtime from allSongs + playableWords: an intended word is chosen from a mid-
   frequency band (its song count in COMMON_MIN_SONGS..COMMON_MAX_SONGS keeps the thread from
   being a trivial ubiquitous word), lines are sampled from distinct songs, and buildCommonPuzzle
   keeps the attempt whose accept set (playable words shared by every shown line) is smallest, so
   the thread is as unambiguous as the corpus allows. Any playable word in that accept set counts,
   never just the intended one. Re-tunes itself if songs.json grows, no precomputed data. */
export const COMMON_LINES = 3;
export const COMMON_MIN_SONGS = 3;
export const COMMON_MAX_SONGS = 28;
export const COMMON_GEN_ATTEMPTS = 14;
export const COMMON_MAX_ACCEPT = 3;   // reject attempts with more shared words than this (until the last)
/* Sea of Songs: the tap-a-title grid. SEA_GRID_SIZE tiles per page, of which a random
   SEA_MIN_VALID..SEA_MAX_VALID are genuine answers (lyrics hold the word) and the rest are
   decoys (neither lyrics nor title hold the word). Clamped to how many valids actually exist. */
export const SEA_GRID_SIZE = 16;
/* Words she sings that hold a page's word inside them, or are its other tense or plural, where the
   matcher's own near misses (siblingForm, compoundForm) cannot see them. Anyone who remembers "midnight"
   on a page for "night" remembers right, so a tap board never seats a song that sings one as a wrong
   title, and a typed miss that sings one is told so (nearForm). */
export const NEAR_WORDS = {
  "air": "airport airplanes",
  "art": "artist",
  "away": "getaway",
  "back": "flashback comeback backseat backwards backroads backyards",
  "ball": "football baseball basketball cannonball",
  "band": "husband",
  "bare": "barefoot",
  "battle": "battleships",
  "bed": "bedpost bedsheets",
  "bent": "bend",
  "best": "bestie",
  "blood": "bloodstain bloodshed bloodthirsty",
  "blue": "blueprint",
  "body": "nobody anybody everybody somebody",
  "bone": "collarbone",
  "box": "mailbox lunchbox",
  "boy": "cowboy boyish",
  "brain": "brainwash",
  "breath": "breathe",
  "bride": "bridesmaid",
  "broken": "unbroken broke break",
  "bullet": "bulletproof",
  "burn": "burnt",
  "card": "postcard",
  "chain": "keychain",
  "child": "childhood children",
  "class": "classmates",
  "could": "couldn't",
  "cruel": "cruelty",
  "danger": "dangerous",
  "dark": "darkened",
  "dead": "deadlines",
  "deal": "dealt",
  "door": "doorway",
  "down": "breakdown showdown meltdown",
  "drama": "dramatic",
  "draw": "drawn drew",
  "dream": "daydream dreamt dreamscapes",
  "drive": "driveway drove",
  "except": "exception",
  "eye": "eyelids",
  "fear": "fearsome",
  "fever": "feverishly",
  "finger": "fingertips",
  "fire": "fireplace fireflies",
  "floor": "floorboards",
  "fool": "foolish foolishness foolproof",
  "forever": "forevermore",
  "forget": "forgot forgotten",
  "forgot": "forget forgotten",
  "four": "fourteen fourth",
  "free": "freedom",
  "friend": "friendship",
  "girl": "girlhood girlish showgirl",
  "girls": "showgirls",
  "glow": "aglow afterglow",
  "god": "goddess goddesses godforsaken",
  "green": "evergreen wintergreen",
  "ground": "underground",
  "grow": "grown grew",
  "hair": "hairpin",
  "hall": "hallway",
  "hands": "handshake",
  "hand": "handshake handwritten handprints handwriting handcuffed",
  "head": "headlights headphones headlines headshots",
  "heart": "heartbreak heartbreaks heartbreaker heartbreakers heartbeats",
  "heaven": "heavenstruck",
  "high": "highway",
  "hill": "uphill",
  "home": "homecoming",
  "hope": "hopelessly",
  "house": "penthouse",
  "hundred": "hundredth",
  "knife": "knives",
  "land": "wonderland wasteland landlord",
  "laugh": "laughter",
  "life": "lives lifetimes",
  "light": "daylight lighthearted lit",
  "line": "waistline",
  "live": "alive",
  "love": "lovelorn",
  "magic": "magical magician",
  "make": "made makeup",
  "man": "men gentleman superman nobleman congressman outdoorsman",
  "men": "man",
  "mind": "remind mastermind",
  "mistake": "mistaken",
  "moon": "moonlit",
  "move": "movements",
  "neck": "necktie",
  "night": "tonight goodnight midnight midnights overnight nightmare nightmares nightstand nightfall fortnight",
  "phone": "megaphone",
  "pick": "pickup",
  "play": "replay playthings",
  "rain": "rainbow",
  "prince": "princess princesses",
  "right": "alright birthright",
  "romantic": "romanticism",
  "room": "roommate bathroom",
  "rose": "rise rosewood",
  "sand": "quicksand sandlot",
  "self": "myself yourself herself himself selfish",
  "seven": "seventeen seventeenth",
  "ship": "shipwrecked",
  "should": "shouldn't shoulda",
  "six": "sixteen",
  "sky": "skydiving",
  "sleep": "asleep slept",
  "soul": "soulmates",
  "sound": "soundtrack",
  "star": "superstar",
  "state": "upstate interstate",
  "storm": "shitstorm",
  "sun": "sunset sunrise sunlit",
  "sweat": "sweater",
  "sweet": "sweetie",
  "swept": "sweep",
  "time": "lifetimes",
  "try": "tryna",
  "type": "typewriter typewriters",
  "view": "rearview",
  "wife": "wives",
  "wolves": "wolf",
  "woman": "women",
  "women": "woman",
  "wake": "awake awaken woke",
  "walk": "sidewalk boardwalk",
  "word": "crossword password",
  "work": "workdays",
  "would": "wouldn't",
  "world": "underworld",
  "take": "took taken",
  "say": "said",
  "think": "thought",
  "tell": "told",
  "feel": "felt",
  "felt": "feel",
  "lose": "lost",
  "left": "leave",
  "hold": "held uphold",
  "write": "wrote written",
  "run": "ran",
  "find": "found",
  "fight": "fought",
  "throw": "threw thrown",
  "drink": "drank drunk",
  "drunk": "drink drank",
  "came": "come",
  "begin": "begun",
  "met": "meet",
  "hide": "hid hidden",
  "spent": "spend",
  "swear": "swore",
  "tore": "tear torn",
  "fly": "flew flown",
  "flew": "fly flown",
  "sit": "sat",
  "sat": "sit",
  "shot": "shoot",
  "hung": "hang",
  "bleed": "bled",
  "stick": "stuck",
  "strike": "struck",
  "wound": "wind",
};
export const SEA_MIN_VALID = 2;
export const SEA_MAX_VALID = 4;

/* The 1: its own hand-picked prompt words, each sung in exactly one song in the catalogue.
   Kept out of data/words.json on purpose: two hundred one-song words there would flood Ultra's
   pool and Normal's rare page. Some are in both, because the main game already dealt them.
   What a word has to pass to be on this list:
     - one song sings it, counting a remix or a re-recording as the same song;
     - no title holds it, so the obvious title is never the wrong answer ("karma" is only sung
       in Look What You Made Me Do once Karma itself is ruled out, and everybody types Karma);
     - no other song sings a near form of it. The matcher takes "sidewalks" for "sidewalk" but
       not the other way round, so "sidewalks" had one legal answer and four fair ones;
     - it brings its song with it. "Clyde" and "narcotics" do. A word that passes by once in a line
       nobody quotes ("jungle", "meteor") turns the page into waiting for the clock.
   A run never deals two words from the same song (pickWord, in app.js).
   A new song can break any of these. oneSongChallengeWords (app.js) drops a word that has
   stopped being true rather than deal it, and tests/one-song-words.test.mjs names it. */
export const ONE_SONG_WORDS = [
  "airplanes", "airport", "alleyway", "altruism", "antique", "applause", "aquamarine", "arcade",
  "architect", "Aristotle", "asylum", "avalanche", "ballet", "basketball", "bathtub",
  "battleships", "bedsheets", "bloodstain", "blouse", "boardwalk", "borealis", "bracelets",
  "briefcase", "bronze", "burgundy", "buzzcut", "cabin", "cannonball", "carnations", "Cartier",
  "casino", "chalkboard", "checkmate", "chess", "chihuahua", "chocolate", "cider", "cinephile",
  "clandestine", "classroom", "Cleopatra", "Clyde", "college", "combat", "comet", "confetti",
  "conquest", "constellations", "corsage", "cosmic", "crescent", "crossword", "crumpled", "curfew",
  "cursive", "dopamine", "dragonflies", "drought", "duchess", "dynamite", "eagles", "esoteric",
  "exorcise", "fishnets", "flamingo", "flannel", "folklore", "foxes", "freshman", "friction",
  "furniture", "gallows", "Gatsby", "Georgia", "girlhood", "graveyard", "gunfight", "gymnasium",
  "Halloween", "handwritten", "hardwood", "hatchets", "headfirst", "heist", "hipsters", "hologram",
  "homecoming", "homeland", "homeroom", "hurricane", "illusionist", "indigo", "jaguars", "January",
  "kaleidoscope", "lunchbox", "magician", "mahogany", "Maserati", "maze", "megaphone",
  "melancholia", "mercurial", "merlot", "methodist", "moonshine", "mosaic", "mural", "napkin",
  "narcotics", "necktie", "nightlight", "nurses", "oasis", "onyx", "opacity", "outskirts",
  "paperweight", "passport", "pastry", "pawn", "payroll", "pedigree", "Pennsylvania", "penthouse",
  "peppermint", "phoenix", "picket", "pistol", "pitchforks", "playthings", "podium", "popcorn",
  "poppy", "Portofino", "postcard", "precipice", "pumpkin", "purgatory", "purple", "rainbow",
  "rainstorm", "ransom", "redneck", "redwood", "refrigerator", "riddles", "Riviera", "rodeo",
  "rollercoaster", "Romeo", "rugby", "saltbox", "sandlot", "sapphire", "scarf", "scooter",
  "scoreboard", "sharks", "shipwrecked", "sideshow", "situationship", "skateboard", "skeletons",
  "sneakers", "soliloquies", "solitaire", "sorceress", "sprinkler", "stairwell", "stilettos",
  "strollers", "sweatshirt", "synchronicity", "tangerine", "tapestry", "temptress", "tiger",
  "touchdown", "tractor", "trapeze", "treason", "trenches", "Tupelo", "typewriter", "ultraviolet",
  "underlined", "understudy", "underworld", "veil", "vending", "vipers", "vultures", "Wednesday",
  "wildfire", "windshield", "wintergreen", "wisteria", "wonderstruck", "yogurt",
];

export const CHALLENGE_BY_ID = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));
export const CHALLENGE_ORDER = CHALLENGES.map((c) => c.id);
/* ---------------------------------------------------------------------------
   CHALLENGE_SHELF: the ORDER the challenges are listed in on the shelf, inside
   whichever difficulty tier they belong to. The CHALLENGES array above is the
   authoring log (batches, in the order they were built) and stays that way; this
   is the reading order, and it is the only thing the shelf sorts by.

   The rule, so a new entry can be placed without re-litigating it: order the
   FAMILIES gentlest to nastiest, and run gentlest-first inside each family. When
   "kindred together" and "gentle to nasty" disagree, family adjacency wins
   locally and the ramp orders the families. One sort key, not two competing ones.

   The family ladder, by what the rule takes away from you:
     1 catalogue filter  the normal game, with a rule about which songs count
     2 catalogue depth   the normal game, but you must produce more of it
     3 knowledge tap     no typing, and no prompt word to lean on
     4 the word          the page's word is the problem: warped, fake, or the answer
     5 the clock         you do not get time
     6 churn             the rules will not hold still
     7 agency            you choose your own damage
     8 risk              the score itself is on the table

   The payoff is that each tier walks the same ladder in the same order, so the
   shelf reads as one journey taken again a notch harder, and you can guess where
   a challenge lives before you find it. Do not spread the families out for
   variety: a list is scanned in parallel, not read top to bottom like a track
   list, so the variety would be one nobody experiences, while the structure that
   clustering makes visible (this game HAS eight kinds of challenge) would be lost.

   Anything absent from this list sorts to the end of its tier rather than
   vanishing, so a newly authored challenge is never dropped off the shelf by
   being forgotten here. New challenges land in tapes:0 and append in authoring
   order, because an unrated tier has no ramp to sit on; when one earns its
   rating it is SLOTTED into its family in the new tier, not appended to it. */
export const CHALLENGE_SHELF = [
  // ---- tapes 1 (easy)
  "vanishing-word",     // free doorway (exception: it is the one challenge that costs
                        // nothing, so a player with no tokens must find it first. By family
                        // it belongs with Word Games, and that is worth losing for the door.)
  "short-title",        // catalogue filter
  "deep-cut",           // catalogue depth: five answers from one album
  "one-of-a-kind",      // catalogue depth: one exact song, the same ask magnified
  "whose-line",         // knowledge tap
  "revolving-door",     // the clock (the word churns)
  "switch-up",          // churn (the answer churns: same idea, other half of the page)
  "choose-your-path",   // agency
  "insurance",          // risk: common words, and three misses you can pay off

  // ---- tapes 2 (tricky)
  "title-in",           // catalogue filter
  "on-tour",            // catalogue depth: one song from a named album
  "both-of-us",         // catalogue depth: one song holding two words
  "double-trouble",     // catalogue depth: two songs a page
  "odd-one-out",        // knowledge tap
  "word-modifiers",     // the word: warped, but real
  "impostor",           // the word: possibly not real at all
  "common-thread",      // the word: no longer given to you, it IS the answer
  "shrinking-timer",    // the clock
  "its-a-clock",        // the clock
  "wildcard",           // churn
  "devils-path",        // agency (Choose Your Path's alter-ego, at its position one tier up)
  "confidence-wager",   // risk: the gentler of the two here, you can still miss four
  "press-your-luck",    // risk: one miss wipes the pot, on Normal's words

  // ---- tapes 3 (tough)
  "wrapped-chain",      // catalogue filter
  "name-three",         // catalogue depth: three songs for one word
  "the-1",              // catalogue depth: one song for one word, and only one. After Name Three
                        // because that page forgives a wrong guess and this one doesn't, and last
                        // of its family because it is pure knowing, which is where the taps start
  "sea-of-songs",       // knowledge tap
  "lyric-lover",        // lyric writing: the pure ask, exact recall
  "lyric-ink",          // lyric writing: scored by sheer volume of ink

  // ---- tapes 4 (brutal)
  "smallest-song",      // the word: one attack on it, hidden
  "ready-for-it",       // the word: two at once, warped and then gone
  "home-invasion",      // the clock
  "thirty-one",         // risk, and the shelf's last row: the only challenge that is not a
                        // 13-page run, and the longest commitment in the game
];
const SHELF_RANK = Object.fromEntries(CHALLENGE_SHELF.map((id, i) => [id, i]));
/* Sort key for a challenge on the shelf. Unlisted ids sort last, in array order. */
export const shelfRank = (id) => (id in SHELF_RANK ? SHELF_RANK[id] : Number.MAX_SAFE_INTEGER);
/* Shelf order for a list of challenge entries. Stable, so unlisted ids keep authoring order. */
export const byShelf = (list) => list.slice().sort((a, b) => shelfRank(a.id) - shelfRank(b.id));
/* Drift check for the dev panel: ids on the roster but missing here, and ids here that are no
   longer on the roster (a shelved challenge leaves a stale entry behind). */
export function auditChallengeShelf() {
  const roster = new Set(CHALLENGES.map((c) => c.id));
  return {
    missing: CHALLENGES.filter((c) => !(c.id in SHELF_RANK)).map((c) => c.id),
    unknown: CHALLENGE_SHELF.filter((id) => !roster.has(id)),
  };
}
/* Challenges that currently have a dark side at all (i.e. carry a `hard` block). */
export const DARK_SIDE_IDS = CHALLENGES.filter((c) => c.hard).map((c) => c.id);
/* The mid-way dark-side charm's threshold. The "beat every dark side" charm deliberately has
   no constant: it counts DARK_SIDE_IDS, so it re-targets itself as dark sides are authored. */
export const DARK_SIDE_MILESTONE = 5;
/* Dark sides whose FULL design needs new rule code, so they are not yet expressed (or only
   partly expressed) in the `hard` blocks above. Listed here rather than added as inert
   parameters that would silently do nothing. This array is now EMPTY: every agreed dark side
   has shipped. The log below records what each one's levers do (and, for a couple, why an
   originally-specced idea was dropped). Keep the log if you extend the roster; a new dark side
   that needs rule code goes back into DARK_SIDE_TODO until it's real.

   Shipped since:
   - switch-up    `flips` 5, between `flipFrom` 3 and `flipTo` 5 seconds in (switchPageFlips, flipSwitchPage).
                  Long left out, because a flip looked as if it would reward hesitating. It doesn't, and
                  three things keep it so: an answer in before the switch always counts, the clock is
                  never wound back, and most pages never flip, so waiting to see only spends the page.
   - the-1        `dropdown: false` and `seconds: 12`. The words cannot get rarer than one song, so
                  the levers are the help and the clock. Pulling the list is fair here because a
                  player who knows the song knows its title; what it takes away is recognising it.
   - common-thread `commonLines` (4 on dark) shows a fourth lyric via commonLinesNow, routed
                  through the generator's candidate band, line draw and the panel lead; the
                  candidate band lifts its song-count floor to the line count so a 4-line page
                  always has enough songs. `commonMaxAccept: 1` (commonMaxAcceptNow) makes the
                  generator hunt for a unique thread. Both stay fair: the intended word is
                  always accepted and any genuine thread still counts, so a page that can't reach
                  a singleton never rejects a legitimate answer. Clock drops to 2.5s.
   - impostor     `impostorCount` (5 on dark, up from 4) seeds one more fake per run via
                  impostorCountNow, one real page of margin against its own target of 7,
                  and `impostorHardWords` swaps the decoy pool for DARK_IMPOSTOR_WORDS (the
                  plain words, the hardest to tell from hers) via impostorWordPool.
                  Clock drops to 10s. Count 6 was rejected as zero-margin (must clear every real
                  page): the difficulty lives in the harder pool, not an unfair page count.
   - sea-of-songs `seaMinValid`/`seaMaxValid` (1/2 on dark) cut the genuine answers per grid
                  from 2-4 to 1-2 via seaMinValidNow/seaMaxValidNow, so the 16-tile sea can hide
                  a single needle; the clock drops to 7s. The originally-specced TRAP decoys
                  (title holds the word, lyrics don't) were DROPPED: a full-corpus scan found
                  only 2 such pairs across the word list, so they'd be inert, and the looser lookalike
                  version is a word-perception gotcha we avoid. The squeeze is the honest lever.
   - odd-one-out  `tiles` (6 on dark) widens the board, read through `oddTilesNow` by the grid
                  builder, the layout (a data-cols="3" two-row board) and the word picker,
                  which now draws only words with enough holders to FILL the wider grid:
                  otherwise buildOddGrid's graceful shrink would hand the easy board back.
   - whose-line   `hardLines` drops the song's hook lines (any line it repeats) and draws from
                  the WHOSE_HARD_POOL shortest distinct lines instead of any legal one;
                  `minWords` lowers the floor so short lines are in the draw. buildWhosePuzzle
                  tries the hard draw first and falls back to the base one, because a failed
                  build renders a dead page. `seconds` and `target` squeeze on top.
   - vanishing-word `wordScale` (0.18 on dark) renders the prompt at that fraction of its
                  normal size and `wordFlip` turns it upside down. Both are read once in
                  applyChallengeRound ahead of the rule dispatch and cleared with the other
                  per-round word styling; CSS is [data-small] + --word-scale (scaling the base
                  clamp so it stays responsive) and [data-flip] on the WRAP, so the highlighter
                  swipe turns with the word. Deliberately NOT data-tiny: no drift, swipe kept,
                  reading, not hunting. The pair exists because a merely BRIEF word is free
                  once it has been read; the cost has to sit on the read itself.
   - devils-path  the category cap is live (one `time` curse per run, enforced in the offer
                  pool). It caps `time` ONLY: `restrict` and `wordfx` stack safely, since the
                  word picker guards restrict and the wordfx curses share one variable.
   - deep-cut     `randomAlbum` deals the album at run start, `need` lifts the tally to 6, and
                  the dealt run draws its words against that album (pickAlbumWord) so a page
                  with no in-album answer can't burn a page the player couldn't have avoided.
   - wildcard     `stack: 2` fuses two sub-rules per page (fuseWildcard / wildcardPairs), pairs
                  vetted for a surviving answer and capped at one visual gimmick.
   - short-title  `maxTitleWords` (1 on dark) is read by the pool, the suggestion filter, the
                  soft reject, the in-run banner and the win check via `maxTitleWordsNow`, so
                  they can never disagree about the rule. `shortTitleWordLists` keeps one pool
                  per limit, so a one-word run still gets winnable pages.
   - word-modifiers `fxFrom` starts the distortion ladder partway up and `fxRamp` climbs it
                  faster; both default to the base ramp and the level is still clamped to 4.
   - one-of-a-kind `guesses` sets the wrong-guess budget (1 on dark). `newSongLivesMax` holds
                  the run's budget so the pips and the intro cue match what you actually get.
                  `pool` deals the dark side's other pages from Normal's words, so a rare word
                  no longer means the hunted song's page.
                  Both sides end the run on the named song and bank the PAGE it landed on as
                  the record (newSongFoundPage), the shelf's only low-wins score.
   - on-tour      `dropdown: false` plus a target. rankMatches filters suggestions through
                  roundAcceptsSong, which for `setlist` means "from tonight's album", so the
                  base run's dropdown is a live tracklist and solves the rule for you. Removing
                  it IS the dark side. `studioOnly` then narrows the setlist to STUDIO_ALBUMS,
                  because the four non-studio groups are the deluxe and Taylor's Version tails
                  and nobody holds their running order; `seconds: 12` pays for spelling a full
                  title out unaided (both 2026-09-01).
   - wrapped-chain SAME lever, and it FAILED here. See the entry's own note. Chain's dropdown
                  is filtered to titles starting with the chain letter, so pulling it leaves a
                  blank page rather than a hard choice, and the playtest rated it 1/5 for fun.
                  The dark side now keeps the suggestions and takes `seconds: 8` and
                  `pool: null` instead. The lesson generalises: removing the dropdown is a real
                  dark-side lever only where the player can still get somewhere without it.
   - press-your-luck `pressMinRide` (2 on dark, read through pressMinRide()) shuts the pot until
                  the ride is that deep, so showRiskDecision simply doesn't stop between pages
                  below the floor and potAside counts down to it in the row. Target base + 10:
                  rides of three (6 each) cap at 25 over thirteen pages and 3+3+3+4 at 28, so 30
                  needs a ride five deep or three of four. The target is the hard part, not the
                  lock: at 3 it took away more than half of the card's own decisions.
   - confidence-wager `wagerTeaseSelf` drops the rarity half of the card back, leaving only your
                  own record with the word; the objective read goes, the self-knowledge one
                  stays. It removes a fact rather than adding one, so the "never let the word be
                  deduced" rule holds by construction. `startBeads: 1` throttles the opening
                  because the stake cap is min(maxStake, score); `maxStake: 4` opens a ceiling
                  you have to earn. Target base + 10: staked to the ceiling, ten pages right
                  with the misses last stops on 35, so 36 asks for eleven.
   - insurance    `tokens` 2 (against the base's 3) and `seconds` 12. There is no bead economy
                  here any more: the challenge was reworked on 2026-09-01 to be survival and
                  nothing else, on both sides, so the dark side is one fewer shield and three
                  fewer seconds. See the entry for why the beads went.
   THE STANDING RULE FOR THE RISK THREE: never tighten the answer. Those rules multiply risk
   (p^n on a Press pot, p^13 on an Insurance run), so a lower answer probability deletes the
   decision rather than hardening it. Move the economy or the information instead.
   Deliberately excluded: choose-your-path (its dark twin shipped as Devil's Path). The
   four Mastery-6 challenges are excluded too, and the reason is structural as well as tonal:
   the "beat every dark side" charm counts DARK_SIDE_IDS, so putting dark sides behind the
   Mastery ladder would drag that charm behind it and leave a player who has beaten every dark
   side they can reach unable to finish it. Title...? is excluded because it has nothing left to
   move: suggestions are already off, pickWord force-overrides its bucket to titleWordList
   regardless of `pool`, and 108 of that list's 157 words have exactly one correct title. */
export const DARK_SIDE_TODO = [];

/* ---------- Impostor challenge: decoy word pool ----------
   Words that appear in ZERO songs, in any form. tests/challenge-review-paths.test.mjs runs every one
   of them through the game's own matcher against every song and title, so a new song that sings one
   fails the suite and a decoy is always a fair "flag me". It turns down a word that is only another
   form of one she sings as well: "veiled" was one of these, one of the best known lines on Speak Now has
   a veil in it, and a fan who named that song lost the run for it. (scripts/words/mine_impostors.py
   finds new candidates, and stops at the matcher.)
   IMPOSTOR_COUNT of a run's 13 pages are impostors (round 1 is always real, a gentle open). */
export const IMPOSTOR_COUNT = 4;
/* The plain ones, and the whole of the dark side's pool: the words other people's songs are full of.
   A fancy word gives itself away. Her real words are short and ordinary, so a fake has to be too.
   (The dark fake COUNT lives on the challenge's `hard` block as `impostorCount: 5`; margin is
   6 - count against the dark target of 7, so 5 keeps one real page of slack; base is
   IMPOSTOR_COUNT = 4 against a target of 6. It can't live here as a constant because CHALLENGES is evaluated before this export.) */
export const DARK_IMPOSTOR_WORDS = [
  "dusk", "twilight", "yellow", "blonde", "sugar", "strawberry",
  "lemonade", "silk", "denim", "leather", "velvet", "satin",
  "saddle", "rhythm", "energy", "heavy", "serious", "stubborn",
  "humble", "grateful", "homesick", "goosebumps", "famous", "runway",
  "panic", "alarm", "surrender", "bible", "fountain", "concrete",
  "lighthouse", "sailor", "umbrella", "motorcycle", "suitcase", "library",
  "museum", "theater", "carnival", "carousel", "balloon", "sparrow",
  "dove", "swan", "bliss",
];
/* The ordinary side mixes them half and half with the pick of the prettier ones, which are easier to
   smell. */
export const IMPOSTOR_WORDS = [
  ...DARK_IMPOSTOR_WORDS,
  "cashmere", "corduroy", "porcelain", "marble", "ivory", "emerald",
  "turquoise", "cathedral", "chapel", "cellar", "corridor", "lagoon",
  "monsoon", "solstice", "glacier", "prairie", "canyon", "hazel",
  "heather", "wistful", "reverie", "rapture", "euphoria", "solitude",
  "serenity", "requiem", "epitaph", "devotion", "infatuation", "tenderness",
  "carriage", "corset", "quill", "pirouette", "swoon", "smolder",
  "beckon", "confidant", "nomad", "monarch", "gilded", "ephemeral",
  "fleeting", "luminous", "boundless",
];

/* ---------- Skills & Mastery progression ----------
   Five skills, each gaining XP from a distinct way of playing. Once total skill levels
   clear MASTERY_GATE, the Mastery track unlocks and climbs (its XP = the sum of all skill
   XP earned), and every Mastery level grants a reward. Behaves like the catalogue tally
   (an inclusive record of engagement), not the competitive boards. See foldSkillXp in
   app.js for the per-mode contribution mask. Internal ids stay neutral; the visible names
   are notebook-flavoured and tunable here. No RPG "XP bar / Lvl" chrome in the UI. */
// `tint` is the skill's own ink (an "r, g, b" triplet, drawn from the era palette): its stamp card
// is tinted with it, and a maxed one is dyed stock mixed from it (styles.css, .msc.maxed). The
// lettering, the linocut mark (js/skillmarks.js) and the postmark wave are printed in --skill-<id>
// where styles.css states one (all five at night, three of them by day) and in this where it doesn't.
// `blurb` is printed on the card; `pays` is its tooltip, and has to agree with foldSkillXp in app.js.
export const SKILLS = [
  { id: "resolve",   name: "Instinct",      tint: "61, 79, 134",   blurb: "Grows with every word you match to the right song.",
    pays: "Each right answer in a row pays more, up to ten in a row." },
  { id: "tempo",     name: "Quick Pen",     tint: "178, 58, 63",   blurb: "Grows when you beat the clock to your answer.",
    pays: "The faster the answer, the more ink. Relaxed has no clock, so it pays none." },
  { id: "lyricist",  name: "By Heart",      tint: "200, 95, 151",  blurb: "Grows when you sing a lyric line, most when it's word for word.",
    pays: "The more of the line you write, the more ink." },
  { id: "endurance", name: "The Long Game", tint: "78, 143, 99",   blurb: "Grows with the longest unbroken streak you hold in a run.",
    pays: "Only your longest streak of a run counts." },
  { id: "range",     name: "Discography",   tint: "125, 104, 184", blurb: "Grows as your answers reach across more albums.",
    pays: "Only Classic, Infinite, and Daily runs pay." },
];
export const SKILL_IDS = SKILLS.map((s) => s.id);
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

// XP-formula constants (consumed by foldSkillXp in app.js). All tunable.
export const TEMPO_BASE = 10, TEMPO_SPEED = 40;            // per fast correct answer: BASE + SPEED*speedFactor
export const LYRIC_TIER_XP = { base: 5, good: 15, perfect: 35, verse: 80 }; // keyed by gradeLyricRecall tier
export const LYRIC_LEN_REF = 8;                            // typed words for the 2x length-factor cap
// Endurance reads the run's longest unbroken correct streak (gameMaxStreak), not its length:
// a fixed-13 mode would otherwise pay the same constant every time, which is attendance
// rather than skill. BASE is set for PARITY with range, the other skill derived at the fold,
// so a clean 13-round run pays each of them about 115-120. GROWTH is gentle because the curve
// now has to mean something from round one instead of spending thirty rounds on runway. A deep
// Infinite streak still pays roughly 7x a clean classic, and the cap binds at a streak of 48.
export const ENDURANCE_BASE = 115, ENDURANCE_GROWTH = 1.055, ENDURANCE_RUN_CAP = 1500;
export const RANGE_RATIO_XP = 60, RANGE_PER_ALBUM = 8;     // breadth ratio bonus + flat per distinct album
export const RESOLVE_BASE = 10, RESOLVE_STREAK_CAP = 10;   // streakMult = 1 + 0.1*min(streak, CAP)

// Skills start at level 0 and cap at 10. Cumulative XP to REACH a level (level 0 is free at
// 0 xp): threshold(n) = round(BASE * n^EXP).
export const SKILL_MAX_LEVEL = 10;
export const SKILL_LEVEL_BASE = 120;
export const SKILL_LEVEL_EXP = 1.6;
export function skillXpForLevel(level) {
  if (level <= 0) return 0;
  return Math.round(SKILL_LEVEL_BASE * Math.pow(level, SKILL_LEVEL_EXP));
}
export function skillLevelFromXp(xp) {
  let lv = 0;
  while (lv < SKILL_MAX_LEVEL && (xp || 0) >= skillXpForLevel(lv + 1)) lv++;
  return lv;
}

// Mastery unlocks when the five skills' levels SUM to this (of a possible 50): broad
// progress without forcing any single skill to be maxed. Mastery itself starts at level 0
// and caps at MASTERY_MAX_LEVEL (the top of the reward ladder, Ultimate Showgirl).
// Each level costs STEP more ink than the one before it, so the cost of the level itself
// is BASE + STEP*(level-1) and the cumulative XP to REACH a level is the arithmetic
// series: BASE*level + STEP*level*(level-1)/2. Deliberately not a power curve like the
// skills above: this one has to stay sayable ("350 more each time"), it has to reach the
// dense early reward tiers quickly, and level 13 has to be the most expensive level in
// the game, which a flattening exponent could never do.
export const MASTERY_GATE = 40;
// The per-skill level MASTERY_GATE asks for if you spread it evenly across the five. The gate
// itself only counts the SUM, so it can be cleared badly lopsided: four skills coasting on one
// that is maxed. This is the number "All The Stars Aligned" holds you to instead, and it derives
// from the gate rather than restating it so the charm can never drift from the shape of the
// thing it commemorates.
export const SKILL_EVEN_LEVEL = Math.round(MASTERY_GATE / SKILLS.length);
export const MASTERY_MAX_LEVEL = 13;
export const MASTERY_LEVEL_BASE = 800;   // ink for level 1
export const MASTERY_LEVEL_STEP = 350;   // extra ink each level asks over the last
export function masteryXpForLevel(level) {
  if (level <= 0) return 0;
  return MASTERY_LEVEL_BASE * level + MASTERY_LEVEL_STEP * level * (level - 1) / 2;
}
export function masteryLevelFromXp(xp) {
  let lv = 0;
  while (lv < MASTERY_MAX_LEVEL && (xp || 0) >= masteryXpForLevel(lv + 1)) lv++;
  return lv;
}

// The words the home-screen start button can wear (the level-12 reward), and the mark each
// one brings with it. Keyed by the reward's `payload.label`; "" is not in here, because the
// default ("Start writing" with the drawn pencil, CTA_MARKS.pencil) is what ctaContentHTML
// writes when no label is chosen.
//
// `mark` names a CTA_MARKS drawing, or "" for the deliberately unmarked one. Blank page is
// not a missing icon: the CTA centres its contents, so with no mark child it reads as a clean
// bare button, which is the whole joke.
export const CTA_LABELS = {
  pen:     { text: "Grab a pen",           mark: "nib" },
  notepad: { text: "Write this down",      mark: "notepad" },
  nametag: { text: "I’ll write your name", mark: "nametag" },
  eye:     { text: "Draw the cat eye",     mark: "wingedeye" },
  paint:   { text: "Paint me golden",      mark: "paintbrush" },
  page:    { text: "Turn the page",        mark: "pagecurl" },
  blank:   { text: "Blank page",           mark: "" },
  begin:   { text: "Begin",                mark: "inkwell" },
};

// The marks those labels wear, in a namespace of their own: NOT ACH_ICONS or MASTERY_ICONS.
// Those two sets have to survive rendering as outlines AND filled; a CTA mark only ever
// renders one way, at 19px, on the gold button, so it is drawn for that single job.
//
// Every one of them is measured against the pencil the default wears: 10.00px of ink height
// and ~33.98 ink area at 19px, the measure of the ✎ font glyph it replaced. That matching is the
// whole reason they read as a family beside it; a mark drawn at ordinary icon weight came out
// 138% of its height and 236% of its ink, and bullied the pencil badly. If you redraw one,
// measure it; do not eyeball it. The pencil itself was a font glyph until it was drawn here, so
// it rendered in whatever face the device had; it is the one mark that wiggles (see styles.css).
// Its body is SOLID, as the glyph's was: drawn as an outline it came out far lighter than the
// chance dice beside it, which were matched to the glyph's weight.
//
// Two rules hold them up. `currentColor` only, so the button's gold→ink hover inversion is
// inherited for free. And holes are `fill-rule="evenodd"` cuts, NEVER a var(--paper) knockout:
// on a dark page in the inverted state the knockout colour equals the mark colour, and the
// hole vanishes (this killed an earlier nib, which became a solid diamond). Rotation and
// scale are baked into the coordinates rather than carried on a transform wrapper.
//
// Stroke weights are INLINE STYLES, not stroke-width attributes, and have to stay that way.
// Each mark carries its own measured weight, but a presentation attribute loses to any CSS
// declaration, and the reward bento sets `.reward-bento .ink { stroke-width: 1.6 }` for the
// achievement glyphs it shows. On the attribute, all seven marks would silently thicken to
// 1.6 inside the Mastery picker and nowhere else; an inline style outranks the selector.
export const CTA_MARKS = {
  pencil: `<svg viewBox="0 0 24 24"><path class="ink-fill" fill-rule="evenodd" d="M6.09 15.07L14.45 6.70Q16.86 7.41 17.23 9.82L9.09 17.95Z M12.21 8.95L15.07 11.97L15.49 11.55L12.63 8.53Z"/><path class="ink" style="stroke-width:1.35" d="M6.09 15.07L4.70 19.40L9.09 17.95"/><path class="ink-fill" d="M4.70 19.40L5.25 17.68L6.42 18.85Z"/></svg>`,
  nib: `<svg viewBox="0 0 24 24"><path class="ink-fill" fill-rule="evenodd" d="M8.56 6.35L11.92 5.38A0.66 0.66 -16 0 1 12.74 5.84L12.97 6.65C14.4 7.93 15.37 9.78 15.32 11.8C15.28 13.82 14.44 15.93 13.71 17.96C12.01 16.63 10.18 15.28 9.07 13.59C7.96 11.9 7.81 9.82 8.34 7.98L8.11 7.17A0.66 0.66 -16 0 1 8.56 6.35Z M10.34 10.91A1.29 1.29 -16 1 0 12.83 10.2A1.29 1.29 -16 1 0 10.34 10.91Z M11.61 12.05L12.36 11.83L13.6 16.17L13.51 17.27L12.85 16.39Z"/></svg>`,
  notepad: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.05" d="M8.71 8.45L14.77 8.03A0.83 0.83 -4 0 1 15.65 8.79L16.19 16.5A0.83 0.83 -4 0 1 15.42 17.39L9.36 17.81A0.83 0.83 -4 0 1 8.48 17.04L7.94 9.33A0.83 0.83 -4 0 1 8.71 8.45Z"/><path class="ink" style="stroke-width:1.05" d="M9.51 6.73L9.71 9.58"/><path class="ink" style="stroke-width:1.05" d="M11.62 6.59L11.82 9.43"/><path class="ink" style="stroke-width:1.05" d="M13.73 6.44L13.93 9.28"/><path class="ink" style="stroke-width:1.05" d="M9.55 12.54L14.5 12.19"/><path class="ink" style="stroke-width:1.05" d="M9.73 15.11L13.4 14.85"/></svg>`,
  nametag: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:0.74" d="M6.42 7.32L16.68 6.42A1.23 1.23 -5 0 1 18.02 7.54L18.7 15.35A1.23 1.23 -5 0 1 17.58 16.68L7.32 17.58A1.23 1.23 -5 0 1 5.98 16.46L5.3 8.65A1.23 1.23 -5 0 1 6.42 7.32Z"/><path class="ink-fill" fill-rule="evenodd" d="M5.7 8.39L17.57 7.35L17.67 8.41L5.8 9.45Z"/><path class="ink" style="stroke-width:0.74" d="M8.14 14.14C9.27 11.68 10.9 14.79 12.16 13.79C13.2 12.91 13.52 11.42 14.77 12.77C15.5 13.49 16.2 13.77 16.85 13.49"/></svg>`,
  wingedeye: `<svg viewBox="0 0 24 24"><path class="ink-fill" fill-rule="evenodd" d="M2.77 13.56C6.28 7.71 13.56 6.41 17.98 9.79L22.14 6.28C20.97 9.66 19.41 12 17.33 13.69C16.68 10.83 14.86 8.88 12.39 8.1C8.75 6.93 5.24 9.92 2.77 13.56Z"/><path class="ink" style="stroke-width:1.2" d="M2.77 13.56C5.5 17.98 12.91 19.28 17.59 15.77"/><path class="ink-fill" fill-rule="evenodd" d="M7.38 12.52A2.02 2.02 0 1 0 11.42 12.52A2.02 2.02 0 1 0 7.38 12.52Z"/></svg>`,
  paintbrush: `<svg viewBox="0 0 24 24"><path class="ink-fill" fill-rule="evenodd" d="M6.35 16.43L11.16 10.55L13.45 12.84L7.57 17.65Z M10.09 10.09L12.27 7.38L16.62 11.73L13.91 13.91Z M11.31 9.25L11.79 8.66L15.34 12.21L14.75 12.69Z M12.15 7.27L15.89 4.9L19.48 7.72L16.73 11.85Z M14.1 8.14L16.81 6.27L17.35 6.81L14.71 8.75Z M15.63 9.67L17.77 7.15L18.3 7.69L16.24 10.28Z"/></svg>`,
  pagecurl: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.16" d="M8.05 6.65L15.12 6.28A0.73 0.73 -3 0 1 15.89 6.97L16.1 11.05L11.32 17.72L8.64 17.86A0.73 0.73 -3 0 1 7.87 17.16L7.36 7.42A0.73 0.73 -3 0 1 8.05 6.65Z"/><path class="ink-fill" fill-rule="evenodd" d="M16.1 11.05L11.32 17.72C10.5 15.99 9.99 14.37 9.96 12.78C12.02 12.37 14.06 11.77 16.1 11.05Z"/></svg>`,
  inkwell: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1" d="M10.04 7.53L10.04 10.47L6.88 12.98L6.55 16.69A1.31 1.31 0 0 0 7.86 18.1L16.14 18.1A1.31 1.31 0 0 0 17.45 16.69L17.12 12.98L13.96 10.47L13.96 7.53Z"/><path class="ink-fill" fill-rule="evenodd" d="M8.95 6.01L15.05 6.01L15.05 7.53L8.95 7.53Z"/><path class="ink" style="stroke-width:1" d="M7.64 15.27L16.36 15.27"/></svg>`,
};

// The Pride finish is one Mastery-8 reward with a small collection inside it, rather than
// eight near-identical full-size CTA swatches on the reward board. These ids persist in
// settings.masteryButton just like every other button finish.
//
// Each flag carries its own colour ramp as data rather than as a CSS rule, and prideStripes
// below turns it into the gradient that the button wears in an inline --cta-stripes. That is
// what lets ONE ramp serve both the real start button and every preview of it: a per-flag CSS
// rule would have to be written again for the picker's chips, and eight ramps kept in two
// places is eight chances for a flag to be drawn wrong in one of them.
//
// Each flag is drawn with its OFFICIAL colours in its official proportions, and the bands
// meet at hard edges. A flag is recognised by its distinct stripes, and some of them carry
// meaning in exactly that separation (the bisexual flag's purple IS the overlap of its pink and
// blue), so blending them into gradients made several unreadable. The notebook's hand is kept
// at the joins instead: prideStripes lays a hairline darker seam along each one, where two
// felt-tip strokes laid side by side overlap and the ink doubles. `bands` are equal widths
// unless a flag gives each colour a weight.
// `edge` marks a flag whose words cross into a dark stripe, so they are lettered as a die-cut
// sticker (js/cta.js, and .cta-label--edge in styles.css).
export const PRIDE_BUTTONS = [
  { id: "pride-rainbow",   name: "Rainbow Pride", bands: ["#e40303", "#ff8c00", "#ffed00", "#008026", "#24408e", "#732982"], edge: true },
  { id: "pride-trans",     name: "Transgender",   bands: ["#5bcefa", "#f5a9b8", "#ffffff", "#f5a9b8", "#5bcefa"] },
  { id: "pride-lesbian",   name: "Lesbian",       bands: ["#d52d00", "#ef7627", "#ff9a56", "#ffffff", "#d162a4", "#b55690", "#a30262"] },
  { id: "pride-gay-men",   name: "Gay men's",     bands: ["#078d70", "#26ceaa", "#98e8c1", "#ffffff", "#7bade2", "#5049cc", "#3d1a78"] },
  { id: "pride-bi",        name: "Bisexual",      bands: ["#d60270", "#9b4f96", "#0038a8"], weights: [2, 1, 2] },
  { id: "pride-pan",       name: "Pansexual",     bands: ["#ff218c", "#ffd800", "#21b1ff"] },
  { id: "pride-nonbinary", name: "Nonbinary",     bands: ["#fcf434", "#ffffff", "#9c59d1", "#2c2c2c"], edge: true },
  { id: "pride-asexual",   name: "Asexual",       bands: ["#000000", "#a3a3a3", "#ffffff", "#800080"] },
];
export const PRIDE_BUTTON_BY_ID = Object.fromEntries(PRIDE_BUTTONS.map((f) => [f.id, f]));
// The four seasons, as the Seasons reward's set: pinning one keeps it on the button all year.
// The ids are the finishes themselves (the data-startbtn values js/cta.js draws), the same way
// a Pride flag's id is its finish.
export const SEASON_BUTTONS = [
  { id: "spring", name: "Spring blossom" },
  { id: "summer", name: "Summer tide" },
  { id: "autumn", name: "Autumn gust" },
  { id: "winter", name: "Winter storm" },
];
// The gradient for a button finish, or "" if that finish is not a flag (every other finish
// paints itself from CSS and wants no inline stripes at all).
export function prideStripes(finish) {
  const flag = PRIDE_BUTTON_BY_ID[finish];
  if (!flag) return "";
  const weights = flag.weights || flag.bands.map(() => 1);
  const total = weights.reduce((sum, w) => sum + w, 0);
  const edges = [0];
  weights.forEach((w) => edges.push(edges.at(-1) + w / total * 100));
  const pc = (v) => `${+v.toFixed(3)}%`;
  const stripes = flag.bands.map((colour, i) => `${colour} ${pc(edges[i])} ${pc(edges[i + 1])}`).join(", ");
  // One hairline seam per join, 1px of doubled ink centred on the edge.
  const seams = edges.slice(1, -1).map((at) =>
    `transparent calc(${pc(at)} - .5px), #0000002e calc(${pc(at)} - .5px) calc(${pc(at)} + .5px), transparent calc(${pc(at)} + .5px)`).join(", ");
  return `linear-gradient(to bottom, ${seams}), linear-gradient(to bottom, ${stripes})`;
}

// Mastery rewards: one granted per Mastery level. `kind` drives how the Mastery screen
// renders/applies it; `payload` is kind-specific. The ladder runs 1–13 (pens, papers,
// trinkets, the super-hard unlock, then prestige titles) and 13 is the Mastery cap.
// `icon` (a MASTERY_ICONS key) is only carried by the kinds that actually draw a mark:
// tape, the two `unlock` milestones, and titles. The set kinds carry none: on the reward board
// every one of them is a stamp of its own (postage/).
// `soon` marks a rung whose reward is still being workshopped: it is still unlocked and dated
// in the ledger, so the passport keeps its stamp, but it grants nothing, the level-up never
// announces it, and it is left out of the earned count; its object on the reward board has to
// say so itself. The pens sat at levels 1-3 as `soon` from the day the pen on the writing line
// became a fact about the page's songs (js/pens.js) until the tape prints took their rungs.
export const MASTERY_REWARDS = [
  // Washi tape prints, one a level. A print is ink laid on every strip of tape that holds the
  // notebook's things down (styles.css body[data-tape]); each strip keeps its own tint and tear.
  // These ids replaced the three pens (pen-fountain/-quill/-glitter), which left when the pen on
  // the writing line began following the page's songs; storage.js renames the old ids on load.
  { level: 1, id: "tape-dots",    kind: "tape", name: "Polka dot tape",   icon: "tapedots",    desc: "White polka dots on every strip of tape.", payload: { tape: "dots" } },
  { level: 2, id: "tape-gingham", kind: "tape", name: "Gingham tape",     icon: "tapegingham", desc: "A picnic-blanket check on every strip of tape.", payload: { tape: "gingham" } },
  { level: 3, id: "tape-music",   kind: "tape", name: "Sheet music tape", icon: "tapemusic",   desc: "A staff and a phrase of notes on every strip of tape.", payload: { tape: "music" } },
  // Paper stocks: a set unlocked together at level 4. Each retints the page surface
  // (CSS body[data-paper="…"]); the swatch chip + apply path live in app.js.
  { level: 4,  id: "paper-manila",    kind: "paper", name: "Manila pad",     desc: "Warm kraft tan, like a legal pad.",   payload: { paper: "manila" } },
  { level: 4,  id: "paper-parchment", kind: "paper", name: "Aged parchment", desc: "Antique ivory, softly foxed.",        payload: { paper: "parchment" } },
  { level: 4,  id: "paper-blush",     kind: "paper", name: "Blush leaf",     desc: "A soft rose stationery.",            payload: { paper: "blush" } },
  { level: 4,  id: "paper-slate",     kind: "paper", name: "Slate pad",      desc: "Cool blue-grey engineer's stock.",   payload: { paper: "slate" } },
  { level: 4,  id: "paper-sage",      kind: "paper", name: "Sage ledger",     desc: "A cool green bookkeeper's stock.", payload: { paper: "sage" } },
  // Bracelet trinkets: a set unlocked together at level 5. Each swaps the trinket that
  // dangles from every correct-answer bead (drawn in trinkets.js); the
  // recall pen-nib stays reserved. Selection persists in settings.masteryTrinket. The reward
  // board's sheet has an order of its own (TRINKET_ORDER in js/rewardboard.js).
  { level: 5,  id: "trinket-heart",     kind: "trinket", name: "Heart trinket",     desc: "Hang a friendship heart.",       payload: { trinket: "heart" } },
  { level: 5,  id: "trinket-moon",      kind: "trinket", name: "Moon trinket",      desc: "A waxing crescent moon.",        payload: { trinket: "moon" } },
  { level: 5,  id: "trinket-note",      kind: "trinket", name: "Note trinket",      desc: "A single eighth note.",          payload: { trinket: "note" } },
  { level: 5,  id: "trinket-lightning", kind: "trinket", name: "Lightning trinket", desc: "A bolt of lightning.",           payload: { trinket: "lightning" } },
  { level: 5,  id: "trinket-mirrorball", kind: "trinket", name: "Mirrorball trinket", desc: "A mirrorball, every tile catching the light.", payload: { trinket: "mirrorball" } },
  { level: 5,  id: "trinket-pick",      kind: "trinket", name: "Pick trinket",      desc: "A guitar pick, for the stage.",  payload: { trinket: "pick" } },
  { level: 5,  id: "trinket-coupe",     kind: "trinket", name: "Champagne trinket", desc: "A champagne coupe, for a toast.", payload: { trinket: "coupe" } },
  { level: 5,  id: "trinket-snake",     kind: "trinket", name: "Snake trinket",     desc: "A reputation serpent.",          payload: { trinket: "snake" } },
  { level: 6,  id: "hardmode-unlock", kind: "unlock", name: "Brutal challenges", icon: "swords",  desc: "Unlocks the brutal tape, the four hardest challenges in Challenges mode." },
  // Start-writing button finishes: a set unlocked together at level 8. Each restyles the
  // home-screen hero CTA (CSS .play-cta[data-startbtn="…"], set on the button itself so the
  // reward board can preview them all side by side). Persists in settings.masteryButton,
  // applied by applySettings.
  { level: 8,  id: "btn-gold",   kind: "button", name: "Gold marker", desc: "The notebook's gold, swept with a marker as you hover.", payload: { button: "gold" } },
  { level: 8,  id: "btn-ink",    kind: "button", name: "Ink press", desc: "A solid ink-stamped start button.",   payload: { button: "ink" } },
  { level: 8,  id: "btn-blush",  kind: "button", name: "Blush",     desc: "Rose letterpress on cotton paper, with a fine written underline.", payload: { button: "rose" } },
  { level: 8,  id: "btn-sky",    kind: "button", name: "Sky",       desc: "Cool blue, with little white clouds.", payload: { button: "sky" } },
  { level: 8,  id: "btn-meadow", kind: "button", name: "Meadow",    desc: "Spring green, with grass at the hem.", payload: { button: "meadow" } },
  // The default button ("") is the gold marker. btn-gold stays on the ladder as the card's
  // first button, which is that default, so picking it is the reset. (All December, Snow day
  // is worn over whichever of these is picked unless settings.decemberSnow is switched off;
  // see decemberFinishFor in app.js.) Seasons pins ONE season all year, held as a set the way the
  // Pride flags are: its variants are the four seasons, each stored under its own id.
  { level: 8, id: "btn-seasons", kind: "button", name: "Seasons", desc: "Keep one season on your start button all year.", payload: { button: "winter" }, variants: SEASON_BUTTONS },
  { level: 8, id: "btn-ivy", kind: "button", name: "Ivy house", desc: "Warm brickwork with ivy climbing over the edges.", payload: { button: "ivy" } },
  // The only reward with a set inside it. `variants` is what chooseMasteryCosmetic will
  // accept in place of the payload's default, so a flag pick runs through the same unlock
  // guard as every other cosmetic instead of a picker of its own.
  { level: 8,  id: "btn-pride",  kind: "button", name: "Pride flags", desc: "Choose a flag for your start button.", payload: { button: "pride-rainbow" }, variants: PRIDE_BUTTONS },
  // Sticker hints: a level-9 milestone (grants no toggle), and the quieter half of a pair
  // with the level-10 vault below. This one only NUDGES: a locked sticker still shows as its
  // silhouette and still keeps its name and its `how` to itself, and gains a line pointing at
  // the kind of thing it wants. Level 10 then stops nudging and tells you outright, about the
  // other family. Deliberately weaker than its neighbour, because the silhouette IS the
  // question the sticker shelf asks and handing over the trigger would answer it.
  { level: 9, id: "sticker-hints", kind: "unlock", name: "Sticker hints", icon: "sticker", desc: "Nudges you toward every sticker you have not found." },
  // Secret hints: a level-10 milestone (grants no toggle). Once earned, the achievements
  // page reveals how to earn each still-locked secret charm (its desc, name kept masked).
  { level: 10, id: "reveal-hints", kind: "unlock", name: "Secret hints", icon: "key", desc: "Reveals how to earn every secret charm." },
  // Start-button words: a set unlocked together at level 12. Each rewrites the label on the
  // home-screen hero CTA, and brings its own mark with it (CTA_LABELS below). Selection
  // persists in settings.masteryLabel; applied by applySettings, which owns the button's
  // contents. The pair with level 8 is deliberate: that tier owns how the button LOOKS, this
  // one owns what it SAYS, and a chosen label wears whichever finish is already selected.
  { level: 12, id: "cta-pen",     kind: "label", name: "Grab a pen",           desc: "Ask for a pen instead of a page.",     payload: { label: "pen" } },
  { level: 12, id: "cta-notepad", kind: "label", name: "Write this down",      desc: "An instruction, not an invitation.",   payload: { label: "notepad" } },
  { level: 12, id: "cta-nametag", kind: "label", name: "I’ll write your name", desc: "The notebook makes you a promise.",    payload: { label: "nametag" } },
  { level: 12, id: "cta-eye",     kind: "label", name: "Draw the cat eye",     desc: "A liner flick, drawn by hand.",        payload: { label: "eye" } },
  { level: 12, id: "cta-paint",   kind: "label", name: "Paint me golden",      desc: "For the button that already is.",      payload: { label: "paint" } },
  { level: 12, id: "cta-page",    kind: "label", name: "Turn the page",        desc: "The notebook, said plainly.",          payload: { label: "page" } },
  { level: 12, id: "cta-blank",   kind: "label", name: "Blank page",           desc: "The quiet one. No mark at all.",       payload: { label: "blank" } },
  { level: 12, id: "cta-begin",   kind: "label", name: "Begin",                desc: "One word, all momentum.",              payload: { label: "begin" } },
  // Prestige titles: worn on your records-page notebook signature. Unlocked in tiers as
  // Mastery climbs; each tier has one `isDefault` title that a player on the "follows your
  // mastery" auto setting wears automatically, plus alternates they can switch to via the
  // stepper picker on the Mastery page. Selection persists in settings.masteryTitle
  // ("" = follow mastery). Kept out of the reward-ladder list; rendered by their own stepper.
  { level: 7,  id: "title-certified-poet",    kind: "title", isDefault: true, name: "Certified Poet",             icon: "feather", desc: "The everyday byline.",            payload: { title: "certified-poet" } },
  { level: 7,  id: "title-ink-stained",       kind: "title", name: "Ink-Stained",                                 icon: "drop",    desc: "Married to the page.",           payload: { title: "ink-stained" } },
  { level: 7,  id: "title-notebook-keeper",   kind: "title", name: "Notebook Keeper",                             icon: "book",    desc: "Guardian of the songbook.",      payload: { title: "notebook-keeper" } },
  { level: 7,  id: "title-wordsmith",         kind: "title", name: "Wordsmith",                                   icon: "nib",     desc: "Forger of phrases.",             payload: { title: "wordsmith" } },
  { level: 9,  id: "title-bridge-builder",    kind: "title", isDefault: true, name: "Bridge Builder",             icon: "tower",   desc: "Master of the eight-line bridge.", payload: { title: "bridge-builder" } },
  { level: 9,  id: "title-lyricist",          kind: "title", name: "The Lyricist",                                icon: "note",    desc: "Words and melody as one.",       payload: { title: "lyricist" } },
  { level: 9,  id: "title-archivist",         kind: "title", name: "The Archivist",                               icon: "book",    desc: "Keeper of every verse.",         payload: { title: "archivist" } },
  { level: 9,  id: "title-curator",           kind: "title", name: "The Curator",                                 icon: "gem",     desc: "Curator of the catalogue.",      payload: { title: "curator" } },
  { level: 11, id: "title-chairman",          kind: "title", isDefault: true, name: "Chairman of the Department", icon: "quote",   desc: "Tenured in the songbook.",       payload: { title: "chairman" } },
  { level: 11, id: "title-verse-architect",   kind: "title", name: "Verse Architect",                             icon: "tower",   desc: "Builder of the structure.",      payload: { title: "verse-architect" } },
  { level: 11, id: "title-mastermind",        kind: "title", name: "Mastermind",                                  icon: "brain",   desc: "You saw it all coming.",         payload: { title: "mastermind" } },
  { level: 11, id: "title-poet-laureate",     kind: "title", name: "Poet Laureate",                               icon: "feather", desc: "Laurelled for the words.",       payload: { title: "poet-laureate" } },
  { level: 13, id: "title-ultimate-showgirl", kind: "title", isDefault: true, name: "Ultimate Showgirl",          icon: "mic",     desc: "The capstone. Take a bow.",      payload: { title: "ultimate-showgirl" } },
  { level: 13, id: "title-ultimate-swiftie",  kind: "title", name: "Ultimate Swiftie",                            icon: "braceletring", desc: "You know all the words.",   payload: { title: "ultimate-swiftie" } },
  { level: 13, id: "title-ultimate-poet",     kind: "title", name: "Ultimate Poet",                               icon: "feather", desc: "Every word was yours.",          payload: { title: "ultimate-poet" } },
];
export const MASTERY_REWARD_BY_ID = Object.fromEntries(MASTERY_REWARDS.map((r) => [r.id, r]));

// The mark each prestige TIER wears, in tier order (I–IV), and the single source of truth
// for it: the medallion rail reads it, and so do the two levels on the ascent track that
// open a tier. A tier's mark used to be derived from its default title's mark, which was
// fine until tier IV and Ultimate Showgirl were decided to be two distinct icons; a tier is
// a rank, a title is one of the several names you may wear inside it, and the capstone title
// had earned a mark of its own. Rather than special-case tier IV, all four tiers now take
// their mark from here. The anti-drift property is unchanged, just re-pointed: the track node
// and the medallion still read one source, this one.
export const MASTERY_TIER_ICONS = ["laurel", "bridge", "chair", "plumes"];

/* One hue per reward family, shared by the passport's stamps (each pressed in the hue of what
   it opened) and the reward board's objects below it (js/rewardboard.js), so a stamp and the
   object it opened are always the same ink.

   One hue per FAMILY, not per reward. There are around forty rewards and only nine things they
   can be, so colouring the members would have painted forty arbitrary hues onto a page whose
   whole job is to show you the sets. The hue is a label for the set.

   Keyed by the board's grid-area name, which is also the reward `kind` everywhere a kind
   exists: the two hint rewards are the exception, since "unlock" covers both and they are two
   very different promises. Notebook hues only, in the register ACH_GROUP_COLORS uses: nothing
   here is allowed to be brighter than the ink it sits next to. */
export const MASTERY_TILE_MARKS = {
  tape:   "#3f5d8a",   // ink blue, the hue the pens wore before the tape took their levels
  trinket: "#a8577a",  // friendship-bracelet rose
  paper:  "#8a6d3f",   // kraft tan, the colour of the stock itself
  hard:   "#8a3b2f",   // brick, for the brutal tier
  button: "#c8951f",   // the gold the start button already is
  cta:    "#2f6f6a",   // teal, so the words never read as the finish
  stick:  "#584a8c",   // ink violet: the shelf's own, held clear of the charm vault's plum
  hint:   "#6d3f5c",   // plum, matching the vault it opens
  title:  "#4a6b3f",   // laurel green, for the rank
};

// Prestige titles, in tier order. `masteryDefaultTitle` resolves the title a "follows your
// mastery" player wears: the default of the highest tier they've reached ("" before level 7).
export const MASTERY_TITLES = MASTERY_REWARDS.filter((r) => r.kind === "title");
export const MASTERY_TITLE_BY_VALUE = Object.fromEntries(MASTERY_TITLES.map((r) => [r.payload.title, r]));
export function masteryDefaultTitle(masteryLevel) {
  let val = "";
  for (const r of MASTERY_TITLES) if (r.isDefault && r.level <= masteryLevel) val = r.payload.title;
  return val;
}

/* Era engine */
export const ERAS = ["gold", "lavender", "red", "denim", "graphite", "midnight", "debut", "reputation", "lover", "evermore"];
// Album Focus locks the whole run to one era wash: the era that best fits each studio
// album's mood (a couple reuse the closest era; only one album plays per run, so that's fine).
export const ALBUM_ERA = {
  "Taylor Swift": "debut", "Fearless": "gold", "Speak Now": "lavender", "Red": "red",
  "1989": "denim", "reputation": "reputation", "Lover": "lover", "folklore": "graphite",
  "evermore": "evermore", "Midnights": "midnight",
  "The Tortured Poets Department": "graphite", "The Life of a Showgirl": "gold",
};
export const TENDER_ERAS = ["lavender", "denim", "lover", "evermore"];   // round 5 (Track 5) leans tender
export const FINALE_ERAS = ["gold", "midnight", "reputation"];           // round 13 leans grand

/* ---------- Taylor milestones (the start-screen anniversary marginalia) ----------
   Real release dates + her birthday. Matched on month-day (ignore year) so a note
   recurs annually; the "Nth anniversary" is computed from the year. `album` keys into
   ALBUM_ERA / ALBUM_COLORS so a milestone note can wear that era's colour (re-records
   borrow their original album's era). Dec 13 doubles as the game's sacred 13.
   `songday` entries are the fan-loved dates Taylor sings outright (High Infidelity's
   April 29th, Last Kiss's July 9th): no release year, they carry their own line/caption
   and wear the song's era colour, but they never tint the anniversary daily (guarded in
   anniversaryAlbumFor). `line`/`caption` must paraphrase, never quote the lyric, and `line`
   is the front page's second handwritten line, so it stays short enough to sit beside the
   best line (about thirty-five characters). `day` names the date for screen readers. A
   songday may also carry `headline` (a line to show instead of the song title) and
   `icon`/`mark` (the day tape's mark, and the outline the desk calendar draws round the date,
   other than the era heart), `print` (the day's own print on the desk: its key in
   js/dayprints.js and the small line under the caption), `ink` (a colour of the day's own in
   place of the album's) and `inkNight` (what the note's name is mixed from on the dark page).
   ⚠ Verify every date before editing: fans catch a wrong one instantly. */
// The Christmas tree for 25 December, in the same 32x32 box as the heart, the shaker and the
// crown, centred on (16, 16). Three tiers cut to different depths with the tips at different
// heights, so it reads as drawn rather than stamped. TREE_TRUNK_D is separate so each surface
// can colour it. The day tape and the margin note dress it (star, baubles) in app.js. The desk
// calendar does not stamp it: it draws its own tree outline round the date (FRAMES in
// js/calendar.js), with the 25 standing in the bottom tier.
export const SWIFTMAS_GREEN = "#3f6b4a";
export const TREE_D = "M16.4 3.4 L11 11.2 L13.6 10.9 L8.6 18.2 L11.8 17.8 L6.2 25 Q16.2 26.9 26.2 24.7 L20.8 17.6 L23.7 18 L19 10.7 L21.6 11.1 Z";
export const TREE_TRUNK_D = "M14.3 25.6 L14.4 29.2 Q16.1 29.7 17.9 29.1 L17.7 25.6 Z";
export const TREE_TRUNK = "#6b5136";
// New Year's Eve's ink, on the note, the tape, and the calendar. A shade deeper than Midnights' blue,
// which is an album's and has its own days. Gold was tried first and read as mustard on the cream.
export const MIDNIGHT_INK = "#2b3a6e";
export const MIDNIGHT_INK_NIGHT = "#677fdf";   // on the dark page, where the note mixes it halfway to the cream ink and the day's own came out grey

export const TS_MILESTONES = [
  { md: "12-13", year: 1989, kind: "birthday", title: "Taylor Swift",                  album: null },
  { md: "10-24", year: 2006, kind: "album",    title: "Taylor Swift", aka: "her debut", album: "Taylor Swift", calShort: "Debut" },   // calShort: its name in the desk calendar's small print when the sheet is full
  { md: "11-11", year: 2008, kind: "album",    title: "Fearless",                      album: "Fearless" },
  { md: "10-25", year: 2010, kind: "album",    title: "Speak Now",                     album: "Speak Now" },
  { md: "10-22", year: 2012, kind: "album",    title: "Red",                           album: "Red" },
  { md: "10-27", year: 2014, kind: "album",    title: "1989",                          album: "1989", calShort: "1989" },
  { md: "11-10", year: 2017, kind: "album",    title: "reputation",                    album: "reputation" },
  { md: "08-23", year: 2019, kind: "album",    title: "Lover",                         album: "Lover" },
  { md: "07-24", year: 2020, kind: "album",    title: "folklore",                      album: "folklore" },
  { md: "12-11", year: 2020, kind: "album",    title: "evermore",                      album: "evermore" },
  { md: "04-09", year: 2021, kind: "tv",       title: "Fearless (Taylor's Version)",   album: "Fearless" },
  { md: "11-12", year: 2021, kind: "tv",       title: "Red (Taylor's Version)",        album: "Red" },
  { md: "10-21", year: 2022, kind: "album",    title: "Midnights",                     album: "Midnights" },
  { md: "07-07", year: 2023, kind: "tv",       title: "Speak Now (Taylor's Version)",  album: "Speak Now" },
  { md: "10-27", year: 2023, kind: "tv",       title: "1989 (Taylor's Version)",       album: "1989" },
  { md: "04-19", year: 2024, kind: "album",    title: "The Tortured Poets Department", album: "The Tortured Poets Department", calShort: "Tortured Poets" },
  { md: "10-03", year: 2025, kind: "album",    title: "The Life of a Showgirl",        album: "The Life of a Showgirl", calShort: "Showgirl" },
  { md: "04-29", kind: "songday", title: "High Infidelity", album: "Midnights",  day: "High Infidelity Day",
    line: "the one date she names on Midnights", caption: "April 29th" },
  { md: "07-09", kind: "songday", title: "Last Kiss",       album: "Speak Now",  day: "Last Kiss Day",
    line: "the date Speak Now can't stop remembering", caption: "July 9th" },
  // The one songday whose note is the whole joke: no line, just the words fans say to each
  // other the moment the month turns. `headline` overrides the song title in the margin so the
  // dev milestone list still reads "August"; `icon`/`mark` swap the era heart for a salt
  // shaker, on the day tape and in the desk calendar's square. `calKey` is its name in the
  // calendar's small print, where `day` would only say the date back ("1 August 1st").
  { md: "08-01", kind: "songday", title: "August",          album: "folklore",   day: "August 1st",
    headline: "get in the car it's august", icon: "salt", mark: "salt", caption: "it's august",
    calKey: "\u2018august\u2019 Day" },
  // The song is named for the day rather than dated inside it, which is the one way this row
  // differs from the two above. Its line says where it sits: the last track on reputation.
  { md: "01-01", kind: "songday", title: "New Year's Day",  album: "reputation", day: "New Year's Day",
    line: "the last song on reputation", caption: "happy new year", mark: "polaroid",
    print: { art: "newyear", sub: "glitter on the floor" } },
  // Christmas is not a date a song names, so these two stretch the songday shape rather than
  // fit it: the headline is the fans' own word for the day and the line is the Taylor fact that
  // earns it. The Eve leans on 'tis the damn season, evermore's coming-home-for-the-holidays
  // song, so its mark is that song's drive: a car with the farm's tree tied to the roof, on its
  // way to being the 25th's. It keeps `album` (it is still an evermore song's day) but its `ink`
  // is the tree green, because evermore's brown heart read as a mistake here too. The day itself is the farm she grew up on, and it is the one
  // row that belongs to no era: `album: null` with its own `ink`, because a Christmas tree is green
  // and an era colour on it read as a mistake. `icon`/`mark` swap the heart for the tree.
  { md: "12-24", kind: "songday", title: "Merry Swiftmas Eve", album: "evermore", ink: SWIFTMAS_GREEN, day: "Merry Swiftmas Eve",
    line: "home for the holidays, 'tis the damn season", icon: "car", mark: "car", caption: "swiftmas eve",
    calKey: "Swiftmas Eve" },   // its whole name put December's small print on a fourth line, and squeezed the rows above it
  { md: "12-25", kind: "songday", title: "Merry Swiftmas", album: null, ink: SWIFTMAS_GREEN, day: "Merry Swiftmas",
    line: "she grew up on a Christmas tree farm", icon: "tree", mark: "tree", caption: "merry swiftmas", calShort: "Swiftmas",
    print: { art: "christmas", sub: "from the farm" } },
  // Nor does New Year's Eve have a song, only the night itself: she sang Welcome to New York and
  // Shake It Off in Times Square on 31 December 2014. Its mark is a toast, and its ink is the sky at
  // midnight rather than an era's colour or a gold, which is the champagne's.
  { md: "12-31", kind: "songday", title: "New Year's Eve", album: null, ink: MIDNIGHT_INK, inkNight: MIDNIGHT_INK_NIGHT, day: "New Year's Eve",
    line: "she played Times Square in 2014", icon: "toast", mark: "toast", caption: "new year's eve" },
];

// The two days the kit on the desk is laid for the day itself and not for a song the date deals:
// what js/cassette.js dubs, what js/beads.js spells, and what js/floss.js dyes the lay, by "MM-DD".
// `song` is found by title on `album`, or written as it stands when it is no studio track; `note`
// replaces the album line under it. `card` is the insert's printed band, the band's edge, and the
// pen. `beads` is words, laid in a line in reading order, and `inks` are the colours stamped into
// them in turn. `dye` is a shade for each part of the lay (PARTS in js/floss.js).
// - Christmas is red and green all through, off the same tree green as the rest of the day.
// - New Year's Day is the floor in its song the morning after, gold and silver glitter on black.
export const DESK_HOLIDAYS = {
  "12-25": {
    day: "Merry Swiftmas",
    song: { title: "Christmas Tree Farm", album: "Holiday Collection" }, note: "the 2019 single",
    card: { band: "#b23a3f", edge: "#8d2a30", ink: "#24513a" },
    beads: ["SWIFT", "MAS"], inks: ["#a3262d", "#2b6040"], heart: "#b02a31",
    dye: { front: "#b5383e", back: "#3f7550", bead1: "#c4474a", bead2: "#376b48", bead3: "#c4474a", starA: "#4f8a5f", starB: "#bd3f44" },
  },
  "01-01": {
    day: "New Year's Day",
    song: { title: "New Year's Day", album: "reputation" },
    card: { band: "#a8822f", edge: "#866522", ink: "#2b2a2c" },
    beads: ["NEW", "YEARS"], inks: ["#2e2b26", "#94701c"], heart: "#b48a2c",
    dye: { front: "#c9a040", back: "#4a4a50", bead1: "#d4ae52", bead2: "#4a4a50", bead3: "#b4b6bb", starA: "#d3a64a", starB: "#b9bbc0" },
  },
};
export const deskHolidayFor = (dateKey) => DESK_HOLIDAYS[String(dateKey || "").slice(5)] || null;

// The salt shaker silhouette for the August 1st mark, in the same 32x32 box as the milestone
// day tape's heart and centred on (16, 16). The day tape (js/app.js) stamps it; the desk calendar
// used to, and now draws its own open shaker round the 1 of August (FRAMES in js/calendar.js),
// which follows the same profile rules below.
//
// The outline was drawn to survive the calendar's old 10px stamp, with no room for the
// perforation dots the day tape can afford. Two shapes failed there and both failures are
// instructive. A flat lid sitting flush with the body
// is a JAR, which is what the first attempt read as. A semicircular dome over a squat body
// is a PADLOCK, which is what the second one read as: the crown and the seam together make
// a handle, and the heavier the ink the more certain the handle becomes.
//
// What is left is the diner-shaker profile, four steps that no jar and no padlock have:
// a barely-crowned cap NARROWER than the body, a lip that overhangs the cap on both sides,
// a neck pinched narrower than either, and shoulders flaring out to a body taller than it
// is wide, 14.4 by 16.8, because a body as wide as it is tall stops being a shaker and
// starts being an ink bottle. Those two pinches are the whole read, so if you redraw this keep
// neck < cap < lip < body, and keep the ink off them: 0.6px of outline already eats half
// the neck's 1.4px of concavity at calendar size.
// SALT_CAP_D is the lip line under the cap, drawn separately so each surface can weight it:
// it is an interior feature, so it wants LESS ink than the silhouette, not more.
export const SALT_SHAKER_D =
  "M12.3 5.2C12.3 4.1 14 3.4 16 3.4C18 3.4 19.7 4.1 19.7 5.2V9.2" +
  "H20.4C20.4 10.3 19.8 11.1 19 11.6C21.6 12.6 23.2 14.6 23.2 17.4V26" +
  "a2.4 2.4 0 0 1-2.4 2.4H11.2a2.4 2.4 0 0 1-2.4-2.4V17.4" +
  "C8.8 14.6 10.4 12.6 13 11.6C12.2 11.1 11.6 10.3 11.6 9.2H12.3Z";
export const SALT_CAP_D = "M11.6 9.2H20.4";

// The guest-day crown, in the same 32x32 box as the heart and the shaker and centred on
// (16, 16). The day tape (js/app.js) stamps it; the desk calendar used to, and now
// draws its own open crown round the date (FRAMES in js/calendar.js), keeping the rules below:
// centre peak tallest, notches deep, a bead on each point.
//
// Nothing on it is regular, and that is the drawing rather than a wobble for its own sake: a
// symmetrical crown with three matched points is a playing-card suit or a logo, and this has
// to read as something cut out of card with scissors. The three peaks stand at different
// heights, the two valleys are cut to different depths, and the band sags across the middle
// the way a paper band does.
//
// The outline was drawn to survive the calendar's old 10px stamp. What failed there first was SHALLOW NOTCHES: valleys at 15.8 and 14.7 left points
// only about seven units proud of them, and at 0.3 scale seven units is two pixels, so the
// three points merged into one lumpy roof and the crown read as a bucket. Cutting the valleys
// to 17.8 and 16.6 while lifting the centre peak to 5.6 is what separated them. So if you
// redraw this, keep the CENTRE peak the tallest, keep every notch at least eight units deep,
// and keep the valley floors clear of the band seam at 20.9: a valley cut past it eats the
// band, and without the band the points have nothing to stand on and become a fence.
// CROWN_BAND_D is the seam where the band meets the points, drawn separately so each surface
// can weight it; like the shaker's lip it is an interior feature and wants LESS ink than the
// silhouette, not more.
export const CROWN_D =
  "M5.8 24.8 L7.3 8.4 L11.9 17.8 L16.4 5.6 L20.7 16.6 L25.6 9.4 L25.5 25.2 Q16 27.3 5.8 24.8 Z";
export const CROWN_BAND_D = "M6.1 20.9 Q16 23.2 25.2 20.9";

/* ---------- Lyric days (desk-calendar marginalia only) ----------
   Days the songs themselves put a date on. Deliberately kept OUT of
   TS_MILESTONES: that table is real release history, and it drives the
   start-screen slip, the game's day tape and the daily's album skew; none of
   which should fire just because a lyric names a date. These only ever mark up
   the desk calendar (js/calendar.js). `album` keys into ALBUM_COLORS the same
   way, so each mark wears its song's era.
   ⚠ Verify every date before editing: fans catch a wrong one instantly. */
export const TS_LORE_DAYS = [
  { md: "07-09", kind: "lore", title: "Last Kiss",       album: "Speak Now" },
  { md: "04-29", kind: "lore", title: "High Infidelity", album: "Midnights" },
];

/* ---------- Guest days (the guest shelf's own dated marginalia) ----------
   The birthdays of the artists hanging on the guest shelf, and the two arrival days that
   stand in for a birthday where there is no person to have one. It covers ANNOUNCED
   names too, not just the playable ones: a name the shelf prints on a hanger before its
   catalogue is ready still gets its day, because the margin saying happy birthday to a name
   the player can read on that shelf is telling the truth. `soon: true` marks one, the margin note's line says
   "coming to the guest shelf" and the crown is drawn HOLLOW, in plain ink, because they
   have no pass to be coloured by and pretending otherwise would be the lie. The flag is
   deliberately written down rather than inferred from GUESTS_COMING_SOON so that a stale
   one is catchable: __dev.guestday.missing() cross-checks every row against both rosters
   and shouts the day a coming-soon name goes playable with `soon` still on it. Deliberately kept OUT of
   TS_MILESTONES for the same reason TS_LORE_DAYS is: that table is her release history and
   it skews the daily challenge's album, which somebody else's birthday has no business
   doing. These only ever reach the start-page margin note, the in-game day tape and the desk
   calendar, and they always yield to a real Taylor milestone on the same square.

   `guest` keys into GUESTS, which is where the colour comes from: nothing here carries a
   hex, so a pass that gets re-inked re-inks its birthday too. A guest with no entry simply
   has no day, which is the right failure: a wrong birthday is worse than a quiet one.

   Two of the nine are not people and are not pretended to be. Wicked has an opening night
   and Hannah Montana has a premiere, so each names its own `headline` and the `arrived`
   phrase its screen-reader line is built from, exactly the way a songday overrides its note, a
   `calKey` for the desk calendar's small print, which otherwise calls a day "<name>'s birthday",
   and a `caption` for the in-game day tape, which otherwise says "happy birthday, <first name>".
   The remaining seven take the default "Happy <nth> birthday, <first name>".
   ⚠ Verify every date before editing: fans catch a wrong one instantly. */
export const GUEST_DAYS = [
  { md: "02-01", year: 1994, kind: "guest", guest: "harry-styles",      name: "Harry Styles" },
  { md: "02-20", year: 2003, kind: "guest", guest: "olivia-rodrigo",    name: "Olivia Rodrigo" },
  { md: "03-24", year: 2006, kind: "guest", guest: "hannah-montana",    name: "Hannah Montana",
    headline: "Happy premiere day, Hannah", arrived: "first aired on the Disney Channel",
    calKey: "Hannah Montana's premiere", caption: "happy premiere day, Hannah" },
  { md: "05-11", year: 1999, kind: "guest", guest: "sabrina-carpenter", name: "Sabrina Carpenter" },
  { md: "06-26", year: 1993, kind: "guest", guest: "ariana-grande",     name: "Ariana Grande" },
  { md: "09-04", year: 1981, kind: "guest", guest: "beyonce",           name: "Beyoncé" },
  { md: "10-30", year: 2003, kind: "guest", guest: "wicked-soundtrack", name: "Wicked",
    headline: "Happy opening night, Wicked", arrived: "opened on Broadway",
    calKey: "Wicked's opening night", calShort: "Wicked", caption: "happy opening night, Wicked" },
  { md: "11-23", year: 1992, kind: "guest", guest: "miley-cyrus",       name: "Miley Cyrus" },
  { md: "12-18", year: 2001, kind: "guest", guest: "billie-eilish",     name: "Billie Eilish" },
];

// The pass hardware for one guest id, or null. The single-source lookup behind every guest
// colour outside the shelf itself: the birthday slip tints its name with `deep` and the
// crown on the day tape and the calendar fills with `accent`. An announced-but-not-playable
// name has none by design (see GUESTS_COMING_SOON) and gets null here, which is what the
// hollow crown is drawn from.
export function guestInk(id) {
  return GUESTS.find((g) => g.id === id)?.ink || null;
}
// Where a guest id stands on the shelf: "playable", "announced" (a name on a hanger with no
// catalogue behind it yet) or "" for an id that is on neither roster. The empty answer is the
// one that matters: it is a typo, or a guest that has been removed while its birthday stayed
// behind, and without this a bad id would be indistinguishable from a coming-soon one and
// would quietly draw the announced hollow crown forever. __dev.guestday.missing() reports it.
export function guestShelfState(id) {
  if (GUESTS.some((g) => g.id === id)) return "playable";
  if (GUESTS_COMING_SOON.some((g) => g.id === id)) return "announced";
  return "";
}

/* ---------- Guest-shelf stamp inks ---------- */
// The corner guest stamp is franked in a different plate every page load, the way a
// post office works through whatever plate is on the press that morning. Every plate is
// two inks, laid along the stamp's diagonal: a lighter neighbour at the top left sliding
// into a deeper one at the bottom right, each a near cousin of the plate's own colour, so
// a red plate is a red plate and only drifts within itself. Wicked is the one plate whose
// inks are NOT neighbours, rose against emerald, because that pair is the whole show.
// The cream silhouette is printed over the ink, so the light end of every pair holds at
// least 3:1 against it, which is why ochre gets deeper rather than lighter. Keep them
// printing inks, not screen colours. Board: scripts/guests/stamp-gradients.html.
export const STAMP_INKS = [
  ["#ca4f26", "#9c1f2b"],  // pillar-box red: vermilion into oxblood
  ["#d7646f", "#ab3c67"],  // rose: coral pink into raspberry
  ["#c5799b", "#4f8b63"],  // Wicked: rose against emerald
  ["#a74576", "#71295d"],  // plum: berry into damson
  ["#7661a9", "#453d81"],  // violet: lavender into indigo
  ["#40769e", "#284576"],  // royal blue: cornflower into navy
  ["#409086", "#1a616d"],  // teal: sea glass into petrol
  ["#6b8e4d", "#2a613c"],  // leaf green: new leaf into bottle green
  ["#a88f2c", "#956211"],  // ochre: mustard into bronze
  ["#d1770f", "#b4481e"],  // orange: tangerine into rust
];

/* ---------- Album colours (left-rule tint + tag on lyric cards) ---------- */
// The 12 studio albums (explicit so future pseudo-album groups, singles, holiday,
// features, don't dilute album-scoped achievements like The Eras Tour / Branch Out).
export const STUDIO_ALBUMS = [
  "Taylor Swift", "Fearless", "Speak Now", "Red", "1989", "reputation",
  "Lover", "folklore", "evermore", "Midnights",
  "The Tortured Poets Department", "The Life of a Showgirl",
];

// Filed under a studio era in songs.json, but never tracks on that studio album.
// Bonus, vault and alternate-edition album tracks remain ordinary album answers.
export const NON_ALBUM_TRACKS = new Set([
  "Beautiful Eyes", "I Heart ?", "All Of The Girls You Loved Before",
]);

/* Songs Taylor never put out: demos and leftovers, I'd Lie and Need among them. They are the
   last group in songs.json and they only ever ADD. Naming one is a right answer, and finding
   them all takes the Songbook past 100%, but nobody is expected to know them, so nothing is
   ever dealt from them, counted against you, shown on a miss or used for a hint. Every page's
   answer set is split in two (app.js setRoundSongs): currentSongs is the released catalogue and
   carries every count, reveal and rule, and roundBonusSongs holds the unreleased songs that
   would also have answered it, which only the judge reads. */
export const UNRELEASED_ALBUM = "Unreleased";

/* How far up each of the twelve the track numbers run, which is a different number from how
   many songs sit under that album in songs.json. It is held here as literals for the same
   reason the vault list is: it is a fact about the pressings rather than anything the lyric
   data knows.

   Running Order is the only thing that reads it, and it is what stops that game asking a
   question with two honest answers. The album arrays are stored in real running order, so a
   song's position in its album IS its track number, but only up to this line. Past it the
   arrays run on into songs that were never on the record at that number: singles, EP cuts,
   remixes and the strays that got filed under an era rather than pressed onto it.

   EACH NUMBER IS ONE NAMED PRESSING, and every one of them is the edition that is on streaming
   today, because that is the running order a player actually holds. Where that pressing is not
   what the bare album name means, TRACK_PRESSINGS below carries the name to print, and a page
   asked without it is a page asked about a record that does not exist. The debut stops at its
   Deluxe (14), Fearless and Speak Now and Red and 1989 at their Taylor's Versions (26, 22, 30,
   21), folklore and evermore at their deluxes (17, 17), Midnights at 3am (20), The Tortured
   Poets Department at The Anthology (31), The Life of a Showgirl at The Encore (16), and
   reputation and Lover at the only pressing they have. The cut-offs are where a pressing stops
   being the one everybody has: Midnights stops at 20 because Hits Different sits at 21 on the
   Lavender edition and at a different number again on Til Dawn and Late Night, and the debut
   stops at 14 because Beautiful Eyes is an EP rather than a track on this record.

   WHAT SITS INSIDE A CAP IS STILL NOT ALWAYS ASKABLE. See TRACK_ALT_TAKES below, which is the
   other half of the same fairness story. If a re-recording ever reorders the half of itself
   that already exists, this is the one place that would have to learn about it. */
export const ALBUM_TRACKS = {
  "Taylor Swift": 14, "Fearless": 26, "Speak Now": 22, "Red": 30,
  "1989": 21, "reputation": 15, "Lover": 18, "folklore": 17,
  "evermore": 17, "Midnights": 20,
  "The Tortured Poets Department": 31, "The Life of a Showgirl": 16,
};

/* WHAT TO CALL THE PRESSING each of those numbers is counted against, which is the other half
   of the same fact and has to be printed wherever a number is asked for. "track 20 from 1989"
   is not a question anybody can answer: the record called 1989 has thirteen songs on it, and
   the twentieth exists only because the count runs up the Taylor's Version. Naming the pressing
   turns an unanswerable line into a fair one.

   THE NAME IS ONLY PRINTED PAST THE STANDARD EDITION. Every pressing here keeps the original
   record's running order as its first stretch, so "track 4 from Red" and "track 4 from Red
   (Taylor's Version)" are the same question, and the long name on a low number was clutter that
   made the player read a qualifier for nothing. The cost is a tell: the qualifier appearing says
   the number is past the standard record. It was weighed and judged smaller than the noise, since
   the number itself already says that to anyone who knows how long the record is. An album not
   listed here is asked about by its own name, because the pressing the count runs to is the one
   that name means on streaming today. */
export const TRACK_PRESSINGS = {
  "Taylor Swift": "Taylor Swift (Deluxe Edition)",
  "Fearless": "Fearless (Taylor's Version)",
  "Speak Now": "Speak Now (Taylor's Version)",
  "Red": "Red (Taylor's Version)",
  "1989": "1989 (Taylor's Version)",
  "folklore": "folklore (deluxe version)",
  "evermore": "evermore (deluxe version)",
  "Midnights": "Midnights (3am Edition)",
  "The Tortured Poets Department": "The Tortured Poets Department: The Anthology",
  "The Life of a Showgirl": "The Life of a Showgirl: The Encore",
};

/* How long the standard edition of each listed pressing runs, which is the stretch of the
   running order the extended pressing shares with it track for track. */
export const STANDARD_TRACKS = {
  "Taylor Swift": 11, "Fearless": 13, "Speak Now": 14, "Red": 16, "1989": 13,
  "folklore": 16, "evermore": 15, "Midnights": 13,
  "The Tortured Poets Department": 16, "The Life of a Showgirl": 12,
};

/* The name to print for an album whose track numbers are being asked about. Everything that
   words a Running Order page goes through here, so the question, the reveal under the rule and
   the dev panel's read of the live page can never disagree about which record is being counted. */
export function pressingName(album, track) {
  if (track && track <= (STANDARD_TRACKS[album] || 0)) return album;
  return TRACK_PRESSINGS[album] || album;
}

/* Tracks that HAVE a number but must never be the question, because they are a second take of
   a song sitting at another number on the same record. Ask for Red track 20 and the honest
   answer is "State Of Grace", which is also the honest answer to Red track 2; ask for Red 30
   and it is "All Too Well", which is track 5. A player who knows the record cold gets those
   pages wrong for knowing it, which is the one thing this game must not do.

   They are excluded from being ASKED and not from being NUMBERED, and the difference is the
   whole point: drop them out of the count and every track after them shifts up one, so the
   game would ask for Red 21 and mark "Ronan" wrong. buildTrackIndex numbers them and flags
   them; buildTrackPuzzle never deals them.

   Three of these currently sit outside their album's cap and so are already unreachable. They
   are listed anyway, because what makes a title belong here is what the title IS, and a cap
   moved up a pressing should not quietly turn one of them into a page. */
export const TRACK_ALT_TAKES = new Set([
  "Forever & Always (Piano Version)",   // Fearless 16, against Fearless 11
  "State Of Grace (Acoustic Version)",  // Red 20, against Red 2
  "All Too Well (10 Minute Version)",   // Red 30, against Red 5
  "Bad Blood (Remix)",                  // 1989 22, against 1989 8
  "Snow On The Beach (Remix)",          // Midnights 22, against Midnights 4
  "Karma (Remix)",                      // Midnights 23, against Midnights 11
]);
/* Three named slices of the catalogue, for the Catalogue-knowledge charms that ask you to
   know where a song SITS rather than what it says. Held here as literals because none of
   them is derivable from songs.json: the vault list is a fact about the re-recordings, and
   the Album of the Year list is a fact about the Grammys.
   VAULT_TRACKS is the 26 From The Vault songs. They sit near the tail of each Taylor's Version
   album in songs.json, and deriving them from position would quietly break the first time a
   track is inserted. Deliberately excludes the strays that share that tail without being vault
   tracks: "Ronan" (a charity single), "State Of Grace (Acoustic Version)" (an alternate take of
   a standard track) and "If This Was A Movie" (a 2010 bonus track re-recorded onto the end of
   Fearless). songs.json also flags each of these songs `"vault": true` for the Vault door
   sticker; the flag and this set must name the same 26, which
   tests/bughunt-lyric-data-integrity.test.mjs holds them to. */
export const VAULT_TRACKS = new Set([
  "You All Over Me", "Mr. Perfectly Fine", "We Were Happy", "That's When", "Don't You", "Bye Bye Baby",
  "Electric Touch", "When Emma Falls In Love", "I Can See You", "Castles Crumbling", "Foolish One", "Timeless",
  "Better Man", "Nothing New", "Babe", "Message In A Bottle", "I Bet You Think About Me", "Forever Winter",
  "Run", "The Very First Night", "All Too Well (10 Minute Version)",
  '"Slut!"', "Say Don't Go", "Now That We Don't Talk", "Suburban Legends", "Is It Over Now?",
]);
// The four albums that have won Album of the Year, and the four re-recordings that carry a
// vault. Both are ALBUM keys, so they read straight off a song's `album`.
export const AOTY_ALBUMS = ["Fearless", "1989", "folklore", "Midnights"];
export const VAULT_ALBUMS = ["Fearless", "Speak Now", "Red", "1989"];
/* The nineteen titles with somebody's name in them, for Read Off Our Names. By hand, because no rule can tell
   Peter from Paris. A cat and Santa are somebody. A place named after a person is still a place, so Cornelia Street
   is not here, and nor is a name that is first a word of its own (willow, ivy, august). A new song with a name
   in its title has to be added, or it is turned away with no reason given. */
export const TITLES_WITH_NAMES = new Set([
  "Tim McGraw", "Mary's Song (Oh My My My)", "Hey Stephen", "Dear John", "When Emma Falls In Love", "Ronan",
  "betty", "dorothea", "marjorie",
  "Clara Bow", "Chloe or Sam or Sophia or Marcus", "thanK you aIMee", "Cassandra", "Peter", "Robin",
  "The Fate of Ophelia", "Elizabeth Taylor", "Santa Baby", "Macavity",
]);

/* Bead colours for the two rules where an album says nothing about the page, so the strand
   would otherwise string the notebook's era tint and look like it was picked at random.

   IMPOSTOR_BEAD is the fake: a page that was never a song at all, flagged rather than answered.
   A bruised violet-black, deliberately outside both album palettes and darker than every one of
   them, so a run reads at a glance as real pages in their album colours with the fakes struck
   through in ink. It pairs with the devil already dangling off those beads.

   COMMON_THREAD_BEADS is the ramp Common Thread's beads are strung along: how long the page took
   against its own clock, dark green for an instant read through to dark red for a thread pulled
   out with a tenth of a second to spare. The page is 3.5 seconds (3 on the dark side) and the
   only thing that distinguishes one cleared page from another is how fast you saw it, so that is
   what the strand should be a picture of. Three stops rather than two: green straight to red
   passes through a muddy brown around the midpoint, and the amber keeps the middle of the run
   legible as a middle rather than as a smear. */
export const IMPOSTOR_BEAD = "#3b2a4d";
export const COMMON_THREAD_BEADS = ["#1f6b3a", "#9a7b16", "#8f1d1d"];

/* Debut is teal because the record is, and 1989 is the pale blue of its re-recording. The two
   used to sit 5.8 apart in OKLab (x100), the second-closest pair in this table, so they are held
   apart on hue AND lightness: debut leans green and sits darker, 1989 leans blue and sits
   lighter, 12.7 apart, which also lifts debut clear of folklore's grey. The debut era and its
   masthead ink in styles.css are the same teal, so a debut page never pairs a teal album tag
   with a green shell. Move one and move the other. */
export const ALBUM_COLORS = {
  "Taylor Swift":                     "#2e9890",
  "Fearless":                         "#b8943a",
  "Speak Now":                        "#8b5fa0",
  "Red":                              "#a32a2a",
  "1989":                             "#70add4",
  "reputation":                       "#555555",
  "Lover":                            "#c4649a",
  "folklore":                         "#9b9b9b",
  "evermore":                         "#7a5a38",
  "Midnights":                        "#3d4f8a",
  "The Tortured Poets Department":    "#b39a7c",
  "The Life of a Showgirl":          "#e07830",
  "Holiday Collection":               "#bcdcec",  // snow blue
  "Songs From Movies":                "#2f6b4f",  // pine green
  "Written for Others":               "#7e7634",  // olive
  "Collaborations":                   "#7a2f4a",  // wine
  "Unreleased":                       "#6b6478",  // smoke violet, a demo's grey
};
/* What the desk mug is glazed in on each album's birthday (app.js paintMugGlaze; every other
   day it is the oatmeal in styles.css). NOT the album colours above, on purpose: those are
   tuned to sit apart from each other as flat tags on cream paper, and this is one glaze on a
   thrown mug sitting on tan cork on pale oak. So each is the album's colour moved to where a
   potter would have it and the cork would not swallow it: evermore goes down to a tenmoku
   brown, because its own brown IS the cork; Fearless goes up to a honey yellow for the same
   reason; The Tortured Poets Department is bone white, since its parchment is the oatmeal
   the mug wears every other day; and reputation and Midnights are dark enough that the
   flecks turn pale (paintMugGlaze does that by the glaze's lightness, not by name). One hex
   each: every tone in the drawing is mixed from it. */
export const MUG_GLAZES = {
  "Taylor Swift":                     "#4f9d95",
  "Fearless":                         "#d9ad45",
  "Speak Now":                        "#8a6dae",
  "Red":                              "#a5302f",
  "1989":                             "#7fb2d6",
  "reputation":                       "#4b4a4c",
  "Lover":                            "#dc8fb4",
  "folklore":                         "#a3a5a3",
  "evermore":                         "#6b4728",
  "Midnights":                        "#33457d",
  "The Tortured Poets Department":    "#efece4",
  "The Life of a Showgirl":           "#dd7634",
};
// A colour-blind-friendly alternative (Okabe-Ito / Paul-Tol hues + spread lightness)
// so the 12 albums stay distinguishable for deutan/protan/tritan vision. Same keys
// as ALBUM_COLORS; swapped in when the "colour-blind album colours" setting is on.
export const CB_ALBUM_COLORS = {
  "Taylor Swift":                     "#0072b2",  // blue
  "Fearless":                         "#e69f00",  // orange
  "Speak Now":                        "#cc79a7",  // reddish purple
  "Red":                              "#d55e00",  // vermillion
  "1989":                             "#56b4e9",  // sky blue
  "reputation":                       "#333333",  // near-black
  "Lover":                            "#e78ac3",  // pink
  "folklore":                         "#999999",  // grey
  "evermore":                         "#8c5a2b",  // brown
  "Midnights":                        "#332288",  // indigo
  "The Tortured Poets Department":    "#44aa99",  // teal
  "The Life of a Showgirl":           "#ddcc77",  // sand
  "Holiday Collection":               "#aad4e6",  // pale cyan
  "Songs From Movies":                "#117733",  // green
  "Written for Others":               "#999933",  // olive
  "Collaborations":                   "#882255",  // maroon
  "Unreleased":                       "#6a3d9a",  // purple
};

/* ---------- Masthead inks (Album Focus reward) ----------
   Beating an album in Album Focus unlocks that album's INK, and the ink repaints the one gold
   word in the wordmark ("Song"), the star over the i, the tagline hearts, the closed cover's
   title and star, and the favicon's highlighter blob. This map holds only the album -> slug pairing and
   the ink's name; the hexes live in styles.css as `body[data-ink="<slug>"] { --mast-ink: … }`,
   next to every other palette, with their own dark-mode and high-contrast blocks. Anything
   needing the colour in JS (the generated favicon) reads the computed --mast-ink rather than a
   second copy of the value.

   The inks are NOT the era accents, and five of them deliberately differ from the era their
   album plays in. Read the reasons before "simplifying" any of them back:
   - Fearless is off gold because the gold era's accent IS --brand-gold, so that unlock would
     have handed the player the colour they already had.
   - folklore is off graphite because ALBUM_ERA maps folklore AND the Tortured Poets to the same
     era, and a collection cannot hold the same ink twice.
   - evermore is warmer than its era value, which sat on the brown of the words either side of it
     and swallowed "Song" whole.
   - The Tortured Poets and The Life of a Showgirl have no era of their own to borrow from. */
export const MAST_INKS = {
  "Taylor Swift":                  { slug: "debut",      name: "Sea glass" },
  "Fearless":                      { slug: "fearless",   name: "Champagne" },
  "Speak Now":                     { slug: "speaknow",   name: "Lavender" },
  "Red":                           { slug: "red",        name: "Red" },
  "1989":                          { slug: "nineteen89", name: "Denim" },
  "reputation":                    { slug: "reputation", name: "Black" },
  "Lover":                         { slug: "lover",      name: "Pink" },
  "folklore":                      { slug: "folklore",   name: "Pencil grey" },
  "evermore":                      { slug: "evermore",   name: "Rust" },
  "Midnights":                     { slug: "midnights",  name: "Navy" },
  "The Tortured Poets Department": { slug: "poets",      name: "Sepia" },
  "The Life of a Showgirl":        { slug: "showgirl",   name: "Orange" },
};
// Reverse lookup, so a stored slug can be validated and named without scanning the map.
/* The thirteenth ink, and the only one with no album behind it. Beat all twelve and the title
   stops being pinned at all: it wears the era colour of whatever you are currently playing, live.
   That is precisely the behaviour --mast-ink exists to forbid by default (see the .mast-gold note
   in styles.css), handed over once the player has proved they know all twelve records.

   A reserved slug rather than a thirteenth MAST_INKS entry, because everything that walks the
   inks, the tray, the board, the unlock check, walks STUDIO_ALBUMS, and an album-less entry in
   that map would be a hole in every one of those walks. It carries no hex either: the CSS points
   it straight at --ink-accent, so the era palettes, the dark palette and the high-contrast
   palettes all reach it already built. */
export const MAST_SHUFFLE = "shuffle";
export const MAST_SHUFFLE_NAME = "Era ink";

export const MAST_INK_BY_SLUG = Object.fromEntries(
  Object.entries(MAST_INKS).map(([album, ink]) => [ink.slug, { album, ...ink }])
);

// The songs she has re-recorded, so the only ones "(Taylor's Version)" can be typed after: all four
// albums (vault, bonus tracks and remix included), and the two Hunger Games songs she put out alone.
const TAYLORS_VERSION_LOOSE = new Set(["Safe & Sound", "Eyes Open"]);
export function hasTaylorsVersion(song) {
  return VAULT_ALBUMS.includes(song.album) || TAYLORS_VERSION_LOOSE.has(song.title);
}

// Extra accepted spellings for titles whose forgiving forms normalizeTitle can't
// derive (irregular abbreviations). Keyed by the canonical title; each alias is run
// through normalizeTitle at index-build time, so list them readably. The "ten"
// variants fold to their "10" forms automatically, and the full "...10/ten minute
// version" already matches via normalizeTitle: these cover the abbreviations.
export const TITLE_ALIASES = {
  "All Too Well (10 Minute Version)": [
    "all ten well", "all 10 well",
    "all too well 10", "all too well ten",
  ],
  // Featured artists. The catalogue stores a bare title, but a streaming service prints
  // "(feat. ...)", so that form resolves on Enter, the name without the "feat." does too,
  // and the dropdown finds the song from the artist alone ("lana", "kendrick", "bon iver").
  "Breathe": ["breathe feat colbie caillat", "breathe colbie caillat"],
  "You All Over Me": ["you all over me feat maren morris", "you all over me maren morris"],
  "That's When": ["that's when feat keith urban", "that's when keith urban"],
  "Electric Touch": ["electric touch feat fall out boy", "electric touch fall out boy"],
  "Castles Crumbling": ["castles crumbling feat hayley williams", "castles crumbling hayley williams"],
  "The Last Time": [
    "the last time feat gary lightbody", "the last time gary lightbody",
    "the last time feat gary lightbody of snow patrol", "the last time snow patrol",
  ],
  "Everything Has Changed": ["everything has changed feat ed sheeran", "everything has changed ed sheeran"],
  "Nothing New": ["nothing new feat phoebe bridgers", "nothing new phoebe bridgers"],
  "I Bet You Think About Me": ["i bet you think about me feat chris stapleton", "i bet you think about me chris stapleton"],
  "Run": ["run feat ed sheeran", "run ed sheeran"],
  "Bad Blood (Remix)": ["bad blood feat kendrick lamar", "bad blood kendrick lamar"],
  "End Game": ["end game feat ed sheeran and future", "end game ed sheeran and future", "end game ed sheeran", "end game future"],
  "ME!": [
    "me feat brendon urie", "me brendon urie",
    "me feat brendon urie of panic at the disco", "me panic at the disco",
  ],
  "exile": ["exile feat bon iver", "exile bon iver"],
  "no body, no crime": ["no body no crime feat haim", "no body no crime haim"],
  "coney island": ["coney island feat the national", "coney island the national"],
  "evermore": ["evermore feat bon iver", "evermore bon iver"],
  // The album cut is the one billed "feat. Lana Del Rey"; the remix is the "More Lana" one,
  // and fans call it every way round, so "lana" in the dropdown lists both.
  "Snow On The Beach": ["snow on the beach feat lana del rey", "snow on the beach lana del rey"],
  "Snow On The Beach (Remix)": [
    "snow on the beach feat more lana del rey", "snow on the beach more lana del rey",
    "snow on the beach more lana", "snow on the beach more lana version",
  ],
  "Karma (Remix)": ["karma feat ice spice", "karma ice spice"],
  "Fortnight": ["fortnight feat post malone", "fortnight post malone"],
  "Florida!!!": ["florida feat florence and the machine", "florida florence and the machine", "florida florence"],
  "The Life of a Showgirl": ["the life of a showgirl feat sabrina carpenter", "the life of a showgirl sabrina carpenter"],
  "Safe & Sound": ["safe and sound feat the civil wars", "safe and sound the civil wars"],
  // Her features on other artists' songs: the credit a streaming service prints, and the lead
  // artist's name, which is the one a player is likelier to reach for.
  "Highway Don't Care": ["highway don't care feat taylor swift and keith urban", "highway don't care tim mcgraw"],
  "Both of Us": ["both of us feat taylor swift", "both of us bob"],
  "Half of My Heart": ["half of my heart feat taylor swift", "half of my heart john mayer"],
  "Two Is Better Than One": ["two is better than one feat taylor swift", "two is better than one boys like girls"],
  "The Alcott": ["the alcott feat taylor swift", "the alcott the national"],
  "Renegade": ["renegade feat taylor swift", "renegade big red machine"],
  "Birch": ["birch feat taylor swift", "birch big red machine"],
  "us.": ["us feat taylor swift", "us gracie abrams"],
  // These two remixes are also known by the bare title (the "(remix)" form still matches via
  // normalizeTitle); the first alias makes the plain name work too.
  "Gasoline (Remix)": ["gasoline", "gasoline feat taylor swift", "gasoline haim"],
  "The Joker And The Queen (Remix)": [
    "the joker and the queen", "the joker and the queen feat taylor swift",
    "the joker and the queen ed sheeran",
  ],
  // "I Heart ?" reads aloud as "I Heart Question Mark".
  "I Heart ?": ["i heart question mark"],
  // Unreleased songs by the names fans use. "Battle" is the old bracketed half of Let's Go, kept
  // as a quiet answer: the card only ever prints "Let's Go". The full old title still works.
  "Just South of Knowing Why": ["drive all night"],
  "Let's Go": ["battle", "let's go battle"],
};

// Titles the catalogue has renamed. Keyed old -> new, and read only by loadSongTally, which
// folds a lifetime count stored under the old title into the new one so the songbook keeps it.
export const TITLE_RENAMES = {
  "Let's Go (Battle)": "Let's Go",
};

// THE star: one plump five-pointer, cut by hand, and every star on the site is this drawing
// (STAR_SVG, ACH_ICONS.star, CHALL_STAR, the notebook cover's, the Stats graph's perfect
// games), so they read as one family and only the finish differs. It used to be a regular
// pentagram plotted from a compass, which beside handwriting read as a printed dingbat. Now
// no two arms are the same length, the notches don't sit on one circle and the whole thing
// leans a little: the irregularity is the drawing, so don't tidy it.
// What each challenge asks, on the picture a run leaves behind: one line, for somebody who has never seen the game. At most 61
// letters, which with its period is what the line holds. A dark side prints its `offer` unless that only makes sense beside the
// challenge above it, and then it has a line of its own.
export const CHALLENGE_SAID = {
  "vanishing-word": "the word is gone after a second and a half",
  "deep-cut": "thirteen words, and five answers have to share one album",
  "word-modifiers": "words are jumbled, missing letters, backwards, then all three",
  "one-of-a-kind": "you get one song, to save for a word it sings",
  "choose-your-path": "pick a perk to keep after page 4, and another after page 8",
  "wildcard": "every page brings a new rule to answer by",
  "revolving-door": "the word changes every 5 seconds and wipes what you typed",
  "shrinking-timer": "16 seconds on the first page, and only 5 from the ninth on",
  "title-in": "only songs with the word in the title count",
  "short-title": "only songs with one- or two-word titles count",
  "lyric-lover": "answer with the whole lyric line, not the song’s title",
  "lyric-ink": "write as much of the lyric around each word as you can",
  "wrapped-chain": "each title starts with the last letter of the one before",
  "on-tour": "every answer has to come from that page’s album",
  "its-a-clock": "one 20-second clock for all 13 pages, and right answers add 5",
  "switch-up": "some pages want a song’s title, and some want a lyric line",
  "double-trouble": "two different songs for every word, and no wrong ones",
  "devils-path": "choose a curse after pages 4 and 8, and keep both to the end",
  "ready-for-it": "the word is backwards, jumbled, and gone in about a second",
  "home-invasion": "12 seconds a page, and every miss steals 3 of them for good",
  "thirty-one": "31 words in a row, and one miss ends it",
  "smallest-song": "the word shrinks to almost nothing and drifts around the page",
  "impostor": "some words are fakes no song sings, and missing one ends it",
  "sea-of-songs": "16 song titles a page, and only 2 to 4 of them sing the word",
  "common-thread": "three lyric lines, one word they all share, and 3.5 seconds",
  "odd-one-out": "four songs, and the word is in the lyrics of all but one",
  "whose-line": "one lyric line, four songs to pick from, and 5 seconds",
  "both-of-us": "two words a page, and one song has to sing both",
  "name-three": "three different songs for every word",
  "press-your-luck": "every right answer grows the pot, and one miss wipes it",
  "confidence-wager": "bet on every word before you see it",
  "insurance": "one miss ends the run, unless you shielded that page first",
  "the-1": "every word is sung in just one song"
};
export const DARK_SAID = {
  "deep-cut": "six answers from one album, and the album is dealt to you",
  "word-modifiers": "the word is missing letters, backwards, then jumbled as well",
  "one-of-a-kind": "you get one song to save for a word it sings, and one guess",
  "wildcard": "two new rules on every page",
  "revolving-door": "the word changes every 3 seconds and wipes what you typed",
  "lyric-lover": "answer with the whole lyric line, and get eight of them right",
  "lyric-ink": "write 1200 characters of lyrics in 13 pages",
  "wrapped-chain": "start each title on the last one’s last letter, in 8 seconds",
  "on-tour": "every answer from that page’s album, and nothing is suggested",
  "its-a-clock": "one 14-second clock for all 13 pages, and right answers add 3",
  "switch-up": "a title or a lyric line, and five pages switch as you answer",
  "double-trouble": "two different songs for every word, and the words are rarer",
  "devils-path": "a curse after pages 2, 5, 8, and 11, and all four stay",
  "impostor": "five words are fakes no song sings, and missing one ends it",
  "sea-of-songs": "16 song titles a page, and only 1 or 2 of them sing the word",
  "common-thread": "four lyric lines, one word they all share, and 3 seconds",
  "odd-one-out": "six songs, and the word is in the lyrics of all but one",
  "whose-line": "one lyric line, no choruses, four songs, and 3 seconds",
  "both-of-us": "three words a page, and one song has to sing all of them",
  "press-your-luck": "one miss wipes the pot, and banking takes two right in a row",
  "confidence-wager": "bet on every word before you see it, or hear how rare it is",
  "insurance": "one miss ends the run, and only two pages can be shielded",
  "the-1": "every word is sung in just one song, and nothing is suggested"
};
export const STAR_PATH = "M11.6 2.0 L15.0 8.2 L21.6 9.4 L16.5 13.9 L18.1 20.3 L12.1 16.6 L5.9 19.4 L7.5 13.3 L2.6 8.6 L9.0 7.7 Z";

/* ---------- Achievements ---------- */
export const ACH_ICONS = {
  // hung trinkets: filled bead bodies (ink-fill) with inked detail (ink)
  star:    `<svg viewBox="0 0 24 24"><path class="ink-fill" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" d="${STAR_PATH}"/></svg>`,
  // the whole set found: three polaroids fanned out of the shoebox, the top one face up.
  // Each card is paper-filled rather than class="ink-fill" so the front of the fan masks
  // the ones behind it instead of the outlines piling into a blot.
  polaroid: `<svg viewBox="0 0 24 24"><g transform="rotate(-4 12 12)"><path class="ink" fill="none" stroke-width="1.3" opacity="0.65" stroke-linejoin="round" d="M8 4.2 V2.2 H21.2 V17.6 H18.6"/><path class="ink" fill="none" stroke-width="1.5" opacity="0.85" stroke-linejoin="round" d="M5.4 6.2 V4.2 H18.6 V19.6 H16"/><rect class="ink-fill" x="2.8" y="6.2" width="13.2" height="15.4" rx="0.8"/><rect class="ink" fill="none" stroke-width="1.15" x="4.2" y="7.6" width="10.4" height="9.4"/><path class="ink" fill="none" stroke-width="1.15" d="M4.8 15.4 L7.6 11.6 L9.6 13.8 L13.2 9.4"/><circle cx="6.6" cy="9.8" r="1" fill="currentColor" stroke="none"/></g></svg>`,
  sparkle: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M10.6 1.6 C11.6 7.4 14 9.8 19.8 10.8 C14 11.8 11.6 14.2 10.6 20 C9.6 14.2 7.2 11.8 1.4 10.8 C7.2 9.8 9.6 7.4 10.6 1.6 Z"/><path class="ink-fill" d="M18.8 14.6 C19.2 16.6 19.8 17.2 21.8 17.6 C19.8 18 19.2 18.6 18.8 20.6 C18.4 18.6 17.8 18 15.8 17.6 C17.8 17.2 18.4 16.6 18.8 14.6 Z"/></svg>`,
  bolt:    `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M13.6 1.8 L4.4 13.6 H10 L9 22.2 L19.6 9.5 H13.3 Z"/><path class="ink" stroke-width="0.9" opacity="0.6" d="M12 6 L9 13"/></svg>`,
  key:     `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="8" cy="8" r="5.4"/><circle cx="8" cy="8" r="1.9" fill="var(--paper)"/><path class="ink" d="M11.8 11.8 L20 20 M16.8 16.8 l2.4 -2.4 M14.2 14.2 l2.2 -2.2"/></svg>`,
  gem:     `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6.6 3 H17.4 L21.6 9 L12 21.6 L2.4 9 Z"/><path class="ink" d="M2.4 9 H21.6 M8.8 3 L6.9 9 L12 21.6 M15.2 3 L17.1 9 L12 21.6"/></svg>`,
  rise:    `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="2.1" stroke-linecap="round" d="M3 19 L9.5 12.5 L13 16 L20.5 6.5"/><path class="ink-fill" d="M14.6 5 L21.5 4 L21 10.8 Z"/></svg>`,
  crown:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.5 18 L4.5 7.5 L9 12.5 L12 5 L15 12.5 L19.5 7.5 L21.5 18 Z"/><path class="ink" d="M3 18 H21"/><circle class="ink-fill" cx="4.5" cy="7.5" r="1.5"/><circle class="ink-fill" cx="12" cy="5" r="1.5"/><circle class="ink-fill" cx="19.5" cy="7.5" r="1.5"/></svg>`,
  scarf:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.6 4.6 C10 8.2 14 8.2 19.4 4.6 L21 8.4 C14.8 12.4 9.2 12.4 3 8.4 Z"/><path class="ink-fill" d="M10.2 10.8 L8.6 19.6 L11.8 17.2 L13.2 10.9 Z"/><g class="ink" stroke-width="1.2"><path d="M8.6 19.6 L8 21.6"/><path d="M10.2 18.4 L10 20.4"/><path d="M11.8 17.2 L12.2 19.2"/></g><g class="ink" stroke-width="0.9" opacity="0.6"><path d="M7 6.6 L8 9.2"/><path d="M10.4 7.8 L11 10.4"/><path d="M13.8 7.8 L13.4 10.4"/><path d="M17 6.4 L16.2 9"/><path d="M10.7 13.2 L12.5 12.8"/><path d="M10.1 15.6 L11.9 15.2"/></g></svg>`,
  // a slender flute filled one sip shy of the rim: 12/13, the toast that never happened
  flute:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M8.8 2.5 H15.2 L14.4 9.8 C14.2 11.9 13.2 13.2 12 13.2 C10.8 13.2 9.8 11.9 9.6 9.8 Z"/><path d="M9.3 3.1 H14.7 L14.5 5.6 H9.5 Z" fill="var(--paper)" stroke="none"/><path class="ink" d="M12 13.2 V19 M8.7 19.6 H15.3"/><circle class="ink-fill" cx="17.2" cy="4" r="1"/><circle class="ink-fill" cx="18.8" cy="7" r="0.7"/><circle class="ink-fill" cx="17.6" cy="9.6" r="0.5"/></svg>`,
  note:    `<svg viewBox="0 0 24 24"><ellipse class="ink-fill" cx="7.7" cy="17.7" rx="2.5" ry="1.9" transform="rotate(-18 7.7 17.7)"/><ellipse class="ink-fill" cx="16.5" cy="15.9" rx="2.5" ry="1.9" transform="rotate(-18 16.5 15.9)"/><g class="ink" stroke-width="1.5" fill="none"><path d="M10 17.4 V6.2"/><path d="M18.8 15.6 V4.4"/></g><path class="ink-fill" d="M10 6.4 L18.8 4.4 L18.8 7.2 L10 9.2 Z"/></svg>`,
  castle:  `<svg viewBox="0 0 24 24"><rect class="ink-fill" x="5" y="9.5" width="14" height="10.5"/><g class="ink-fill"><rect x="5" y="6.4" width="3" height="3.1"/><rect x="10.5" y="6.4" width="3" height="3.1"/></g><path class="ink-fill" d="M16 9.5 V7.6 L17.4 6.4 L19 7.4 V9.5 Z"/><path d="M10 20 V15.6 a2 2 0 0 1 4 0 V20 Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M14.8 9.5 L13.6 12.4 L15.4 14.2 L14.2 17.2" stroke="currentColor" stroke-width="1.15" fill="none"/><rect class="ink-fill" x="19.9" y="7.6" width="2.1" height="2.1" transform="rotate(18 20.9 8.6)"/><rect class="ink-fill" x="20.9" y="12.6" width="1.7" height="1.7" transform="rotate(-14 21.8 13.4)"/></svg>`,
  sun:     `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="12" cy="12" r="5"/><g class="ink" stroke-width="1.8" stroke-linecap="round"><path d="M12 1.5 V4"/><path d="M12 20 V22.5"/><path d="M1.5 12 H4"/><path d="M20 12 H22.5"/><path d="M4.2 4.2 L6 6"/><path d="M18 18 L19.8 19.8"/><path d="M19.8 4.2 L18 6"/><path d="M6 18 L4.2 19.8"/></g></svg>`,
  book:    `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 5 C9 3.2 5.5 3.2 3 4.2 V19 C5.5 18 9 18 12 19.8 C15 18 18.5 18 21 19 V4.2 C18.5 3.2 15 3.2 12 5 Z"/><path d="M12 5 V19.8" stroke="currentColor" stroke-width="1.2"/><g stroke="currentColor" stroke-width="0.9" fill="none"><path d="M5 7.5 H10"/><path d="M5 10 H10"/><path d="M14 7.5 H19"/><path d="M14 10 H19"/></g></svg>`,
  feather: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M19 2.6 C10 3.6 5 9.6 4.5 16.6 L8 13.1 C10 15.6 14 14.6 16 10.6 C13 11.6 11.5 10.6 11 9.1 C13 10.6 16 9.6 17 6.1 C14.5 7.1 13 6.4 12.5 5.1 C15 6.6 18 5.1 19 2.6 Z"/><path class="ink" stroke-width="1.4" d="M3.9 19.6 L8 13.1"/><path class="ink" stroke-width="1" opacity="0.55" d="M5 22.2 C7.2 21.8 9 20.8 10.4 19.2"/></svg>`,
  // a rocket mid-launch, banked toward the corner: round 1, no hesitation
  rocket:  `<svg viewBox="0 0 24 24"><g transform="rotate(38 12 12)"><path class="ink-fill" d="M12 1.6 C14.7 3.9 15.9 7.4 15.9 10.9 L14.4 14.4 H9.6 L8.1 10.9 C8.1 7.4 9.3 3.9 12 1.6 Z"/><circle cx="12" cy="8.2" r="1.7" fill="var(--paper)" stroke="currentColor" stroke-width="0.9"/><path class="ink-fill" d="M9.6 12.9 L6.4 16.1 L8.8 15.7 L9.4 17.9 Z"/><path class="ink-fill" d="M14.4 12.9 L17.6 16.1 L15.2 15.7 L14.6 17.9 Z"/><path class="ink" stroke-width="1.4" d="M10.6 18.4 L10.2 20.4 M12 18.8 V21.6 M13.4 18.4 L13.8 20.4"/></g></svg>`,
  // a twig with three leaves in a row off one stem, and a bare shoot heading off the other way:
  // three from one album, time to branch out
  branch:  `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.7" d="M3 21 C8 16.8 13 12.6 20.6 3.8"/><path class="ink" stroke-width="1.3" d="M13.6 11.2 C15.6 12 17.5 13.5 18.8 15.7"/><circle class="ink" stroke-width="1" stroke-dasharray="0.1 1.2" cx="19.4" cy="16.8" r="1"/><path class="ink-fill" d="M7.4 17 C5 16 4.6 13.8 5.6 12.5 C7.4 13.2 8.3 15 7.4 17 Z"/><path class="ink-fill" d="M11.3 13.3 C8.9 12.2 8.8 9.9 10 8.7 C11.8 9.6 12.4 11.4 11.3 13.3 Z"/><path class="ink-fill" d="M15.5 9.3 C13.5 7.9 13.5 5.7 14.9 4.7 C16.5 5.9 16.7 7.8 15.5 9.3 Z"/><g class="ink" stroke-width="0.8" opacity="0.5"><path d="M7.2 16.4 L5.9 13.2"/><path d="M11.1 12.7 L10.2 9.4"/><path d="M15.3 8.7 L15 5.4"/></g></svg>`,
  ticket:  `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3 7.2 H21 V10 a2 2 0 0 0 0 4 V16.8 H3 V14 a2 2 0 0 0 0 -4 Z"/><path d="M15.4 7.2 V16.8" stroke="currentColor" stroke-width="1.1" stroke-dasharray="1.5 1.5" fill="none"/><path d="M9 9.9 L9.7 11.4 L11.3 11.6 L10.1 12.7 L10.4 14.3 L9 13.5 L7.6 14.3 L7.9 12.7 L6.7 11.6 L8.3 11.4 Z" fill="currentColor" stroke="none"/><g stroke="currentColor" stroke-width="1" fill="none"><path d="M17.4 9.8 H19"/><path d="M17.4 12 H19"/><path d="M17.4 14.2 H19"/></g></svg>`,
  moon:    `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M20 14.5 A9 9 0 1 1 11 3 A7 7 0 0 0 20 14.5 Z"/></svg>`,
  storm:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7 13.6 a4.2 4.2 0 0 1 0.5 -8.4 a5.2 5.2 0 0 1 9.8 1 a3.7 3.7 0 0 1 -0.9 7.3 Z"/><path class="ink-fill" d="M12.4 12.6 L9 18.6 H11.8 L10.6 22.4 L15.6 15.6 H12.8 Z"/><g class="ink" stroke-width="1.2"><path d="M6.4 15.6 L5.6 17.6"/><path d="M16.8 15.2 L16 17.2"/></g></svg>`,
  brain:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M9 3 a3 3 0 0 0 -3 3 a3 3 0 0 0 -2 4 a3 3 0 0 0 1 4 a3 3 0 0 0 3 3 a2.5 2.5 0 0 0 3 0 V4 a2 2 0 0 0 -2 -1 Z"/><path class="ink-fill" d="M15 3 a3 3 0 0 1 3 3 a3 3 0 0 1 2 4 a3 3 0 0 1 -1 4 a3 3 0 0 1 -3 3 a2.5 2.5 0 0 1 -3 0 V4 a2 2 0 0 1 2 -1 Z"/><path d="M12 4 V20" stroke="currentColor" stroke-width="1"/></svg>`,
  scissors:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.6" fill="none"><circle cx="5.9" cy="5.9" r="2.5"/><circle cx="5.9" cy="18.1" r="2.5"/></g><path class="ink-fill" d="M7.9 7.3 L20.8 16.2 C21.4 16.7 21 17.6 20.2 17.4 L7.1 9.4 Z"/><path class="ink-fill" d="M7.9 16.7 L20.8 7.8 C21.4 7.3 21 6.4 20.2 6.6 L7.1 14.6 Z"/><circle class="ink-fill" cx="12.8" cy="12" r="1.1"/></svg>`,
  // If This Was A Movie, and the fans still arguing: a striped bucket of popcorn, a kernel or two
  // popping out. The clapperboard shrank to a briefcase
  clapper: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M5.2 10 H18.8 L17 21.6 H7 Z"/><g class="ink" stroke-width="1.1" opacity="0.6"><path d="M9.2 10.4 L9.8 21.2 M12 10.4 V21.2 M14.8 10.4 L14.2 21.2"/></g><path class="ink-fill" stroke-width="1.5" d="M5.2 10 C4 8.4 5 6.4 6.8 6.8 C7 4.8 9.4 4.2 10.4 5.6 C11 3.6 13.8 3.6 14.2 5.6 C15.4 4.4 17.6 5.2 17.2 7 C18.8 7 19.6 8.8 18.8 10"/><circle class="ink-fill" stroke-width="1.2" cx="20.6" cy="3.4" r="1.2"/><circle class="ink-fill" stroke-width="1.1" cx="3.2" cy="4.2" r="0.9"/><path class="ink" stroke-width="0.9" d="M21.8 5.6 L22.8 6.4 M1.8 2.2 L1 1.4"/></svg>`,
  // a sash window with the curtains drawn back and a pot on the sill: somebody's window, from outside
  window:  `<svg class="fine" viewBox="0 0 24 24"><rect class="ink-fill" x="4.2" y="2.8" width="15.6" height="16.4"/><g class="ink" stroke-width="1.15"><path d="M12 2.8 V19.2"/><path d="M4.2 11 H19.8"/></g><path class="ink" stroke-width="1.8" d="M2.4 19.8 H21.6"/><path class="ink" stroke-width="1.2" d="M5 3.4 C7.4 5.8 7.6 8.6 6.4 10.8 C7.2 13.6 6.8 16.4 5.2 18.6"/><path class="ink" stroke-width="1.2" d="M19 3.4 C16.8 5.6 16.4 8.4 17.6 11.2 C16.9 14 17.2 16.6 18.8 18.6"/><g fill="currentColor"><circle cx="6.5" cy="11" r="0.7"/><circle cx="17.5" cy="11.2" r="0.7"/></g><path class="ink-fill" stroke-width="1.2" d="M14.4 17.2 H17 L16.6 19.4 H14.8 Z"/><path class="ink" stroke-width="1" d="M15.7 17.2 C15.6 16 15 15.4 14.4 15.2 M15.7 17.2 C15.9 16.2 16.5 15.6 17.2 15.6"/></svg>`,
  mirrorball: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.4" d="M12 1.2 V5.2"/><circle class="ink-fill" cx="12" cy="12.6" r="7.4"/><g stroke="currentColor" stroke-width="0.9" fill="none" opacity="0.9"><path d="M4.8 10 H19.2"/><path d="M4.7 12.6 H19.3"/><path d="M4.8 15.2 H19.2"/><path d="M12 5.2 V20"/><path d="M8.6 5.9 V19.4"/><path d="M15.4 5.9 V19.4"/><path d="M6.2 7.6 V17.7"/><path d="M17.8 7.6 V17.7"/></g><path class="ink-fill" d="M20.8 3.4 L21.4 4.7 L22.7 5.3 L21.4 5.9 L20.8 7.2 L20.2 5.9 L18.9 5.3 L20.2 4.7 Z"/><circle class="ink-fill" cx="3.4" cy="6.4" r="0.6"/></svg>`,
  diamond: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7 3.6 H17 L20.4 8.8 H3.6 Z"/><path class="ink-fill" d="M3.6 8.8 H20.4 L12 21 Z"/><g stroke="currentColor" stroke-width="0.9" fill="none"><path d="M3.6 8.8 H20.4"/><path d="M9.4 3.6 L7.6 8.8 L12 21"/><path d="M14.6 3.6 L16.4 8.8 L12 21"/><path d="M12 3.6 V8.8"/></g><circle class="shine" cx="9.6" cy="6.1" r="0.6" fill="var(--paper)" stroke="none"/></svg>`,
  nib:     `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 2 L17 13 L12 22 L7 13 Z"/><circle cx="12" cy="10.5" r="1.7" fill="var(--paper)"/><path class="ink" stroke-width="1.2" d="M12 12.5 V21"/></svg>`,
  eyeclosed: `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="2" d="M3.2 9.4 C7.2 15.2 16.8 15.2 20.8 9.4"/><g class="ink" stroke-width="1.5"><path d="M5.2 12.8 L4 15.6"/><path d="M8.8 14.4 L8.2 17.2"/><path d="M12 15 V17.9"/><path d="M15.2 14.4 L15.8 17.2"/><path d="M18.8 12.8 L20 15.6"/></g><path class="ink-fill" d="M12 4.2 L12.5 5.4 L13.7 5.9 L12.5 6.4 L12 7.6 L11.5 6.4 L10.3 5.9 L11.5 5.4 Z"/></svg>`,
  tower:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 1.6 L12.7 4.2 H11.3 Z"/><g class="ink" stroke-width="1.4" fill="none"><path d="M11.2 4.5 C11 9 9.6 14.2 5.6 20.6"/><path d="M12.8 4.5 C13 9 14.4 14.2 18.4 20.6"/></g><g class="ink" stroke-width="1.1" fill="none"><path d="M10.2 8.6 H13.8"/><path d="M8.9 12.8 H15.1"/><path d="M7.6 16.9 C10.2 14.7 13.8 14.7 16.4 16.9"/><path d="M10.7 9.6 L13.4 11.9 M13.3 9.6 L10.6 11.9"/></g><path class="ink" stroke-width="1.4" d="M4.4 20.9 H19.6"/></svg>`,
  // a single water droplet: "Finally Clean" (the rain washed it all away)
  drop:    `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 2.2 C12 2.2 5.2 10.2 5.2 15 a6.8 6.8 0 0 0 13.6 0 C18.8 10.2 12 2.2 12 2.2 Z"/><path d="M8.9 14.4 a3.2 3.2 0 0 0 2.3 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle class="shine" cx="10" cy="11.8" r="0.75" fill="var(--paper)" stroke="none"/></svg>`,
  // yin-yang: everything & nothing, all at once (the gold half is the bead fill,
  // the other half solid ink; two eyes complete the taijitu)
  /* The Aaron or Jack cover's mark at 24px: two discs and the lens where they overprint. The
     lens is a real vesica (two arcs closing on the crossing points) rather than an ellipse
     dropped between them, for the cover's reason: an approximation reads as a gap. */
  // a song both Aaron and Jack produced: headphones with an A on one cup and a J on the other.
  // Two overlapping circles were a Venn diagram
  overprint: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.8" d="M4.6 13.4 V11.6 C4.6 6.8 8 3.8 12 3.8 C16 3.8 19.4 6.8 19.4 11.6 V13.4"/><rect class="ink-fill" x="2.4" y="12.4" width="4.8" height="7.8" rx="2"/><rect class="ink-fill" x="16.8" y="12.2" width="4.8" height="8" rx="2"/><path class="ink" stroke-width="1.3" d="M3.6 18.6 L4.8 14.2 L6 18.6 M4.1 17 H5.5"/><path class="ink" stroke-width="1.3" d="M19.8 14 V17.6 C19.8 18.8 18.2 18.9 18 17.8"/></svg>`,
  yinyang: `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="12" cy="12" r="10" stroke-width="1.2"/><path d="M12 2 a10 10 0 0 1 0 20 a5 5 0 0 1 0 -10 a5 5 0 0 0 0 -10 z" fill="currentColor"/><circle cx="12" cy="7" r="1.7" fill="currentColor"/><circle cx="12" cy="17" r="1.7" fill="var(--paper)"/></svg>`,
  // a vinyl record: Taylor's Version (re-recording)
  vinyl:   `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="11.4" cy="12.6" r="9"/><circle cx="11.4" cy="12.6" r="4" fill="var(--paper)" stroke="none"/><circle class="ink-fill" cx="11.4" cy="12.6" r="1.2"/><g stroke="currentColor" stroke-width="0.8" fill="none" opacity="0.6"><circle cx="11.4" cy="12.6" r="6.2"/><circle cx="11.4" cy="12.6" r="7.6"/></g><path class="ink-fill" d="M20.6 2.6 L21.3 4 L22.7 4.7 L21.3 5.4 L20.6 6.8 L19.9 5.4 L18.5 4.7 L19.9 4 Z"/></svg>`,
  // the piano was hissing: a grand with its lid up and a snake rearing out from inside it
  piano:`<svg viewBox="0 0 24 24"><path class="ink" d="M2.4 12 L16.8 1.9"/><path class="ink-fill" d="M2.2 13.8 H18.2 V15.6 H21.8 V18 H2.2 Z"/><path class="ink" d="M5 18.2 V22 M18.2 18.2 V22"/><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M10 13.4 C8.4 10.6 10.2 8.6 12.4 9.8 C14.6 11 16 10.6 16.4 8.6 C16.6 7.4 17.2 7 18 7"/><path fill="currentColor" d="M17 5.4 C19 4.6 21 5.8 21.2 7.4 C20.2 9 18.2 9 17 8.2 Z"/><circle cx="19" cy="6.5" r="0.5" fill="var(--paper)"/><path fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" d="M21.2 7.5 L22.2 8.2 M22 9.8 L22.2 8.2 L23.4 8.6"/></svg>`,
  // an hourglass: is it over now?
  hourglass:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="2"><path d="M6 2.8 H18"/><path d="M6 21.2 H18"/></g><g class="ink" stroke-width="1.3" fill="none"><path d="M7 3.6 C7 8 10 9.6 11 12 C10 14.4 7 16 7 20.4"/><path d="M17 3.6 C17 8 14 9.6 13 12 C14 14.4 17 16 17 20.4"/></g><path class="ink-fill" d="M10.9 10.2 H13.1 L12 11.7 Z"/><g fill="currentColor"><circle cx="12" cy="13.6" r="0.4"/><circle cx="12" cy="15.2" r="0.4"/><circle cx="12" cy="16.8" r="0.4"/></g><path class="ink-fill" d="M8.2 20.4 C9.4 17.8 14.6 17.8 15.8 20.4 Z"/></svg>`,
  // a four-leaf clover: the lucky one
  clover:  `<svg viewBox="0 0 24 24"><g class="ink-fill"><circle cx="8.9" cy="7.9" r="3.2"/><circle cx="15.1" cy="7.9" r="3.2"/><circle cx="8.9" cy="14.1" r="3.2"/><circle cx="15.1" cy="14.1" r="3.2"/></g><g class="ink" stroke-width="1"><path d="M12 11 L8.1 7.1"/><path d="M12 11 L15.9 7.1"/><path d="M12 11 L8.1 14.9"/><path d="M12 11 L15.9 14.9"/></g><path class="ink" stroke-width="1.6" d="M12.4 12.8 C13.4 16 13 18.4 14.6 21.2"/></svg>`,
  // an ajar door: the bolter (someone who runs)
  door:    `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.3"><path d="M6.4 3.4 V20.6"/><path d="M17.6 3.4 V20.6"/><path d="M6.4 3.4 H17.6"/></g><path class="ink-fill" d="M8 4 L15.2 2.6 V20.4 L8 21.8 Z"/><circle cx="13.7" cy="12" r="0.85" fill="currentColor" stroke="none"/><path class="ink" stroke-width="1.5" d="M4 21.6 H20"/><g class="ink" stroke-width="1.2"><path d="M3.6 8 H1.6"/><path d="M4 11.4 H1"/><path d="M3.6 14.8 H1.6"/></g></svg>`,
  // a padlock, shut: no closure
  lock:    `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.8" d="M8 10 V7.5 a4 4 0 0 1 8 0 V10"/><rect class="ink-fill" x="5" y="10" width="14" height="10" rx="1.6"/><circle cx="12" cy="14" r="1.3" fill="currentColor"/><rect x="11.3" y="14.5" width="1.4" height="3.2" rx="0.6" fill="currentColor"/></svg>`,
  // a pair of quotation marks: word for word, quoted exactly
  quote:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.2 4.6 H10.4 V11.2 C10.4 15.4 8.2 17.8 4.2 19 L3 16.1 C5.4 15.4 6.7 14.2 7.1 12.4 H3.2 Z"/><path d="M13.6 4.6 H20.8 V11.2 C20.8 15.4 18.6 17.8 14.6 19 L13.4 16.1 C15.8 15.4 17.1 14.2 17.5 12.4 H13.6 Z" fill="currentColor" stroke="none"/></svg>`,
  // an umbrella: it's raining and it's Monday
  umbrella:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.3" d="M12 1 V2.6"/><path class="ink-fill" d="M12 2.4 C6.2 2.4 2.4 6.8 2.4 11.6 L21.6 11.6 C21.6 6.8 17.8 2.4 12 2.4 Z"/><g stroke="currentColor" stroke-width="1" fill="none"><path d="M7.2 11.6 C7.2 7.4 8.8 3.8 12 2.8"/><path d="M16.8 11.6 C16.8 7.4 15.2 3.8 12 2.8"/><path d="M12 2.8 V11.6"/></g><path class="ink" stroke-width="1.6" fill="none" d="M12 11.6 V18.6 a2.4 2.4 0 0 1 -4.8 0"/><path class="ink-fill" d="M19.6 13.6 C20.3 14.6 20.6 15.3 20.6 15.9 A1.05 1.05 0 0 1 18.6 15.9 C18.6 15.3 18.9 14.5 19.6 13.6 Z"/><path class="ink-fill" d="M16.2 17.4 C16.7 18.1 16.9 18.6 16.9 19 A0.78 0.78 0 0 1 15.5 19 C15.5 18.6 15.7 18.1 16.2 17.4 Z"/></svg>`,
  // a ticked checklist page: every song in the catalogue, named (I Knew Everything)
  checklist:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="4.2" y="2.8" width="15.6" height="18.4" rx="1.8"/><rect class="ink-fill" x="9.6" y="1.4" width="4.8" height="2.8" rx="1.2"/><g stroke="currentColor" stroke-width="1.35" fill="none"><path d="M6.7 7.8 l1.2 1.2 L10.3 6.6"/><path d="M6.7 12.6 l1.2 1.2 L10.3 11.4"/><path d="M6.7 17.4 l1.2 1.2 L10.3 16.2"/><path d="M12.6 8.2 H17.2"/><path d="M12.6 13 H17.2"/><path d="M12.6 17.8 H16"/></g></svg>`,
  /* ---- Challenge flourish charms (won the hard way) ---- */
  // writing blind: the pen still going, its handwriting fading out behind it, solid at the nib,
  // then dashes, then dots. The word lifting off a bare ruled line read as a crack
  vanish:  `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M13.8 13.8 L20 4.6 C20.6 3.8 21.8 4.6 21.2 5.4 L15.4 14.8 Z"/><path class="ink-fill" stroke-width="1.3" d="M13.8 13.8 L15.4 14.8 L13.4 17.2 Z"/><path class="ink" stroke-width="1.5" d="M13.2 17.4 C12.4 16 11.6 18.8 10.8 17.4 C10 16 9.2 18.8 8.4 17.4"/><path class="ink" stroke-width="1.4" opacity="0.7" stroke-dasharray="1.2 1.1" d="M7.6 17.4 C6.8 16 6 18.8 5.2 17.4"/><path class="ink" stroke-width="1.4" opacity="0.4" stroke-dasharray="0.1 1.7" d="M4.4 17.4 C3.6 16 2.8 18.8 2 17.4"/><path class="ink" stroke-width="0.9" opacity="0.4" d="M1.4 20.4 H22.6"/></svg>`,
  // one record, loyal to it all night: a picture disc cut into a heart, the grooves following the
  // shape. A round record with a heart on its label read as a target once the heart shrank away
  heartlabel: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 21 C12 21 2.6 15 2.6 8.8 C2.6 5.6 5 3.4 7.6 3.4 C9.6 3.4 11.2 4.6 12 6.2 C12.8 4.6 14.4 3.4 16.4 3.4 C19 3.4 21.4 5.6 21.4 8.8 C21.4 15 12 21 12 21 Z"/><path class="ink" stroke-width="1.3" opacity="0.4" transform="translate(12 11.2) scale(0.7) translate(-12 -11.2)" d="M12 21 C12 21 2.6 15 2.6 8.8 C2.6 5.6 5 3.4 7.6 3.4 C9.6 3.4 11.2 4.6 12 6.2 C12.8 4.6 14.4 3.4 16.4 3.4 C19 3.4 21.4 5.6 21.4 8.8 C21.4 15 12 21 12 21 Z"/><circle class="ink" stroke-width="1.1" cx="12" cy="10.8" r="2.5"/><circle cx="12" cy="10.8" r="0.75" fill="currentColor"/><path class="ink" stroke-width="1" opacity="0.6" d="M5.2 7.8 C5.6 6.4 6.6 5.5 7.8 5.3"/></svg>`,
  // a thread climbing bead over bead, no rung repeated, tied off in a ribbon at the top
  // (NB: "bow" is taken by the archery charm further down)
  ribbon:  `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.5" fill="none" d="M2.8 21.4 C8 20.4 12.4 15.6 15.4 8.6"/><g class="ink-fill"><circle cx="6" cy="20.5" r="1.1"/><circle cx="9.3" cy="18.1" r="1.2"/><circle cx="12" cy="14.6" r="1.3"/><circle cx="14" cy="11" r="1.4"/></g><path class="ink-fill" d="M16.2 7.4 C13.6 4.6 10.9 5 11.5 7.3 C12 9.3 14.3 9.2 16.2 7.4 Z"/><path class="ink-fill" d="M16.2 7.4 C18.8 4.6 21.5 5 20.9 7.3 C20.4 9.3 18.1 9.2 16.2 7.4 Z"/><circle class="ink-fill" cx="16.2" cy="7.4" r="1.2"/><path class="ink" stroke-width="1.3" fill="none" d="M17.4 8.5 C18 9.6 17.9 10.7 17.3 11.8"/></svg>`,
  // The risk three, drawn as one family: beads are the score on those boards, so all three
  // marks are about where the beads ended up rather than about the rule that moved them.
  // the pot driven off with: the beads you rode five deep piled on the roof of a getaway
  // car, wheels already turning. Still a mark about where the beads ended up, so it holds
  // the family; the loot being ON the car is the part you chose to do.
  getaway: `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.15" opacity="0.5"><path d="M0.9 10.2 H3.1"/><path d="M0.6 13 H2.8"/><path d="M1.2 15.8 H3.4"/></g><g class="ink-fill"><circle cx="12.5" cy="6.6" r="1.35"/><circle cx="15.4" cy="6.6" r="1.35"/><circle cx="13.95" cy="4.1" r="1.35"/></g><path class="ink-fill" d="M4.8 17.6 V14.9 C4.8 14.1 5.3 13.6 6.1 13.5 L8.6 13.2 L10.8 10.2 C11.2 9.6 11.8 9.3 12.5 9.3 H16.3 C17.1 9.3 17.8 9.7 18.1 10.4 L19.2 13.1 L21 13.9 C21.7 14.2 22 14.7 22 15.4 V17.6 Z"/><g fill="currentColor" stroke="none"><path d="M12.4 10.7 H13.8 V13 H10.4 Z"/><path d="M14.7 10.7 H16.2 C16.5 10.7 16.7 10.9 16.8 11.1 L17.6 13 H14.7 Z"/></g><g class="ink-fill"><circle cx="8.7" cy="17.6" r="2.5"/><circle cx="18.4" cy="17.6" r="2.5"/></g><g fill="currentColor" stroke="none"><circle cx="8.7" cy="17.6" r="0.9"/><circle cx="18.4" cy="17.6" r="0.9"/></g><path class="ink" stroke-width="1.7" d="M2.4 20.6 H21.8"/></svg>`,
  // the shields never spent: three beads sitting under a bell jar, the glass unlifted
  belljar: `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="12" cy="3.1" r="1.25"/><path class="ink" stroke-width="1" d="M12 4.35 V5.3"/><path class="ink-fill" d="M5.6 19 V11.6 C5.6 7.9 8.5 5.1 12 5.1 C15.5 5.1 18.4 7.9 18.4 11.6 V19 Z"/><path class="ink" stroke-width="0.95" opacity="0.45" fill="none" d="M8.3 13.8 C7.6 11.3 8.4 8.9 10.4 7.4"/><g class="ink-fill"><circle cx="9.1" cy="17.3" r="1.5"/><circle cx="12" cy="17.3" r="1.5"/><circle cx="14.9" cy="17.3" r="1.5"/></g><rect class="ink-fill" x="3.4" y="19" width="17.2" height="2.3" rx="0.9"/></svg>`,
  // staked the most you could hold, page after page: a stack of poker chips shoved over, one
  // flying off the top. The notched edges are what keep them chips; a heap of beads read as
  // grapes, or as the coins charm
  allin:   `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.1" opacity="0.5"><path d="M1.2 11 H4 M0.8 14.2 H3.6 M1.4 17.4 H4.2"/></g><g transform="rotate(-8 12 14)"><ellipse class="ink-fill" cx="12" cy="8.2" rx="5.6" ry="1.9"/><path class="ink-fill" d="M6.4 8.2 V19.6 C6.4 22.2 17.6 22.2 17.6 19.6 V8.2"/><g class="ink" stroke-width="1.1"><path d="M6.4 11.2 C6.4 13.3 17.6 13.3 17.6 11.2"/><path d="M6.4 14.2 C6.4 16.3 17.6 16.3 17.6 14.2"/><path d="M6.4 17.2 C6.4 19.3 17.6 19.3 17.6 17.2"/></g><path class="ink" stroke-width="2.2" d="M9.2 10.4 V11.6 M14.8 10.4 V11.6 M12 13.9 V15.1 M8 16.2 V17.4 M16 16.2 V17.4 M10.4 19.9 V21 M14.2 19.9 V21"/></g><ellipse class="ink-fill" stroke-width="1.3" cx="19.4" cy="3.8" rx="2.4" ry="1.2" transform="rotate(26 19.4 3.8)"/></svg>`,

  // the good glass tipped over with the drink running out of it. Keep the fall short and the
  // puddle lopsided: a straight pour into a round puddle draws a second glass standing
  // underneath. Keep the bowl nearly empty too, a pool left in it clogs at charm size.
  // The only one of the four Insurance marks that leaves the bead vocabulary, because this
  // charm is not a flourish: nothing was ridden or spent, the nice thing was simply lost.
  struckglass:`<svg viewBox="0 0 24 24"><g transform="translate(13.2 9.6) rotate(-114)"><path class="ink-fill" d="M-3.7 -9 C-5.2 -4.6 -4.4 0 0 0 C4.4 0 5.2 -4.6 3.7 -9 Z"/><path class="ink" d="M0 0 V7.4 M-3.5 7.7 C-1.2 7.2 1.3 7.2 3.4 7.6"/></g><path d="M6.48 16.64 L7.58 16.5 L8.63 16.27 L9.62 15.97 L10.54 15.59 L11.36 15.14 L11.42 15.1 L5.92 15.1 Z" fill="currentColor"/><path d="M5.58 15.14 C4.58 17.24 4.98 19.04 3.48 19.84 C1 20.54 1.2 21.94 3.4 22.14 C7 22.44 11.6 22.34 15.4 22.04 C17.2 21.84 17.2 20.84 15.4 20.64 C12.4 20.44 9.6 20.64 8.08 19.54 C7.38 18.64 7.48 17.44 7.28 16.34 Z" fill="currentColor"/></svg>`,

  /* ---- Dark side milestone charms (the black seal's keepsakes) ---- */
  // The same sitting dog, turned solid black by day. At night every drawing turns cream, so this one does too, as it does now.
  blackdog: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" d="M2.6 8.2 C2.4 7.2 3 6.6 4.2 6.2 C5 4.2 6.8 3 8.8 3.2 C11 3.4 12.2 5 12.2 7.2 C12.4 9 14 10.6 15.6 12.6 C17.4 14.8 18 17.4 18 21.4 L12.2 21.4 L12.4 19.6 C12.2 18.4 11.6 17.8 10.6 17.6 L10.4 21.4 L6.8 21.4 C7.4 17.6 7.2 13.8 6.6 10.4 C5 10.6 3 10.2 2.6 8.2 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.9" d="M17.6 20.6 C19.8 20.8 21.4 19.4 21.2 16.8"/><path d="M8.6 5 C9.8 6 10 8 9.2 9.6" fill="none" stroke="var(--paper)" stroke-width="0.9" stroke-linecap="round"/><circle cx="6.3" cy="6.4" r="0.65" fill="var(--paper)"/></svg>`,
  // five dark sides beaten and not sorry: a little face with devil horns and its halo slipped
  // down onto one of them. The heart with a slipping halo read as a heart with a leaf on it
  halo: `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="12" cy="14.6" r="6.6"/><path class="ink-fill" stroke-width="1.4" d="M7.6 9.8 C6.2 8.2 6 6.2 6.6 4.6 C7.6 6.2 8.8 7.4 9.8 8.6 Z"/><path class="ink-fill" stroke-width="1.4" d="M16.6 10 C17.9 8.3 18.4 6.5 17.9 4.9 C16.9 6.5 15.6 7.7 14.4 8.6 Z"/><ellipse class="ink" stroke-width="1.4" cx="16.2" cy="4.2" rx="4.2" ry="1.4" transform="rotate(20 16.2 4.2)"/><path class="ink" stroke-width="1.3" d="M9 14.2 H10.6 M13.4 14.2 H15"/><path class="ink" stroke-width="1.2" d="M9.6 17.2 C11 18.4 13.2 18.4 14.6 17"/></svg>`,
  // the serpent wound around the apple: every dark side beaten, Eden yours
  eden: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.4" fill="none" d="M12 7.4 C11.9 6.0 12.5 4.9 13.7 4.1"/><path class="ink-fill" d="M12 7.9 C10 5.9 6.3 6.6 5.3 10.1 C4.3 13.8 6.9 18.5 9.5 19.6 C10.5 20 11.4 19.7 12 19.2 C12.6 19.7 13.5 20 14.5 19.6 C17.1 18.5 19.7 13.8 18.7 10.1 C17.7 6.6 14 5.9 12 7.9 Z"/><path class="ink" fill="none" stroke-width="1.8" d="M4.5 14.0 C8.4 16.8 11.6 12.4 14.6 13.6 C16.6 14.4 17.8 13.2 17.9 11.5 C18.0 10.2 17.6 9.2 16.8 8.5"/><circle class="ink-fill" cx="16.5" cy="7.3" r="1.3"/><path class="ink" stroke-width="1" d="M17.4 6.3 L18.4 5.2 M18.4 5.2 L19.1 5.8 M18.4 5.2 L17.8 4.5"/></svg>`,

  // the desk after the temper: the inkwell over on its side, its mouth still running. Drawn
  // as an outline puddle rather than a solid blot so it stays a charm and not a hole.
  flame: `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="2" stroke-linejoin="round" d="M12 1.4 C12 5.4 11.2 7.8 10 9.6 C9.4 8.8 8.9 7.8 8.7 6.6 C6.5 9 4.9 11.6 4.9 14.4 C4.9 18.7 8.1 22.2 12 22.2 C15.9 22.2 19.1 18.7 19.1 14.4 C19.1 9.7 15.5 5.4 12 1.4 Z"/><path d="M12 11.4 C13.5 13 14.3 14.3 14.3 15.9 C14.3 17.7 13.2 19 12 19 C10.8 19 9.7 17.7 9.7 15.9 C9.7 14.3 10.5 13 12 11.4 Z" fill="currentColor" stroke="none"/></svg>`,

  // TEMPORARY placeholder charm: a dashed frame around a question mark. Any icon set to
  // "placeholder" is art-pending (new challenges / achievements before their real icon is
  // drawn). Search "placeholder" to find everything still awaiting a bespoke charm; as of
  // 2026-12-31 nothing wears it. A new charm borrowing it should not stay on it for long.
  placeholder: `<svg viewBox="0 0 24 24"><rect class="ink" fill="none" stroke-width="1.5" stroke-dasharray="2.6 2.2" x="4" y="4" width="16" height="16" rx="3"/><path class="ink" fill="none" stroke-width="1.8" stroke-linecap="round" d="M9.3 9.5 a2.7 2.7 0 1 1 3.5 2.6 c-0.95 0.32 -1.05 0.95 -1.05 1.9"/><circle class="ink-fill" cx="11.75" cy="16.6" r="1.05"/></svg>`,

  /* ---- Achievement charm overhaul (every charm bespoke) ---- */
  // The same wand, with its two dots moved up beside the star as sparks.
  wand: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="2" d="M3.6 20.4 L13.2 10.8"/><path class="ink-fill" d="M17.2 2.6 L18.6 5.6 L21.6 7 L18.6 8.4 L17.2 11.4 L15.8 8.4 L12.8 7 L15.8 5.6 Z"/><circle class="ink-fill" cx="11.4" cy="2.8" r="0.8"/><circle class="ink-fill" cx="9" cy="6.4" r="0.5"/></svg>`,
  // a chess queen: it was all by design
  queen:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M9.2 18.6 C9.9 15.2 9.8 12.4 8.6 9.2 L10.9 10.6 L12 7.8 L13.1 10.6 L15.4 9.2 C14.2 12.4 14.1 15.2 14.8 18.6 Z"/><circle class="ink-fill" cx="8.3" cy="7.7" r="0.95"/><circle class="ink-fill" cx="12" cy="6.1" r="1.1"/><circle class="ink-fill" cx="15.7" cy="7.7" r="0.95"/><rect class="ink-fill" x="6.9" y="19.4" width="10.2" height="2" rx="0.9"/></svg>`,
  // a dress twirling in the rain, in your best dress, fearless
  dress:   `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.3"><path d="M9.6 2.6 L10.4 5"/><path d="M14.4 2.6 L13.6 5"/></g><path class="ink-fill" d="M10 10.2 C10.6 10.9 13.4 10.9 14 10.2 L17.8 19.6 C15.7 20.8 13.7 19.9 12 20.9 C10.3 19.9 8.3 20.8 6.2 19.6 Z"/><path class="ink-fill" d="M9.4 4.8 C10.4 6 13.6 6 14.6 4.8 L14 10.2 C13.4 10.8 10.6 10.8 10 10.2 Z"/><g class="ink" stroke-width="1.1"><path d="M4.4 3 L3.6 5.2"/><path d="M20.4 3.4 L19.6 5.6"/><path d="M22.2 7.4 L21.6 9.2"/><path d="M2.4 8 L1.9 9.5"/></g></svg>`,
  // a speech bubble with a bolt inside: said it, fast
  speech:  `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6.2 3.6 H17.8 A3.6 3.6 0 0 1 21.4 7.2 V12.6 A3.6 3.6 0 0 1 17.8 16.2 H11.4 L6.2 20.8 L7.2 16.2 H6.2 A3.6 3.6 0 0 1 2.6 12.6 V7.2 A3.6 3.6 0 0 1 6.2 3.6 Z"/><path d="M13.1 5.2 L9.4 10.7 H11.9 L10.9 14.6 L14.8 9.1 H12.2 Z" fill="currentColor" stroke="none"/></svg>`,
  // four ink strokes and a gold fifth: kept coming back
  tally:   `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.9"><path d="M5.6 5.8 L5.3 18.4"/><path d="M9.5 5.6 L9.2 18.2"/><path d="M13.4 5.9 L13.1 18.5"/><path d="M17.3 5.6 L17 18.2"/></g><path class="ink-fill" d="M2.6 16.2 L19.6 7 L20.6 8.8 L3.6 18 Z"/></svg>`,
  // a coupe already moving: nothing good starts in it
  car:     `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3 15.6 C3 13.9 4.3 13.2 5.9 12.9 L8.3 12.5 C9.8 10.7 11.8 9.7 14.1 9.7 C16.5 9.7 18.4 10.8 19.5 12.7 L20.9 13.1 C21.7 13.4 22.2 14.1 22.2 15 V16.2 A0.9 0.9 0 0 1 21.3 17.1 H3.9 A0.9 0.9 0 0 1 3 16.2 Z"/><path d="M9.9 12.4 C10.9 11.1 12.3 10.4 13.8 10.4 L14.2 12.4 Z" fill="var(--paper)" stroke="none"/><path d="M15.4 10.5 C16.7 10.7 17.7 11.4 18.4 12.5 L15.4 12.5 Z" fill="var(--paper)" stroke="none"/><circle class="ink-fill" cx="7.6" cy="17" r="2"/><circle cx="7.6" cy="17" r="0.7" fill="var(--paper)" stroke="none"/><circle class="ink-fill" cx="17.6" cy="17" r="2"/><circle cx="17.6" cy="17" r="0.7" fill="var(--paper)" stroke="none"/><path class="ink" stroke-width="1.4" d="M0.8 11.4 H3.4 M0.6 14 H2.2"/></svg>`,
  // five separate beads on a hanging thread, one for each answer in the streak
  strand:`<svg viewBox="0 0 24 24"><path d="M4.4 2.2 C4.08 3.94 3.88 5.61 3.81 7.18 M4.04 11.97 C4.22 13.03 4.48 14 4.83 14.88 M7.75 18.62 C8.27 18.96 8.85 19.24 9.48 19.43 M14.19 19.53 C14.92 19.33 15.59 19.02 16.19 18.61 M19.09 14.87 C19.52 13.83 19.84 12.66 20.03 11.38 M20.21 6.62 C20.12 5.15 19.92 3.6 19.6 2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><circle class="ink-fill" cx="3.8" cy="9.55" r="2.3"/><circle class="ink-fill" cx="5.98" cy="16.95" r="2.3"/><circle class="ink-fill" cx="11.8" cy="19.8" r="2.3"/><circle class="ink-fill" cx="17.9" cy="16.97" r="2.3"/><circle class="ink-fill" cx="20.24" cy="9.03" r="2.3"/></svg>`,
  // the Anti-Hero campaign pin, VOTE FOR ME / FOR EVERYTHING cut down to the two words that
  // carry the joke: VOTE over the rule, ME knocked out of the inked lower half
  votepin: `<svg viewBox="0 0 24 24"><g transform="rotate(-6 12 12)"><path class="ink" stroke-width="1.2" d="M6.8 6.6 L7.9 9.8 L9 6.6 M11 6.5 C10 6.5 9.7 7.4 9.7 8.2 C9.7 9.1 10.1 9.9 10.9 9.9 C11.8 9.9 12.2 9.1 12.2 8.2 C12.2 7.3 11.8 6.5 11 6.5 Z M12.9 6.6 H15.2 M14.05 6.6 V9.9 M17.6 6.6 H16 V9.9 H17.6 M16 8.2 H17.2"/><path d="M2.7 13.1 H21.3 A9.35 9.35 0 0 1 2.7 13.1 Z" fill="currentColor" stroke="none"/><path class="ink" stroke-width="0.9" d="M2.9 11.6 H21.1"/><path stroke="var(--paper)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.4" d="M8.7 18.2 V14.6 L10.2 16.6 L11.7 14.5 V18.2 M15.5 14.6 H13.1 V18.2 H15.5 M13.1 16.4 H14.9"/><path class="ink-fill" d="M12 2.5 C17.3 2.4 21.4 6.6 21.4 12.1 C21.4 17.5 17.2 21.6 12 21.5 C6.8 21.4 2.6 17.4 2.6 12 C2.6 6.6 6.8 2.6 12 2.5 Z"/></g></svg>`,
  // Three whole guitar picks fanned from one point: one plain, one with a dot, one solid. No line under them.
  guitarpicks: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6.89 17.57 C7.82 17.68 8.44 16.94 8.11 15.98 C7.65 13.66 6.48 11.04 4.82 9.45 C3.38 8.15 1.77 9.22 0.44 10.8 C-0.99 12.5 -1.66 14.45 -0.08 15.58 C1.82 16.89 4.6 17.58 6.89 17.57 Z"/><path class="ink-fill" d="M10.73 14.8 C11.29 15.55 12.25 15.5 12.72 14.6 C14.1 12.69 15.23 10.05 15.25 7.74 C15.23 5.81 13.35 5.36 11.28 5.46 C9.06 5.58 7.18 6.42 7.43 8.34 C7.77 10.62 9.16 13.13 10.73 14.8 Z"/><circle cx="11.41" cy="9.33" r="1.1" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" d="M15.55 15.84 C15.34 16.75 16.01 17.45 17 17.21 C19.35 17 22.08 16.11 23.84 14.62 C25.28 13.33 24.39 11.62 22.95 10.13 C21.41 8.53 19.54 7.66 18.26 9.11 C16.76 10.86 15.78 13.56 15.55 15.84 Z"/></svg>`,
  // a school locker door, vents, lift handle and a heart doodled on it in marker: freshman year
  locker:  `<svg viewBox="0 0 24 24"><rect class="ink-fill" x="5.4" y="2" width="13.2" height="20" rx="1"/><g class="ink" stroke-width="1.1"><path d="M8 4.6 H16"/><path d="M8.1 6.2 H15.9"/><path d="M8 7.8 H16"/></g><path class="ink" stroke-width="2.2" d="M15.8 11.6 V15.2"/><path class="ink" stroke-width="1.2" d="M10.2 12.9 C9.4 12 8.1 12.4 8.3 13.6 C8.5 14.7 10.2 15.8 10.2 15.8 C10.2 15.8 12 14.6 12.1 13.5 C12.2 12.3 10.9 12 10.2 12.9 Z"/><path class="ink" stroke-width="0.9" opacity="0.4" d="M5.4 19.4 H18.6"/></svg>`,
  // a sparkler burning at the middle of its arc: ten in a row
  sparkler:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.8" d="M12 21.6 V13.4"/><g class="ink" stroke-width="1.3"><path d="M12 3.4 V6.6"/><path d="M16.6 4.9 L14.8 7.5"/><path d="M19.6 9.1 L16.6 9.6"/><path d="M16.6 14.1 L14.8 11.5"/><path d="M7.4 4.9 L9.2 7.5"/><path d="M4.4 9.1 L7.4 9.6"/><path d="M7.4 14.1 L9.2 11.5"/></g><circle class="ink-fill" cx="12" cy="9.5" r="1.9"/><circle class="ink-fill" cx="18.9" cy="4.4" r="0.7"/><circle class="ink-fill" cx="4.9" cy="4.6" r="0.6"/><circle class="ink-fill" cx="20.6" cy="13.4" r="0.6"/></svg>`,
  // a daisy pushing up through a crack in the pavement: an Ultra game, survived
  poppy:   `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.7" d="M1.8 17.8 H22.2"/><path class="ink" stroke-width="0.9" opacity="0.45" d="M1.8 21.4 H22.2 M6.6 17.8 V21.4 M18 17.8 V21.4"/><path class="ink" stroke-width="1.2" d="M11.2 17.8 L12.7 19.3 L11.7 21.4"/><path class="ink" stroke-width="1.4" d="M12 17.8 C12.1 14.6 11.6 12.2 12 9.4"/><path class="ink-fill" stroke-width="1.3" d="M12 14.6 C13.8 13.1 15.6 13.3 16.4 14.6 C14.8 15.7 13.2 15.6 12 14.6 Z"/><g class="ink" stroke-width="1.15"><ellipse cx="12" cy="3.3" rx="1.25" ry="2" transform="rotate(4 12 6.4)"/><ellipse cx="12" cy="3.4" rx="1.3" ry="2" transform="rotate(63 12 6.4)"/><ellipse cx="12" cy="3.5" rx="1.2" ry="1.9" transform="rotate(118 12 6.4)"/><ellipse cx="12" cy="3.3" rx="1.3" ry="2.05" transform="rotate(183 12 6.4)"/><ellipse cx="12" cy="3.4" rx="1.25" ry="1.95" transform="rotate(239 12 6.4)"/><ellipse cx="12" cy="3.5" rx="1.2" ry="1.9" transform="rotate(298 12 6.4)"/></g><circle cx="12" cy="6.4" r="1.55" fill="currentColor"/></svg>`,
  // a mountain strapped to a hand trolley, speed lines behind it: mountains, moved
  coronet: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.8 16.8 L9.3 6.1 L12 10.3 L14.1 7.7 L18.9 16.8 Z"/><path class="ink" stroke-width="0.95" opacity="0.55" d="M7.7 9.2 L8.9 8.5 L10.2 9.4 L11.1 8.7"/><path class="ink" stroke-width="1.9" d="M3.2 17.4 H19.6"/><path class="ink" stroke-width="1.6" d="M19.6 17.4 L21.6 11.2 L22.6 11.5"/><g class="ink-fill" stroke-width="1.4"><circle cx="6.2" cy="19.9" r="1.55"/><circle cx="16.3" cy="19.9" r="1.55"/></g><g class="ink" stroke-width="1" opacity="0.55"><path d="M0.8 10.8 H2.6"/><path d="M0.5 13.4 H2.3"/><path d="M1.1 8.4 H2.9"/></g></svg>`,
  // a struck match: light me up
  match:   `<svg viewBox="0 0 24 24"><path d="M11.1 10.6 H12.9 L12.75 21.6 H11.25 Z" fill="currentColor" stroke="none"/><ellipse class="ink-fill" cx="12" cy="10.6" rx="1.7" ry="1.3"/><path class="ink-fill" d="M12 2 C13.9 4.3 15.1 6.1 15.1 7.9 A3.1 3.1 0 0 1 8.9 7.9 C8.9 6.1 10.1 4.3 12 2 Z"/><path d="M12 5.6 C12.8 6.6 13.25 7.3 13.25 8 A1.25 1.25 0 0 1 10.75 8 C10.75 7.3 11.2 6.6 12 5.6 Z" fill="none" stroke="currentColor" stroke-width="1"/></svg>`,
  // a cat, sitting, unbothered: karma's whole deal
  cat:     `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.7" d="M18.3 20.9 C21 20.9 22.2 19 21.3 17.1"/><path class="ink-fill" d="M7.5 8.6 C7.5 7.1 7.9 5.9 8.8 5 L8.5 2.4 L10.7 4 C11.6 3.7 12.4 3.7 13.3 4 L15.5 2.4 L15.2 5 C16.1 5.9 16.5 7.1 16.5 8.6 C16.5 10.2 15.7 11.6 14.4 12.4 C16.9 13.9 18.3 16.6 18.3 21 H5.7 C5.7 16.6 7.1 13.9 9.6 12.4 C8.3 11.6 7.5 10.2 7.5 8.6 Z"/><g fill="currentColor"><circle cx="10.4" cy="8.2" r="0.75"/><circle cx="13.6" cy="8.2" r="0.75"/></g></svg>`,
  // midnight: a twin-bell alarm clock on its feet with both hands on twelve. A bare dial with the
  // hands straight up read as one stroke in a ring
  clock:   `<svg viewBox="0 0 24 24"><path class="ink-fill" stroke-width="1.4" d="M3.6 8.4 A3.2 3.2 0 0 1 8 3.8 Z"/><path class="ink-fill" stroke-width="1.4" d="M16 3.8 A3.2 3.2 0 0 1 20.4 8.2 Z"/><path class="ink" stroke-width="1.2" d="M12 6.2 V4.4 M10.8 4.2 H13.2"/><circle class="ink-fill" cx="12" cy="13.2" r="7"/><path class="ink" stroke-width="1.5" d="M7.4 18.8 L5.8 21.2 M16.6 18.8 L18.2 21.2"/><g class="ink" stroke-width="1" opacity="0.6"><path d="M17.3 13.2 H16.5 M12 18.4 V17.6 M6.7 13.2 H7.5"/></g><path class="ink" stroke-width="1.8" d="M12 13.4 V7.9"/><path class="ink" stroke-width="2.2" d="M12 13.4 V10.2"/><circle cx="12" cy="13.4" r="0.9" fill="currentColor"/></svg>`,
  // a ball bouncing back higher every time, three bounces: players gonna play, you kept going
  bounce:  `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.6" d="M1.6 20.8 H22.4"/><path class="ink" stroke-width="1.4" stroke-dasharray="0.1 1.7" d="M2.2 12.6 C3.8 14 5.2 17 6 20.3 C7 16.6 9 16.6 10 20.3 C11.4 13.4 13.6 13.4 15 20.3 C15.6 16.4 16.5 12.8 17.5 10.8"/><circle class="ink-fill" cx="19" cy="8" r="2.9"/><path class="ink" stroke-width="0.95" d="M16.6 7 C18 7.6 19.8 7.4 21.3 6.5"/><g class="ink" stroke-width="1" opacity="0.55"><path d="M5.2 21.9 L4.6 22.8 M6.8 21.9 L7.4 22.8"/><path d="M9.2 21.9 L8.6 22.8 M10.8 21.9 L11.4 22.8"/><path d="M14.2 21.9 L13.6 22.8 M15.8 21.9 L16.4 22.8"/></g></svg>`,
  // a dove in flight, wing up, an olive sprig held well clear of its head: the timer never saw red
  dove:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7.4 8.6 C8 6.4 10.8 6 12 8 C12.8 9.6 13.8 10.6 15.6 10.8 C17.8 11 19.6 10 22.2 8.4 L21 11.4 L22.4 13.4 L18.8 13.8 C17 17.4 13.2 18.6 10.2 16.8 C8 15.4 7.4 13 7.3 10.8 L5 10 Z"/><path class="ink-fill" d="M12.6 8.4 C12.6 5 15 2.4 19 1.8 C19.2 5 18.2 8 16.2 10.6"/><circle cx="9.6" cy="9" r="0.75" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" d="M5 10.2 C3.6 12.6 3.2 15.2 3.6 18.4"/><path fill="currentColor" d="M-1.7 0 C-0.68 -1.105 0.68 -1.02 1.7 0 C0.68 1.02 -0.68 1.105 -1.7 0 Z" transform="translate(2.4 13.4) rotate(50)"/><path fill="currentColor" d="M-1.7 0 C-0.68 -1.105 0.68 -1.02 1.7 0 C0.68 1.02 -0.68 1.105 -1.7 0 Z" transform="translate(5.2 14.6) rotate(-50)"/><path fill="currentColor" d="M-1.7 0 C-0.68 -1.105 0.68 -1.02 1.7 0 C0.68 1.02 -0.68 1.105 -1.7 0 Z" transform="translate(2.3 17) rotate(50)"/></svg>`,
  // a head with the blindfold tied round it, knot and tails off the side: never answered once.
  // The band on its own read as a ribbon or a bandage
  blindfold:`<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="11.6" cy="12" r="8.6"/><path d="M2.8 9.5 C7.6 7.9 15.6 7.9 20.4 9.4 L20.2 14.2 C15.6 12.8 7.8 12.8 3.1 14.3 Z" fill="var(--paper)" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path class="ink" stroke-width="0.9" opacity="0.45" d="M5 11.2 C9 10.2 14.4 10.2 18.4 11"/><circle class="ink-fill" stroke-width="1.4" cx="20.9" cy="11.8" r="1.4"/><path class="ink" stroke-width="1.4" d="M21.7 13 C22.5 15.5 22 17.8 20.7 19.6"/><path class="ink" stroke-width="1.3" d="M20.3 13.2 C20.1 15.6 19.2 17.1 17.9 18.1"/><path class="ink" stroke-width="1.1" d="M9.6 17.2 C10.8 17.9 12.4 17.9 13.6 17.2"/></svg>`,
  // a lantern lit for the night: just close your eyes
  lantern: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.4" d="M9.4 4.4 C9.4 2.5 14.6 2.5 14.6 4.4"/><path class="ink-fill" d="M8.2 7.6 L9.2 4.8 H14.8 L15.8 7.6 Z"/><rect class="ink-fill" x="8" y="7.6" width="8" height="9.8" rx="1"/><rect x="9.9" y="9.3" width="4.2" height="6.2" rx="0.8" fill="var(--paper)" stroke="none"/><path class="ink-fill" d="M12 10.4 C12.9 11.5 13.3 12.4 13.3 13.2 A1.3 1.3 0 0 1 10.7 13.2 C10.7 12.4 11.1 11.5 12 10.4 Z"/><rect class="ink-fill" x="7.4" y="17.4" width="9.2" height="1.8" rx="0.8"/><g class="ink" stroke-width="1.1"><path d="M5.6 10.4 L4.2 9.8"/><path d="M5.6 14 L4.2 14.6"/><path d="M18.4 10.4 L19.8 9.8"/><path d="M18.4 14 L19.8 14.6"/></g></svg>`,
  // A dumbbell, tilted, with two plates on each end.
  dumbbell: `<svg viewBox="0 0 24 24"><g transform="rotate(-24 12 12)"><rect class="ink-fill" x="4.2" y="5" width="3.9" height="14" rx="1.4"/><rect class="ink-fill" x="16" y="5.2" width="3.8" height="13.8" rx="1.4"/><path class="ink-fill" d="M4 8.2 H2.6 C1.6 8.2 1.2 8.8 1.2 9.6 V14.6 C1.2 15.6 1.8 16 2.6 16 H4 M20 8.4 H21.4 C22.4 8.4 22.8 9 22.8 9.8 V14.4 C22.8 15.4 22.2 15.8 21.4 15.8 H20"/><path class="ink" d="M8.2 10.4 H15.8 M8.2 13.6 H15.8"/></g></svg>`,
  // a crescent over thin falling streaks, the page kept company past midnight
  // (depth faked like the canvas effect: nearer drops longer and brighter)
  // twelve beads strung, the clasp open, one bead never tied on; no closure
  unclasped:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.3" d="M17.2 5.2 A8.6 8.6 0 1 0 19.8 14.6"/><g class="ink-fill"><circle cx="19.45" cy="16.3" r="1.15"/><circle cx="17.1" cy="18.9" r="1.15"/><circle cx="13.9" cy="20.4" r="1.15"/><circle cx="10.4" cy="20.45" r="1.15"/><circle cx="7.15" cy="19.1" r="1.15"/><circle cx="4.7" cy="16.55" r="1.15"/><circle cx="3.5" cy="13.25" r="1.15"/><circle cx="3.7" cy="9.75" r="1.15"/><circle cx="5.3" cy="6.6" r="1.15"/><circle cx="8" cy="4.4" r="1.15"/><circle cx="11.4" cy="3.4" r="1.15"/><circle cx="14.9" cy="4.1" r="1.15"/></g><path class="ink" stroke-width="1.1" d="M17.2 5.2 C18 4.4 19 4.3 19.7 4.9"/><circle cx="20.2" cy="9.5" r="1.15" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="1.4 1.3" opacity="0.55"/></svg>`,
  // your first daily, a fairytale: the glass slipper with a sparkle over it. The pumpkin coach
  // read as a teapot or a pram, and its wheels vanished small
  coach:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.8 15.6 C2.8 13.6 5 12.8 7.4 13.2 C10 13.6 12.4 13 14.4 10.6 L16.8 7.4 C17.4 6.6 18.6 6.4 19.4 7 L20.8 8.2 C21.4 8.8 21.4 9.8 20.8 10.4 L19.6 11.6 L20.6 20 H19.2 L17.4 13.6 C15.6 15.4 13.2 17 9.8 17.6 L4.6 17.8 C3.6 17.8 2.8 16.8 2.8 15.6 Z"/><path class="ink" stroke-width="1" opacity="0.6" d="M5.2 15.6 C7 16 9 15.8 10.6 15.2"/><path class="ink" stroke-width="0.9" opacity="0.5" d="M16.6 9.2 L18.4 10.6"/><path class="ink" stroke-width="1.2" d="M7.6 3.2 V8.2 M5.1 5.7 H10.1"/><path class="ink" stroke-width="1" d="M13 1.8 V4 M11.9 2.9 H14.1"/></svg>`,
  // the sun coming up over the line: step into the daylight
  sunrise: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6.6 17.4 A5.4 5.4 0 0 1 17.4 17.4 Z"/><path class="ink" stroke-width="1.7" d="M2.6 17.4 H21.4"/><g class="ink" stroke-width="1.5"><path d="M12 6 V8.6"/><path d="M5.4 9 L7.2 10.8"/><path d="M18.6 9 L16.8 10.8"/><path d="M2.8 13.2 L5.2 14"/><path d="M21.2 13.2 L18.8 14"/></g><path class="ink" stroke-width="1.3" d="M4 20.6 H8.4 M15.6 20.6 H20"/></svg>`,
  // an open book with a heart on the page: a story kept up daily
  openbook:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 6.2 C9.4 4.6 6 4.4 3.2 5.4 V17.4 C6 16.4 9.4 16.6 12 18.2 C14.6 16.6 18 16.4 20.8 17.4 V5.4 C18 4.4 14.6 4.6 12 6.2 Z"/><path d="M12 6.2 V18.2" stroke="currentColor" stroke-width="1.2" fill="none"/><g stroke="currentColor" stroke-width="0.95" fill="none"><path d="M5.2 8.4 H10"/><path d="M5.2 10.6 H10"/><path d="M5.2 12.8 H8.6"/></g><path d="M16.6 12.8 C13.8 10.6 15.4 8.4 16.6 9.8 C17.8 8.4 19.4 10.6 16.6 12.8 Z" fill="currentColor" stroke="none"/></svg>`,
  // an evergreen sprig with winter berries: lasts through every season
  oak: `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.8" d="M19 9.6 A3.2 3.2 0 0 1 16.95 14.55 A3.2 3.2 0 0 1 12 16.6 A3.2 3.2 0 0 1 7.05 14.55 A3.2 3.2 0 0 1 5 9.6 A3.2 3.2 0 0 1 7.05 4.65 A3.2 3.2 0 0 1 12 2.6 A3.2 3.2 0 0 1 16.95 4.65 A3.2 3.2 0 0 1 19 9.6 Z"/><path class="ink" stroke-width="2.4" stroke-linecap="round" d="M12 18 V21.4"/><path class="ink" stroke-width="2" stroke-linecap="round" d="M8.6 21.8 H15.4"/></svg>`,
  // two pines and the path out between them: are we out of the woods yet
  pines:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6 3.6 L9.4 8.8 H7.7 L10.2 12.8 H1.8 L4.3 8.8 H2.6 Z"/><rect class="ink-fill" x="5.2" y="12.8" width="1.6" height="3"/><path class="ink-fill" d="M18 3.6 L21.4 8.8 H19.7 L22.2 12.8 H13.8 L16.3 8.8 H14.6 Z"/><rect class="ink-fill" x="17.2" y="12.8" width="1.6" height="3"/><g class="ink" stroke-width="1.3"><path d="M10.2 21.4 C10.7 18.8 11.2 17 11.7 15.2"/><path d="M14.2 21.4 C13.7 18.8 13.3 17 12.8 15.2"/><path d="M12.3 19.9 V19"/><path d="M12.3 17.2 V16.5"/></g></svg>`,
  // two balloons, strings crossed: feeling twenty-two
  balloons:`<svg viewBox="0 0 24 24"><ellipse class="ink-fill" cx="8.4" cy="7.2" rx="3.5" ry="4.3"/><path class="ink-fill" d="M7.4 11.4 H9.4 L8.4 13 Z"/><ellipse class="ink-fill" cx="16" cy="6.2" rx="3.1" ry="3.9"/><path class="ink-fill" d="M15.1 10 H16.9 L16 11.5 Z"/><g class="ink" stroke-width="1.2"><path d="M8.6 13 C9.6 15.8 11.2 17.6 12.4 20.8"/><path d="M15.8 11.5 C14.4 14.6 13 16.6 11.8 20.4"/></g><circle class="shine" cx="7" cy="5.6" r="0.8" fill="var(--paper)" stroke="none"/><circle class="shine" cx="14.9" cy="4.9" r="0.7" fill="var(--paper)" stroke="none"/></svg>`,
  // knocked over and still growing: a plant pot on its side with the soil spilling, and the shoot
  // turned the corner and climbed back up with five leaves on it, one per answer in the streak
  scribbleline:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M8.4 12 L1.9 15.4 L2.3 21.4 L9 21.8"/><path class="ink-fill" d="M8.4 10.6 L12 10.3 L12.7 22 L9.1 22.2 Z"/><path class="ink" d="M12.6 16 C17.4 16.8 18.6 13.8 18 9.8 L17.8 5.6"/><path fill="currentColor" d="M13.6 22.6 C14.4 20 16.6 19.4 18 21 C18.8 21.4 19.8 21.8 20.2 22.6 Z"/><path fill="currentColor" d="M-2.5 0 C-1 -1.9500000000000002 1 -1.7999999999999998 2.5 0 C1 1.7999999999999998 -1 1.9500000000000002 -2.5 0 Z" transform="translate(17.9 3.6) rotate(-82)"/><path fill="currentColor" d="M-2.5 0 C-1 -1.9500000000000002 1 -1.7999999999999998 2.5 0 C1 1.7999999999999998 -1 1.9500000000000002 -2.5 0 Z" transform="translate(15.2 7.2) rotate(38)"/><path fill="currentColor" d="M-2.5 0 C-1 -1.9500000000000002 1 -1.7999999999999998 2.5 0 C1 1.7999999999999998 -1 1.9500000000000002 -2.5 0 Z" transform="translate(20.6 7.8) rotate(-38)"/><path fill="currentColor" d="M-2.3 0 C-0.9199999999999999 -1.8199999999999998 0.9199999999999999 -1.68 2.3 0 C0.9199999999999999 1.68 -0.9199999999999999 1.8199999999999998 -2.3 0 Z" transform="translate(15.6 12) rotate(38)"/><path fill="currentColor" d="M-2.5 0 C-1 -1.9500000000000002 1 -1.7999999999999998 2.5 0 C1 1.7999999999999998 -1 1.9500000000000002 -2.5 0 Z" transform="translate(21 13.2) rotate(-35)"/></svg>`,
  // an ice lolly with a bite out of it and three drips going, one for each life lost to july
  lolly:   `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7.6 5.6 C7.6 3.3 9.4 2 12 2 C13.4 2 14.5 2.4 15.3 3.1 C14.3 3.6 14 4.7 14.6 5.4 C15.2 6 16 6.1 16.4 5.6 V14.6 C16.4 15.4 15.8 16 15 16 H9 C8.2 16 7.6 15.4 7.6 14.6 Z"/><path class="ink" stroke-width="0.9" opacity="0.45" d="M9.2 9.4 L14.8 7.2 M9.2 12.4 L14.8 10.2"/><rect class="ink-fill" stroke-width="1.4" x="10.8" y="16" width="2.4" height="5.9" rx="1.1"/><path d="M9.6 16 V17.3 C9.6 18.1 10.6 18.1 10.6 17.3 V16 Z" fill="currentColor"/><path d="M5.3 17.4 C6.1 18.4 6.2 19.3 5.3 19.3 C4.4 19.3 4.5 18.4 5.3 17.4 Z" fill="currentColor"/><path d="M17.8 19.2 C18.6 20.2 18.7 21.1 17.8 21.1 C16.9 21.1 17 20.2 17.8 19.2 Z" fill="currentColor"/></svg>`,
  // light breaking off the ground you dance on: holy ground
  summit: `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.9" stroke-linejoin="round" d="M1.8 20.6 L9.6 5.4 L17.4 20.6 Z"/><path d="M9.6 5.4 L12.9 11.9 L11.4 10.9 L9.9 12.3 L8.5 11.1 L6.9 12 Z" fill="currentColor" stroke="none"/><path class="ink" stroke-width="1.8" stroke-linecap="round" d="M9.6 5.6 V1.2"/><path d="M9.9 1.4 L15.4 3 L9.9 4.9 Z" fill="currentColor" stroke="none"/><path class="ink" stroke-width="1.8" stroke-linecap="round" d="M1.2 20.7 H22.8"/><path class="ink" fill="none" stroke-width="1.5" opacity="0.6" d="M15.6 20.6 L19.4 13.2 L22.4 20.6"/></svg>`,
  // A teacup with a crack from rim to foot, held shut by three stitches.
  mendedcup: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.2 3.2 H18.4 C18.6 11.6 16 19.2 10.5 19.2 C4.8 19.2 2.2 11.8 2.2 3.2 Z"/><path class="ink" d="M18.2 5.8 C21.2 4.8 23.1 6.8 22.3 9.4 C21.4 12 18.8 12.8 16.9 12.4 M6.8 22.2 C9.4 22.7 12 22.6 14.4 22"/><path class="ink" style="stroke-width:1.3" d="M13 3.6 L11.2 7.6 L11.6 9.4 L9.6 13 L9.9 15 L8.4 18.4"/><path class="ink" style="stroke-width:1.15" d="M10.2 4.9 L13.8 6.3 M8.9 10.4 L12.3 12.2 M7.4 16 L10.9 17"/></svg>`,
  // a pencil finishing the line: got you down, word for word
  pencil:  `<svg viewBox="0 0 24 24"><g transform="rotate(45 12 12)"><rect class="ink-fill" x="10.2" y="1.6" width="3.6" height="2.6" rx="0.7"/><rect class="ink-fill" x="10.2" y="4.6" width="3.6" height="10.4"/><path d="M10.2 15 H13.8 L12 19 Z" fill="var(--paper)" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/><path d="M11.4 17.3 L12 19 L12.6 17.3 Z" fill="currentColor" stroke="none"/></g><path class="ink" stroke-width="1.4" d="M2.4 21 C3.6 19.6 4.8 20.6 6 19.4 C6.5 18.9 6.9 18.2 7.2 17.4"/></svg>`,
  // a heart locket on its chain: kept close, known by heart
  locket:  `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.2"><path d="M4.6 2.2 C7.4 4.4 9.6 5.6 12 6.2"/><path d="M19.4 2.2 C16.6 4.4 14.4 5.6 12 6.2"/></g><circle class="ink-fill" cx="12" cy="7" r="1.05"/><path class="ink-fill" d="M12 21 C4.8 15.6 4.4 11 6.9 8.7 C9 6.8 11.3 7.8 12 9.7 C12.7 7.8 15 6.8 17.1 8.7 C19.6 11 19.2 15.6 12 21 Z"/><circle cx="12" cy="12.4" r="1.1" fill="var(--paper)" stroke="none"/><rect x="11.4" y="12.9" width="1.2" height="2.7" rx="0.55" fill="var(--paper)" stroke="none"/></svg>`,
  // a ball of yarn with its loose end trailing off: three hundred lines wound up, with the
  // end left hanging out
  // a whole song on one sheet: folded over and over because it wouldn't fit, and written on every fold
  // down to the short last line. The zigzag edge is what keeps it from being one more page
  foldout: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M4.4 1.9 L7.6 6.7 L3.6 11.8 L7.9 16.9 L4.2 22.1 L16.6 21.9 L20.7 17 L16.1 12.4 L20.5 6.9 L17 2.4 Z"/><path class="ink" style="stroke-width:1.15" d="M7.6 6.7 L20.5 6.9"/><path class="ink" style="stroke-width:1.15" d="M3.6 11.8 L16.1 12.4"/><path class="ink" style="stroke-width:1.15" d="M7.9 16.9 L20.7 17"/><path class="ink" style="stroke-width:1.15" d="M8.56 3.52 C8.65 3.75 8.85 4.86 9.11 4.88 C9.38 4.89 9.84 3.56 10.13 3.61 C10.41 3.66 10.55 5.14 10.81 5.17 C11.08 5.19 11.45 3.75 11.72 3.75 C11.98 3.75 12.14 5.16 12.4 5.18 C12.66 5.2 12.97 3.85 13.29 3.86 C13.6 3.88 14 5.3 14.28 5.28 C14.56 5.25 14.73 3.71 14.96 3.7 C15.2 3.69 15.45 5.14 15.7 5.21 C15.94 5.28 16.32 4.29 16.44 4.11"/><path class="ink" style="stroke-width:1.15" d="M7.72 8.67 C7.88 8.87 8.4 9.83 8.67 9.87 C8.94 9.9 9.13 8.84 9.36 8.9 C9.59 8.96 9.76 10.25 10.03 10.22 C10.31 10.19 10.71 8.78 10.99 8.73 C11.28 8.68 11.46 9.93 11.72 9.93 C11.98 9.93 12.29 8.67 12.55 8.72 C12.8 8.78 13.01 10.21 13.26 10.25 C13.51 10.29 13.74 8.96 14.04 8.96 C14.35 8.95 14.79 10.23 15.09 10.21 C15.39 10.2 15.72 9.09 15.84 8.87"/><path class="ink" style="stroke-width:1.15" d="M7.39 13.78 C7.52 14 7.9 15.05 8.18 15.05 C8.45 15.05 8.76 13.81 9.04 13.81 C9.31 13.81 9.58 15 9.83 15.03 C10.07 15.07 10.28 14 10.52 14.01 C10.76 14.02 11.01 15.15 11.27 15.11 C11.54 15.07 11.81 13.73 12.12 13.77 C12.43 13.8 12.82 15.29 13.11 15.33 C13.4 15.37 13.64 13.99 13.89 14 C14.14 14.01 14.37 15.36 14.62 15.38 C14.86 15.4 15.23 14.34 15.35 14.14"/><path class="ink" style="stroke-width:1.15" d="M8.58 18.66 C8.68 18.93 8.92 20.29 9.18 20.31 C9.44 20.33 9.85 18.81 10.14 18.78 C10.43 18.76 10.63 20.13 10.92 20.16 C11.2 20.18 11.57 18.95 11.87 18.93 C12.17 18.91 12.47 20.02 12.74 20.03 C13 20.04 13.36 19.16 13.49 18.99"/></svg>`,
  spiral:  `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="11" cy="11" r="7.3"/><g class="ink" stroke-width="1.05"><path d="M5.4 7.7 C8.6 8.8 12.6 12.9 14 18"/><path d="M7.8 4.6 C11.6 6.2 16 10.4 17.8 15.2"/><path d="M4.1 12.4 C6.8 13 9.4 15.4 10.4 18.2"/><path d="M13.8 4.1 C11 7.4 8.8 12.4 8.6 17.9"/></g><path class="ink" stroke-width="1.4" d="M17.9 14.3 C20.4 15.5 21 18 19.6 19.4 C18.6 20.4 19.4 21.7 21.9 21.2"/></svg>`,
  // a trophy with the quote marks engraved: a thousand lines, clearly ready
  trophy:  `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.4"><path d="M7 5.4 C4.4 5.4 4.4 9 7.2 9.4"/><path d="M17 5.4 C19.6 5.4 19.6 9 16.8 9.4"/></g><path class="ink-fill" d="M7 3.8 H17 V8.4 A5 5 0 0 1 7 8.4 Z"/><g fill="currentColor" stroke="none"><path d="M9.9 6 H11.1 V7.1 C11.1 7.9 10.7 8.4 9.9 8.7 L9.6 8 C10 7.8 10.2 7.6 10.3 7.2 H9.9 Z"/><path d="M12.9 6 H14.1 V7.1 C14.1 7.9 13.7 8.4 12.9 8.7 L12.6 8 C13 7.8 13.2 7.6 13.3 7.2 H12.9 Z"/></g><path class="ink-fill" d="M11.2 13.4 H12.8 L13.4 16.6 H10.6 Z"/><rect class="ink-fill" x="8.2" y="16.6" width="7.6" height="1.9" rx="0.8"/></svg>`,
  // homework back with an A+ and a gold star: overachiever
  aplus:   `<svg viewBox="0 0 24 24"><rect class="ink-fill" x="5" y="2.6" width="14" height="18.8" rx="1.6"/><text x="10.4" y="11" text-anchor="middle" font-size="6.2" font-weight="700" font-family="ui-monospace, Menlo, monospace" fill="currentColor">A+</text><g stroke="currentColor" stroke-width="1" fill="none"><path d="M7.4 14.2 H16.6"/><path d="M7.4 16.6 H16.6"/><path d="M7.4 19 H13"/></g><path class="ink-fill" d="M16.2 3.9 L16.9 5.3 L18.4 5.5 L17.3 6.6 L17.6 8.1 L16.2 7.4 L14.8 8.1 L15.1 6.6 L14 5.5 L15.5 5.3 Z"/></svg>`,
  // A jukebox with a lit arch, one record in its window, and a row of buttons.
  jukebox: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.4 21.4 L3.4 10.6 C3.4 5 7 1.4 12 1.4 C17.1 1.4 20.6 5 20.6 10.5 L20.7 21.4 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.2" d="M6.8 14.6 L6.8 10.6 C6.8 7 8.9 4.8 12 4.8 C15.2 4.8 17.3 7 17.3 10.5 L17.3 14.6 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.1" d="M3.8 10.8 H6.6 M5.8 5 L8 7.1 M12 1.6 V4.6 M18.3 5.1 L16.2 7.2 M20.3 10.9 H17.5"/><circle cx="12" cy="10.6" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10.6" r="0.7" fill="currentColor" stroke="none"/><circle cx="6.8" cy="18" r="0.95" fill="currentColor" stroke="none"/><circle cx="10.2" cy="17.9" r="0.95" fill="currentColor" stroke="none"/><circle cx="13.8" cy="18" r="0.95" fill="currentColor" stroke="none"/><circle cx="17.2" cy="17.9" r="0.95" fill="currentColor" stroke="none"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="2.2" d="M5 22.4 H7 M17.2 22.4 H19.2"/></svg>`,
  // three hearts holding a shape together: cardigan, betty, august. The hearts are the big thing
  // and only a short link runs between each pair
  trihearts:`<svg viewBox="0 0 24 24"><g transform="translate(12 6.1) rotate(-4)"><path class="ink-fill" d="M0.1 4.1 C-2.3 2.5 -4.3 0.8 -4.2 -1.4 C-4.1 -3.8 -1.2 -4.3 0 -1.9 C1.3 -4.4 4.1 -3.7 4.1 -1.3 C4.1 0.9 2.2 2.6 0.1 4.1 Z"/></g><g transform="translate(6.4 17.4) rotate(-7)"><path class="ink-fill" d="M0.1 4.1 C-2.3 2.5 -4.3 0.8 -4.2 -1.4 C-4.1 -3.8 -1.2 -4.3 0 -1.9 C1.3 -4.4 4.1 -3.7 4.1 -1.3 C4.1 0.9 2.2 2.6 0.1 4.1 Z"/></g><g transform="translate(17.7 17.2) rotate(6)"><path class="ink-fill" d="M0.1 4.1 C-2.3 2.5 -4.3 0.8 -4.2 -1.4 C-4.1 -3.8 -1.2 -4.3 0 -1.9 C1.3 -4.4 4.1 -3.7 4.1 -1.3 C4.1 0.9 2.2 2.6 0.1 4.1 Z"/></g><path class="ink" d="M9 9.7 L7.9 12.3"/><path class="ink" d="M14.9 9.5 L16.2 12.1"/><path class="ink" d="M10.9 17 L13.2 16.9"/></svg>`,
  // a bee looping the page: three in a row, all Bs
  bee: `<svg viewBox="0 0 24 24"><g class="ink" fill="none" stroke-width="1.5"><ellipse cx="6.2" cy="9.2" rx="4" ry="2.4" transform="rotate(-38 6.2 9.2)"/><ellipse cx="17.8" cy="9.2" rx="4" ry="2.4" transform="rotate(38 17.8 9.2)"/></g><g class="ink" stroke-width="1.4"><path d="M10.4 3.6 L8.8 1.6"/><path d="M13.6 3.6 L15.2 1.6"/></g><g fill="currentColor" stroke="none"><circle cx="8.6" cy="1.4" r="0.95"/><circle cx="15.4" cy="1.4" r="0.95"/></g><circle class="ink-fill" cx="12" cy="5.6" r="2.8"/><ellipse class="ink-fill" cx="12" cy="14.8" rx="4.7" ry="6.2"/><g class="ink" stroke-width="2.3" stroke-linecap="round"><path d="M8 13.2 H16"/><path d="M8.4 17.2 H15.6"/></g></svg>`,
  // a bow at full draw: the first challenge, defeated
  bow:     `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.7" d="M6.4 3.4 C13.4 7.4 13.4 16.6 6.4 20.6"/><path class="ink" stroke-width="1" d="M6.4 3.4 L10.2 12 L6.4 20.6"/><path class="ink" stroke-width="1.4" d="M10.2 12 H19.4"/><path class="ink-fill" d="M19 10.7 L22.4 12 L19 13.3 Z"/><g class="ink" stroke-width="1.1"><path d="M10.3 11.9 L8.8 10.5"/><path d="M10.3 12.1 L8.8 13.5"/></g></svg>`,
  // an alchemist's flask, mid-transmutation: turned every trial to gold
  bigcrown: `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.9" stroke-linejoin="round" d="M2.2 17 L2.8 8.4 L5.1 12.4 L7.4 5.6 L9.7 11.2 L12 2.8 L14.3 11.2 L16.6 5.6 L18.9 12.4 L21.2 8.4 L21.8 17 Z"/><rect class="ink-fill" x="2.4" y="17" width="19.2" height="4.4" rx="1"/><path d="M12 17.6 L14 19.2 L12 20.8 L10 19.2 Z" fill="currentColor" stroke="none"/></svg>`,
  // thirteen challenges beaten, drawn as what that leaves in your hand: a ring of keys, each one
  // cut differently, and still shiny. A diamond ring was Still Bejeweled's object already
  rings:   `<svg viewBox="0 0 24 24"><circle class="ink" stroke-width="1.6" cx="7.2" cy="6.4" r="4.2"/><g transform="translate(6.6 10.6) rotate(12)"><circle class="ink-fill" stroke-width="1.4" cx="0" cy="1.8" r="1.8"/><path class="ink" stroke-width="1.5" d="M0 3.6 V9.4 M0 7.2 H-1.4 M0 8.8 H-1.1"/></g><g transform="translate(9.6 10) rotate(-14)"><path class="ink-fill" stroke-width="1.4" d="M-1.8 0.4 H1.8 L1.6 3.4 H-1.6 Z"/><path class="ink" stroke-width="1.6" d="M0 3.4 V11 M0 8 H1.6 M0 9.6 H1.2 M0 11 H1.5"/></g><g transform="translate(11 8.2) rotate(-44)"><circle class="ink-fill" stroke-width="1.4" cx="0" cy="2" r="2.1"/><circle cx="0" cy="2" r="0.6" fill="currentColor" stroke="none"/><path class="ink" stroke-width="1.6" d="M0 4.1 V12.2 M0 9.6 H1.5 M0 11.1 H1.8"/></g><path class="ink" stroke-width="1.1" d="M19.4 2 V5.4 M17.7 3.7 H21.1"/><path class="ink" stroke-width="0.9" d="M21.2 8.4 V10 M20.4 9.2 H22"/></svg>`,
  // every draft it took: a wire wastepaper bin with one crumpled page in its rim, one missed on
  // the floor and one in the air. A crumpled ball on its own read as a basketball
  crumple: `<svg class="fine" viewBox="0 0 24 24"><path class="ink-fill" d="M3.4 9.8 L4.8 20.4 C5 21.4 14.6 21.4 14.8 20.4 L16.2 9.8"/><ellipse class="ink" stroke-width="1.5" cx="9.8" cy="9.8" rx="6.4" ry="1.8"/><g class="ink" stroke-width="0.8" opacity="0.45"><path d="M5.6 12.6 L12.6 20.8 M9 12 L14.6 18.4 M4.4 15 L9 20.9 M14 12.6 L7 20.8 M10.6 12 L5 18.4 M15.2 15 L10.6 20.9"/></g><path class="ink-fill" stroke-width="1.3" d="M7.2 9.4 L7.8 7 L10.2 6.2 L12.2 7.6 L12.2 9.6"/><path class="ink" stroke-width="0.8" opacity="0.6" d="M8.6 8.4 L10.2 8.8 L10.8 7.2"/><path class="ink-fill" stroke-width="1.4" d="M16.8 19.4 L17.6 17.2 L19.8 16.6 L21.6 18 L21.2 20.6 L18.8 21.4 L17.2 20.8 Z"/><path class="ink" stroke-width="0.8" opacity="0.6" d="M18 18.4 L19.6 19.2 L20.2 17.4 M19.6 19.2 L19.2 21"/><path class="ink-fill" stroke-width="1.3" d="M18.4 3.6 L19.2 2.2 L20.8 2.2 L21.6 3.6 L21 5.2 L19.2 5.2 Z"/><path class="ink" stroke-width="0.9" stroke-dasharray="0.1 1.6" d="M18.2 6.4 C17 7.4 16.2 8.2 15.6 9"/></svg>`,
  // a map with the pin finally placed: a place in this world
  map:     `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3 6.4 L9 4.6 L15 6.4 L21 4.6 V17.6 L15 19.4 L9 17.6 L3 19.4 Z"/><g class="ink" stroke-width="1"><path d="M9 4.6 V17.6"/><path d="M15 6.4 V19.4"/></g><path d="M5.2 15.4 C7.2 12.4 10.4 14.6 12.4 10.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="1.8 1.6" stroke-linecap="round"/><path class="ink-fill" d="M17.4 4.3 C19.3 4.3 20.7 5.7 20.7 7.4 C20.7 9.5 17.4 12.4 17.4 12.4 C17.4 12.4 14.1 9.5 14.1 7.4 C14.1 5.7 15.5 4.3 17.4 4.3 Z"/><circle cx="17.4" cy="7.3" r="1.05" fill="var(--paper)" stroke="none"/></svg>`,
  // a butterfly: these walls fell, and everything changed
  butterfly:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.1"><path d="M11.4 9.4 C10.6 7.8 9.6 6.8 8.4 6.4"/><path d="M12.6 9.4 C13.4 7.8 14.4 6.8 15.6 6.4"/></g><path class="ink-fill" d="M10.9 11 C8.6 7.6 4.6 6.6 2.9 8.9 C1.6 10.7 3.2 13.2 6.4 13.6 C4 14.3 3.4 16.6 5 18.2 C6.8 20 9.8 18.8 10.9 15.4 Z"/><path class="ink-fill" d="M13.1 11 C15.4 7.6 19.4 6.6 21.1 8.9 C22.4 10.7 20.8 13.2 17.6 13.6 C20 14.3 20.6 16.6 19 18.2 C17.2 20 14.2 18.8 13.1 15.4 Z"/><ellipse cx="12" cy="13" rx="1.15" ry="3.5" fill="currentColor" stroke="none"/><g class="shine" fill="var(--paper)" stroke="none"><circle cx="6.2" cy="10.6" r="0.9"/><circle cx="17.8" cy="10.6" r="0.9"/></g></svg>`,
  // a stack of gold worth panning for: gold rush
  coins: `<svg viewBox="0 0 24 24"><g class="ink" fill="none" stroke-width="1.7"><path d="M8.816 17.828 A5 5 0 1 1 7.66 9.444"/><path d="M14.559 17.458 A5.3 5.3 0 1 1 13.333 8.264"/><circle cx="17.4" cy="12.4" r="5.8" stroke-width="1.9"/></g><path d="M17.4 8.6 L18.4 11.03 L21.01 11.23 L19.02 12.93 L19.63 15.47 L17.4 14.1 L15.17 15.47 L15.78 12.93 L13.79 11.23 L16.4 11.03 Z" fill="currentColor" stroke="none"/><path d="M20.8 1.8 L21.5 3.6 L23.3 4.3 L21.5 5 L20.8 6.8 L20.1 5 L18.3 4.3 L20.1 3.6 Z" fill="currentColor" stroke="none"/></svg>`,
  // all twelve perfected: a constellation in the shape of a heart, the stars all different
  // sizes and the lines between them dotted the way star charts draw them
  constellation: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.1" stroke-dasharray="1.3 1.5" opacity="0.75" d="M12 8.8 L7.2 4.8 L3.4 9.2 L6.6 15.4 L12 20.6 L17.6 15 L20.6 8.6 L16.4 4.6 Z"/><g fill="currentColor" stroke="none"><path d="M7.2 1.8 L8.1 3.9 L10.2 4.8 L8.1 5.7 L7.2 7.8 L6.3 5.7 L4.2 4.8 L6.3 3.9 Z"/><path d="M12 6.9 L12.6 8.2 L13.9 8.8 L12.6 9.4 L12 10.7 L11.4 9.4 L10.1 8.8 L11.4 8.2 Z"/><path d="M3.4 7.7 L3.9 8.7 L4.9 9.2 L3.9 9.7 L3.4 10.7 L2.9 9.7 L1.9 9.2 L2.9 8.7 Z"/><path d="M6.6 14.1 L7.1 14.9 L7.9 15.4 L7.1 15.9 L6.6 16.7 L6.1 15.9 L5.3 15.4 L6.1 14.9 Z"/><path d="M12 17.8 L12.85 19.75 L14.8 20.6 L12.85 21.45 L12 23.4 L11.15 21.45 L9.2 20.6 L11.15 19.75 Z"/><path d="M17.6 13.8 L18.1 14.5 L18.8 15 L18.1 15.5 L17.6 16.2 L17.1 15.5 L16.4 15 L17.1 14.5 Z"/><path d="M20.6 6.4 L21.3 7.9 L22.8 8.6 L21.3 9.3 L20.6 10.8 L19.9 9.3 L18.4 8.6 L19.9 7.9 Z"/><path d="M16.4 3.4 L16.9 4.1 L17.6 4.6 L16.9 5.1 L16.4 5.8 L15.9 5.1 L15.2 4.6 L15.9 4.1 Z"/></g></svg>`,
  // a peak mirrored in still water: the lakes
  lake:    `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.6 11.8 L9.6 4.2 L12.8 9 L15 5.8 L19.4 11.8 Z"/><path d="M8.5 5.9 L9.6 4.2 L10.7 5.9 Z" fill="var(--paper)" stroke="none"/><path class="ink" stroke-width="1.5" d="M2.6 12.9 H21.4"/><path class="ink-fill" opacity="0.45" d="M5.4 14 L9.6 19.8 L12.6 15.6 L14.6 18.2 L18.6 14 Z"/><g class="ink" stroke-width="1" opacity="0.5"><path d="M4.6 15.6 H7.8"/><path d="M16 17 H19.4"/></g></svg>`,
  // an anchor set: stayed, stayed, stayed
  anchor:  `<svg viewBox="0 0 24 24"><circle cx="12" cy="4.1" r="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><rect class="ink-fill" x="8" y="6.9" width="8" height="1.8" rx="0.9"/><path class="ink" stroke-width="1.7" d="M12 5.6 V18"/><path class="ink" stroke-width="1.7" fill="none" d="M4.6 13.2 C4.6 17.6 7.8 20.4 12 20.4 C16.2 20.4 19.4 17.6 19.4 13.2"/><path class="ink-fill" d="M4.9 12.2 L2.8 14.6 L6.2 15 Z"/><path class="ink-fill" d="M19.1 12.2 L21.2 14.6 L17.8 15 Z"/></svg>`,

  /* ---- Challenge flourish charms (win the hard way) ---- */
  // the horned impostor caught and screwed down under the lid of a jam jar, every single time
  nosign:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6 2.4 H18 V5.6 H6 Z"/><path class="ink-fill" d="M7 5.8 C6.8 7.4 4.6 7.8 4.6 10 V19.6 C4.6 21 5.4 21.8 6.8 21.8 H17.2 C18.6 21.8 19.4 21 19.4 19.6 V10 C19.4 7.8 17.2 7.4 17 5.8"/><circle cx="12" cy="15.6" r="3.9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8.2 14 C7 12.6 6.8 11 7.4 9.2 C8.4 10.6 9.6 11 11 11.4 Z" fill="currentColor"/><path d="M15.8 14 C17 12.6 17.2 11 16.6 9.4 C15.6 10.6 14.4 11 13 11.4 Z" fill="currentColor"/><circle cx="10.5" cy="15.2" r="0.75" fill="currentColor"/><circle cx="13.5" cy="15.2" r="0.75" fill="currentColor"/><path d="M10.6 17.6 C11.4 17 12.6 17 13.4 17.6" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  // the horned impostor made into a fishing lure, a barbed hook under it: the very first bait
  // swallowed whole
  hooked:`<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" d="M9.4 1.5 V5"/><circle class="ink-fill" cx="9.4" cy="10.2" r="4.8"/><path fill="currentColor" d="M5.4 7.2 C3.8 6 3 4.4 3.2 2.8 C4.2 4.4 5.6 5.2 7.2 5.8 Z"/><path fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" d="M5.4 7.2 C3.8 6 3 4.4 3.2 2.8 C4.2 4.4 5.6 5.2 7.2 5.8 Z"/><path fill="currentColor" d="M11.7 5.8 C13.3 5.2 14.6 4.4 15.7 2.8 C15.9 4.4 15.1 6 13.5 7.2 Z"/><path fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" d="M11.7 5.8 C13.3 5.2 14.6 4.4 15.7 2.8 C15.9 4.4 15.1 6 13.5 7.2 Z"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M7 8.8 L8.2 10.1 M11.8 8.8 L10.6 10.1"/><path fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" d="M7.6 12.5 C8.8 13.5 10.4 13.3 11.6 12"/><path class="ink" d="M9.4 15.2 V17 C9.4 23.6 19.8 23.6 19.8 16.8 V9.6 L16.4 14.2"/></svg>`,
  // one golden thread pulled through every line on the page
  thread:  `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.2" opacity="0.5"><path d="M3.6 7.4 H20.4"/><path d="M3.6 12.2 H20.4"/><path d="M3.6 17 H20.4"/></g><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M4.6 21.4 C9.8 19.8 5.6 15.4 9.6 13 C13.2 10.8 10.6 8.6 14 6.4"/><path class="ink-fill" stroke-width="0.9" d="M13.5 7.7 L19.3 1.9 C20.3 2.5 20.7 3.5 20.2 4.6 L14.6 8.8 Z"/><circle cx="19.2" cy="3.3" r="0.7" fill="var(--paper)" stroke="none"/></svg>`,
  // every answer before the door turned: a pawn with its opening double step marked out ahead
  // of it, the one move that goes two squares and only on the first go. The revolving door
  // seen from above read as a crosshair
  twosteps:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="0.9" opacity="0.4"><rect x="7.6" y="1.8" width="8.8" height="4.6"/><rect x="7.6" y="6.4" width="8.8" height="4.6"/></g><path class="ink" stroke-width="1.3" stroke-dasharray="1.4 1.3" d="M12 10.2 V4.4"/><path class="ink" stroke-width="1.4" d="M10 5.4 L12 3.2 L14 5.4"/><circle class="ink-fill" cx="12" cy="13.4" r="2.4"/><path class="ink" stroke-width="1.4" d="M9.6 16.2 H14.4"/><path class="ink-fill" d="M10.4 16.2 C10.4 18 9.6 19.2 8.2 19.9 H15.8 C14.4 19.2 13.6 18 13.6 16.2"/><rect class="ink-fill" x="6.8" y="19.9" width="10.4" height="2" rx="0.8"/></svg>`,
  // every brick where it was left, the heart kept safe behind
  wall:    `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.4 21 V10.2 H6.6 V7.6 H9.8 V10.2 H14.2 V7.6 H17.4 V10.2 H20.6 V21 Z"/><g stroke="currentColor" stroke-width="1" fill="none"><path d="M3.4 13.8 H20.6"/><path d="M3.4 17.4 H20.6"/><path d="M8.6 10.4 V13.8"/><path d="M15.4 10.4 V13.8"/><path d="M6 13.8 V17.4"/><path d="M12 13.8 V17.4"/><path d="M18 13.8 V17.4"/><path d="M9 17.4 V21"/><path d="M15 17.4 V21"/></g><path class="ink-fill" d="M12 5.9 C9.7 4.2 10.4 1.9 12 3 C13.6 1.9 14.3 4.2 12 5.9 Z"/></svg>`,
  // a single-digit sliver left on the watch, and still every page fell
  stopwatch:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="10.6" y="1.6" width="2.8" height="2.6" rx="0.6"/><path class="ink" stroke-width="1.4" d="M17.8 6.2 L19.4 4.6"/><circle class="ink-fill" cx="12" cy="13.4" r="8.2"/><path class="ink-fill" stroke-width="0.9" d="M12 13.4 V7 A6.4 6.4 0 0 1 15.2 7.9 Z"/><g class="ink" stroke-width="1"><path d="M12 18.6 V19.8"/><path d="M7.2 13.4 H6"/><path d="M16.8 13.4 H18"/></g><path class="ink" stroke-width="1.5" d="M12 13.4 L14.7 8.4"/><circle cx="12" cy="13.4" r="0.8" fill="currentColor" stroke="none"/></svg>`,
  // the sea held open: a big wave and a smaller one curling toward each other, kept back from the
  // dry floor between them. No dashes on the floor: they turned it into a road on a map
  partedsea:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.5 21.6 V12 C2.2 6 6 2.2 10.4 2.6 C13.8 3 14.8 6.8 12.4 8 C10.8 8.6 9.8 7.4 10.6 6.2 C8 6.6 6.9 9.4 7 12.6 C7.2 16 8.2 19 10 21.6 Z"/><path class="ink-fill" d="M22.5 21.6 V14.8 C22 11.4 19.6 9.4 17.2 10.2 C15 11 15.4 14 17.6 13.6 C18.9 14 19 15.8 18.6 17.4 C18.2 19.2 17.2 20.4 16 21.6 Z"/><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M4.2 18.8 C3.7 14 4.2 9.4 7 6"/></svg>`,
  // the tape worn soft from singing every word along
  cassette:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="2.6" y="4.8" width="18.8" height="14.4" rx="1.6"/><rect x="5.8" y="7.6" width="12.4" height="5.6" rx="2.8" fill="none" stroke="currentColor" stroke-width="1.2"/><g class="ink" stroke-width="1.2" fill="none"><circle cx="8.9" cy="10.4" r="1.7"/><circle cx="15.1" cy="10.4" r="1.7"/><path d="M10.6 10.4 H13.4"/></g><path d="M8.4 16.3 L9.3 19.2 H14.7 L15.6 16.3 Z" fill="none" stroke="currentColor" stroke-width="1.2"/><g fill="currentColor" stroke="none"><circle cx="4.5" cy="6.6" r="0.7"/><circle cx="19.5" cy="6.6" r="0.7"/></g></svg>`,
  // two cherries off one stem, both songs on every page
  cherries:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.4" fill="none"><path d="M12.6 3 C10.2 6.2 8.6 9.6 8.1 13.2"/><path d="M12.6 3 C14.2 6.6 15.1 10 15.3 13.6"/></g><ellipse class="ink-fill" cx="15.5" cy="4.3" rx="2.6" ry="1.1" transform="rotate(26 15.5 4.3)"/><circle class="ink-fill" cx="7.8" cy="16.2" r="3.2"/><circle class="ink-fill" cx="15.6" cy="16.6" r="3.2"/><g class="shine" fill="var(--paper)" stroke="none"><circle cx="6.7" cy="15.1" r="0.8"/><circle cx="14.5" cy="15.5" r="0.8"/></g></svg>`,

  /* ---- The last of the stand-ins, drawn properly ---- */
  // Manhattan cut to three buildings you can name, the Empire State, a Chrysler crown and a
  // squat block, with one seagull: welcome to New York
  skyline: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.7" d="M1.8 20.8 H22.2"/><path class="ink-fill" d="M3.8 20.8 V13 H8.4 V20.8"/><path class="ink-fill" d="M10 20.8 V11 H10.8 V8.6 H11.4 V6 H12.6 V8.6 H13.2 V11 H14 V20.8"/><path class="ink" stroke-width="1.2" d="M12 6 V2.2"/><path class="ink-fill" d="M15.6 20.8 V10 L17.7 7.2 L19.8 10 V20.8"/><path class="ink" stroke-width="1" d="M17.7 7.2 V5.2"/><g fill="currentColor"><rect x="5" y="14.6" width="0.9" height="1.2"/><rect x="6.6" y="14.6" width="0.9" height="1.2"/><rect x="5" y="17.2" width="0.9" height="1.2"/><rect x="11.5" y="13" width="1" height="1.3"/><rect x="11.5" y="16" width="1" height="1.3"/><rect x="17.2" y="12.2" width="1" height="1.2"/></g><path class="ink" stroke-width="1.05" d="M16.4 3.6 C17.1 2.8 17.8 2.8 18.4 3.6 C19 2.8 19.8 2.8 20.6 3.5"/></svg>`,
  // the banjo that carries "Mean". The neck is laid in first so the drum's paper head covers
  // where it runs under the pot.
  banjo:   `<svg viewBox="0 0 24 24"><g transform="rotate(32 9.2 16.2)"><path class="ink-fill" d="M6.6 2.6 V0.9 a1 1 0 0 1 1 -1 H10.8 a1 1 0 0 1 1 1 V2.6 Z"/><g class="ink" stroke-width="1"><path d="M6.6 0.5 H5.9"/><path d="M11.8 0.5 H12.5"/></g><g fill="currentColor" stroke="none"><circle cx="5.5" cy="0.5" r="0.75"/><circle cx="12.9" cy="0.5" r="0.75"/></g><rect class="ink-fill" x="7.5" y="2.6" width="3.4" height="10.4"/><g class="ink" stroke-width="0.95" opacity="0.6"><path d="M7.5 5.2 H10.9"/><path d="M7.5 7.6 H10.9"/><path d="M7.5 10 H10.9"/></g></g><circle class="ink-fill" cx="9.2" cy="16.2" r="6"/><circle cx="9.2" cy="16.2" r="4.1" fill="var(--paper)" stroke="currentColor" stroke-width="1.1"/><rect class="ink-fill" x="8.1" y="18.5" width="2.2" height="1.6" rx="0.5"/></svg>`,
  // a pocket compass, needle steady: every board on the map, walked
  compass: `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="12" cy="12.4" r="8.6"/><circle cx="12" cy="12.4" r="6.6" fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.6"/><path d="M12 6.2 L13.7 12.4 L10.3 12.4 Z" fill="currentColor" stroke="none"/><path class="ink" stroke-width="1.1" d="M12 18.6 L13.7 12.4 L10.3 12.4 Z"/><circle cx="12" cy="12.4" r="0.95" fill="var(--paper)" stroke="currentColor" stroke-width="0.9"/><path class="ink" stroke-width="1.3" fill="none" d="M10.5 3.9 A1.55 1.55 0 1 1 13.5 3.9"/></svg>`,
  // feet in the swing over the creek. The water underneath is doing real work: without it
  // two ropes and a plank read as a table.
  swing:   `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="2.2" fill="none" d="M1.4 5.6 C6.2 3.2 14.6 4 22.6 2.2"/><path class="ink" stroke-width="1.2" fill="none" d="M17.8 3.5 C18.8 2.3 19.8 1.9 21 1.9"/><g class="ink-fill"><ellipse cx="5" cy="7.6" rx="2.1" ry="0.9" transform="rotate(66 5 7.6)"/><ellipse cx="19.8" cy="5" rx="1.9" ry="0.8" transform="rotate(52 19.8 5)"/></g><g transform="rotate(-8 12 4.6)"><g class="ink" stroke-width="1.15" fill="none"><path d="M9 5 L9.7 14.4"/><path d="M15 4.6 L14.3 14.4"/></g><rect class="ink-fill" x="8.1" y="14.4" width="7.8" height="2.4" rx="0.8"/></g><g class="ink" stroke-width="1.3" fill="none" opacity="0.75"><path d="M2.4 20 C4.6 18.6 6.6 21 8.8 19.6 C11 18.2 13 20.6 15.2 19.2 C17.4 17.8 19.4 20.2 21.6 18.8"/><path d="M3.6 22.6 C5.8 21.2 7.8 23.6 10 22.2 C12.2 20.8 14.2 23.2 16.4 21.8"/></g></svg>`,
  // A tied friendship bracelet: two round beads, three cubes, a heart on the middle cube. Every line is at the weight the page really draws.
  tiedbracelet: `<svg viewBox="0 0 24 24"><path class="ink" d="M9.4 5 C5.4 5.8 3.2 8 3 11 M14.6 5 C18.6 5.8 20.8 8 21 11"/><path class="ink" d="M9.2 2.2 L14.6 5.4 M14.9 2.4 L9.4 5.4"/><circle class="ink-fill" cx="3.4" cy="12.7" r="1.7"/><circle class="ink-fill" cx="20.6" cy="12.5" r="1.7"/><rect class="ink-fill" x="-2.4" y="-2.4" width="4.8" height="4.8" rx="0.8" transform="translate(6.2 16.8) rotate(30)"/><rect class="ink-fill" x="-2.6" y="-2.6" width="5.2" height="5.2" rx="0.8" transform="translate(12 19) rotate(-2)"/><rect class="ink-fill" x="-2.4" y="-2.4" width="4.8" height="4.8" rx="0.8" transform="translate(17.9 16.6) rotate(-29)"/><path fill="currentColor" d="M12 20.6 C10.8 19.8 10.3 19 10.5 18.3 C10.8 17.6 11.7 17.6 12 18.3 C12.3 17.6 13.2 17.6 13.5 18.3 C13.7 19 13.2 19.8 12 20.6 Z"/></svg>`,
  // your first Custom run: Form 13 itself, a line per lever with a pair of bubbles beside it and
  // one of each pair inked in. Three sliders with knobs was every settings screen ever made
  levers:  `<svg viewBox="0 0 24 24"><g transform="rotate(-2.5 12 12)"><rect class="ink-fill" x="3.2" y="2.4" width="17.6" height="19.2" rx="1"/><path class="ink" stroke-width="1.8" d="M5.8 5.8 C7 4.8 8 6.6 9.2 5.6 C10.2 4.8 11.2 6.4 12.6 5.6"/><g class="ink" stroke-width="1.1" opacity="0.6"><path d="M5.8 9.8 H10.4"/><path d="M5.8 13.6 H9.8"/><path d="M5.8 17.4 H10.8"/></g><g class="ink" stroke-width="0.95"><circle cx="18" cy="9.8" r="1.2"/><circle cx="13.6" cy="13.6" r="1.2"/><circle cx="18" cy="17.4" r="1.2"/></g><g fill="currentColor" stroke="none"><ellipse cx="13.7" cy="9.7" rx="1.55" ry="1.4"/><ellipse cx="17.9" cy="13.7" rx="1.4" ry="1.5"/><ellipse cx="13.7" cy="17.3" rx="1.6" ry="1.35"/></g></g></svg>`,
  // One admission pass on a ribbon loop, a star punched in it.
  neckpass: `<svg viewBox="0 0 24 24"><g transform="rotate(6 12 3)"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.9" d="M11.2 11.2 C10.6 8.4 7 6 6.8 3.6 C6.7 1.6 8.8 1.1 11.8 1.1 C14.8 1 16.9 1.4 16.9 3.4 C16.9 5.8 13.4 8.2 12.9 11.1"/><path class="ink-fill" d="M7 8.9 L17 8.7 C18 8.7 18.4 9.2 18.4 10 L18.8 21.2 C18.8 22.1 18.3 22.6 17.4 22.6 L6.6 22.8 C5.7 22.8 5.2 22.3 5.2 21.5 L5.6 10.3 C5.6 9.4 6.1 8.9 7 8.9 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.7" d="M9.6 11.6 L14.4 11.5"/><g transform="translate(12.1 17.3) rotate(-3)"><path fill="currentColor" stroke="none" d="M0 -3.7 L1.1 -1.2 L3.8 -0.9 L1.8 0.9 L2.4 3.5 L0.1 2.2 L-2.3 3.6 L-1.8 0.9 L-3.7 -0.8 L-1 -1.2 Z"/></g></g></svg>`,
  // five modes filed: a card-catalogue drawer pulled out, index cards standing in it with their tabs
  // staggered and a label frame on the front. Each card is drawn only where it shows above the
  // one in front of it
  presetbox:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.3"><path d="M5.6 7.6 V6 H7.2 V4.2 H10.6 V6 H18.2 V7.6"/><path d="M5.2 9.8 V7.8 H11.2 V6.3 H14.6 V7.8 H18.8 V9.8"/><path d="M4.6 11.4 V9.8 H14 V8.4 H17.4 V9.8 H19.4 V11.4"/></g><rect class="ink-fill" x="2.4" y="11.4" width="19.2" height="9.8" rx="0.9"/><path class="ink" stroke-width="1.2" d="M7.4 14 H16.6 V18.4 H7.4 Z M7.4 14 L6.6 13.2 M16.6 14 L17.4 13.2"/><path class="ink" stroke-width="1.4" d="M9 16.4 C9.8 15.4 10.6 17.2 11.4 16.2 C12.2 15.2 13 17 13.8 16 C14.4 15.4 14.8 16.4 15.2 16.2"/></svg>`,
  // one unbroken loop, a run with no last page. The stroke closes on itself: an end left showing
  // at the crossing reads as a slip of the pen. Drawn without the ink class, whose width would
  // win over the heavier line this needs
  infinity:`<svg viewBox="0 0 24 24"><path d="M11.9 14.4 C11.3 13.7 10.6 13 10 12.3 C8.7 10.7 7.4 9.9 5.9 9.9 C3.4 9.9 1.9 11.9 1.9 14.2 C1.9 16.7 3.5 18.6 5.9 18.6 C9.2 18.6 10.6 16 11.9 14.1 C13.3 12 14.7 9.7 17.7 9.7 C20.4 9.7 22.1 11.8 22.1 14.2 C22.1 16.7 20.4 18.7 17.9 18.7 C15.2 18.7 13.5 16.4 11.9 14.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.6 1.6 C19.95 3.55 20.65 4.25 22.36 4.6 C20.65 4.95 19.95 5.65 19.6 7.6 C19.25 5.65 18.55 4.95 16.84 4.6 C18.55 4.25 19.25 3.55 19.6 1.6 Z" fill="currentColor"/></svg>`,
  // the wax pressed at last, the nib's own shape sunk into it
  waxpress:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M19.3 12 Q21.02 14.65 18.14 15.95 Q18.16 19.1 15.03 18.64 Q13.34 21.3 10.96 19.23 Q8.09 20.55 7.22 17.52 Q4.09 17.08 4.99 14.06 Q2.6 12 4.99 9.94 Q4.09 6.92 7.22 6.48 Q8.09 3.45 10.96 4.77 Q13.34 2.7 15.03 5.36 Q18.16 4.9 18.14 8.05 Q21.02 9.35 19.3 12 Z"/><path class="ink-fill" d="M12 7 L15 12.6 L12 17.4 L9 12.6 Z"/><circle cx="12" cy="11.5" r="1" fill="var(--paper)" stroke="none"/><path class="ink" stroke-width="1.1" d="M12 12.7 V16.6"/><g fill="currentColor" stroke="none" opacity="0.45"><circle cx="6.9" cy="9.6" r="0.5"/><circle cx="17.2" cy="15.2" r="0.45"/></g></svg>`,
  // a pleated prize rosette, one skill taken all the way
  rosette: `<svg viewBox="0 0 24 24"><g class="ink-fill"><path d="M10.4 16 L8.4 21.6 L10.4 21 L11.6 16.4 Z"/><path d="M13.6 16 L15.6 21.6 L13.6 21 L12.4 16.4 Z"/></g><circle class="ink-fill" cx="12" cy="10" r="6.6"/><g class="ink" stroke-width="0.85" opacity="0.55"><path d="M12 3.6 V6.4"/><path d="M16.4 5.6 L14.5 7.5"/><path d="M18.4 10 H15.6"/><path d="M16.4 14.4 L14.5 12.5"/><path d="M12 16.4 V13.6"/><path d="M7.6 14.4 L9.5 12.5"/><path d="M5.6 10 H8.4"/><path d="M7.6 5.6 L9.5 7.5"/></g><circle cx="12" cy="10" r="3.5" fill="var(--paper)" stroke="currentColor" stroke-width="0.9" opacity="0.6"/><path d="M12 7.5 L12.68 9.07 L14.38 9.23 L13.09 10.36 L13.47 12.02 L12 11.15 L10.53 12.02 L10.91 10.36 L9.62 9.23 L11.32 9.07 Z" fill="currentColor" stroke="none"/></svg>`,
  // A desk nameplate, a long low wedge with a name written on it and a screw at each end.
  nameplate: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.4 8.8 L18.4 7.8 L20.2 16.2 L0.9 17.4 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.5" d="M18.4 7.8 L23.2 13.4 L20.2 16.2"/><circle cx="3.9" cy="13.4" r="0.75" fill="currentColor" stroke="none"/><circle cx="17.8" cy="12.6" r="0.75" fill="currentColor" stroke="none"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.3" d="M5.8 14.8 C7.6 13.4 8.7 10.8 8.1 10.6 C7.3 10.6 7.1 14.4 7.9 14.4 C8.9 14.4 9.1 12.6 9.9 12.6 C10.5 12.6 10.1 14.2 10.9 14.1 C11.7 14 11.9 12.4 12.7 12.4 C13.2 12.4 12.9 13.8 13.6 13.7 C14.2 13.6 14.8 12.6 15.5 12.4"/></svg>`,

  /* ---- The top rungs of the difficulty, album, Custom and guest ladders ---- */
  // the cage with its middle bars sprung: tame and gentle until the circus life made her
  // mean. The gap is the whole mark, so nothing is drawn inside it.
  cage:    `<svg viewBox="0 0 24 24"><circle cx="12" cy="2.3" r="1.3" fill="none" stroke="currentColor" stroke-width="1.1"/><path class="ink" stroke-width="1.1" d="M12 3.6 V5.2"/><path class="ink-fill" fill="none" d="M7 19.5 V12.4 C7 8.5 9.2 5.2 12 5.2 C14.8 5.2 17 8.5 17 12.4 V19.5"/><g class="ink" stroke-width="1.1" fill="none"><path d="M9.4 6.6 V12.6"/><path d="M11.8 5.3 V12.6"/><path d="M14.2 6 V19.5"/><path d="M16.2 8.6 V19.5"/><path d="M7 12.6 H12.2"/><path d="M12.2 12.6 V19.5"/></g><path class="ink" stroke-width="2" d="M5.4 20 H18.6"/><circle cx="7" cy="12.8" r="0.65" fill="currentColor" stroke="none"/><g transform="rotate(-26 6.6 13.4)"><rect x="1.9" y="12.2" width="4.7" height="6.6" rx="0.5" fill="var(--paper)" stroke="currentColor" stroke-width="1.4"/><path class="ink" stroke-width="0.95" d="M3.5 12.9 V18.1 M5 12.9 V18.1"/></g><path class="ink-fill" d="M21.2 3.4 L21.7 4.6 L22.9 5.1 L21.7 5.6 L21.2 6.8 L20.7 5.6 L19.5 5.1 L20.7 4.6 Z"/></svg>`,
  // the grandmother's cameo brooch, her profile cut into it: the singer in the family, kept
  // on a pin. The beaded rim is a round-capped dashed ellipse, not thirteen little circles.
  cameo:   `<svg viewBox="0 0 24 24"><ellipse class="ink-fill" cx="12" cy="12.2" rx="6.9" ry="8.5"/><ellipse cx="12" cy="12.2" rx="6" ry="7.6" fill="none" stroke="currentColor" stroke-width="0.9" stroke-dasharray="0.1 1.7" stroke-linecap="round" stroke-opacity="0.6"/><ellipse cx="12" cy="12.2" rx="5.1" ry="6.7" fill="none" stroke="currentColor" stroke-width="0.85" stroke-opacity="0.45"/><path d="M10.2 8.2 C11.2 6.5 13.6 6.2 15.1 7.5 C16.6 8.8 16.8 10.8 16.2 12.6 C15.9 13.7 15.4 14.4 14.8 15.1 L15.1 16.4 C15.99 16.76 16.7 17.22 17.22 17.76 A6.9 8.5 0 0 1 7.08 18.16 C7.66 17.44 8.6 16.84 9.7 16.4 L10 15.2 C9.5 14.7 9.2 14.1 9.15 13.5 C8.75 13.7 8.35 13.5 8.5 13.05 C8.6 12.75 8.9 12.6 9 12.3 C8.6 12.2 8.2 11.9 8.45 11.5 L9.35 10.2 C9.4 9.5 9.7 8.8 10.2 8.2 Z" fill="currentColor" stroke="none"/></svg>`,
  // the King of Hearts, dealt face up: the album named, on the hardest clock
  kingcard:`<svg viewBox="0 0 24 24"><g transform="rotate(-7 12 12)"><rect class="ink-fill" x="4.4" y="2.6" width="15.2" height="18.8" rx="1.6"/><path class="ink" stroke-width="1.15" fill="none" d="M8.9 8.9 L9.6 5.1 L11.1 7.2 L12 4.4 L12.9 7.2 L14.4 5.1 L15.1 8.9 Z"/><path class="ink-fill" d="M12 18 C12 18 8 14.9 8 12.3 C8 11 9 10.2 10.05 10.2 C10.85 10.2 11.6 10.7 12 11.4 C12.4 10.7 13.15 10.2 13.95 10.2 C15 10.2 16 11 16 12.3 C16 14.9 12 18 12 18 Z"/><g fill="currentColor" stroke="none"><path d="M6.7 6.6 C6.7 6.6 5.3 5.5 5.3 4.7 C5.3 4.3 5.65 4.05 6 4.05 C6.3 4.05 6.55 4.25 6.7 4.5 C6.85 4.25 7.1 4.05 7.4 4.05 C7.75 4.05 8.1 4.3 8.1 4.7 C8.1 5.5 6.7 6.6 6.7 6.6 Z"/><path d="M17.3 17.4 C17.3 17.4 18.7 18.5 18.7 19.3 C18.7 19.7 18.35 19.95 18 19.95 C17.7 19.95 17.45 19.75 17.3 19.5 C17.15 19.75 16.9 19.95 16.6 19.95 C16.25 19.95 15.9 19.7 15.9 19.3 C15.9 18.5 17.3 17.4 17.3 17.4 Z"/></g></g></svg>`,
  // an album perfected in Lyricist: the typewriter, a page wound into it. The page stops at the
  // roller rather than hiding behind a paper-filled one
  manuscript:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7 8.2 V2 H17 V8.2"/><g class="ink" stroke-width="1" opacity="0.6"><path d="M8.8 4.4 H14.8"/><path d="M8.8 6.4 H13.4"/></g><rect class="ink-fill" x="3.4" y="8.2" width="17.2" height="2.9" rx="1.45"/><g fill="currentColor" stroke="none"><circle cx="2.4" cy="9.65" r="1.05"/><circle cx="21.6" cy="9.65" r="1.05"/></g><path class="ink-fill" d="M4.6 11.1 H19.4 L21.6 20.8 C21.7 21.3 21.3 21.6 20.8 21.6 H3.2 C2.7 21.6 2.3 21.3 2.4 20.8 Z"/><g fill="currentColor" stroke="none"><circle cx="6.6" cy="14.2" r="0.8"/><circle cx="9.4" cy="14.2" r="0.8"/><circle cx="12.2" cy="14.2" r="0.8"/><circle cx="15" cy="14.2" r="0.8"/><circle cx="17.6" cy="14.2" r="0.8"/><circle cx="7.8" cy="16.8" r="0.8"/><circle cx="10.6" cy="16.8" r="0.8"/><circle cx="13.4" cy="16.8" r="0.8"/><circle cx="16.2" cy="16.8" r="0.8"/></g><path class="ink" stroke-width="1.4" d="M8.4 19.4 H15.6"/></svg>`,
  // a letter out of its envelope, the salutation still in your own hand: you wrote the rules
  // this run was played by, so the note on the card is handwriting, not type
  pitchfork: `<svg viewBox="0 0 24 24"><g class="ink" fill="none" stroke-width="2" stroke-linecap="round"><path d="M5.4 3.4 V8.2 C5.4 10.4 8.3 11.6 12 11.6 C15.7 11.6 18.6 10.4 18.6 8.2 V3.4"/><path d="M12 3.2 V21.6"/></g><g fill="currentColor" stroke="none"><path d="M4.4 3.8 L5.4 1 L6.4 3.8 Z"/><path d="M11 3.6 L12 0.8 L13 3.6 Z"/><path d="M17.6 3.8 L18.6 1 L19.6 3.8 Z"/></g><path class="ink" stroke-width="2.2" stroke-linecap="round" d="M8.8 21.6 H15.2"/></svg>`,
  // the stamp that admits them, and the mark it left on the page
  handstamp:`<svg viewBox="0 0 24 24"><g transform="rotate(-8 12 10)"><path class="ink-fill" d="M8.4 4.6 C8.4 2.7 10 1.6 12 1.6 C14 1.6 15.6 2.7 15.6 4.6 C15.6 5.9 14.7 6.5 13.7 6.8 H10.3 C9.3 6.5 8.4 5.9 8.4 4.6 Z"/><rect class="ink-fill" x="10.4" y="6.6" width="3.2" height="2.9" rx="0.6"/><rect class="ink-fill" x="5.6" y="9.4" width="12.8" height="4.3" rx="1"/><path class="ink" stroke-width="1.2" d="M6.6 13.9 H17.4"/></g><path class="ink" stroke-width="1.6" d="M2.8 20.6 H21.2"/><path class="ink-fill" stroke-width="1.1" opacity="0.55" d="M17.6 14.4 L18.5 16.2 L20.5 16.5 L19.05 17.9 L19.4 19.8 L17.6 18.9 L15.8 19.8 L16.15 17.9 L14.7 16.5 L16.7 16.2 Z"/></svg>`,
  // their record, sung back off their own words: a ribbon mic with a voice either side of it
  duetmic: `<svg viewBox="0 0 24 24"><g opacity="0.85"><g class="ink-fill" stroke-width="1.3"><ellipse cx="2.5" cy="7.5" rx="1.25" ry="0.95" transform="rotate(-20 2.5 7.5)"/><ellipse cx="19.7" cy="7" rx="1.25" ry="0.95" transform="rotate(-20 19.7 7)"/></g><g class="ink" stroke-width="0.95" fill="none"><path d="M3.7 7.1 V3.2 C4.5 3.7 5.1 4.1 5.2 5"/><path d="M20.9 6.6 V2.7 C21.7 3.2 22.3 3.6 22.4 4.5"/></g></g><rect class="ink-fill" x="8.4" y="3" width="7.2" height="9.4" rx="3.2"/><g class="ink" stroke-width="0.85" opacity="0.5"><path d="M8.7 6 H15.3"/><path d="M8.5 8 H15.5"/><path d="M8.7 10 H15.3"/></g><path class="ink" stroke-width="1.2" fill="none" d="M6.7 6.6 V10.2 a5.3 5.3 0 0 0 10.6 0 V6.6"/><path class="ink" stroke-width="1.5" d="M12 15.5 V19.2"/><path class="ink-fill" d="M8.3 21.2 C8.7 19.8 9.9 19.3 12 19.3 C14.1 19.3 15.3 19.8 15.7 21.2 Z"/></svg>`,

  /* ---- Bonus games shelf ----
     Drawn off the SHELF's own furniture: the disc, the crate, the sleeve, the tape, the
     hand of cards, rather than off Taylor's. A bonus run is never ranked beside a main one,
     and its keepsakes should not look like they were.
     Two deliberate pairs sit in here, and they are pairs on purpose:
       · `ringedword` / `mask` split Spot the Slip between the catch and the speed of it.
       · `highcard` / `receipt` are the same hand played well and played badly.
     Note these render on charm surfaces as PURE OUTLINE (.charm strokes both ink and
     ink-fill and fills neither), so nothing here relies on one shape hiding another: the
     disc leaving its sleeve is a half-disc flush to the sleeve's mouth rather than a whole
     circle tucked behind it, and the fanned hand is the one place overlap is drawn on
     purpose, because a fan of cards in line art shows every card's outline anyway. Secondary
     detail is classless `stroke="currentColor"`, which is the only way to keep a hairline
     hairline once the charm rules have set every ink stroke to 1.5. ---- */
  // the first bonus run: a stapled zine off the shelf, closed, its cover torn along the top the
  // way the shelf's covers are, a cut-out star stuck on the front. An open book was Next Chapter's
  openzine: `<svg viewBox="0 0 24 24"><g transform="rotate(-4 12 12)"><path class="ink" stroke-width="1.1" d="M20.2 5.4 V21.6 H7.2"/><path class="ink-fill" d="M5 4.4 L7 3.4 L8.6 4.6 L10.6 3.2 L12.4 4.4 L14.6 3 L16.4 4.2 L18.6 3.2 V20.4 H5 Z"/><path class="ink" stroke-width="1" opacity="0.55" d="M7 4 V20.2"/><g class="ink" stroke-width="1.6"><path d="M6 7.6 H8"/><path d="M6 16.4 H8"/></g><path class="ink-fill" stroke-width="1.4" d="M13 7.4 L14.2 10.2 L17.2 10.4 L14.9 12.3 L15.7 15.3 L13 13.6 L10.4 15.4 L11.1 12.4 L8.8 10.6 L11.8 10.3 Z"/><path class="ink" stroke-width="1.2" opacity="0.6" d="M10 17.8 H15.8"/></g></svg>`,
  // the back cover kept: a blurb, the barcode only a back cover carries, a corner lifting, and a
  // strip of tape where it went into the scrapbook. The tape is unfilled on purpose: the corner
  // shows through it the way it does through real tape, and nothing knocks out the highlighter
  backcover: `<svg viewBox="0 0 24 24"><g transform="rotate(3 12 12)"><path class="ink-fill" d="M4.2 3.4 H19.4 V16.6 L16 20.4 H4.2 Z"/><path class="ink" stroke-width="1.2" d="M19.4 16.6 L16.8 17.2 L16 20.4"/><g class="ink" stroke-width="1" opacity="0.55"><path d="M8.4 7.4 H16.8"/><path d="M6.6 9.8 H15.8"/><path d="M6.6 12.2 H17"/></g><g fill="currentColor" stroke="none"><rect x="6.4" y="14.6" width="0.8" height="3.8"/><rect x="7.8" y="14.6" width="0.45" height="3.8"/><rect x="8.8" y="14.6" width="1.1" height="3.8"/><rect x="10.4" y="14.6" width="0.45" height="3.8"/><rect x="11.4" y="14.6" width="0.8" height="3.8"/><rect x="12.7" y="14.6" width="0.45" height="3.8"/></g></g><rect class="ink-fill" stroke-width="1.3" x="2.4" y="2.8" width="6.2" height="2.7" rx="0.2" transform="rotate(-40 5.5 4.15)"/></svg>`,
  // every game on the shelf: a crate of records, slats and a handle cut-out on the front, sleeves
  // standing in it, one record taken out and leant against the side. Only the edges that show are
  // drawn, so nothing behind needs a paper fill to hide it
  crate:   `<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.3"><path d="M4 10.6 L3.3 6.4 L6.4 5.9 L7 10.6"/><path d="M7.6 10.6 V5.4 H10.6 L10.8 10.6"/><path d="M11.4 10.6 L11.8 6 L14.8 6.3 L14.6 10.6"/></g><path class="ink-fill" d="M17.8 11 V10.6 H2.8 Q2 10.6 2 11.4 V20.4 Q2 21.2 2.8 21.2 H17.8 V20.6"/><rect class="ink" stroke-width="1.2" x="5.8" y="12.2" width="6.2" height="2" rx="1"/><g class="ink" stroke-width="1.1" opacity="0.7"><path d="M3.8 16.6 H13.2"/><path d="M3.8 19 H13.8"/></g><circle class="ink-fill" cx="18.4" cy="15.8" r="5"/><circle class="ink" stroke-width="0.8" opacity="0.45" cx="18.4" cy="15.8" r="3.5"/><circle cx="18.4" cy="15.8" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.4" cy="15.8" r="0.4" fill="var(--paper)" stroke="none"/></svg>`,
  // the whisk brush mid-stroke with the last crumbs going ahead of it: a game swept clean
  broom:   `<svg viewBox="0 0 24 24"><g transform="rotate(-22 12 11)"><rect class="ink-fill" x="10.9" y="3.2" width="2.2" height="7.4" rx="1.1"/><path class="ink-fill" d="M9.3 10.6 H14.7 L16.2 18.8 H7.8 Z"/><path class="ink" stroke-width="1.1" d="M8.95 13.6 H15.05"/><g fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.55"><path d="M10.5 14.2 L9.9 18.5"/><path d="M12 14.2 V18.7"/><path d="M13.5 14.2 L14.1 18.5"/></g></g><g fill="currentColor" stroke="none"><circle cx="20.4" cy="20.3" r="0.65"/><circle cx="22.3" cy="18.5" r="0.5"/><circle cx="21.5" cy="21.9" r="0.45"/></g></svg>`,
  // the whole shelf swept, so the disc goes on the wall: framed, hung on its nail by a wire, a
  // glint off it. The wire and the tilt are load-bearing; without them it was a washing machine
  goldrecord:`<svg viewBox="0 0 24 24"><circle cx="12" cy="1.8" r="0.8" fill="currentColor"/><path class="ink" stroke-width="1" d="M5.6 6.4 L12 1.8 L18.4 6"/><g transform="rotate(-4 12 14)"><rect class="ink-fill" x="3.4" y="6" width="17.2" height="16" rx="0.8"/><rect class="ink" stroke-width="0.9" opacity="0.5" x="5.2" y="7.8" width="13.6" height="12.4"/><circle class="ink" stroke-width="1.4" cx="12" cy="13" r="4.4"/><circle class="ink" stroke-width="0.8" opacity="0.45" cx="12" cy="13" r="3"/><circle cx="12" cy="13" r="1.2" fill="currentColor"/><path class="ink" stroke-width="1.5" d="M10.2 18.9 H13.8"/></g><path class="ink" stroke-width="1.1" d="M21.2 2.4 V4.8 M20 3.6 H22.4"/></svg>`,
  // one of these is not like the other: two socks pegged on one line as if they were a pair. The
  // word ringed in a loop read as an oval with a cross in it
  ringedword:`<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.2" d="M1.4 3 C8 4.6 16 4.6 22.6 2.8"/><path class="ink-fill" d="M5 5.6 H10.4 L10.2 13.4 C10.1 17.2 8 19.8 4.8 19.9 C1 20 0.7 15.6 3.6 14.6 C4.8 14.1 5.2 13.2 5.2 11.8 Z"/><path fill="currentColor" d="M15.7 4.9 H22.6 L22.5 8.4 H15.8 Z M15.9 9.7 H22.5 L22.4 11.9 H16 Z M16 13.2 H22.4 V15 C22.3 19.4 19.8 21.9 15.8 22 C11.4 22 11.2 17 14.4 15.8 C15.6 15.3 16 14.6 16 13.2 Z"/><path class="ink" d="M7.6 2.4 V5 M19.2 2.2 V5"/></svg>`,
  // the fork struck and still ringing: you had the song off one line, which is as close to
  // knowing it from the pitch alone as this game gets. Narrow tines and a stub of a foot:
  // widen the bowl or sit it on a saucer and the whole thing turns into a trophy.
  tuningfork:`<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.7" d="M9.2 2.4 V11.4 a2.8 2.8 0 0 0 5.6 0 V2.4"/><path class="ink" stroke-width="1.7" d="M12 14.2 V19.6"/><rect class="ink-fill" x="10.4" y="19.4" width="3.2" height="2.2" rx="0.9"/><g fill="none" stroke="currentColor" stroke-width="1.05" opacity="0.6" stroke-linecap="round"><path d="M6.6 4 C5.3 5.3 5.3 7.5 6.6 8.8"/><path d="M17.4 4 C18.7 5.3 18.7 7.5 17.4 8.8"/></g><g fill="none" stroke="currentColor" stroke-width="0.95" opacity="0.32" stroke-linecap="round"><path d="M4 2.6 C2 4.8 2 8 4 10.2"/><path d="M20 2.6 C22 4.8 22 8 20 10.2"/></g></svg>`,
  // the lifted word dropped back into its own gap and sitting square in it: the ruled line
  // runs into one side of the slot and out of the other, and the block carries a scrap of
  // handwriting so it reads as a WORD put back rather than a part clicked into a fitting.
  // Square is the rest of the charm: this is earned by spelling every word exactly.
  jigsaw: `<svg viewBox="0 0 24 24"><g transform="rotate(-5 12 12)"><path class="ink" fill="none" stroke-width="2" stroke-linejoin="round" d="M4.4 4.4 H9 a3 3 0 1 0 6 0 H19.6 V9 a3 3 0 1 1 0 6 V19.6 H4.4 Z"/></g></svg>`,
  // Redacted with the tape never touched: lines of writing with two wide torn strips still stuck
  // over them
  taped:`<svg viewBox="0 0 24 24"><path d="M2.4 2.8 q1 -1.2 2 0 q1 1.2 2 0M8.6 2.6 q1 -1.2 2 0 q1 1.2 2 0 q1 -1.2 2 0M2 12.2 q1 -1.2 2 0 q1 1.2 2 0 q1 -1.2 2 0M10.2 12.2 q1 -1.2 2 0 q1 1.2 2 0M16.4 12.2 q1 -1.2 2 0 q1 1.2 2 0 q1 -1.2 2 0M2.6 21.6 q1 -1.2 2 0 q1 1.2 2 0 q1 -1.2 2 0M10.8 21.8 q1 -1.2 2 0 q1 1.2 2 0 q1 -1.2 2 0" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(-7 11 7.6)"><path d="M2 5.5 H20 l-1.1 1.05 l1.1 1.05 l-1.1 1.05 l1.1 1.05 H2 l1.1 -1.05 l-1.1 -1.05 l1.1 -1.05 Z" fill="currentColor"/></g><g transform="rotate(5 13 16.8)"><path d="M4.5 14.7 H21.5 l-1.1 1.05 l1.1 1.05 l-1.1 1.05 l1.1 1.05 H4.5 l1.1 -1.05 l-1.1 -1.05 l1.1 -1.05 Z" fill="currentColor"/></g></svg>`,
  // A hot-air balloon with one solid panel and its basket.
  airballoon: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M9.4 16.4 C7.6 13.8 3.6 12.4 3.6 8.4 C3.6 4.4 7.4 1.4 12.1 1.4 C16.8 1.4 20.4 4.5 20.4 8.5 C20.4 12.4 16.6 13.8 14.7 16.4 Z"/><path fill="currentColor" stroke="none" d="M12.1 1.4 C8.4 4 8.4 11.6 11 16.4 H13.2 C15.8 11.6 15.8 4 12.1 1.4 Z"/><path class="ink" style="stroke-width:1.2" d="M9.6 16.8 L10 19 M14.5 16.8 L14 19"/><path class="ink-fill" d="M9.2 19.2 H14.9 L14.4 22.6 H9.8 Z"/></svg>`,
  // four links running up the page and not one of them open, with the sparks off the last
  // one still in the air. The links alternate face-on and edge-on, which is the only thing
  // separating a chain from a row of beads once everything is drawn in outline.
  chain:   `<svg viewBox="0 0 24 24"><g class="ink" fill="none"><ellipse cx="5.6" cy="18.4" rx="3.4" ry="2.1" transform="rotate(-45 5.6 18.4)"/><ellipse cx="9.7" cy="14.3" rx="3.4" ry="1.15" transform="rotate(-45 9.7 14.3)"/><ellipse cx="13.8" cy="10.2" rx="3.4" ry="2.1" transform="rotate(-45 13.8 10.2)"/><ellipse cx="17.9" cy="6.1" rx="3.4" ry="1.15" transform="rotate(-45 17.9 6.1)"/></g><g fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.8" stroke-linecap="round"><path d="M21 3.4 L22.4 2"/><path d="M21.6 6.2 L23.2 5.7"/><path d="M18.6 1.8 L19.1 0.5"/></g><g fill="currentColor" stroke="none"><circle cx="8.4" cy="9.2" r="0.55"/><circle cx="5.6" cy="11.6" r="0.45"/></g></svg>`,
  // the till roll for a card everybody already had: torn top and bottom, three lines of
  // nothing much, and a total ruled under it
  receipt: `<svg viewBox="0 0 24 24"><g transform="rotate(-5 12 12)"><path class="ink-fill" d="M6.6 3.4 L8.2 4.3 L9.8 3.4 L11.4 4.3 L13 3.4 L14.6 4.3 L16.2 3.4 L17.4 4.2 V19.5 L16.2 20.6 L14.6 19.7 L13 20.6 L11.4 19.7 L9.8 20.6 L8.2 19.7 L6.6 20.6 Z"/><g fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.45" stroke-linecap="round"><path d="M8.4 7.9 H15.6"/><path d="M8.4 10.1 H13.9"/><path d="M8.4 12.3 H15.2"/></g><path fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.7" d="M8.4 14.4 H15.6"/><path fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.9" stroke-linecap="round" d="M8.4 17 H12.2"/></g></svg>`,
  // every strip bought and the song still named: a price tag on its string, a peeled strip
  // curled up beside it. You knew the price. A heap of loose strips read as a hat or a stapler
  peeled: `<svg viewBox="0 0 24 24"><g transform="rotate(-18 12 12.6)"><path class="ink-fill" d="M7.4 6.6 H19 V19.4 H7.4 L3.8 13 Z"/><circle class="ink" stroke-width="1.1" cx="7" cy="13" r="1"/><path class="ink" stroke-width="1" d="M6.2 12.4 C3.8 11.2 2.4 9.2 3.4 6.8"/><path class="ink" stroke-width="1.7" d="M10.6 10.8 H16.2 M10.6 14.6 H14.2"/></g><path class="ink-fill" stroke-width="1.2" d="M13.6 21.8 C16.2 22.4 19.4 21.8 20.6 20.4 C21.6 19.2 20.4 17.8 19.4 18.8 C18.6 19.6 19.4 20.2 20 19.8 L20.2 20.8 C18.8 21.4 16 21.4 13.8 20.8 Z"/></svg>`,
  // ten hands dealt and not one card played: the web got there first
  spider: `<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.3" fill="none" d="M12 0.4 V5.1"/><g class="ink" fill="none" stroke-width="1.6" stroke-linecap="round"><path d="M8.95 11.4 C5.6 10.6 3.8 8.8 2.9 6.4"/><path d="M7.69 14 C4.8 14.2 2.9 15.2 1.7 17"/><path d="M7.78 16.4 C6.2 18.2 5.5 20 5.3 22.2"/><path d="M15.05 11.4 C18.4 10.6 20.2 8.8 21.1 6.4"/><path d="M16.31 14 C19.2 14.2 21.1 15.2 22.3 17"/><path d="M16.22 16.4 C17.8 18.2 18.5 20 18.7 22.2"/></g><circle class="ink-fill" cx="12" cy="7.8" r="2.7"/><ellipse class="ink-fill" cx="12" cy="15" rx="4.4" ry="5"/><g fill="currentColor" stroke="none"><circle cx="10.85" cy="7.4" r="0.8"/><circle cx="13.15" cy="7.4" r="0.8"/></g></svg>`,
  // one ring out. The whole charm is the couple of millimetres between the tip and the
  // middle, so nothing else on the board is allowed to be interesting.
  dart:    `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="10.6" cy="13.4" r="7.6"/><circle cx="10.6" cy="13.4" r="4.9" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="10.6" cy="13.4" r="2.1" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="10.6" cy="13.4" r="0.75" fill="currentColor" stroke="none"/><path class="ink" stroke-width="2.4" d="M14.1 10.2 L16.7 8"/><path class="ink" stroke-width="1.2" d="M12.5 11.6 L14.1 10.2"/><path class="ink" stroke-width="1.2" d="M16.7 8 L19.1 5.9"/><path class="ink-fill" d="M18.6 6.9 L21.1 2.6 L22.9 4.1 L20.4 8.4 Z"/></svg>`,
  // the mask off before it was ever properly on. The ties streaming and the air behind them
  // are the two seconds: a mask sitting still would only say "impostor", not "caught".
  mask:    `<svg viewBox="0 0 24 24"><g transform="rotate(-10 13 12)"><path class="ink-fill" d="M4.6 11.2 C4.6 8.7 6.5 7.4 9.2 7.4 C10.9 7.4 12.2 7.9 13 8.6 C13.8 7.9 15.1 7.4 16.8 7.4 C19.5 7.4 21.4 8.7 21.4 11.2 C21.4 14.5 19.2 17 16.4 17 C14.3 17 13.4 15.2 13 13.7 C12.6 15.2 11.7 17 9.6 17 C6.8 17 4.6 14.5 4.6 11.2 Z"/><ellipse cx="8.9" cy="11.6" rx="2" ry="1.45" fill="var(--paper)" stroke="currentColor" stroke-width="0.9" transform="rotate(-7 8.9 11.6)"/><ellipse cx="17.1" cy="11.6" rx="2" ry="1.45" fill="var(--paper)" stroke="currentColor" stroke-width="0.9" transform="rotate(7 17.1 11.6)"/></g><g fill="none" stroke="currentColor" stroke-width="1.1" opacity="0.7" stroke-linecap="round"><path d="M4.8 13 C3.4 14.6 2.2 15.8 1 16.2"/><path d="M5.6 15.2 C4.6 17.2 3.6 18.8 2.4 20"/></g><g fill="none" stroke="currentColor" stroke-width="1" opacity="0.4" stroke-linecap="round"><path d="M0.8 6.2 H4.6"/><path d="M0.4 9 H3.2"/></g></svg>`,

  /* ---- The Core batch: the clock charms ----
     Five marks that all say "time" and must not say it the same way, so each one owns a
     different piece of the dial: the wedge, the half, the crease. Anything that wants a
     clock and can do without one takes the lamp or the wind instead. */
  // thirteen pages gone before the third second: the sheet lifted on a gust with its corner
  // still curling, and the air it came through ruled in behind it
  gustpage:`<svg viewBox="0 0 24 24"><g transform="rotate(11 14 12)"><path class="ink-fill" d="M8.6 3.2 H19.4 V20.8 H8.6 Z"/><path d="M19.4 14.8 L14.8 20.8 H19.4 Z" fill="var(--paper)" stroke="none"/><path class="ink" stroke-width="1.2" fill="none" d="M19.4 14.8 C17 15.2 15.4 17.4 14.8 20.8"/><g fill="none" stroke="currentColor" stroke-width="1" opacity="0.5"><path d="M10.8 7.4 H17"/><path d="M10.8 10.4 H16"/></g></g><g class="ink" stroke-width="1.3" opacity="0.7" fill="none" stroke-linecap="round"><path d="M1.4 6.6 H6.4"/><path d="M0.9 11 H5.2"/><path d="M2 15.4 H6"/></g></svg>`,
  // the answer written into the last grain, thirteen times over: the dial's final wedge
  // inked and the hand stood at the top. The wedge is the whole charm, so the rest of the
  // face is kept as plain as a face can be
  lasttick:`<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="12" cy="12.4" r="8.8"/><path d="M12 12.4 V3.6 A8.8 8.8 0 0 0 6.3 5.7 Z" fill="currentColor" stroke="none"/><g class="ink" stroke-width="1" opacity="0.5"><path d="M20.8 12.4 H19.3"/><path d="M12 21.2 V19.7"/><path d="M3.2 12.4 H4.7"/></g><path class="ink" stroke-width="1.7" d="M12 12.4 V4.8"/><circle cx="12" cy="12.4" r="0.95" fill="currentColor" stroke="none"/></svg>`,
  // three pages inside a second each: three strokes leaning the same way off the line, one
  // spark struck over each
  snapthree:`<svg viewBox="0 0 24 24"><g class="ink" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.4 L7 14.6 L9.8 8.4"/><path d="M11.4 12.4 L13.4 14.6 L16.2 8.4"/><path d="M17.8 12.4 L19.8 14.6 L22.6 8.4"/></g><g class="ink" stroke-width="1.3" opacity="0.5" stroke-linecap="round"><path d="M0.8 9.4 H3.4"/><path d="M0.4 12.4 H2.8"/><path d="M1.2 15.4 H3.2"/></g><path class="ink" stroke-width="1.2" opacity="0.35" d="M3.4 19.6 H21.6"/></svg>`,
  // perfect and gone before the ink dried: the star with the air it went through drawn in
  // behind it. The streaks stop short of the point: touching it turns the whole thing into
  // a shooting star, which is a different mark
  blurstar:`<svg viewBox="0 0 24 24"><path class="ink-fill" stroke-width="1.1" d="M14 3 L16.5 8.1 L22.1 8.9 L18.05 12.85 L19 18.4 L14 15.8 L9 18.4 L9.95 12.85 L5.9 8.9 L11.5 8.1 Z"/><g class="ink" stroke-width="1.3" opacity="0.6" stroke-linecap="round"><path d="M0.8 7.6 H4.2"/><path d="M0.4 11.6 H3.4"/><path d="M1.4 15.6 H4.2"/></g></svg>`,
  // a fuel gauge with the needle on the full side: the whole way home without dropping below half.
  // The E and the F are what make it fuel rather than speed
  halfdial:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.8 19.6 V15.4 C1.8 9.2 6.2 4.6 12 4.6 C17.8 4.6 22.2 9.2 22.2 15.4 V19.6 Z"/><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.15"><path d="M7.2 12.4 H4.9 V17 H7.2 M4.9 14.7 H6.8"/><path d="M19.4 12.4 H17.1 V17 M17.1 14.7 H19"/><path d="M12 7 V8.6"/></g><path class="ink-fill" d="M11.6 16.4 L15.4 9.2"/><circle cx="11.6" cy="16.4" r="1.6" fill="currentColor"/></svg>`,
  // a clean sheet: thirteen ticks down the page and not one crossing-out beside them. The
  // margin rule is load-bearing: this is the notebook's own page, where `checklist` is a
  // clipboard of songs
  cleanpage:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="4" y="2.6" width="16" height="18.8" rx="1.4"/><path class="ink" stroke-width="1.05" opacity="0.45" d="M7.4 3.2 V20.8"/><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"><path d="M9 6.2 l1.1 1.1 L12.2 5"/><path d="M13.4 6.2 l1.1 1.1 L16.6 5"/><path d="M9 10.2 l1.1 1.1 L12.2 9"/><path d="M13.4 10.2 l1.1 1.1 L16.6 9"/><path d="M9 14.2 l1.1 1.1 L12.2 13"/><path d="M13.4 14.2 l1.1 1.1 L16.6 13"/><path d="M9 18.2 l1.1 1.1 L12.2 17"/><path d="M13.4 18.2 l1.1 1.1 L16.6 17"/></g></svg>`,
  // a snail, eyes on stalks, trail behind: every answer over ten seconds
  dwell:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.2 18.8 C2.4 16 3.9 14.4 5.7 14.6 C6.9 14.8 7.4 16 8 17.2 H19.4 C20.8 17.2 21.8 18 21.6 19.2 L3.2 19.6 C2.6 19.6 2.2 19.3 2.2 18.8 Z"/><circle class="ink-fill" cx="13.4" cy="11.4" r="5.7"/><path class="ink" stroke-width="1.15" d="M13.4 11.4 C13.4 10.4 14.8 10.4 14.8 11.6 C14.8 13.2 12.6 13.4 12 11.8 C11.2 9.8 13.2 8.2 15 8.8 C17.4 9.6 17.6 12.8 16 14.4"/><g class="ink" stroke-width="1.1"><path d="M4.6 14.8 L3.3 10.8"/><path d="M6 14.7 L6.8 10.5"/></g><g fill="currentColor"><circle cx="3.2" cy="10.3" r="0.7"/><circle cx="6.9" cy="10" r="0.7"/></g><path class="ink" stroke-width="1" opacity="0.45" stroke-dasharray="1.6 1.3" d="M9 21.4 H22.4"/></svg>`,
  /* ---- The Core batch: the wrong-answer charms ----
     Four marks that are all a word struck through, so each carries something else to be
     read by: ivy, a second sleeve, a full page, a fade. */
  // A parrot on a perch, with a solid hooked beak and its tail hanging below.
  parrot: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M16.2 23.2 C14.6 21 13.8 18.6 12 16.4 C10.6 14.8 9.4 13.6 8.6 11.8 C7.6 9.8 7.2 8.2 7.6 6.2 C8.2 3.2 10.4 1.5 13 1.6 C15.8 1.7 17.4 3.6 17.7 6 C18 8.6 19.6 10.2 19.5 12.8 C19.4 15 18.6 16.4 18.4 18.2 C18.2 20 18.4 21 18.6 22.6 Z"/><path fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" d="M8.4 4.2 C5.8 3.8 4 5.4 4 7.8 C4 9.2 4.5 10.2 5.2 10.6 C5.6 9.2 6.4 8.4 7.6 8.4 Z"/><circle cx="11.7" cy="5.8" r="1" fill="currentColor" stroke="none"/><path class="ink" style="stroke-width:1.3" d="M18 9 C14.4 9 13 11.4 15.2 15.6"/><path class="ink" d="M2.2 16.4 H10.4 M20 16.2 H22.8"/></svg>`,
  // Two tin cans joined by a slack string, the toy telephone where words get lost.
  tincans: `<svg viewBox="0 0 24 24"><g transform="translate(5.9 7.6) rotate(-13)"><ellipse class="ink-fill" cx="0" cy="-3.9" rx="3.8" ry="1.6"/><path class="ink-fill" d="M-3.8 -3.9 L-3.5 4.2 C-1.7 5.5 1.7 5.5 3.5 4.2 L3.8 -3.9"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="0.95" d="M-3.6 1 C-1.7 2.2 1.7 2.2 3.6 1"/></g><g transform="translate(18.3 7) rotate(12)"><ellipse class="ink-fill" cx="0" cy="-3.9" rx="3.8" ry="1.6"/><path class="ink-fill" d="M-3.8 -3.9 L-3.5 4.2 C-1.7 5.5 1.7 5.5 3.5 4.2 L3.8 -3.9"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="0.95" d="M-3.6 1 C-1.7 2.2 1.7 2.2 3.6 1"/></g><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.3" d="M7.2 13 C6.6 18.6 8.6 21.6 12.6 21.4 C16.8 21.2 18.2 17.8 17.2 12.4"/></svg>`,
  // thirteen wrong with an answer in every time: a white flag, waved. The most honourable way
  // there is to lose a game
  everycrossed:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.9" d="M5.6 2.6 L6.8 21.6"/><circle cx="5.55" cy="2.2" r="1" fill="currentColor" stroke="none"/><path class="ink-fill" d="M5.9 4 C9 2.6 11.4 5.4 14.4 4.4 C16.6 3.6 18.4 3.6 20.4 4.4 C19.8 7 20 9.2 20.8 11.4 C18.6 10.6 16.6 10.8 14.6 11.6 C11.6 12.8 9.2 10.2 6.3 11.4 Z"/><g class="ink" stroke-width="0.9" opacity="0.5"><path d="M10.4 5.4 C11 7.4 10.8 9.2 10 10.8"/><path d="M15.6 5.6 C16.6 7.2 16.6 8.8 15.8 10.6"/></g><g class="ink" stroke-width="1" opacity="0.7"><path d="M21.8 14 L22.8 14.6"/><path d="M21 16.2 L22 17.2"/></g></svg>`,
  // the word that has beaten you three times: the same block written out again and again,
  // struck out again and again, the older two fading behind the one in front
  ghost: `<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.9" stroke-linejoin="round" d="M5.6 21.2 V10.6 A6.4 6.4 0 0 1 18.4 10.6 V21.2 L15.6 18.8 L12 21.2 L8.4 18.8 Z"/><g fill="currentColor" stroke="none"><ellipse cx="9.7" cy="10.4" rx="1.15" ry="1.5"/><ellipse cx="14.3" cy="10.4" rx="1.15" ry="1.5"/></g><path class="ink" fill="none" stroke-width="1.5" d="M10.7 14.8 C11.6 15.9 12.4 15.9 13.3 14.8"/></svg>`,
  /* ---- The Core batch: the word charms ---- */
  // A butterfly net about to come down over a small star.
  butterflynet: `<svg viewBox="0 0 24 24"><ellipse class="ink-fill" cx="13" cy="9" rx="2.8" ry="6.8" transform="rotate(-38 13 9)"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="2.3" d="M17.2 14.5 L21.6 22.2"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.6" d="M8.7 3.7 C4 5.8 1.6 12 1.4 19.8 C1.4 21.6 3 22 4.4 21 C8.6 17.8 13 16.4 17 14.5"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1" opacity="0.6" d="M3.6 12 L12.2 17 M2 17 L7 19.6 M6.4 6.8 L14.6 13.8 M4 10 C6.4 12 8.2 15 8.6 18.4 M7.8 6.6 C10 9.6 11.8 12.8 12.6 16.2"/><g transform="translate(20 4.3) rotate(12) scale(0.96)"><path fill="currentColor" stroke="none" d="M0 -3.7 L1.1 -1.2 L3.8 -0.9 L1.8 0.9 L2.4 3.5 L0.1 2.2 L-2.3 3.6 L-1.8 0.9 L-3.7 -0.8 L-1 -1.2 Z"/></g></svg>`,
  // five hundred words dealt: the dictionary, a big A on the cover and the thumb index cut down
  // its edge
  wordscroll: `<svg viewBox="0 0 24 24"><g transform="rotate(-3 12 12)"><rect class="ink-fill" x="4" y="2.6" width="15.4" height="18.8" rx="1"/><path class="ink" stroke-width="1.1" d="M6.6 2.8 V21.2"/><path class="ink" stroke-width="2.1" d="M9.6 15.6 L12.4 6.8 L15.2 15.6"/><path class="ink" stroke-width="1.6" d="M10.6 12.6 H14.2"/><g fill="currentColor" stroke="none"><path d="M19.4 4.2 a1.2 1.2 0 0 0 0 2.4 Z"/><path d="M19.4 7.8 a1.2 1.2 0 0 0 0 2.4 Z"/><path d="M19.4 11.4 a1.2 1.2 0 0 0 0 2.4 Z"/><path d="M19.4 15 a1.2 1.2 0 0 0 0 2.4 Z"/></g><path class="ink" stroke-width="1" opacity="0.5" d="M9.4 18.6 H15.4"/></g></svg>`,
  /* ---- The Core batch: the run-against-run charms ---- */
  // nothing, and then everything: the candle snuffed and still smoking beside the one lit
  // straight back off it
  relit:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="3.2" y="10.6" width="5.6" height="10.4" rx="0.9"/><path class="ink" stroke-width="1.2" d="M6 10.6 V8.8"/><g class="ink" fill="none" stroke-width="1.05" opacity="0.45" stroke-linecap="round"><path d="M6 8.4 C7.6 6.8 4.6 5.6 6 3.6 C6.7 2.6 6.4 1.9 5.8 1.4"/></g><rect class="ink-fill" x="14.4" y="10.6" width="6.2" height="10.4" rx="0.9"/><path class="ink" stroke-width="1.2" d="M17.5 10.6 V8.6"/><path class="ink-fill" d="M17.5 2.6 C19.5 5 20.4 6.4 20.4 7.7 A2.9 2.9 0 0 1 14.6 7.7 C14.6 6.4 15.5 5 17.5 2.6 Z"/><path d="M17.5 5.8 C18.4 7.1 18.7 7.7 18.7 8.2 A1.2 1.2 0 0 1 16.3 8.2 C16.3 7.7 16.6 7.1 17.5 5.8 Z" fill="none" stroke="currentColor" stroke-width="0.95"/></svg>`,
  // two perfect games back to back: the second star out of the first one's shadow, not a
  // pair sat side by side, because side by side reads as a rating
  twostars:`<svg viewBox="0 0 24 24"><path class="ink-fill" stroke-width="1.1" d="M8.2 2.4 L10.1 6.3 L14.4 6.9 L11.3 9.9 L12 14.2 L8.2 12.2 L4.4 14.2 L5.1 9.9 L2 6.9 L6.3 6.3 Z"/><path class="ink-fill" stroke-width="1.1" d="M15.8 9.6 L17.7 13.5 L22 14.1 L18.9 17.1 L19.6 21.4 L15.8 19.4 L12 21.4 L12.7 17.1 L9.6 14.1 L13.9 13.5 Z"/></svg>`,
  // three games finished on the very same score: a slot machine come up the same all the way
  // across
  samescore:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2 21.6 V7.8 C2 4 4.6 2.2 9.9 2.2 C15.2 2.2 17.9 4 17.9 7.8 V21.6 Z"/><path d="M2.4 7.8 H17.6 M2.4 16.4 H17.6" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.2 9.8 H6.8 L5.19 14.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.7 9.8 H11.3 L9.69 14.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.2 9.8 H15.8 L14.19 14.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.6 19.1 H13.3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path class="ink" d="M18.2 14.4 H20.9 V7"/><circle cx="20.9" cy="5.6" r="1.75" fill="currentColor"/></svg>`,
  // A paper pinwheel on its stick, going round and round.
  pinwheel: `<svg viewBox="0 0 24 24"><path class="ink" d="M12.3 10.4 L13.2 22.4"/><path class="ink-fill" d="M12 9.2 V2.3 C14.4 2.5 16.6 2.4 18.9 2.2 C17 4.8 14.6 7 12 9.2 Z" transform="rotate(-10 12 9.2)"/><path class="ink-fill" d="M12 9.2 V2.3 C14.4 2.5 16.6 2.4 18.9 2.2 C17 4.8 14.6 7 12 9.2 Z" transform="rotate(80 12 9.2)"/><path class="ink-fill" d="M12 9.2 V2.3 C14.4 2.5 16.6 2.4 18.9 2.2 C17 4.8 14.6 7 12 9.2 Z" transform="rotate(170 12 9.2)"/><path class="ink-fill" d="M12 9.2 V2.3 C14.4 2.5 16.6 2.4 18.9 2.2 C17 4.8 14.6 7 12 9.2 Z" transform="rotate(260 12 9.2)"/><circle cx="12" cy="9.2" r="1.5" fill="currentColor" stroke="none"/></svg>`,
  // A boomerang with its path back dotted in.
  boomerang: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.8 19.6 L6.2 7.4 C7 4.6 8.4 3.6 11.2 3.8 L19.6 4.6 C22.4 5 22 9 19.2 8.9 L12.8 8.6 C11.4 8.6 10.8 9 10.4 10.2 L7.2 20.8 C6.2 23.2 2.2 22.2 2.8 19.6 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.1" d="M16.2 4.6 L15.9 8.5 M4.5 14 L8.6 15.4"/><path class="ink" stroke-dasharray="0.1 2.9" d="M20.8 12.6 C21 17.4 17.4 20.8 12.2 20.6"/></svg>`,
  /* ---- The Core batch: the long-haul charms ----
     Three counters that are all "a lot of it", so none of them is allowed to be a stack:
     ticked pages, a bound ledger, a line of finished cards. */
  // five hundred pages answered: the stack of them with the top sheet still ticked
  pagestack:`<svg viewBox="0 0 24 24"><g class="ink-fill"><rect x="4.4" y="16.4" width="15.2" height="4.6" rx="0.9" transform="rotate(2 12 18.7)"/><rect x="3.8" y="12" width="15.2" height="4.6" rx="0.9" transform="rotate(-2.5 11.4 14.3)"/><rect x="4.8" y="7.6" width="15.2" height="4.6" rx="0.9" transform="rotate(1.6 12.4 9.9)"/></g><g transform="rotate(-3 12 5)"><rect class="ink-fill" x="4.4" y="2.4" width="15.2" height="5.2" rx="0.9"/><g fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round"><path d="M6.6 5 l0.8 0.9 L9 3.8"/><path d="M10.4 5 l0.8 0.9 L13 3.8"/><path d="M14.2 5 l0.8 0.9 L16.8 3.8"/></g></g></svg>`,
  // one thousand nine hundred and eighty-nine rounds, which is a book rather than a pile:
  // the ledger shut with its ribbon in, and the edge of every page it took
  ledger:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.2 3 a1.8 1.8 0 0 1 1.8 -1.8 H19.4 V20.4 H6 a1.8 1.8 0 0 0 -1.8 1.8 Z"/><path class="ink" stroke-width="1.05" d="M6.4 1.6 V19.6"/><g fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.5"><path d="M19.4 3.4 H21"/><path d="M19.4 5.4 H21"/><path d="M19.4 7.4 H21"/><path d="M19.4 9.4 H21"/><path d="M19.4 11.4 H21"/><path d="M19.4 13.4 H21"/><path d="M19.4 15.4 H21"/><path d="M19.4 17.4 H21"/></g><g fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.45"><path d="M8.8 6 H17"/><path d="M8.8 8.6 H17"/><path d="M8.8 11.2 H14.6"/></g><path class="ink-fill" d="M11.4 1.4 H14.2 V9.4 L12.8 8 L11.4 9.4 Z"/></svg>`,
  // eighty-nine games seen through: the scorecards pegged out along the line, the way you
  // keep the ones that are finished with
  pegged:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.3" fill="none" d="M0.8 5.2 C6.6 7.8 17.4 7.8 23.2 5.2"/><g transform="rotate(-6 4.6 13.4)"><rect class="ink-fill" x="1.6" y="9" width="6" height="8.4" rx="0.8"/><g fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.5"><path d="M3.1 12 H6.1"/><path d="M3.1 14.2 H5.3"/></g></g><g transform="rotate(3 12 14.6)"><rect class="ink-fill" x="9" y="10.2" width="6" height="8.4" rx="0.8"/><g fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.5"><path d="M10.5 13.2 H13.5"/><path d="M10.5 15.4 H12.7"/></g></g><g transform="rotate(-3 19.4 13.6)"><rect class="ink-fill" x="16.4" y="9.2" width="6" height="8.4" rx="0.8"/><g fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.5"><path d="M17.9 12.2 H20.9"/><path d="M17.9 14.4 H20.1"/></g></g><g class="ink-fill"><rect x="3.6" y="5.8" width="1.9" height="3.6" rx="0.75"/><rect x="11.1" y="7.2" width="1.9" height="3.6" rx="0.75"/><rect x="18.5" y="6.2" width="1.9" height="3.6" rx="0.75"/></g></svg>`,
  // fifty in a row, straight through a brick wall: a ragged hole punched through the middle and
  // bricks still flying off the top. The courses stop at the hole's edge instead of hiding under a
  // paper fill, so the highlighter shows through the hole
  brokenwall: `<svg class="fine" viewBox="0 0 24 24"><rect class="ink" stroke-width="1.6" x="2.4" y="5.4" width="19.2" height="15.6" rx="0.4"/><g class="ink" stroke-width="1.1"><path d="M2.4 9.3 H9.6 M11.6 9.3 H13.8 M15.1 9.3 H21.6"/><path d="M2.4 13.2 H8.4 M15.4 13.2 H21.6"/><path d="M2.4 17.1 H13.4 M13.9 17.1 H21.6"/><path d="M8.4 5.4 V9.3 M15 5.4 V9.1"/><path d="M5.2 9.3 V13.2 M18.2 9.3 V13.2"/><path d="M8.4 14.9 V17.1 M15 16.5 V17.1"/><path d="M5.2 17.1 V21 M11.6 17.1 V21 M18.2 17.1 V21"/></g><path class="ink-fill" d="M8.4 10 L10.8 8.6 L12.4 10 L14.8 8.8 L16.2 11.4 L15.2 13.6 L16.4 15.8 L13.6 17.2 L11.6 15.8 L9 16.6 L8 13.8 L9.4 11.8 Z"/><g class="ink" stroke-width="0.9" opacity="0.7"><path d="M10.8 8.6 L10.2 7.2"/><path d="M16.2 11.4 L17.6 11"/><path d="M9 16.6 L8.2 18"/></g><rect class="ink-fill" stroke-width="1.3" x="16.6" y="1.2" width="3.6" height="1.9" rx="0.2" transform="rotate(-22 18.4 2.15)"/><rect class="ink-fill" stroke-width="1.2" x="20.4" y="3" width="2.3" height="1.5" rx="0.2" transform="rotate(18 21.55 3.75)"/><circle cx="14.2" cy="2.6" r="0.6" fill="currentColor" stroke="none"/></svg>`,

  /* ---- The Core batch: the habit and calendar charms ----
     Five dated marks that would all default to "a calendar", so each takes a different piece
     of one: the week strip, the month grid, the year's wheel, a torn leaf, a single square. */
  // thirteen days on the calendar, scattered where they fell: thirteen squares filled and
  // no attempt made to line them up, because the run is not the charm here
  thirteendays:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="2.4" y="4" width="19.2" height="17.6" rx="1.3"/><path class="ink" stroke-width="1.05" d="M2.6 8.4 H21.4"/><g class="ink" stroke-width="1.2"><path d="M7.4 1.8 V5"/><path d="M16.6 1.8 V5"/></g><g fill="currentColor" stroke="none"><rect x="4.4" y="10" width="2.4" height="2.4" rx="0.5"/><rect x="11" y="10" width="2.4" height="2.4" rx="0.5"/><rect x="14.3" y="10" width="2.4" height="2.4" rx="0.5"/><rect x="17.6" y="10" width="2.4" height="2.4" rx="0.5"/><rect x="4.4" y="13.6" width="2.4" height="2.4" rx="0.5"/><rect x="7.7" y="13.6" width="2.4" height="2.4" rx="0.5"/><rect x="14.3" y="13.6" width="2.4" height="2.4" rx="0.5"/><rect x="17.6" y="13.6" width="2.4" height="2.4" rx="0.5"/><rect x="4.4" y="17.2" width="2.4" height="2.4" rx="0.5"/><rect x="7.7" y="17.2" width="2.4" height="2.4" rx="0.5"/><rect x="11" y="17.2" width="2.4" height="2.4" rx="0.5"/><rect x="14.3" y="17.2" width="2.4" height="2.4" rx="0.5"/><rect x="17.6" y="17.2" width="2.4" height="2.4" rx="0.5"/></g></svg>`,
  // all twelve months: one big tree split down the trunk, in full leaf on the left and bare on the
  // right. The year drawn as a dial of twelve beads read as a gear
  twelvemonths:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 2.6 C9.8 1.4 7 2.4 6.6 4.8 C3.6 4.8 2 7.6 3.2 10 C1.6 12.2 3 15.6 5.8 15.4 C7.2 17.4 10.2 17.2 12 15.4"/><path class="ink" d="M12 2.6 V22"/><path fill="currentColor" d="M-1.7 0 C-0.68 -1.105 0.68 -1.02 1.7 0 C0.68 1.02 -0.68 1.105 -1.7 0 Z" transform="translate(8.8 6.6) rotate(-50)"/><path fill="currentColor" d="M-1.7 0 C-0.68 -1.105 0.68 -1.02 1.7 0 C0.68 1.02 -0.68 1.105 -1.7 0 Z" transform="translate(6.4 11.2) rotate(-40)"/><path fill="currentColor" d="M-1.7 0 C-0.68 -1.105 0.68 -1.02 1.7 0 C0.68 1.02 -0.68 1.105 -1.7 0 Z" transform="translate(9.4 12.6) rotate(-55)"/><path class="ink" d="M12 15.4 L20.6 10.6"/><path class="ink" d="M16.4 12.9 L20.6 15.2"/><path class="ink" d="M12 9.6 L18.4 3.6"/><path class="ink" d="M15 6.8 L19.8 7.2"/></svg>`,
  // "august" answered in August: the month torn off the pad and going, the sheet under it
  // already the next one
  tornmonth:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.6 4.2 H16.4 V13.4 L13.6 11.4 L10 13.8 L6.8 11.6 L3.6 13.6 Z"/><g class="ink" stroke-width="1.2"><path d="M6.6 1.8 V4.6"/><path d="M13.4 1.8 V4.6"/></g><path class="ink" stroke-width="1" opacity="0.5" d="M4 7.6 H16"/><g transform="rotate(24 16 18)"><path class="ink-fill" d="M11.6 14.4 H20.4 V21.6 L18.2 20.2 L16 21.8 L13.8 20.2 L11.6 21.6 Z"/><path fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.5" d="M13.2 17.6 H18.8"/></g><g class="ink" fill="none" stroke-width="1" opacity="0.4" stroke-linecap="round"><path d="M2.4 16.6 C4.2 17.6 5.4 18.8 6.2 20.4"/></g></svg>`,
  // seven, on the seventh: the one square off the calendar with the seven marks it took
  sevenseven:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="3" y="4.6" width="18" height="16.8" rx="1.4"/><g class="ink" stroke-width="1.2"><path d="M7.6 2 V5.6"/><path d="M16.4 2 V5.6"/></g><path class="ink" stroke-width="1.05" d="M3.2 9 H20.8"/><g class="ink" stroke-width="1.3" stroke-linecap="round"><path d="M6.2 11.8 V16.2"/><path d="M8.2 11.8 V16.2"/><path d="M10.2 11.8 V16.2"/><path d="M12.2 11.8 V16.2"/><path d="M5.4 16.6 L13 11.4"/><path d="M15.4 11.8 V16.2"/><path d="M17.4 11.8 V16.2"/></g><path class="ink" stroke-width="1" opacity="0.45" d="M6.4 18.8 H17.6"/></svg>`,
  // a whole game between three and four: a night owl on its branch, eyes wide open, the z's of
  // sleep written above it and struck out. The lamp, stalk and moon read as three loose shapes
  nightlamp:`<svg viewBox="0 0 24 24"><g transform="translate(-0.6 1.2) scale(0.9)"><path class="ink-fill" d="M7.2 6 L6.4 2.8 L9.4 4.6 C10.8 4.2 13.2 4.2 14.6 4.6 L17.6 2.8 L16.8 6 C18.4 7.8 19 10.4 19 13.2 C19 17.8 16 20.8 12 20.8 C8 20.8 5 17.8 5 13.2 C5 10.4 5.6 7.8 7.2 6 Z"/><g class="ink" stroke-width="1.3"><circle cx="9.4" cy="9.8" r="2.6"/><circle cx="14.6" cy="9.8" r="2.6"/></g><g fill="currentColor" stroke="none"><circle cx="9.6" cy="9.9" r="1.2"/><circle cx="14.4" cy="9.9" r="1.2"/><path d="M11.2 12.4 L12 14.2 L12.8 12.4 Z"/></g><path class="ink" stroke-width="1.1" opacity="0.6" d="M6.6 14.6 C7.2 17.4 9 19.2 11.2 19.6"/><path class="ink" stroke-width="1.1" opacity="0.6" d="M17.4 14.6 C16.8 17.4 15 19.2 12.8 19.6"/></g><path class="ink" stroke-width="1.6" d="M2.4 21.6 C8 20.8 15 21 21.6 21.8"/><g class="ink" stroke-width="1.1"><path d="M16.8 1 H19.4 L16.8 3.8 H19.4"/><path d="M19.8 4.6 H21.4 L19.8 6.4 H21.4"/></g><path class="ink" stroke-width="1.4" d="M16.2 6.4 L22 1.2"/></svg>`,
  // A soft clock hung over the edge of a shelf, its lower half melting down past it.
  meltedclock: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.4 9.2 C4.4 5 7.8 1.8 12.1 1.8 C16.6 1.8 19.6 5 19.6 9.4 C19.6 12.2 19.3 14 19.7 17 C20 19.4 20 22.8 18 22.9 C16 23 16.6 19.6 14.9 18.6 C13.6 17.8 12.8 19.2 10.8 18.6 C6.8 17.4 4.4 13.8 4.4 9.2 Z"/><path class="ink" d="M0.7 13.4 H4.6 M20.3 13.2 H23.4"/><path class="ink" style="stroke-width:1.5" d="M12 9.9 V6.5 M12 9.9 C13.6 10.5 14.9 11.8 15.8 13.8"/><path class="ink" style="stroke-width:1.2" d="M7.2 9.6 H7.6 M8.4 5.9 L8.8 6.3 M15.7 5.8 L15.3 6.2 M16.9 9.5 H16.5 M18 18.9 V19.4 M8.6 13.8 L9 13.4"/></svg>`,
  // played on the thirteenth of December, and the one candle is the point: the day is hers,
  // so the charm keeps to a slice rather than turning into a party
  cakeslice:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 1.6 C13 3 13.4 3.7 13.4 4.3 A1.4 1.4 0 0 1 10.6 4.3 C10.6 3.7 11 3 12 1.6 Z"/><path class="ink" stroke-width="1.4" d="M12 5.6 V8.8"/><path class="ink-fill" d="M3.4 9.2 H20.6 V12.8 H3.4 Z"/><path class="ink-fill" d="M3.4 12.8 H20.6 V19.4 a1.2 1.2 0 0 1 -1.2 1.2 H4.6 a1.2 1.2 0 0 1 -1.2 -1.2 Z"/><path class="ink" fill="none" stroke-width="1.05" opacity="0.5" d="M3.6 16 C6 14.4 8.4 17.4 10.8 15.8 C13.2 14.2 15.6 17.4 18 15.8 C19.2 15 20 15.4 20.4 16"/><g fill="currentColor" stroke="none" opacity="0.65"><circle cx="7" cy="11" r="0.5"/><circle cx="12" cy="11" r="0.5"/><circle cx="17" cy="11" r="0.5"/></g></svg>`,

  /* ---- The Core batch: the odds and ends ---- */
  // the right answer typed out and never sent: the words sat in the bubble, and what was
  // left of the round going out from under it
  unsentword:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.2 4.4 H20.6 a1.4 1.4 0 0 1 1.4 1.4 V13.6 a1.4 1.4 0 0 1 -1.4 1.4 H10.4 L6.2 18.6 V15 H3.2 A1.4 1.4 0 0 1 1.8 13.6 V5.8 A1.4 1.4 0 0 1 3.2 4.4 Z"/><g fill="none" stroke="currentColor" stroke-width="1.15" opacity="0.85" stroke-linecap="round"><path d="M5 8.2 C6.2 7 7 8.9 8.2 7.9 C9.2 7.1 10 8.6 11.2 7.9 C12.4 7.2 13.6 8.7 14.8 8"/><path d="M5 11.6 C6.2 10.4 7 12.3 8.2 11.3 C9.2 10.5 10.4 12 11.6 11.3"/></g><g fill="currentColor" stroke="none" opacity="0.45"><circle cx="8.4" cy="20.4" r="0.75"/><circle cx="11.4" cy="21.4" r="0.6"/><circle cx="14.2" cy="20.8" r="0.5"/></g></svg>`,
  // nothing typed until the clock was nearly out: a face with its cheeks puffed and eyes squeezed
  // shut, a couple of bubbles escaping. The flat line with a flick at its end read as a crack
  heldbreath:`<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="11.4" cy="12.8" r="8.4"/><path class="ink" stroke-width="1.3" d="M6.8 10 L9 11 L6.8 12 M16 10 L13.8 11 L16 12"/><path class="ink" stroke-width="1.5" d="M10.1 16.3 H12.8"/><path class="ink" stroke-width="1" opacity="0.6" d="M5.2 14.4 C5.8 16.2 7.2 17 8.4 16.8 M17.6 14.4 C17 16.2 15.6 17 14.4 16.8"/><circle class="ink" stroke-width="1.1" cx="20.4" cy="4.8" r="1.3"/><circle class="ink" stroke-width="1" cx="22.2" cy="1.8" r="0.8"/></svg>`,
  // the top suggestion taken every time: a money sack, drawstring tied, dollar sign on the front,
  // because the charm's name is the picture. The list with its first row inked read as a
  // settings menu
  topofthelist:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M9.2 7.4 C5.4 10 3.6 13.6 4.2 17 C4.8 20.2 7.6 21.6 12 21.6 C16.4 21.6 19.2 20.2 19.8 17 C20.4 13.6 18.6 10 14.8 7.4 Z"/><path class="ink" stroke-width="1.4" d="M9 7.2 C10.8 6.6 13.2 6.6 15 7.2"/><path class="ink-fill" stroke-width="1.4" d="M9.6 6.6 L8.2 3.2 C9.6 3.8 10.6 3.2 12 2.6 C13.4 3.2 14.4 3.8 15.8 3.2 L14.4 6.6"/><path class="ink" stroke-width="1.6" d="M14 12.6 C13.4 11.7 10.4 11.5 10.2 13.3 C10 15 13.8 14.6 13.8 16.6 C13.8 18.4 10.8 18.2 10 17.2 M12 10.6 V19.4"/></svg>`,
  // 13/13 all off one album: the record slid half out the side of its sleeve, 13 written on the
  // sleeve. Only the disc's visible arc is drawn; a disc half-hidden behind the top edge of a
  // sleeve reads as a padlock
  onesleeve:`<svg viewBox="0 0 24 24"><g transform="rotate(-4 12 12)"><path class="ink" stroke-width="1.4" d="M14.6 5.68 A6.2 6.2 0 1 1 14.6 17.92"/><path class="ink" stroke-width="0.8" opacity="0.4" d="M14.6 7.52 A4.4 4.4 0 1 1 14.6 16.08"/><path d="M14.6 10.3 A1.8 1.8 0 1 1 14.6 13.3 Z" fill="currentColor" stroke="none"/><circle cx="15.6" cy="11.8" r="0.45" fill="var(--paper)" stroke="none"/><rect class="ink-fill" x="2.2" y="4.6" width="12.4" height="14.4" rx="0.8"/><path class="ink" stroke-width="1.8" d="M4.8 9.6 L6 8.8 V15.2"/><path class="ink" stroke-width="1.8" d="M8.2 9.4 C9.2 8.4 11.6 8.6 11.6 10.1 C11.6 11.1 10.6 11.6 9.8 11.6 C11 11.6 12 12.2 12 13.3 C12 15.1 9.4 15.3 8.2 14.3"/></g></svg>`,
  // every hint in the round burnt and the page missed anyway: three matches spent to the
  // head, one still smoking
  hintsburnt:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.5"><path d="M5.4 21.2 L7.1 9.6"/><path d="M11.6 21.4 V11 C11.6 9.8 12.2 9 13.1 8.8"/><path d="M17.8 21 L16.3 11.4 C16.1 10.4 16.4 9.6 17 9.2"/></g><g fill="currentColor"><ellipse cx="7.3" cy="7.9" rx="1.35" ry="1.9" transform="rotate(8 7.3 7.9)"/><ellipse cx="14.2" cy="8.2" rx="1.3" ry="1.75" transform="rotate(62 14.2 8.2)"/><ellipse cx="17.8" cy="8.2" rx="1.25" ry="1.7" transform="rotate(36 17.8 8.2)"/></g><path class="ink" stroke-width="1" opacity="0.55" d="M7.8 5.4 C6.8 4.2 8.4 3.4 7.4 2 C7 1.4 7.4 0.9 8 0.6"/><path class="ink" stroke-width="0.9" opacity="0.35" d="M2.2 21.6 H21.8"/></svg>`,
  // the caps lock key with its light on: an answer sent in capitals
  shoutcaps:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="3" y="3.4" width="18" height="17.4" rx="2.6"/><rect class="ink" stroke-width="1" x="5" y="4.8" width="14" height="12.6" rx="1.6"/><path class="ink" stroke-width="1.35" d="M12 6.8 L16.2 11.4 H13.8 V14.3 H10.2 V11.4 H7.8 Z"/><circle cx="16.4" cy="15.6" r="0.8" fill="currentColor"/><g class="ink" stroke-width="0.9" opacity="0.6"><path d="M17.9 14.3 L18.6 13.7"/><path d="M18.2 15.8 H19"/></g><path class="ink" stroke-width="0.9" opacity="0.4" d="M5.2 19.2 H18.8"/></svg>`,
  // A pair of handcuffs, chain at the top.
  handcuffs: `<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="6.2" cy="16" r="4.9"/><circle class="ink-fill" cx="18" cy="15.4" r="4.7"/><rect x="-2.4" y="-2" width="4.8" height="4" rx="0.7" fill="currentColor" stroke="none" transform="translate(7.6 10.7) rotate(16)"/><rect x="-2.4" y="-2" width="4.8" height="4" rx="0.7" fill="currentColor" stroke="none" transform="translate(16.6 10.2) rotate(-15)"/><ellipse stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.25" cx="8.6" cy="6.8" rx="1.3" ry="2.1" transform="rotate(26 8.6 6.8)"/><ellipse stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.25" cx="12.1" cy="4.5" rx="2.2" ry="1.3" transform="rotate(-4 12.1 4.5)"/><ellipse stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.25" cx="15.5" cy="6.4" rx="1.3" ry="2.1" transform="rotate(-28 15.5 6.4)"/></svg>`,
  // a charm from every theme on the board: the bracelet with one of each hung off it, which
  // is the only charm here whose subject is the collection itself
  fullbracelet:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.4" fill="none" d="M1.4 6.8 C6.4 3.8 17.6 3.8 22.6 6.8"/><g class="ink-fill"><circle cx="4.4" cy="5.8" r="1.15"/><circle cx="8.8" cy="4.6" r="1.15"/><circle cx="12" cy="4.3" r="1.15"/><circle cx="15.2" cy="4.6" r="1.15"/><circle cx="19.6" cy="5.8" r="1.15"/></g><g class="ink" stroke-width="1" opacity="0.6"><path d="M6.4 7 V9.2"/><path d="M12 6.9 V9.6"/><path d="M17.6 7 V9.4"/></g><path class="ink-fill" stroke-width="1.1" d="M6.4 9.2 L7.5 11.6 L10.1 11.9 L8.2 13.7 L8.7 16.3 L6.4 15 L4.1 16.3 L4.6 13.7 L2.7 11.9 L5.3 11.6 Z"/><path class="ink-fill" d="M12 9.6 C13.6 11 14.4 12.3 14.4 13.5 A2.4 2.4 0 0 1 9.6 13.5 C9.6 12.3 10.4 11 12 9.6 Z"/><path class="ink-fill" d="M17.6 9.4 L20 12.8 L17.6 16.2 L15.2 12.8 Z"/></svg>`,
  // a word carried over from the searcher and played: the word lifted out of the glass and
  // set down on the line, with the way it came still faintly there
  lenstoline:`<svg viewBox="0 0 24 24"><circle class="ink-fill" cx="10.4" cy="7.4" r="6.2"/><path class="ink" fill="none" stroke-width="1.45" stroke-linecap="round" d="M7.4 7 C8.4 5.8 9.2 7.6 10.2 6.6 C11 5.8 12 7.4 13.2 6.6"/><path class="ink" stroke-width="2.2" stroke-linecap="round" d="M6 11.8 L2.8 15"/><path class="ink" fill="none" stroke-width="1.05" opacity="0.45" stroke-dasharray="0.1 1.9" stroke-linecap="round" d="M15.6 11 C17.8 13.2 18.6 15.4 18.6 17.6"/><path class="ink" stroke-width="1.05" opacity="0.4" stroke-linecap="round" d="M8.6 21.2 H22.4"/><path class="ink" fill="none" stroke-width="1.55" stroke-linecap="round" d="M13.4 20 C14.4 18.8 15.2 20.6 16.2 19.6 C17 18.8 18 20.4 19 19.6 C19.8 19 20.6 19.8 21.2 20.2"/></svg>`,
  // every margin mark found and poked: a manicule, the pointing hand a reader has inked into
  // the margin beside a line worth noting since long before this notebook. It is the one
  // drawing that is BOTH a margin mark and the act of touching one, which is why the hand is
  // the whole charm and the mark it pokes is nowhere in frame: a second doodle out at the
  // fingertip only shrank the hand until it read as a stick.
  // The two ticks off the tip are the poke landing; without them the hand merely points.
  manicule:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M5 8.9 L13.2 8.7 C12.8 7 13.8 5.8 15.3 6.1 C16.8 6.4 17.3 7.8 16.4 9.1 L19 8.7 L21.3 8.3 L21.7 17.6 L19.1 17.4 C15.6 18.9 12.4 17.8 12.2 15.2 C12.1 13.9 12.7 13.2 13.5 13 C12.4 12.7 11.9 11.9 12.2 10.9 L5 11.9 A1.5 1.5 0 0 1 5 8.9 Z"/><g class="ink"><path d="M19 8.9 L18.9 17.4"/><path d="M13.2 13.1 C14.6 12.9 15.7 13.1 16.5 13.6"/><path d="M13.1 15.8 C14.3 15.6 15.4 15.7 16.2 16.1"/></g><g class="ink"><path d="M2.6 5.9 L3.5 7.3"/><path d="M6.4 4.8 L6.2 6.4"/></g></svg>`,

  /* ---- The Core batch's own marks (2026-08-15) ----
     Ten charms shipped on the dashed-question-mark placeholder while their art was pending.
     Core is about breadth across the shelf and about the collection talking about itself, so
     the marks split the same way: four objects that mean "everywhere" (the signpost, the case,
     the day sheet, the dice), and six that are the bracelet looking at itself.
     Detail inside a solid shape is drawn in currentColor rather than knocked out in --paper,
     because .charm renders `ink-fill` as outline only and a paper knockout would vanish. */

  // a five-armed fingerpost, one arm per game type: five ways off the same corner
  signpost:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.4" d="M5 21.4 H19"/><rect class="ink-fill" x="11.2" y="1.8" width="1.6" height="19.6" rx="0.6"/><g class="ink" fill="none" stroke-width="1.2"><path d="M11.4 2.6 H6.1 L4.1 4.1 L6.1 5.6 H11.4"/><path d="M12.6 6.5 H18.6 L20.6 8 L18.6 9.5 H12.6"/><path d="M11.4 10.4 H5 L3 11.9 L5 13.4 H11.4"/><path d="M12.6 14.3 H19.2 L21.2 15.8 L19.2 17.3 H12.6"/><path d="M11.4 18.2 H6.7 L4.7 19.7 L6.7 21.2 H11.4"/></g></svg>`,
  // the case, packed and stickered: every corner of the shelf, visited
  suitcase:`<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.4" d="M9.4 7.4 V6 A2.6 2.6 0 0 1 14.6 6 V7.4"/><rect class="ink-fill" x="2.6" y="7.4" width="18.8" height="13.2" rx="1.8"/><g class="ink" stroke-width="1.15"><path d="M6.6 7.6 V20.4"/><path d="M8.3 7.6 V20.4"/></g><g fill="currentColor" stroke="none"><rect x="6.2" y="12.6" width="2.5" height="1.6" rx="0.6"/><path d="M13.4 10.6 L14.2 12.25 L16 12.5 L14.7 13.8 L15 15.6 L13.4 14.75 L11.8 15.6 L12.1 13.8 L10.8 12.5 L12.6 12.25 Z"/><circle cx="18.6" cy="11.4" r="1.35"/><rect x="16.8" y="16.2" width="3.6" height="2.4" rx="0.5"/></g></svg>`,
  // one day torn off the block, three different marks stamped on it before it came off
  daysheet:`<svg viewBox="0 0 24 24"><g class="ink-fill"><rect x="7.5" y="1.4" width="1.8" height="4" rx="0.9"/><rect x="14.7" y="1.4" width="1.8" height="4" rx="0.9"/></g><path class="ink-fill" d="M3.8 5.2 H20.2 V18.8 L17.4 21.6 L14.6 19.2 L12 21.6 L9.4 19.2 L6.6 21.6 L3.8 18.8 Z"/><path class="ink" stroke-width="1.1" d="M4 8.6 H20"/><g fill="currentColor" stroke="none"><path d="M7.5 11.4 L8.2 12.9 L9.85 13.15 L8.65 14.3 L8.95 15.9 L7.5 15.15 L6.05 15.9 L6.35 14.3 L5.15 13.15 L6.8 12.9 Z"/><path d="M12 16.1 C12 16.1 10.1 14.7 10.1 13.4 C10.1 12.7 10.65 12.25 11.2 12.25 C11.55 12.25 11.83 12.43 12 12.75 C12.17 12.43 12.45 12.25 12.8 12.25 C13.35 12.25 13.9 12.7 13.9 13.4 C13.9 14.7 12 16.1 12 16.1 Z"/><path d="M16.5 11.7 L18.4 14.2 L16.5 16.7 L14.6 14.2 Z"/></g></svg>`,
  // one die still in the air, the throw drawn in behind it: the first pick you did not make
  diecast:`<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.1" opacity="0.4" stroke-linecap="round" stroke-dasharray="0.1 2" d="M2.4 13.2 C1.8 6.8 6.2 2.4 12.6 2.8"/><g transform="rotate(-13 13.4 13.6)"><g class="ink-fill"><path d="M9.9 8.2 C9 6.4 8.6 5 8.5 3.5 C9.6 4.8 10.7 6.3 11.5 7.9 Z"/><path d="M17 8.2 C17.9 6.4 18.3 5 18.4 3.5 C17.3 4.8 16.2 6.3 15.4 7.9 Z"/></g><rect class="ink-fill" x="7.4" y="7.6" width="12" height="12" rx="2.4"/><g fill="currentColor" stroke="none"><circle cx="10.4" cy="10.6" r="1.15"/><circle cx="16.4" cy="10.6" r="1.15"/><circle cx="13.4" cy="13.6" r="1.15"/><circle cx="10.4" cy="16.6" r="1.15"/><circle cx="16.4" cy="16.6" r="1.15"/></g></g><g class="ink" stroke-width="1.15" opacity="0.5"><path d="M1.4 16.8 H3.4"/><path d="M2.4 19.6 H4.6"/></g></svg>`,
  // two dice landed on double six and a halo tilting over them: twelve, one short of thirteen,
  // which is exactly the number the angels are rolling their eyes at
  dicehalo:`<svg viewBox="0 0 24 24"><ellipse class="ink" fill="none" cx="12" cy="3.5" rx="3.4" ry="1.15" transform="rotate(-12 12 3.5)"/><g class="ink-fill"><path d="M7.5 10.2 C6.2 7.2 4.4 5.2 1.6 4 C2.2 5.6 2.8 6.4 3.6 6.9 C3 7.6 3.4 8.2 4.4 8.6 C4 9.3 4.6 9.8 5.8 10 Z"/><path d="M16.5 10.2 C17.8 7.2 19.6 5.2 22.4 4 C21.8 5.6 21.2 6.4 20.4 6.9 C21 7.6 20.6 8.2 19.6 8.6 C20 9.3 19.4 9.8 18.2 10 Z"/></g><g transform="rotate(-8 7.1 15.7)"><rect class="ink-fill" x="2.7" y="11.2" width="8.8" height="9" rx="1.9"/><g fill="currentColor" stroke="none"><circle cx="5.05" cy="13.45" r="0.78"/><circle cx="5.05" cy="15.7" r="0.78"/><circle cx="5.05" cy="17.95" r="0.78"/><circle cx="9.15" cy="13.45" r="0.78"/><circle cx="9.15" cy="15.7" r="0.78"/><circle cx="9.15" cy="17.95" r="0.78"/></g></g><g transform="rotate(8 16.9 14.9)"><rect class="ink-fill" x="12.5" y="10.4" width="8.8" height="9" rx="1.9"/><g fill="currentColor" stroke="none"><circle cx="14.85" cy="12.65" r="0.78"/><circle cx="14.85" cy="14.9" r="0.78"/><circle cx="14.85" cy="17.15" r="0.78"/><circle cx="18.95" cy="12.65" r="0.78"/><circle cx="18.95" cy="14.9" r="0.78"/><circle cx="18.95" cy="17.15" r="0.78"/></g></g></svg>`,
  // a ring with the stones set right round the band: forty of them and still shining
  jewelring:`<svg viewBox="0 0 24 24"><circle class="ink" fill="none" stroke-width="1.5" cx="12" cy="15.8" r="5.4"/><g class="ink" stroke-width="1.1"><path d="M9.4 11.2 L10.6 9.6"/><path d="M14.6 11.2 L13.4 9.6"/></g><path class="ink-fill" d="M10.1 4.4 H13.9 L15.6 7.6 L12 10.6 L8.4 7.6 Z"/><g class="ink" stroke-width="0.8" opacity="0.65"><path d="M8.4 7.6 H15.6"/><path d="M10.1 4.4 L9.35 7.6 L12 10.6"/><path d="M13.9 4.4 L14.65 7.6 L12 10.6"/></g><path class="ink-fill" d="M19.6 3.2 L20.25 4.65 L21.7 5.3 L20.25 5.95 L19.6 7.4 L18.95 5.95 L17.5 5.3 L18.95 4.65 Z"/></svg>`,
  // the wire strung across the desk with three big pointed bulbs hung off it, each in a solid cap
  // and swinging at its own angle. Round bulbs, and more of them, read as
  // rings hung on a wire
  fairylights:`<svg viewBox="0 0 24 24"><path class="ink" d="M1.6 4.2 C5 7.2 8.6 8.4 12.2 7.8 C16 7.2 19.4 5.4 22.3 2.4"/><g transform="translate(5.6 6.6) rotate(13)"><path fill="currentColor" d="M-1.8 0 H1.8 V2.8 H-1.8 Z"/><path class="ink" d="M-1.6 3.2 C-4.2 4.6 -2.9 8.2 -0.5 11 Q0.1 11.6 0.6 10.9 C2.8 8 4.1 4.6 1.6 3.2"/></g><g transform="translate(12.4 8) rotate(-3)"><path fill="currentColor" d="M-1.8 0 H1.8 V2.8 H-1.8 Z"/><path class="ink" d="M-1.6 3.2 C-4.2 4.6 -2.9 8.2 -0.5 11 Q0.1 11.6 0.6 10.9 C2.8 8 4.1 4.6 1.6 3.2"/></g><g transform="translate(18.6 5.4) rotate(-16)"><path fill="currentColor" d="M-1.8 0 H1.8 V2.8 H-1.8 Z"/><path class="ink" d="M-1.6 3.2 C-4.2 4.6 -2.9 8.2 -0.5 11 Q0.1 11.6 0.6 10.9 C2.8 8 4.1 4.6 1.6 3.2"/></g></svg>`,
  // the spool the thread came off, with the tail knotted where it ran out: one length of
  // gold that did a whole theme, which an arc of beads cannot say without reading as the
  // bracelet marks it sits beside
  goldspool:`<svg viewBox="0 0 24 24"><g class="ink-fill"><rect x="5.8" y="4.4" width="12.4" height="2.3" rx="0.8"/><rect x="5.8" y="17.3" width="12.4" height="2.3" rx="0.8"/><rect x="7.6" y="6.7" width="8.8" height="10.6" rx="0.5"/></g><g class="ink" fill="none" stroke-width="0.85" opacity="0.55"><path d="M7.8 9.0 C10 8.4 14 9.6 16.2 9.0"/><path d="M7.8 11.2 C10 10.6 14 11.8 16.2 11.2"/><path d="M7.8 13.4 C10 12.8 14 14.0 16.2 13.4"/><path d="M7.8 15.6 C10 15.0 14 16.2 16.2 15.6"/></g><path class="ink" fill="none" stroke-width="1.25" d="M16.4 12 C19.6 12.2 21.4 14.4 20.6 16.8 C20.1 18.3 19.4 18.8 19.4 19.6"/><circle class="ink-fill" cx="19.4" cy="20.6" r="1.15"/></svg>`,
  // three stones stacked and left standing: one per theme, gathered
  cairn:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4 20.6 L5 18.2 L10.2 17.4 L18.6 18.1 L20 20 L18.2 21.5 L5.6 21.4 Z"/><path class="ink-fill" d="M6.2 15.6 L6.8 12.9 L11 12.1 L16.4 12.8 L17.4 14.8 L15.8 16.1 Z"/><path class="ink-fill" d="M8.8 10.6 L9.4 8 L12.2 7.1 L15 7.9 L15.6 9.7 L14.3 10.9 Z"/><circle class="ink-fill" cx="21" cy="20.4" r="1.05"/></svg>`,
  // An ice cream cone with three scoops.
  threescoops: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7.8 15.8 L12.6 23 L16.6 15.6"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1" d="M9.8 18.6 L13.8 16 M11.4 20.8 L15.4 18 M11.6 16.4 L14.4 19.2"/><path class="ink-fill" d="M7.2 15.8 C5.2 15.2 5.2 12.8 6.9 12.1 C7.2 10.6 9 9.8 11.8 9.9 C14.8 9.8 16.8 10.7 17.2 12.1 C19 12.9 18.7 15.4 16.8 15.7 C15.8 15.9 15.4 15.1 14.6 15 C13.6 15 13.4 16.3 12.4 16.3 C11.4 16.3 11.2 15 10.2 15 C9.2 15 8.6 16.1 7.2 15.8 Z"/><path class="ink-fill" d="M7.5 10.4 C5.6 9.2 5.9 6 8.2 5.3 M16.5 10.3 C18.3 8.9 17.8 5.9 15.7 5.2"/><path class="ink-fill" d="M8.2 5.3 C7.8 2.7 9.5 1 11.9 1 C14.4 1 16.1 2.6 15.7 5.2 C14 6.3 10.3 6.4 8.2 5.3 Z"/></svg>`,

  /* ---- The Catalogue batch's own marks (2026-08-18) ----
     Twenty-three charms shipped on the dashed question mark: the twenty-two catalogue-knowledge
     ones plus It's Me, Hi. They are priced in facts about the records rather than in play, so
     the marks are drawn the same way, in three families that match the three shapes of the feat:

       - the page itself, where the mark is the notebook line the answer came off (the circled
         opening and closing words, the word written out over and over, the two measured titles);
       - the object that proves the fact (the tracklist with a heart on the fifth row, the vault
         door, the wreath, the parenthesis holding a note);
       - the joke, drawn straight, for the eggs and the named pairs, since a charm that winked
         at its own answer would print it on the box.

     Same rule as the Core batch: detail inside a shape is drawn in currentColor, because .charm
     renders `ink-fill` as outline only and a --paper knockout has nothing to knock out. Paper
     fills appear only where one shape has to sit in front of another. */

  // the HELLO badge, printed band top and bottom and the white panel between, the name scrawled in
  // and the badge stuck on askew. The band's lettering is knocked out in paper
  hellotag:`<svg viewBox="0 0 24 24"><g transform="rotate(-7 12 12)"><rect class="ink-fill" x="2.4" y="5" width="19.2" height="14" rx="2"/><path d="M2.4 9.6 V7 a2 2 0 0 1 2 -2 H19.6 a2 2 0 0 1 2 2 V9.6 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.6 7.3 H8.2 M9.4 7.3 H10.8 M12 7.3 H13.2 M14.4 7.3 H15.6 M16.8 7.3 H17.8" stroke="var(--paper)" stroke-width="1.1" stroke-linecap="round" fill="none"/><path d="M2.4 17 H21.6 a2 2 0 0 1 -2 2 H4.4 a2 2 0 0 1 -2 -2 Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path class="ink" stroke-width="1.7" d="M5.4 14.6 C6 12 7.2 11.6 7.6 13 C8 14.6 8.6 14.6 9.4 13 C10.2 11.4 10.8 12 11.2 13.4 C11.6 14.4 12.4 14.2 13 13.2 C13.8 11.8 14.6 12.6 15 13.6 C15.4 14.4 16.4 14 17.4 12.4 L18.6 13.4"/></g></svg>`,
  // A hand mirror: the word looks at the title and sees itself.
  handmirror: `<svg viewBox="0 0 24 24"><g transform="rotate(20 12 12)"><ellipse class="ink-fill" cx="12" cy="8.2" rx="6.1" ry="7.1"/><ellipse stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="0.95" opacity="0.6" cx="12" cy="8.2" rx="3.9" ry="4.9"/><path class="ink-fill" d="M10.5 15.4 L10.2 21 C10.2 23.4 13.8 23.4 13.8 21 L13.5 15.4"/></g><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.3" d="M12.6 8.8 L15 6 M13.6 11 L16.6 7.6"/></svg>`,
  // the song titled the word, for five words: a whisper, its bubble drawn in dots the way comics
  // say something quietly, with five words in it
  fivewords:`<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="0.1 2.1" d="M12 3.2 C18 3.2 21.4 6.2 21.4 10.2 C21.4 14.2 18 17 12.6 17 C11.6 17 10.6 16.9 9.8 16.7 L5.2 20.6 L6.6 15.4 C4 14.2 2.6 12.4 2.6 10.2 C2.6 6.2 6 3.2 12 3.2 Z"/><g class="ink" stroke-width="1.6"><path d="M6.6 8.6 H8.8"/><path d="M10.4 8.6 H14.4"/><path d="M16 8.6 H17.6"/><path d="M7.6 12 H11.8"/><path d="M13.4 12 H16.2"/></g></svg>`,
  // the bracket the other take always arrives in, with the song still inside it
  parens:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.9" fill="none"><path d="M6.6 3.4 C3.4 6.6 3.4 17.4 6.6 20.6"/><path d="M17.4 3.4 C20.6 6.6 20.6 17.4 17.4 20.6"/></g><ellipse class="ink-fill" cx="10.2" cy="16.2" rx="2.4" ry="1.85" transform="rotate(-18 10.2 16.2)"/><path class="ink" stroke-width="1.5" fill="none" d="M12.4 15.8 V6.6"/><path class="ink" stroke-width="1.4" fill="none" d="M12.4 6.8 C14.5 7.3 15.7 8.8 15.5 10.8"/></svg>`,
  // just the number: a hand-written 5 with a heart sat in its belly, the track fans mean when
  // they say it
  trackfive:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="2.7" d="M17.8 3.4 L8.8 3.9 L7.8 10.6 C10 9.2 13.6 8.8 15.8 10.4 C18.4 12.4 18.2 17.2 15.4 19.4 C12.6 21.4 8.6 20.8 6.2 18.4"/><path d="M12.4 17.6 C12.4 17.6 9.8 15.9 9.8 14.3 C9.8 13.4 10.5 12.8 11.2 12.8 C11.7 12.8 12.1 13.1 12.4 13.5 C12.7 13.1 13.1 12.8 13.6 12.8 C14.3 12.8 15 13.4 15 14.3 C15 15.9 12.4 17.6 12.4 17.6 Z" fill="currentColor" stroke="none"/></svg>`,
  // The ribbon left in at the page you landed on, with the number written down it. A numeral in
  // a ring is a badge rather than a charm, and thirteen is the one number in this notebook
  // that wants to be an object you could pick up.
  bookmark:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6.4 1.8 H17.6 V22 L12 17.4 L6.4 22 Z"/><path class="ink" stroke-width="0.85" opacity="0.4" fill="none" d="M8.2 2.4 V18.6"/><path class="ink" stroke-width="0.85" opacity="0.4" fill="none" d="M15.8 2.4 V18.6"/><path class="ink" stroke-width="1.9" fill="none" stroke-linecap="round" d="M9.1 7.4 L10.7 5.9 V14.6"/><path class="ink" stroke-width="1.8" fill="none" stroke-linecap="round" d="M12.9 6.7 C14.8 5.5 16.7 6.6 16.2 8.3 C15.9 9.4 15 9.9 14 10 C15.5 10 16.6 10.8 16.5 12.2 C16.4 14.1 14.3 14.9 12.8 13.8"/></svg>`,
  // a gramophone, the shape everyone knows as album-of-the-year gold: one big horn running in a
  // single curve down into its box. The record in a wreath read as a medal or a beetle, and two
  // discs side by side read as a pair of glasses
  laurel:`<svg viewBox="0 0 24 24"><ellipse class="ink-fill" cx="16.2" cy="7.6" rx="4" ry="6.3" transform="rotate(-16 16.2 7.6)"/><path class="ink-fill" d="M14.3 1.6 C12.4 5.4 9.4 7.2 6.8 8.8 C3.8 10.7 3.8 13.8 5.4 16.4"/><path class="ink-fill" d="M17.6 13.6 C14.6 11.4 11.6 10.9 9.6 12 C8 12.9 8 14.8 9 16.4"/><path class="ink-fill" d="M2.6 16.6 L16.8 16.4 L17.2 21.7 L2.3 21.8 Z"/><path class="ink" d="M17.2 19 H20 V17"/></svg>`,
  // the door with the wheel on it, shut, with everything that is in there still in there
  vault:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="3.2" y="3" width="17.6" height="18" rx="2"/><rect class="ink" fill="none" stroke-width="1" x="5.8" y="5.6" width="12.4" height="12.8" rx="1.3"/><circle class="ink" fill="none" stroke-width="1.35" cx="12" cy="12" r="3.4"/><g class="ink" stroke-width="1.15"><path d="M12 7.2 V16.8"/><path d="M7.2 12 H16.8"/></g><circle cx="12" cy="12" r="0.9" fill="currentColor" stroke="none"/><g class="ink" stroke-width="1.1" opacity="0.6"><path d="M3.4 6.6 H1.4"/><path d="M3.4 17.4 H1.4"/></g></svg>`,
  // the same word chalked out again and again on a school blackboard, like lines set for
  // detention
  sameagain:`<svg viewBox="0 0 24 24"><g transform="rotate(-3 12 10)"><path class="ink-fill" fill="none" d="M2.6 2.8 H21.4 V15.8 H2.6 Z"/><path d="M2.6 2.8 H21.4 V15.8 H2.6 Z" fill="currentColor"/><path d="M5 6 c0.8 -1.7 1.5 1.3 2.3 0 s1.4 1.1 2.1 0 M11.6 6 c0.8 -1.7 1.5 1.3 2.3 0 s1.4 1.1 2.1 0 M18 6 c0.4 -1 0.9 0.6 1.4 0" fill="none" stroke="var(--paper)" stroke-width="1.15" stroke-linecap="round"/><path d="M5 9.3 c0.8 -1.7 1.5 1.3 2.3 0 s1.4 1.1 2.1 0 M11.6 9.3 c0.8 -1.7 1.5 1.3 2.3 0 s1.4 1.1 2.1 0 M18 9.3 c0.4 -1 0.9 0.6 1.4 0" fill="none" stroke="var(--paper)" stroke-width="1.15" stroke-linecap="round"/><path d="M5 12.6 c0.8 -1.7 1.5 1.3 2.3 0 s1.4 1.1 2.1 0 M11.6 12.6 c0.8 -1.7 1.5 1.3 2.3 0 s1.4 1.1 2.1 0" fill="none" stroke="var(--paper)" stroke-width="1.15" stroke-linecap="round"/></g><path class="ink" d="M1.6 18 L22.6 17"/><path class="ink" d="M6.4 18.4 L5 22.2 M17.8 17.8 L19.6 22"/></svg>`,
  // the word in the very first line: stage curtains drawn open and tied back, a spot on the
  // boards. Its pair is `lastline`, the same curtains shut; the two ruled pages they replace
  // could not be told apart below full size
  firstline:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.5" d="M1.8 3.4 H22.2"/><path class="ink-fill" d="M2.6 3.6 H7.6 C7 8 6.2 11.4 4.2 13.2 C5.8 16 6.8 18.6 7 21.4 H2.6 Z"/><path class="ink-fill" d="M21.4 3.6 H16.2 C16.9 8.2 17.8 11.8 19.8 13.4 C18.2 16.2 17.1 18.8 16.9 21.4 H21.4 Z"/><g fill="currentColor"><circle cx="4.4" cy="13.2" r="0.9"/><circle cx="19.6" cy="13.4" r="0.9"/></g><g class="ink" stroke-width="0.9" opacity="0.5"><path d="M4.6 3.8 C4.8 7 4.4 10 3.6 12.4 M19.4 3.8 C19.2 7 19.6 10 20.4 12.8"/></g><path class="ink" stroke-width="1.2" d="M1.6 21.6 H22.4"/><ellipse class="ink" stroke-width="0.9" opacity="0.45" cx="12" cy="19.8" rx="3.6" ry="0.9"/><path class="ink" stroke-width="1.2" d="M2 3.6 q1.25 2 2.5 0 q1.3 2.1 2.5 0 q1.2 1.9 2.5 0 q1.25 2 2.5 0 q1.3 2.1 2.5 0 q1.2 1.9 2.5 0 q1.25 2 2.5 0 q1.3 2 2.5 0"/></svg>`,
  // the word in the very last line: the curtains from `firstline`, drawn shut
  lastline:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.5" d="M1.8 3.4 H22.2"/><path class="ink-fill" d="M2.4 3.6 H12 V21.4 H3.2 C2.8 15 2.6 9 2.4 3.6 Z"/><path class="ink-fill" d="M12 3.6 H21.6 C21.4 9.4 21.2 15.4 20.8 21.4 H12 Z"/><g class="ink" stroke-width="0.9" opacity="0.5"><path d="M5.4 4 C5.8 9 5.2 15 5.8 21 M8.6 4 C8.2 10 8.8 15 8.4 21 M15.4 4 C15.8 9 15.2 15 15.6 21 M18.4 4 C18 10 18.6 16 18.2 21"/></g><path class="ink" stroke-width="1.2" d="M1.6 21.6 H22.4"/><path class="ink" stroke-width="1.2" d="M2 3.6 q1.25 2 2.5 0 q1.3 2.1 2.5 0 q1.2 1.9 2.5 0 q1.25 2 2.5 0 q1.3 2.1 2.5 0 q1.2 1.9 2.5 0 q1.25 2 2.5 0 q1.3 2 2.5 0"/></svg>`,
  // a long pencil and a stub worn right down, points lined up: the longest title and the
  // shortest, one game
  shortlong: `<svg viewBox="0 0 24 24"><g transform="rotate(-9 12 12)"><path class="ink-fill" d="M2.4 5.8 H17.2 L21.4 7.6 L17.2 9.4 H2.4 Z"/><path class="ink" stroke-width="1" d="M4.4 5.8 V9.4 M5.4 5.8 V9.4"/><path class="ink" stroke-width="1" d="M17.2 5.8 V9.4"/><circle cx="20.6" cy="7.6" r="0.55" fill="currentColor"/><path class="ink-fill" d="M10.4 14.6 L11 15.6 L10.3 16.6 L11 17.4 L10.4 18.2 H17.2 L21.4 16.4 L17.2 14.6 Z"/><path class="ink" stroke-width="1" d="M17.2 14.6 V18.2"/><circle cx="20.6" cy="16.4" r="0.55" fill="currentColor"/></g></svg>`,
  // the marks the matcher throws away, written out anyway and given the whole charm
  punctuation:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="2.6" stroke-linecap="round" d="M12 4.6 V13.8"/><circle cx="12" cy="17.6" r="1.35" fill="currentColor" stroke="none"/><g class="ink" stroke-width="1.5" fill="none"><path d="M4.8 5 C6.2 5.6 6.4 7.2 5.2 8.4"/><path d="M7.8 5 C9.2 5.6 9.4 7.2 8.2 8.4"/></g><path class="ink" stroke-width="1.5" fill="none" d="M17.2 14.6 C18.6 15.2 18.8 17 17.4 18.2"/></svg>`,
  // the word that ended one answer opening the next: two dominoes, the second laid on to match
  // the end of the first. Two tabs and an arrow read as a rubber stamp
  wordchain: `<svg viewBox="0 0 24 24"><g transform="rotate(-8 8 7.4)"><rect class="ink-fill" x="2" y="4.4" width="12" height="6" rx="1.2"/><path class="ink" stroke-width="1.1" d="M8 4.8 V10"/><g fill="currentColor"><circle cx="4.2" cy="6.2" r="0.75"/><circle cx="5.8" cy="8.6" r="0.75"/><circle cx="9.6" cy="5.8" r="0.75"/><circle cx="11" cy="7.4" r="0.75"/><circle cx="12.4" cy="9" r="0.75"/></g></g><g transform="rotate(6 16 16)"><rect class="ink-fill" x="10" y="13" width="12" height="6" rx="1.2"/><path class="ink" stroke-width="1.1" d="M16 13.4 V18.6"/><g fill="currentColor"><circle cx="11.6" cy="14.4" r="0.75"/><circle cx="13" cy="16" r="0.75"/><circle cx="14.4" cy="17.6" r="0.75"/><circle cx="19" cy="16" r="0.75"/></g></g><path class="ink" stroke-width="1.1" d="M13.8 11.4 C13.2 12.2 12.8 12.6 12.2 13"/></svg>`,
  // The set already sits a cat up (`cat`, worn by Coming Back Around), so a second cat was
  // always going to be the same animal twice. This is what the cat leaves instead: a print
  // pressed on the page, with a smaller one trailing off behind it and the walk curving back
  // round, which is the other half of what that answer is called.
  pawprint:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="0.95" opacity="0.35" fill="none" stroke-linecap="round" stroke-dasharray="0.1 2.1" d="M5.4 8.4 C3.4 12.4 4.6 16.4 7.6 18.4"/><g class="ink-fill"><ellipse cx="8" cy="10.4" rx="1.7" ry="2.1" transform="rotate(-20 8 10.4)"/><ellipse cx="11.3" cy="8.7" rx="1.75" ry="2.2"/><ellipse cx="15" cy="9.1" rx="1.75" ry="2.2" transform="rotate(12 15 9.1)"/><ellipse cx="18" cy="11.4" rx="1.65" ry="2.05" transform="rotate(28 18 11.4)"/><path d="M13 20.6 C9.8 20.6 7.4 18.8 7.4 16.4 C7.4 14 9.6 12.6 13 12.6 C16.4 12.6 18.6 14 18.6 16.4 C18.6 18.8 16.2 20.6 13 20.6 Z"/></g><g class="ink-fill"><circle cx="2.9" cy="4.1" r="0.72"/><circle cx="4.6" cy="3.2" r="0.72"/><circle cx="6.3" cy="3.8" r="0.72"/><ellipse cx="4.6" cy="6.1" rx="2.1" ry="1.6"/></g></svg>`,
  // gold rush, taken at face value: a pickaxe and a nugget with a glint. The pan read as a bowl
  // of soup
  goldpan:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="2" d="M4.6 21.2 L15.8 7.8"/><path class="ink-fill" d="M10.2 2.9 C14 1.8 20.4 6.6 21 11.9 C18.6 8.6 14.6 5.4 10.2 2.9 Z"/><path class="ink-fill" stroke-width="1.4" d="M13.8 19.8 L15.2 17.2 L18.2 16.6 L20.6 18 L20.2 20.8 L17 21.6 Z"/><path class="ink" stroke-width="0.9" opacity="0.55" d="M15.2 17.2 L17 19 L20.6 18 M17 19 L17 21.6"/><path class="ink" stroke-width="1.1" d="M21.4 13.2 V15.4 M20.3 14.3 H22.5"/></svg>`,
  // the house at the end of the lane, lit, which is the one thing that song is about
  homepath:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12.8 2.6 L21 8.8 V16.2 H4.6 V8.8 Z"/><rect class="ink-fill" x="17.2" y="4.6" width="2.1" height="2.6"/><rect class="ink" fill="none" stroke-width="1.2" x="11.6" y="11.4" width="3" height="4.8"/><rect class="ink" fill="none" stroke-width="1" x="7" y="10.6" width="2.6" height="2.6"/><path class="ink-fill" d="M11.6 16.2 H14.6 L8.8 21.8 H1.4 Z"/><g class="ink" stroke-width="1" opacity="0.5"><path d="M12.4 17.6 L11.6 18.4"/><path d="M9.8 20 L8.8 20.9"/></g></svg>`,
  // the cup on the saucer, still steaming, which is where it all begins again
  coffeecup:`<svg viewBox="0 0 24 24"><g class="ink" stroke-width="1.05" opacity="0.65" fill="none"><path d="M9 5.4 C8 4.2 9.2 3.2 8.4 2"/><path d="M12 5.2 C11 3.8 12.4 3 11.6 1.6"/><path d="M15 5.4 C14 4.2 15.2 3.2 14.4 2"/></g><path class="ink-fill" d="M4.6 7.8 H17.4 L16.5 16.2 C16.35 17.6 15.3 18.4 13.9 18.4 H8.1 C6.7 18.4 5.65 17.6 5.5 16.2 Z"/><path class="ink" fill="none" stroke-width="1.35" d="M17.3 9.6 C19.9 9.2 21.4 10.4 21.2 12.2 C21 14 19.4 15 17 14.6"/><ellipse class="ink" fill="none" stroke-width="1.4" cx="11" cy="20.2" rx="7.6" ry="1.5"/></svg>`,
  // A tent under two stars.
  starrytent: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3 21.2 L12.9 5 M21.2 21.2 L11.2 5"/><path class="ink-fill" d="M1.6 21.4 H22.4"/><path class="ink" d="M12 8.6 C11.8 13.4 10.6 17.6 8.4 21 M12 8.6 C12.4 13.4 13.6 17.6 15.8 21"/><path fill="currentColor" stroke="none" d="M4.8 2.2 L5.8 4.9 L8.5 5.9 L5.8 6.9 L4.8 9.6 L3.8 6.9 L1.1 5.9 L3.8 4.9 Z M19.4 3 L20.2 5.1 L22.3 5.9 L20.2 6.7 L19.4 8.8 L18.6 6.7 L16.5 5.9 L18.6 5.1 Z"/></svg>`,
  // the station plate hung on its two rods with a big 13 on it, over the tiled wall. The plate
  // lost inside the tiles before, and the whole mark read as a brick wall
  stationsign:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.2" d="M7 1.8 V6.2 M17.2 1.6 V6.2"/><rect class="ink-fill" x="2.4" y="6.2" width="19.2" height="9.4" rx="1.4"/><path class="ink" stroke-width="1.9" d="M7.8 9.4 L9.4 8.4 V13.4"/><path class="ink" stroke-width="1.9" d="M12.4 9 C13.4 8 15.6 8.1 15.6 9.6 C15.6 10.6 14.6 10.9 13.8 10.9 C14.8 10.9 15.9 11.3 15.9 12.3 C15.9 13.9 13.4 14.1 12.3 13.1"/><g class="ink" stroke-width="0.9" opacity="0.4"><path d="M1.6 18.4 H22.4 M1.6 21.6 H22.4 M5 18.4 V21.6 M11 18.4 V21.6 M17 18.4 V21.6"/></g></svg>`,
  // Speak Now, crashing the wedding: the three-tier cake with its topper knocked flying off the
  // top. Two bells tied on a ribbon read as a pair of kitchen scales
  weddingbells:`<svg class="fine" viewBox="0 0 24 24"><rect class="ink-fill" x="3.4" y="15.4" width="17.2" height="5.8" rx="1"/><rect class="ink-fill" x="5.8" y="10.4" width="12.4" height="5" rx="0.9"/><rect class="ink-fill" x="8.4" y="6.4" width="7.2" height="4" rx="0.8"/><g class="ink" stroke-width="1" opacity="0.55"><path d="M3.6 17.2 q1.4 1.4 2.8 0 q1.4 1.4 2.8 0 q1.4 1.4 2.8 0 q1.4 1.4 2.8 0 q1.4 1.4 2.8 0 q1.4 1.4 2.8 0"/><path d="M6 12 q1.5 1.4 3 0 q1.5 1.4 3 0 q1.5 1.4 3 0 q1.5 1.4 3 0"/></g><path class="ink" stroke-width="1.3" d="M1.8 21.8 H22.2"/><path class="ink" stroke-width="1.1" d="M12.6 6.2 L16.4 3.6"/><path class="ink-fill" stroke-width="1.2" d="M17.4 4.2 C16.2 3.4 16.3 1.7 17.5 1.6 C18.1 1.6 18.4 2 18.5 2.4 C18.8 1.9 19.4 1.7 19.9 1.9 C21 2.4 20.3 3.9 17.4 4.2 Z"/><path class="ink" stroke-width="1" d="M20.8 5.8 L22.2 6.6 M20 7.4 L21.2 8.6"/></svg>`,
  // the stone, the grass and three lines of inscription, for the streak that is under it
  headstone:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6 20.4 V11.6 A6 6 0 0 1 18 11.6 V20.4 Z"/><g class="ink" stroke-width="1.1" opacity="0.8"><path d="M8.8 11.6 H15.2"/><path d="M8.8 14.4 H15.2"/><path d="M9.6 17.2 H14.4"/></g><path class="ink" stroke-width="1.5" d="M2.6 20.8 H21.4"/><g class="ink" stroke-width="1" opacity="0.6" fill="none"><path d="M4.4 20.6 C4.1 19.2 4.6 18.2 5.6 17.6"/><path d="M19.6 20.6 C19.9 19.2 19.4 18.2 18.4 17.6"/></g></svg>`,
  // the record gone soft in the heat, its bottom edge dripping, with a lick of flame still on top.
  // Burning red, and it was the right album. A box with flames on its lid read as a birthday cake
  burningsleeve:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.6 13.4 A7.4 7.4 0 0 1 19.4 13.4 C19.4 15.4 18.8 16.8 18 17.8 L17.9 20.2 C17.9 21.4 16.3 21.4 16.3 20.2 L16.3 19.2 C15.2 19.9 14 20.3 12.8 20.4 L12.8 22.2 C12.8 23.6 10.8 23.6 10.8 22.2 L10.8 20.4 C8.4 19.9 6.6 18.6 5.6 17 C4.9 15.8 4.6 14.8 4.6 13.4 Z"/><path class="ink" stroke-width="0.8" opacity="0.45" d="M6.6 13.4 A5.4 5.4 0 0 1 17.4 13.4 C17.4 15 16.8 16.4 15.6 17.4"/><ellipse cx="12" cy="13.6" rx="2" ry="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="13.5" r="0.45" fill="var(--paper)" stroke="none"/><path class="ink-fill" stroke-width="1.5" d="M9.2 6.6 C8 4.8 8.8 3 10.2 2 C10.4 3.2 10.9 3.8 11.5 4 C11.4 2.4 12.2 1 13.8 0.2 C13.8 2 15.4 3.6 15 6 C14.9 6.3 14.8 6.5 14.6 6.7"/></svg>`,
  /* The Ruthless batch: eight marks for the mode where the clock is the score. Judged at 30px
     first (scripts/ruthless/ruthless-batch-icons.html) rather than large, which is what caught five of
     them: footprints that read as a string of beads, a knot that read as a squiggle, an
     eraser that read as a book. Every one is drawn against its nearest existing neighbour. */
  // named off a single word: that word on a card, and a stopwatch whose hand has moved one tick.
  // Ruthless scores in seconds, so the second is the feat. The monocle read as a zoom-out button
  oneword: `<svg viewBox="0 0 24 24"><rect class="ink-fill" x="1.6" y="2.4" width="10" height="5.6" rx="0.5" transform="rotate(-6 6.6 5.2)"/><path class="ink" stroke-width="2" d="M3.6 5.8 C4.6 4.6 5.6 6.8 6.6 5.4 C7.4 4.4 8.4 6.2 9.4 5"/><circle class="ink-fill" cx="14.8" cy="15" r="6.4"/><path class="ink" stroke-width="1.6" d="M13.4 7 H16.2 M14.8 7 V8.6"/><path class="ink" stroke-width="1.3" d="M19.4 9.4 L20.4 8.4"/><g class="ink" stroke-width="0.9" opacity="0.5"><path d="M14.8 9.6 V10.6"/><path d="M20.2 15 H19.2"/><path d="M14.8 20.4 V19.4"/><path d="M9.4 15 H10.4"/></g><path class="ink" stroke-width="1.6" d="M14.8 15 L15.6 10"/><circle cx="14.8" cy="15" r="0.9" fill="currentColor" stroke="none"/><path d="M14.8 15 L14.8 9.4 A5.6 5.6 0 0 1 15.4 9.43 Z" fill="currentColor" stroke="none" opacity="0.6"/></svg>`,
  // a cord tied off, two loops and two tails. A bracelet is a thing you knot on
  heldknot:   `<svg viewBox="0 0 24 24"><g class="ink-fill" fill="none"><path d="M1.6 18.2 C4.8 18.2 6.8 15.4 9.4 13.6"/><path d="M22.4 18.2 C19.2 18.2 17.2 15.4 14.6 13.6"/><path d="M10.6 11.6 C7 6.6 3.2 10.4 6.4 12.6 C8.2 13.85 10.1 12.9 10.6 11.6 Z"/><path d="M13.4 11.6 C17 6.6 20.8 10.4 17.6 12.6 C15.8 13.85 13.9 12.9 13.4 11.6 Z"/></g><ellipse class="ink-fill" cx="12" cy="12.4" rx="1.6" ry="1.9"/></svg>`,
  // a judge's gavel coming down: sure every time, and nothing taken back. The untouched eraser it
  // replaced read as the stub of a fat pencil
  eraser:`<svg viewBox="0 0 24 24"><g transform="rotate(-32 11 9)"><path class="ink-fill" d="M5.6 4 H16.4 V11.6 H5.6 Z"/><path d="M5.4 3 V12.6 M16.6 3.1 V12.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g><path class="ink-fill" d="M12.6 12.2 L20.2 20.8"/><path class="ink-fill" d="M2.4 18.6 H12.4 V21.8 H2.4 Z"/></svg>`,
  // bottom lamp lit and the other two left faint, so the mark says GO rather than "traffic light"
  greenlight: `<svg viewBox="0 0 24 24"><rect class="ink-fill" x="5.6" y="2.2" width="10" height="17.2" rx="2.4"/><g class="ink" stroke-width="1.15" opacity="0.4" fill="none"><circle cx="10.6" cy="6.4" r="1.7"/><circle cx="10.6" cy="10.8" r="1.7"/></g><circle class="ink-fill" cx="10.6" cy="15.3" r="2.5"/><path class="ink" stroke-width="1.4" d="M10.6 19.4 V22"/><g class="ink" stroke-width="1.3" stroke-linecap="round" opacity="0.7"><path d="M18 13.4 H21.4"/><path d="M18.4 16.4 H22.4"/></g></svg>`,
  // a pocket watch with a wing on it, already leaving. The tilted wall clock it replaced got
  // lost among the other clocks
  clockrush:`<svg viewBox="0 0 24 24"><g transform="rotate(-16 9 14)"><circle class="ink-fill" cx="9" cy="14.6" r="6.6"/><path class="ink" d="M9 7.8 V5.8"/><circle cx="9" cy="4" r="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M9 10.8 V14.6 L11.6 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></g><path class="ink-fill" d="M13.4 9 C14.4 5.6 17.6 2.8 22.4 2 C22.4 4 21.8 5.4 20.8 6.4 C21 7.8 20.2 9.4 18.8 10.2 C18.8 11.6 17.4 13 15.6 13.2"/><path d="M20.6 6.4 C19 7 17.8 7.2 16.6 7.2 M18.6 10.2 C17.6 10.4 16.8 10.4 16 10.2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  // caught mid-blink rather than shut: a sliver of iris still showing, flicks above. The closed
  // eye with lashes below is eyeclosed
  blink:      `<svg viewBox="0 0 24 24"><path class="ink-fill" fill="none" d="M2.6 13.6 C6.8 18.4 17.2 18.4 21.4 13.6"/><path class="ink-fill" fill="none" d="M2.6 13.6 C6.8 11.2 17.2 11.2 21.4 13.6"/><path class="ink" stroke-width="1.4" fill="none" d="M9.4 13.6 A2.6 2.6 0 0 0 14.6 13.6 Z"/><g class="ink" stroke-width="1.25" stroke-linecap="round" opacity="0.7"><path d="M5.8 8.6 L4.4 6"/><path d="M12 7.8 V4.8"/><path d="M18.2 8.6 L19.6 6"/></g></svg>`,
  // two shoe prints heading up and off the page, left then right. Sole and heel are separate
  // shapes, because that gap is what stops a print reading as a bead
  walkedaway:`<svg viewBox="0 0 24 24"><g transform="translate(6.6 13.4) rotate(6)"><path class="ink-fill" d="M0.2 -8 C2.9 -8 3.9 -5.4 3.6 -2.9 C3.4 -1 2.7 0.2 2.5 2 L-1.9 2.1 C-2.1 0.2 -3.2 -1.2 -3.3 -3.6 C-3.4 -6 -2.2 -8 0.2 -8 Z"/><path fill="currentColor" d="M-2.5 4.5 L3 4.4 C3.7 7.2 2.6 8.8 0.4 8.8 C-1.9 8.8 -3 7.2 -2.5 4.5 Z"/></g><g transform="translate(16.9 10.4) rotate(12) scale(-1 1)"><path class="ink-fill" d="M0.2 -8 C2.9 -8 3.9 -5.4 3.6 -2.9 C3.4 -1 2.7 0.2 2.5 2 L-1.9 2.1 C-2.1 0.2 -3.2 -1.2 -3.3 -3.6 C-3.4 -6 -2.2 -8 0.2 -8 Z"/><path fill="currentColor" d="M-2.5 4.5 L3 4.4 C3.7 7.2 2.6 8.8 0.4 8.8 C-1.9 8.8 -3 7.2 -2.5 4.5 Z"/></g></svg>`,
  // an ear with two notes drifting in. You did not know it, you heard it
  heardit:    `<svg viewBox="0 0 24 24"><path class="ink-fill" fill="none" d="M7.4 21.4 C7.4 18.4 5.4 17.2 4.6 14.4 C3.3 10 5.7 4.8 10.4 4.8 C14.4 4.8 16.6 8 16 11.4 C15.4 14.6 12 14.4 11.6 16.6 C11.3 18.3 12.7 19 13.9 18.3"/><path class="ink" stroke-width="1.35" fill="none" d="M10.2 8.8 C12.5 8.8 13.1 11.1 12 12.5"/><g class="ink-fill"><ellipse cx="17.9" cy="11.5" rx="1.25" ry="1" transform="rotate(-22 17.9 11.5)"/><ellipse cx="21.6" cy="10.3" rx="1.25" ry="1" transform="rotate(-22 21.6 10.3)"/></g><g class="ink" stroke-width="1.3" fill="none"><path d="M19 11.1 V5 L22.7 3.8 V9.9"/><path d="M19 6.6 L22.7 5.4"/></g></svg>`,

  /* ---- The Mastery batch's own marks (2026-08-19) ----
     The last seven charms wearing the dashed question mark, all of them off the Skills &
     Mastery shelf. That shelf is the only one whose feats are about the PLAYER rather than
     about the songs, so none of these marks is allowed to be a bracelet, a page or a record:
     they are the objects on the desk that measure a person and the things a person puts on.

     Three of them are measurements (the level, the candelabra, the ladder), one is the mark
     a pair of hands leaves, and three are things worn or worked (the dressed notebook, the
     empty bar, the gumball machine). Same rule as the Core and Catalogue batches:
     detail inside a shape is drawn in currentColor, never knocked out in --paper, because
     `.charm` renders both ink classes as outline and a paper knockout would vanish. Note
     also that `.charm` FORCES the two stroke widths, so anything that needs a weight of its
     own is a classless stroke rather than an `ink` path with an attribute. */

  // A spirit level: one long bar with the bubble window cut into it, and a hanging hole at one end.
  spiritlevel: `<svg viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" stroke="none" d="M1.3 8.2 L22.4 7.9 C23.2 7.9 23.6 8.3 23.6 9 L23.7 15.8 C23.7 16.6 23.3 17 22.5 17 L1.5 17.2 C0.7 17.2 0.3 16.8 0.3 16.1 L0.2 9.3 C0.2 8.6 0.6 8.2 1.3 8.2 Z M5 9.8 C3.2 9.9 2.4 10.9 2.4 12.6 C2.4 14.4 3.2 15.5 5.1 15.5 L14.4 15.4 C16.2 15.4 17 14.3 17 12.5 C17 10.7 16.1 9.7 14.4 9.7 Z M18.849999999999998 12.4 a1.55 1.55 0 1 0 3.1 0 a1.55 1.55 0 1 0 -3.1 0 Z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1" d="M6.8 9.9 V15.3 M12.7 9.8 V15.2"/><ellipse cx="9.8" cy="11.6" rx="1.6" ry="1.1" fill="currentColor" stroke="none"/></svg>`,
  // A hanging chandelier with five crystals, one for each skill.
  chandelier: `<svg viewBox="0 0 24 24"><circle stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.2" cx="12" cy="2.2" r="1.2"/><path class="ink" d="M12 3.6 V11 M12 5.4 C9.6 7.8 6.4 9.6 3.4 11.4 M12 5.4 C14.4 7.8 17.6 9.6 20.6 11.4"/><ellipse class="ink-fill" cx="12" cy="12.4" rx="9.3" ry="2.3"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1" d="M3.4 13.4 V16 M20.6 13.4 V16 M7.6 14.6 V17.4 M16.4 14.6 V17.4 M12 14.8 V18"/><g fill="currentColor" stroke="none"><path d="M3.4 14.8 L4.9 17.1 L3.4 19.6 L1.9 17.1 Z"/><path d="M20.6 14.8 L22.1 17.1 L20.6 19.6 L19.1 17.1 Z"/><path d="M7.6 16.2 L9.2 18.6 L7.6 21.2 L6 18.6 Z"/><path d="M16.4 16.2 L18 18.6 L16.4 21.2 L14.8 18.6 Z"/><path d="M12 16.6 L13.9 19.6 L12 22.8 L10.1 19.6 Z"/></g></svg>`,
  // the top of the climb: a ladder with a big flag planted at the very top. The mastery board's
  // own capstones are a microphone and a closed strand, so this one is deliberately the CLIMB
  // rather than the crown
  topladder:`<svg viewBox="0 0 24 24"><path class="ink" d="M7.2 22.2 L8 8.2"/><path class="ink" d="M16.4 22.2 L15.6 8.2"/><path class="ink" d="M8 10.8 H15.7"/><path class="ink" d="M7.7 14.3 L15.9 14.1"/><path class="ink" d="M7.5 17.6 H16"/><path class="ink" d="M7.4 20.8 L16.2 20.6"/><path class="ink" d="M11.8 10.6 V1.7"/><path class="ink-fill" d="M11.8 1.9 C14.4 0.9 16.6 3.2 21 1.8 L19.2 4 L20.8 6.2 C17 7.4 14.6 5.2 11.8 6.2"/></svg>`,
  // ink in all five in one run, drawn as the print it leaves: a whole hand pressed down solid,
  // five fingers and all of them wet. Square on, which keeps it clear of the manicule's
  // pointing finger
  inkedhand:`<svg viewBox="0 0 24 24"><g transform="rotate(-4 12 13)"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3.1"><path d="M8.9 12 L6.7 5.6"/><path d="M12 11 L11.7 3.5"/><path d="M15 11.4 L16.5 4.7"/><path stroke-width="2.7" d="M17.3 13.4 L20.4 8.6"/><path d="M8.6 18 L3.5 13.4"/></g><path fill="currentColor" d="M7.6 12.2 C9.6 10.9 15.6 10.8 18.2 12.8 C18.9 16 17.8 20.2 15.7 21.7 C13.7 22.8 10.8 22.6 9.2 21.2 C7.5 19.6 6.9 15 7.6 12.2 Z"/></g></svg>`,
  // the whole wardrobe worn at once, on the thing that wears it: the notebook dressed to go out,
  // dark glasses across the cover and a bow tie below. It does not try to show the five
  // cosmetics, because five details on one cover are unreadable at 30px
  dressednotebook:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6.4 7.6 V3.2 C6.4 2.5 6.8 2.1 7.5 2.1 H18 C18.7 2.1 19 2.5 19 3.2 V7.4"/><path class="ink-fill" d="M19 11.4 V20.6 C19 21.3 18.7 21.7 18 21.7 H7.5 C6.8 21.7 6.4 21.3 6.4 20.6 V12"/><path class="ink" d="M3.6 5 H7.4 M3.6 16 H7.4 M3.6 19 H7.4"/><path fill="currentColor" d="M4 7.6 L21.4 6.8 L21.2 9 C20.8 12.4 15 13 14.2 9.4 L12 9.4 C11.6 13.2 5.2 13.4 4.4 9.8 Z"/><path fill="currentColor" d="M12.8 16.1 L16.6 14.2 V19.2 L12.8 17.4 L9 19.4 V14.4 Z"/><path fill="none" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round" d="M12.8 16.1 L16.6 14.2 V19.2 L12.8 17.4 L9 19.4 V14.4 Z"/></svg>`,
  // the blank start button: lips zipped shut, pull tab hanging off the end. The quiet one,
  // wearing the button that says nothing. The bar of music with a rest in it before this
  // came out as a solid black slab at charm size
  restbar:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.6 12 C4.6 8.4 7.6 6.6 9.6 7.4 C10.6 7.8 11.4 8.2 12 8.2 C12.6 8.2 13.4 7.8 14.4 7.4 C16.4 6.6 19.4 8.4 21.4 12 C19.4 15.8 16 17.6 12 17.6 C8 17.6 4.6 15.8 2.6 12 Z"/><path class="ink" stroke-width="1.3" d="M3.4 12 H17.8"/><path class="ink" stroke-width="0.9" d="M5.2 11 V13 M7.2 11 V13 M9.2 11 V13 M11.2 11 V13 M13.2 11 V13 M15.2 11 V13"/><rect class="ink-fill" stroke-width="1.2" x="17.6" y="10.7" width="2.2" height="2.6" rx="0.4"/><path class="ink-fill" stroke-width="1.2" d="M18 13.3 L17.4 17.4 H20.2 L19.4 13.3"/></svg>`,
  // three cosmetics handed to chance: a gumball machine, one turn of the handle and it picks for
  // you. The folded paper fortune teller read as a quilt square. Dice were unavailable
  // three times over: the randomiser already wears a pair, and two charms are drawn from them
  fortuneteller:`<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9.6 1.4 H14.4 L15 3.2 H9 Z"/><circle class="ink-fill" cx="12" cy="8.8" r="6.6"/><g fill="currentColor"><circle cx="8.6" cy="11" r="1.3"/><circle cx="12" cy="12.4" r="1.3"/><circle cx="15.3" cy="10.8" r="1.3"/><circle cx="11.6" cy="8.9" r="1.3"/><circle cx="14.4" cy="7.2" r="1.3"/></g><path class="ink-fill" d="M7.6 15.2 L5.4 22 H18.8 L16.4 15.2"/><path class="ink" d="M10.4 18.6 H13.8"/></svg>`,
  /* ---- The last twelve stand-ins, drawn for real (2026-09-17) ----
     Every charm still wearing the dashed question mark: two one-offs off the buzzer and desk,
     the miss-pattern secret, Long Story Long's pair, and the seven the Running Order / Word
     Cloud / endless work shipped on. Each is priced in the thing its charm is about, and
     each was checked against the mark it sits nearest so the set stays readable at 34px. */
  // a firecracker with its fuse burnt down to the nub and the burnt length dotted behind it.
  // A clock was unavailable six times over (stopwatch, halfdial, lasttick, clockrush,
  // hourglass, clock), so the last hundredth is told by the fuse
  lastfuse:`<svg viewBox="0 0 24 24"><rect class="ink-fill" x="9" y="8.6" width="6" height="13.2" rx="1.1"/><g class="ink" stroke-width="0.95" opacity="0.6"><path d="M9 12.4 L15 10.4"/><path d="M9 15.8 L15 13.8"/><path d="M9 19.2 L15 17.2"/></g><path class="ink" stroke-width="1.4" d="M12 8.6 V7.3"/><path class="ink" stroke-width="1" opacity="0.4" stroke-dasharray="0.1 1.5" d="M12 7.2 C12.6 5 15 4 17 4.6 C19 5.2 19.6 3.4 21 2.4"/><g class="ink" stroke-width="1.15"><path d="M12 4.4 V2.6"/><path d="M13.8 5.1 L15 4.1"/><path d="M10.3 5 L9.1 4.2"/><path d="M14.4 6.8 H15.8"/><path d="M9.7 6.7 H8.5"/></g><circle cx="12" cy="6.2" r="0.85" fill="currentColor"/></svg>`,
  // eleven spines standing and the two holding them up struck out: the miss pattern read off
  // the shelf rather than off the bracelet, because two crossed ends and a clean middle is the
  // one shape in this game you can see at a glance
  bookends:`<svg viewBox="0 0 24 24"><g class="ink-fill"><rect x="2.6" y="7.6" width="3" height="12" rx="0.5" transform="rotate(-3 4.1 13.6)"/><rect x="6.7" y="5.9" width="2.8" height="13.7" rx="0.5" transform="rotate(1 8.1 12.7)"/><rect x="10.5" y="6.9" width="3.2" height="12.7" rx="0.5"/><rect x="14.7" y="5.5" width="2.8" height="14.1" rx="0.5" transform="rotate(-1.5 16.1 12.5)"/><rect x="18.5" y="7.9" width="3" height="11.7" rx="0.5" transform="rotate(2.5 20 13.7)"/></g><g class="ink" stroke-width="2" stroke-linecap="round"><path d="M1.8 19.4 L6.5 7.3"/><path d="M17.9 20 L22 7.5"/></g><path class="ink" stroke-width="1.2" opacity="0.45" d="M2.2 21.2 H21.8"/></svg>`,
  // a page whose every ruled line is written out to the margin and one line still going, nib
  // and all, off the edge of the paper. The opposite number of everycrossed, which is the same
  // page with all five lines struck: here nothing was struck and nothing was kept short
  filledlines:`<svg viewBox="0 0 24 24"><g transform="rotate(-2.5 12 12)"><rect class="ink-fill" x="3.2" y="2.6" width="13.8" height="18.6" rx="1.2"/><path class="ink" stroke-width="1" opacity="0.4" d="M5.9 3.1 V20.7"/><g class="ink" fill="none" stroke-width="1.15" stroke-linecap="round"><path d="M6.9 6.4 C8 5.4 8.7 7 9.8 6.2 C10.7 5.6 11.5 6.9 12.6 6.2 C13.6 5.6 14.6 6.8 15.8 6.3"/><path d="M6.9 9.6 C8 8.6 8.8 10.2 9.9 9.4 C10.8 8.8 11.6 10 12.7 9.4 C13.7 8.8 14.9 10 15.9 9.5"/><path d="M6.9 12.8 C8 11.8 8.7 13.4 9.8 12.6 C10.7 12 11.7 13.2 12.8 12.6 C13.8 12 14.8 13.2 15.7 12.7"/><path d="M6.9 16 C8 15 8.8 16.6 9.9 15.8 C10.8 15.2 11.6 16.4 12.7 15.8 C13.7 15.2 15 16.4 16 15.9"/><path d="M6.9 19.2 C8 18.2 8.7 19.8 9.8 19 C10.7 18.4 11.7 19.6 12.8 19 C14.1 18.3 16 19.4 18.2 18.4 C19.4 17.8 20.4 18.5 21.4 18"/></g><path class="ink-fill" d="M21.2 16.6 L23.4 17.3 L21.6 19.2 L20.7 18.4 Z"/></g></svg>`,
  // an ink bottle knocked on its side, the ink running out across the desk: the one charm in
  // the game where too much ink is the feat. A blot soaking through a ruled page was drawn
  // first and read as an eye, the hazard of a dark centre inside a round outline
  inkwell:`<svg viewBox="0 0 24 24"><g transform="translate(8.6 11.4) rotate(100)"><path class="ink-fill" d="M-4.4 5 V-1.2 C-4.4 -2.6 -3.2 -3.4 -1.8 -3.6 V-5 H1.8 V-3.6 C3.2 -3.4 4.4 -2.6 4.4 -1.2 V5 C4.4 5.6 4 6 3.4 6 H-3.4 C-4 6 -4.4 5.6 -4.4 5 Z"/><rect class="ink-fill" stroke-width="1.3" x="-2.4" y="-6.3" width="4.8" height="1.4" rx="0.4"/></g><path d="M15.4 11.6 C17.4 11.8 18.6 13 18.8 14.6 C21 15 22.4 16.4 21.6 18 C20.6 19.8 15 20 11.6 19.6 C9.8 19.4 9.6 18.4 11 18 C13.4 17.4 15.6 16.8 16.2 15.2 C16.6 14 16.2 13 15.4 12.8 Z" fill="currentColor"/><path d="M20.4 7.6 C21.2 8.6 21.3 9.5 20.4 9.5 C19.5 9.5 19.6 8.6 20.4 7.6 Z" fill="currentColor"/><path class="ink" stroke-width="0.9" opacity="0.4" d="M1.8 17.4 H8.6"/></svg>`,
  // A fox's head, ears up, facing you.
  foxhead: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M3.2 2.2 C5.6 2.8 7.8 4.4 9.4 6.6 C11 6.2 13.2 6.2 14.9 6.5 C16.4 4.4 18.4 2.9 20.9 2.5 C21.6 5.6 21.4 8.6 20.3 10.9 C20.6 12 21.4 13 22.4 13.7 C19.8 14.4 17.6 16 16 18.2 C14.8 19.9 13.6 21.4 12.1 21.9 C10.4 21.3 9.2 19.8 8 18.1 C6.4 15.9 4.2 14.3 1.6 13.6 C2.7 12.9 3.4 12 3.8 10.8 C2.6 8.4 2.5 5.4 3.2 2.2 Z"/><path fill="currentColor" stroke="none" d="M3.4 2.6 C5.4 3.2 7 4.6 8 6.4 L4 8 C3.2 6.2 3.1 4.2 3.4 2.6 Z M20.7 2.9 C18.8 3.5 17.2 4.8 16.3 6.4 L20.3 8.1 C21 6.4 21 4.4 20.7 2.9 Z"/><path fill="currentColor" stroke="none" d="M9.8 18.6 C11 17.9 13.1 17.9 14.3 18.6 C13.8 20.3 12.9 21.4 12.1 21.6 C11.2 21.3 10.3 20.2 9.8 18.6 Z"/><circle cx="8.4" cy="11.6" r="1" fill="currentColor" stroke="none"/><circle cx="15.8" cy="11.7" r="1" fill="currentColor" stroke="none"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.2" d="M4.6 13.6 C7.6 13.4 9.6 14.6 10.6 17.4 M19.4 13.8 C16.6 13.5 14.6 14.7 13.6 17.4"/></svg>`,
  // the heart keeping the time itself, hand still short of the half: the track named off
  // memory while the countdown had plenty left. Not halfdial, which is a real clock face gone
  // half dark; this one is not a clock at all, it is the thing you knew it by
  heartdial:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12 21.1 C12 21.1 3.4 15.3 3.4 9.5 C3.4 6.5 5.6 4.6 8.1 4.6 C9.8 4.6 11.3 5.6 12 7 C12.8 5.6 14.3 4.6 16 4.6 C18.5 4.6 20.6 6.5 20.6 9.5 C20.6 15.3 12 21.1 12 21.1 Z"/><g class="ink" stroke-width="1.6" stroke-linecap="round"><path d="M12 12.6 V8.4"/><path d="M12 12.6 L15.9 12.9"/></g><circle cx="12" cy="12.6" r="0.9" fill="currentColor" stroke="none"/><g class="ink" stroke-width="1" opacity="0.5"><path d="M12 7.2 V8.1"/><path d="M17.1 12.5 L16.2 12.5"/><path d="M6.9 12.4 L7.9 12.5"/><path d="M12 17.6 V16.7"/></g></svg>`,
  // the song written out as nothing but its own words, the ones it leans on inked heaviest:
  // the page the game deals, drawn as the page you cleared ten of. The faint outline is the
  // only cloud in the set, and the words are drawn as strokes so they read solid everywhere
  wordcloud:`<svg viewBox="0 0 24 24"><path class="ink" fill="none" stroke-width="1.45" d="M6.9 19.6 A4.6 4.6 0 0 1 4.9 10.8 A5.4 5.4 0 0 1 15.4 8.6 A4.2 4.2 0 0 1 19.6 11.4 A4 4 0 0 1 18 19.5 Z"/><g class="ink" fill="none" stroke-linecap="round"><path stroke-width="1.5" d="M8.2 11.4 H11.2"/><path stroke-width="2.6" d="M12.4 11.2 H17.4"/><path stroke-width="1.2" d="M6.2 13.6 H8"/><path stroke-width="2.1" d="M9.2 13.9 H15.2"/><path stroke-width="1.35" d="M16.4 13.7 H18.3"/><path stroke-width="1.8" d="M7 16.2 H10.4"/><path stroke-width="1.15" d="M11.6 16.4 H13.4"/><path stroke-width="1.55" d="M14.6 16.1 H17.6"/></g></svg>`,
  // the reading glasses, with one word left under each lens and the rest of the page gone
  // faint. The spare pages are the game handing over less of the song, so the charm is drawn
  // as the thing you do about that rather than as another cloud with words taken out
  spectacles:`<svg viewBox="0 0 24 24"><g class="ink" fill="none" stroke-width="1.6"><rect x="2.2" y="8.9" width="8.1" height="6.5" rx="2.4"/><rect x="13.2" y="8.4" width="8.4" height="6.8" rx="2.4"/><path d="M10.3 11.5 C11.3 10.7 12.2 10.7 13.2 11.4"/><path d="M2.3 10.3 C1.5 9.4 1 8.4 0.9 7.2"/><path d="M21.5 9.9 C22.3 9.1 22.8 8.2 23 7.1"/></g><g class="ink" fill="none" stroke-linecap="round"><path stroke-width="1.7" d="M4.3 12.2 H8.1"/><path stroke-width="1.5" d="M15.4 11.7 H19.2"/></g><g class="ink" fill="none" stroke-linecap="round" opacity="0.25"><path stroke-width="1.3" d="M6.4 5.6 H11.2"/><path stroke-width="1.2" d="M14.6 18.8 H18.2"/><path stroke-width="1.1" d="M4.8 19.2 H8"/></g></svg>`,
  // a pleated strip of pages folded on and on, running off both edges of the frame because an
  // endless run has no last page to draw. Thirteen deep is the notebook's own number, so the
  // mark is paper rather than a counter
  concertina:`<svg viewBox="0 0 24 24"><g class="ink-fill"><path d="M0.6 9.2 L5 12.4 L5 19.2 L0.6 16 Z"/><path d="M5 12.4 L9.4 9 L9.4 15.8 L5 19.2 Z"/><path d="M9.4 9 L13.8 12.2 L13.8 19 L9.4 15.8 Z"/><path d="M13.8 12.2 L18.2 8.8 L18.2 15.6 L13.8 19 Z"/><path d="M18.2 8.8 L23.4 12.6 L23.4 19.4 L18.2 15.6 Z"/></g><g class="ink" stroke-width="0.85" opacity="0.35" fill="none" stroke-linecap="round"><path d="M6.4 14.6 H8.2"/><path d="M6.4 16.6 H7.8"/><path d="M15.2 14.4 H17"/><path d="M15.2 16.4 H16.6"/></g></svg>`,
  // pages as a stair climbing out of the top corner, each tread the edge of the one before:
  // twenty-five deep and the flight still leaving the frame. A twisted band was drawn first
  // and read as a knot at 34px, and the lazy eight (infinity) is a symbol rather than a thing
  paperstairs:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.2 21.4 V17.6 H5.6 V14 H10 V10.4 H14.4 V6.8 H18.8 V2.6 H23.4 V21.4 Z"/><g class="ink" stroke-width="0.9" opacity="0.4" fill="none"><path d="M1.9 19.4 H5"/><path d="M6.3 15.8 H9.4"/><path d="M10.7 12.2 H13.8"/><path d="M15.1 8.6 H18.2"/><path d="M19.5 4.8 H22.6"/></g></svg>`,
  // A plug pulled out of the wall.
  pulledplug: `<svg viewBox="0 0 24 24"><rect class="ink-fill" x="15" y="1.4" width="7.6" height="9" rx="1.6" transform="rotate(4 18.8 5.9)"/><path class="ink" d="M17.5 4.8 L17.4 6.8 M20.3 5 L20.2 7"/><g transform="translate(7.2 15) rotate(-42)"><path class="ink-fill" d="M2.8 -3.9 V3.9 H0.4 C-2.6 3.9 -4.4 2.4 -4.4 0 C-4.4 -2.4 -2.6 -3.9 0.4 -3.9 Z"/><path class="ink" d="M3.6 -1.9 H6.4 M3.6 1.9 H6.4"/></g><path class="ink" d="M4 18 C2.4 19.8 3.2 22.2 6 21.9 C9.2 21.5 11.6 19.8 14.2 20.4 C16.2 20.9 17.4 22 19.8 21.8"/></svg>`,
  /* ---- The second placeholder batch drawn (2026-09-24) ----
     Ten charms from Track by Track, The Capitals, Who Held The Pen and Nashville shipped on the
     dashed question mark while their art was pending. Each was picked from three candidates. */
  // the pencil that wrote the record out, its eraser still square at the corners because it
  // was never once turned round. Two lines of writing under it, and nothing struck out
  cleaneraser:`<svg viewBox="0 0 24 24"><g transform="translate(0 -3.2) rotate(-30 12 12)"><path class="ink-fill" d="M3 12 L6.4 10.2 H16.8 V13.8 H6.4 Z"/><path d="M3 12 L4.5 11.2 V12.8 Z" fill="currentColor" stroke="none"/><path style="stroke-width:0.9" class="ink" opacity="0.45" d="M6.6 12 H16.6"/><rect style="stroke-width:1.2" class="ink" x="16.8" y="10" width="1.9" height="4"/><rect class="ink-fill" x="18.7" y="10.1" width="2.7" height="3.8" rx="0.15"/></g><g style="stroke-width:1" class="ink" fill="none"><path d="M20.4 2.2 L21.4 1.2"/><path d="M22 4.4 L23.2 4.1"/></g><g class="ink" fill="none"><path stroke-width="1.15" d="M3.4 17.4 c0.7 -1 1.2 0.9 2 0 s1.2 0.8 2 -0.1 s1.2 0.9 2 0 s1.2 0.8 2 0 s1.1 0.7 1.9 -0.1"/><path stroke-width="1.05" d="M3.4 20.8 c0.7 -0.9 1.2 0.9 2 0 s1.2 0.8 2 0 s1.1 0.8 1.9 -0.1"/></g></svg>`,
  // a track list too long for a page, coming off a roll, with an arrow running the whole way
  // down beside it: the longest record on the shelf, top to bottom and nowhere skipped
  longscroll:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M5.8 1.6 H15.6 V18"/><path style="stroke-width:1.5" class="ink" d="M5.8 1.6 V18"/><g style="stroke-width:0.9" class="ink" fill="none" opacity="0.55"><path d="M7.6 4 H13.8"/><path d="M7.6 5.8 H12.6"/><path d="M7.6 7.6 H14"/><path d="M7.6 9.4 H11.8"/><path d="M7.6 11.2 H13.4"/><path d="M7.6 13 H12.2"/><path d="M7.6 14.8 H13.8"/></g><rect class="ink-fill" x="4.6" y="17.4" width="12" height="3.8" rx="1.9"/><circle style="stroke-width:0.9" class="ink" cx="14.7" cy="19.3" r="0.8"/><path style="stroke-width:1.4" class="ink" fill="none" d="M19.3 2.6 C19.1 8 19.6 13.4 19.3 20.4"/><path style="stroke-width:1.4" class="ink" fill="none" d="M17.6 18.6 L19.3 20.6 L21 18.4"/></svg>`,
  // twelve records set round like the hours on a clock face, every one of them there, with
  // a heart in the middle. All twelve written out, and the ring is closed
  twelvering:`<svg viewBox="0 0 24 24"><g fill="currentColor" stroke="none"><circle cx="11.7" cy="3.9" r="1.52"/><circle cx="16.1" cy="5.6" r="1.34"/><circle cx="18.4" cy="7.9" r="1.54"/><circle cx="19.9" cy="11.6" r="1.34"/><circle cx="18.9" cy="15.7" r="1.59"/><circle cx="15.6" cy="18.5" r="1.36"/><circle cx="12.4" cy="20.3" r="1.57"/><circle cx="7.6" cy="18.9" r="1.55"/><circle cx="4.7" cy="15.6" r="1.35"/><circle cx="4.1" cy="11.6" r="1.55"/><circle cx="5.3" cy="8" r="1.4"/><circle cx="8.1" cy="5.4" r="1.3"/></g><g fill="var(--paper)" stroke="none"><circle cx="11.7" cy="3.9" r="0.38"/><circle cx="16.1" cy="5.6" r="0.34"/><circle cx="18.4" cy="7.9" r="0.38"/><circle cx="19.9" cy="11.6" r="0.34"/><circle cx="18.9" cy="15.7" r="0.4"/><circle cx="15.6" cy="18.5" r="0.34"/><circle cx="12.4" cy="20.3" r="0.4"/><circle cx="7.6" cy="18.9" r="0.38"/><circle cx="4.7" cy="15.6" r="0.34"/><circle cx="4.1" cy="11.6" r="0.38"/><circle cx="5.3" cy="8" r="0.36"/><circle cx="8.1" cy="5.4" r="0.33"/></g><path style="stroke-width:1.3" d="M12 15.6 C12 15.6 8.6 13.4 8.6 11.1 C8.6 9.9 9.5 9.1 10.5 9.1 C11.2 9.1 11.7 9.5 12 10.1 C12.3 9.5 12.9 9.1 13.6 9.1 C14.6 9.1 15.4 9.9 15.4 11.1 C15.4 13.4 12 15.6 12 15.6 Z" class="ink-fill"/></svg>`,
  // a reading glass over the lyric booklet, a capital swimming up big in the lens. The
  // messages were always printed there; the sweep is having found every one
  magnifier:`<svg viewBox="0 0 24 24"><g style="stroke-width:0.9" class="ink" fill="none" opacity="0.45"><path d="M1.8 4.2 H4.8"/><path d="M1.6 18.4 H6.2"/><path d="M14.6 3.4 H21"/><path d="M17.2 8.6 H22.2"/></g><circle class="ink-fill" cx="10" cy="10.2" r="6"/><path style="stroke-width:2.6" class="ink" d="M14.4 14.6 L20.6 20.8"/><path style="stroke-width:1.9" class="ink" fill="none" d="M11.8 7.4 H8.4 V12.9 H12 M8.4 10.1 H11.1"/></svg>`,
  // a speech bubble holding one capital and a full stop, and nothing else, because that was
  // the whole message. The initial stands for any name, not one in particular
  oneinitial:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.2 3.8 H19.6 C20.7 3.8 21.4 4.5 21.4 5.6 V14.2 C21.4 15.3 20.7 16 19.6 16 H10.6 L5.8 20.4 L6.6 16 H4.2 C3.1 16 2.4 15.3 2.4 14.2 V5.6 C2.4 4.5 3.1 3.8 4.2 3.8 Z"/><path style="stroke-width:2" class="ink" fill="none" d="M7.8 7.2 H13.4 M10.6 7.2 V13"/><circle cx="15.6" cy="12.6" r="1.05" fill="currentColor" stroke="none"/></svg>`,
  // a signature on the dotted line, the X still beside it. Not a nib (nib and feather are
  // worn already): the charm is the name signed, not the pen that did it
  signature:`<svg viewBox="0 0 24 24"><path style="stroke-width:1.3" class="ink" d="M3 14.6 L5.3 17 M5.3 14.6 L3 17"/><path style="stroke-width:1.2" class="ink" opacity="0.7" stroke-dasharray="1.6 1.1" d="M2.6 19.4 H21.4"/><path style="stroke-width:1.5" class="ink" fill="none" d="M6.6 16.8 C7.2 12 9.2 6.2 10.4 7.4 C11.6 8.6 8 14.8 8.6 16 C9.2 17.2 11 12.6 12 12.8 C12.8 13 12 15.8 12.8 16 C13.6 16.2 14.6 13.2 15.6 13.4 C16.4 13.6 15.6 16 16.6 15.9 C17.8 15.8 19.4 13.2 21.2 12.4"/></svg>`,
  // a song she wrote alone: a pen pot with one pencil standing in it. The credits card with one
  // line filled was another ruled box among a dozen
  oneline:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M6 11 H18 L17 21.4 H7 Z"/><path class="ink" stroke-width="1.2" d="M5.4 11 H18.6"/><path class="ink" stroke-width="0.9" opacity="0.4" d="M6.8 14.4 H17.2"/><path class="ink-fill" stroke-width="1.4" d="M10.6 11 L14.4 3.8 L16.2 4.8 L12.6 11"/><path class="ink" stroke-width="1.2" d="M14.4 3.8 L16.5 1.8 L16.2 4.8"/></svg>`,
  // a Nashville run with no wrong calls: a cowboy hat with a tick on the crown. Two columns of
  // ticks, one left empty, read as a spreadsheet
  emptycross:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.8 13.8 C3.4 16.6 7.4 17.8 12 17.8 C16.6 17.8 20.6 16.6 22.2 13.8 C20.4 14.8 17.8 15.2 16.8 15 H7.2 C6.2 15.2 3.6 14.8 1.8 13.8 Z"/><path class="ink-fill" d="M7 15 C6.6 11.4 6.6 7.6 7.8 6 C8.8 4.8 10.4 6.2 12 5.6 C13.6 6.2 15.2 4.8 16.2 6 C17.4 7.6 17.4 11.4 17 15 Z"/><path class="ink" stroke-width="1" opacity="0.5" d="M12 5.8 V7.4"/><path class="ink" stroke-width="1.1" d="M7 12.6 C10.4 13.2 13.6 13.2 17 12.6"/><path class="ink" stroke-width="1.6" d="M9.8 9.4 L11.4 10.8 L14.4 7.6"/></svg>`,
  // the run drawn as a line: along the zero, up for a while, then down through it and still
  // going when the pages ran out. The dashed rule is zero, and the arrow ends under it
  dipchart:`<svg viewBox="0 0 24 24"><path style="stroke-width:1.3" class="ink" d="M2.6 2.6 V21.4"/><path style="stroke-width:1.1" class="ink" opacity="0.6" stroke-dasharray="1.4 1.2" d="M2.6 10.4 H21.8"/><path style="stroke-width:1.7" class="ink" fill="none" d="M2.8 10.4 L6.2 7.6 L8.8 9 L11.4 5.8 L13.8 10.6 L16 9.6 L19 17.6"/><path style="stroke-width:1.6" class="ink" fill="none" d="M16.9 16.8 L19.2 18.4 L20.3 15.8"/></svg>`,
  // a pair of scales hanging dead level: the books balanced to exactly nothing. Not
  // spiritlevel, which is a bubble in a tube; this is weighing, the run's own sum
  levelscale:`<svg viewBox="0 0 24 24"><path style="stroke-width:1.6" class="ink" d="M12 3.4 V20.6"/><path style="stroke-width:1.7" class="ink" d="M7.6 21.2 H16.6"/><circle cx="12" cy="3.2" r="1" fill="currentColor" stroke="none"/><path style="stroke-width:1.6" class="ink" d="M3.6 6 H20.4"/><g style="stroke-width:0.95" class="ink" fill="none"><path d="M4 6.2 L2 12.6 M4 6.2 L6.2 12.6"/><path d="M20 6.2 L17.8 12.4 M20 6.2 L22.1 12.4"/></g><path class="ink-fill" d="M1.6 12.6 H6.6 C6.4 14.6 5.4 15.6 4.1 15.6 C2.8 15.6 1.8 14.6 1.6 12.6 Z"/><path class="ink-fill" d="M17.4 12.4 H22.4 C22.2 14.4 21.2 15.5 19.9 15.5 C18.6 15.5 17.6 14.4 17.4 12.4 Z"/></svg>`,
  // a whole verse on every page: a profile with four lines of verse kept inside it. Not
  // brain, which is the organ; this is the words themselves, learned and carried
  versehead:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7.6 21.8 L7.7 17.6 C5.4 16 4.1 13.6 4.2 10.6 C4.3 6 7.7 2.9 12.2 2.9 C16.3 2.9 19.3 5.5 19.6 9.4 C19.7 10.2 20 10.8 20.4 11.6 L21.2 13.1 C21.4 13.6 21.1 13.9 20.6 13.9 L19.7 13.9 L19.8 15.8 C19.8 17 19 17.7 17.8 17.6 L15.6 17.4 L15.5 21.8"/><g class="ink" stroke-width="1.15"><path d="M7.4 7.4 Q8.22 7.82 9.04 7.47 Q9.86 7.09 10.68 7.45 Q11.5 7.79 12.32 7.3 Q13.14 7.08 13.96 7.41 Q14.78 7.74 15.6 7.39"/><path d="M6.6 10 Q7.42 10.43 8.23 9.97 Q9.05 9.69 9.87 10 Q10.68 10.33 11.5 9.92 Q12.32 9.68 13.13 9.96 Q13.95 10.29 14.77 10.05 Q15.58 9.47 16.4 9.97"/><path d="M6.8 12.6 Q7.64 13.06 8.48 12.73 Q9.32 12.32 10.16 12.49 Q11 13.09 11.84 12.7 Q12.68 12.16 13.52 12.5 Q14.36 12.98 15.2 12.71"/><path d="M8 15.2 Q8.8 15.71 9.6 15.29 Q10.4 14.88 11.2 15.31 Q12 15.57 12.8 15.26"/></g></svg>`,
  /* ---- The third placeholder batch drawn (2026-10-21) ----
     The six charms the one-charm bonus games gained on 2026-10-21, each picked from three
     candidates; three went round a second time, and Close Enough To Touch a third. */
  // just the fast-forward mark, inked by hand with speed ticks behind it. A deck key around
  // it was the first draft and read as a box with a glyph in it
  ffmark:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4.6 6.6 L11.6 11.9 L4.8 17.4 C4.4 13.8 4.4 10.2 4.6 6.6 Z"/><path class="ink-fill" d="M11.8 5.8 L20.2 12 L12 18.4 C11.6 14.2 11.6 10 11.8 5.8 Z"/><g class="ink" stroke-width="1.15" opacity="0.6"><path d="M0.8 9.4 H2.6"/><path d="M0.6 12 H2.8"/><path d="M0.8 14.6 H2.4"/></g></svg>`,
  // two stamp rings pressed half over each other with a star in the overlap: the third stamp,
  // "both", is where the two producers meet. Inner dotted rings were tried and read as mess
  twostamps:`<svg viewBox="0 0 24 24"><ellipse class="ink-fill" cx="8.8" cy="12.6" rx="6.7" ry="6.4" transform="rotate(-10 8.8 12.6)"/><ellipse class="ink-fill" cx="15.4" cy="11.2" rx="6.1" ry="6.4" transform="rotate(14 15.4 11.2)"/><path d="M12.4 9.3 L13.05 10.7 L14.5 10.9 L13.4 11.9 L13.7 13.4 L12.4 12.65 L11.1 13.4 L11.4 11.9 L10.3 10.9 L11.75 10.7 Z" fill="currentColor" stroke="none"/></svg>`,
  // a diamond road sign with a turn arrow on it, the post in a little crooked: "we took a
  // wrong turn" (Wonderland), the right line off the wrong verse
  wrongturn:`<svg viewBox="0 0 24 24"><path class="ink" stroke-width="1.6" d="M12.2 18.6 L12.6 22.4"/><path class="ink" stroke-width="1.1" opacity="0.5" d="M9.4 22.4 H16.2"/><path class="ink-fill" d="M12 1.8 L20.6 10.2 L12.2 18.8 L3.6 10.4 Z"/><path class="ink" stroke-width="1.7" fill="none" d="M10.4 14.2 V11.2 C10.4 9.8 11.2 9 12.4 9 H14.6"/><path class="ink" stroke-width="1.7" fill="none" d="M13.4 7.4 L15.2 9 L13.4 10.6"/></svg>`,
  // a star with three trails behind it, every trail leaving from its edge: a word she sang
  // once and never again. An outlined comet read as a lollipop
  shootingstar:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M16.8 2.2 L18.3 5.5 L21.9 5.9 L19.2 8.3 L20 11.9 L16.8 10.1 L13.6 11.9 L14.4 8.3 L11.7 5.9 L15.3 5.5 Z"/><g class="ink" fill="none"><path stroke-width="1.4" d="M14.3 8.9 C10.6 11.2 6.2 14.6 2.6 18.6"/><path stroke-width="1.2" d="M13.75 11.2 C11.4 14 9.4 17.4 7.6 21"/><path stroke-width="1" opacity="0.7" d="M12.6 6.7 C9.8 7.8 6.6 9.6 3.6 12"/></g><circle cx="20.6" cy="16.6" r="0.7" fill="currentColor" stroke="none"/></svg>`,
  // A horseshoe thrown just short, leaning against its stake instead of round it.
  horseshoe: `<svg viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.5" d="M1.2 22 H22.8"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.6" d="M19.2 21.8 L19.3 8 C19.3 6.3 21.9 6.3 21.9 8 L22 21.8"/><g transform="translate(9.3 12.2) rotate(20)"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.35" d="M-3.5 7 L-6.3 7.5 C-9.6 1.6 -7.6 -7.4 0.1 -7.5 C7.8 -7.4 9.4 1.8 6 7.4 L3.3 6.8 C5 2.6 4.6 -3.6 0 -3.6 C-4.6 -3.6 -5.2 2.4 -3.5 7 Z"/><circle cx="-6.2" cy="2.9" r="0.7" fill="currentColor" stroke="none"/><circle cx="-5.9" cy="-1.2" r="0.7" fill="currentColor" stroke="none"/><circle cx="-3.4" cy="-4.8" r="0.7" fill="currentColor" stroke="none"/><circle cx="3.3" cy="-4.9" r="0.7" fill="currentColor" stroke="none"/><circle cx="5.9" cy="-1.3" r="0.7" fill="currentColor" stroke="none"/><circle cx="6.1" cy="2.8" r="0.7" fill="currentColor" stroke="none"/></g></svg>`,
  /* ---- So Many Signs' charms drawn (2026-11-25) ----
     The picture-clue game shipped its three charms on the dashed question mark. Each was picked
     from three candidates, and two picks were changed once they were seen beside the drawer. */
  // a framed picture with a first-prize rosette pinned over its corner: picture perfect, and it
  // won. It hung on a nail by a wire at first, which is goldrecord's frame on the same shelf
  prizeframe:`<svg viewBox="0 0 24 24"><g transform="translate(0 -2.4)"><path class="ink-fill" d="M18.6 13.3 L18.6 6.5 L2.6 6.5 L2.6 19.2 L14 19.2"/><path class="ink" style="stroke-width:1.05" d="M16.6 13.2 V8.5 H4.6 V17.2 H13.9"/><circle cx="7.4" cy="10.7" r="1.15" fill="currentColor" stroke="none"/><path class="ink" style="stroke-width:1.1" d="M4.8 15.4 C6.6 13.2 8.4 12.8 10.4 14.6 C11.4 13.6 12.6 13.2 13.9 13.6"/><path class="ink-fill" d="M20.42 16.52 Q21.13 17.64 19.92 18.22 Q19.88 19.49 18.65 19.33 Q18.04 20.4 16.97 19.57 Q15.83 20.16 15.44 18.87 Q14.06 18.67 14.52 17.45 Q13.43 16.67 14.52 15.75 Q14.09 14.47 15.44 14.33 Q15.7 13.07 16.97 13.63 Q17.93 12.66 18.65 13.87 Q20 13.59 19.92 14.98 Q21.13 15.55 20.4 16.6 Z"/><circle class="ink" style="stroke-width:1.1" cx="17.4" cy="16.6" r="1.6"/><path class="ink" style="stroke-width:1.2" d="M15.6 19.4 L14.4 23.2 L15.5 22.6 L16.2 23.4 L17 20.2"/><path class="ink" style="stroke-width:1.2" d="M18.2 20.2 L19 23.2 L19.7 22.4 L20.8 22.9 L19.7 19.4"/></g></svg>`,
  // a thought bubble with a row of pictures in it: the first row was all it took, and the rest
  // was in your head. A profile with a picture inside was the other pick, and that is versehead
  thoughtrow:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7.7 14.6 C4.6 15 2.6 12.6 3.7 10.1 C2.6 7.4 5 5 7.7 5.9 C8.8 3.4 12.6 2.9 14.4 5 C16.6 3.6 20 4.8 20.2 7.6 C22.6 8.5 22.6 12.3 20.2 13.4 C20.2 15.8 17.3 17 15.3 15.6 C13.7 17.4 9.7 17.2 7.7 14.6 Z"/><circle class="ink" style="stroke-width:1.3" cx="6" cy="18.6" r="1.45"/><circle class="ink" style="stroke-width:1.2" cx="3.3" cy="21.6" r="0.85"/><path fill="currentColor" stroke="none" d="M8.1 12.26 C7.49 11.68 6.35 10.95 6.35 10.16 C6.35 9.34 7.01 8.94 7.57 8.94 C7.89 8.94 8.1 9.16 8.1 9.52 C8.1 9.16 8.34 8.94 8.66 8.94 C9.22 8.94 9.85 9.38 9.85 10.16 C9.85 10.95 8.71 11.68 8.1 12.26 Z"/><path fill="currentColor" stroke="none" d="M12.4 8.01 L12.98 9.5 L14.49 9.62 L13.39 10.62 L13.67 12.05 L12.4 11.3 L10.98 12.25 L11.5 10.59 L10.2 9.58 L11.8 9.48 Z"/><path fill="currentColor" stroke="none" d="M17.15 8.3 L15.39 10.76 L16.64 10.76 L15.94 12.7 L17.92 10.06 L16.64 10.06 Z"/></svg>`,
  // the sign with the title spelled out on it in pictures, still shaking, with stars where you
  // walked into it. Hands over the eyes was the other way to say it, and blindfold says that
  bonk:`<svg viewBox="0 0 24 24"><g transform="rotate(-7 12 7)"><rect class="ink-fill" x="3.4" y="2.6" width="17.2" height="9" rx="0.9"/><path fill="currentColor" stroke="none" d="M7.4 8.62 C6.84 8.09 5.8 7.42 5.8 6.7 C5.8 5.95 6.41 5.58 6.92 5.58 C7.21 5.58 7.4 5.79 7.4 6.11 C7.4 5.79 7.62 5.58 7.91 5.58 C8.42 5.58 9 5.98 9 6.7 C9 7.42 7.96 8.09 7.4 8.62 Z"/><path fill="currentColor" stroke="none" d="M12 4.79 L12.56 6.23 L13.89 6.39 L12.81 7.26 L13.28 8.77 L12 7.93 L10.74 8.73 L11.16 7.27 L9.98 6.34 L11.46 6.26 Z"/><path fill="currentColor" stroke="none" d="M16.91 5.45 C15.35 5.7 14.77 7.26 15.51 8.12 C16.25 8.91 17.66 8.83 18.15 8.01 C17 8.34 15.92 7.59 16.09 6.6 C16.17 6.03 16.5 5.62 16.91 5.45 Z"/></g><path class="ink" style="stroke-width:1.2" d="M11 12 L11.3 21.8 M13.2 11.8 L13 21.8"/><path class="ink" style="stroke-width:1.1" opacity="0.55" d="M5.4 22 H19"/><g class="ink" style="stroke-width:1.05"><path d="M1.6 3.6 C1 5 1 6.4 1.4 7.6"/><path d="M22.4 4.4 C23 5.6 23 7 22.5 8.4"/></g><g class="ink" style="stroke-width:1.1"><path d="M9.5 15.6 L7.2 14.9"/><path d="M9.5 17 L7 17.5"/><path d="M9.8 14.4 L8.7 13.4"/></g><path class="ink" style="stroke-width:1" d="M4.6 18.4 L5 19.5 L6.1 19.8 L5 20.1 L4.6 21.2 L4.2 20.1 L3.1 19.8 L4.2 19.5 Z"/></svg>`,
  // three pages running in the page's own colour: a chameleon on a twig, which goes the colour of
  // whatever it's sitting on, with a stripe for each page. The stripes stop short of the belly, or
  // they close up at 30px
  chameleon:`<svg viewBox="0 0 24 24"><path class="ink-fill" d="M21.9 10.1 C21.3 7.9 19.7 6.5 18.1 5.9 C17.4 4.7 16.5 3.8 15.2 3.2 C15.1 4.5 14.9 5.4 14.3 6.1 C10.4 4.6 6.6 6.4 5.2 10.2 C4.4 12.2 2.3 13.6 2.2 16.7 C2.1 19.6 4.3 21.4 6.5 20.9 C8.7 20.4 9.2 17.8 7.6 17 C6.3 16.4 5.1 17.6 5.7 18.6"/><path class="ink-fill" d="M21.9 10.1 C20.4 11.5 18.6 11.9 17 11.9 C15.5 14 12.4 14.7 9.4 14 C8.4 13.8 7.5 13.9 6.7 14.6"/><circle class="ink" style="stroke-width:1.2" cx="17.8" cy="8.6" r="1.45"/><circle cx="18.1" cy="8.6" r="0.55" fill="currentColor" stroke="none"/><path class="ink" style="stroke-width:1.5" d="M7.7 7.6 C8.3 8.8 8.4 10 8.1 11.2 M10.7 6.2 C11.4 7.8 11.5 9.6 11.1 11.3 M13.9 6.4 C14.4 7.6 14.5 9 14.1 10.3"/><path class="ink" style="stroke-width:1.5" d="M11 14.4 L10.8 17.4 M15.4 13.6 L16.6 15.3 L16.2 17.1"/><path class="ink" style="stroke-width:1.8" d="M9.8 18.1 C13.6 17.4 17.8 17.9 22.4 16.9"/><path class="ink" style="stroke-width:1.2" d="M18.8 17.6 L20.8 20"/></svg>`,
  /* ---- The curious charms drawn (2026-12-26) ----
     Picked from four options each on scripts/charms/curious-icons.html. The shrug, the claw, the
     lamp, the map board, and the foot were redrawn from their picks with cleaner joins. */
  // a takeaway cup, with whatever name the barista heard
  namecup: `<svg viewBox="0 0 24 24"><g transform="rotate(4 12 12)"><path class="ink-fill" style="stroke-width:1.6" d="M7 4.3 L7.7 1.9 C10.6 1.5 13.6 1.5 16.4 1.8 L17.2 4.2"/><path class="ink-fill" style="stroke-width:1.6" d="M5.1 4.6 C9.8 4.2 14.4 4.2 19 4.5 L18.7 7.2 C14.2 7.5 9.8 7.5 5.4 7.3 Z"/><path class="ink-fill" d="M6.2 7.8 L7.8 21.7 C10.6 22.2 13.6 22.2 16.2 21.7 L17.9 7.7"/><path class="ink" style="stroke-width:1.2" d="M8.8 16.9 C8.7 14.2 9.8 9.9 11.2 10.2 C12.6 10.7 10 14.6 10.2 16 C10.5 16.9 11.6 13.7 12.4 13.8 C13.1 13.9 12 16 12.7 16.1 C13.5 16.1 13.9 13.6 14.6 13.7 C15.2 13.8 14.4 15.4 15.8 14.7"/><path class="ink" style="stroke-width:1.1" d="M9.6 19 C11.4 18.4 13.2 18.2 15 18.3"/></g></svg>`,
  // three fingers up over the crowd, for the count
  threefingers: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M8.7 22.4 C8.8 20.8 8.4 19.8 7.6 18.7 C6.2 16.9 5.8 15.2 5.8 12.9 L4.4 5.6 C4.2 3.6 6.9 3.1 7.4 5 L9.1 10.4 L9.6 2.9 C9.8 .9 12.7 .9 12.7 2.9 L12.9 10.4 L15 4.7 C15.6 2.9 18.2 3.6 17.7 5.6 L16 11.6 C17 10.4 19 11.1 18.8 13 C18.7 15.1 18.4 16.9 17.4 18.6 C16.7 19.8 16.5 21 16.6 22.4"/><path class="ink" style="stroke-width:1.5" d="M7.2 17.6 C9.2 14.9 12.4 13.8 15.4 13.5 C17 13.4 17.1 15.3 15.6 15.7 C13.7 16.1 12.2 17 11.4 18.7"/></svg>`,
  // a swift: her surname, as a bird
  swiftbird: `<svg viewBox="0 0 24 24"><g transform="translate(11.6 12.2) rotate(40)"><path fill="currentColor" stroke="currentColor" stroke-width=".5" stroke-linejoin="round" d="M0 -9.4 C1 -8.6 1.7 -7.2 1.8 -5.4 C6 -6.2 10.4 -2.8 11.2 4.6 C8.6 .2 5.4 -1.2 1.7 -.4 C1.6 1.8 1.2 3.4 .9 4.8 L2.9 10.2 L0 6.8 L-2.6 10.6 L-.9 4.8 C-1.3 3.4 -1.6 1.8 -1.7 -.2 C-5.2 -.6 -8.2 1 -11 5.4 C-10.8 -2 -6.4 -6 -1.8 -5.4 C-1.7 -7.2 -1 -8.6 0 -9.4 Z"/></g></svg>`,
  // a rear-view mirror with a little fir tree swinging under it: looking back at December
  rearview: `<svg viewBox="0 0 24 24"><g transform="rotate(-4 12 8)"><path class="ink" style="stroke-width:1.9" d="M12 .9 V2.9"/><path class="ink-fill" d="M3.4 3.9 C9 3.1 15.2 3.1 20.7 3.8 C22.2 4 22.6 5 22.4 6.4 L21.8 10 C21.6 11.2 20.7 11.8 19.5 11.9 C14.4 12.3 9.6 12.3 4.6 12 C3.2 11.9 2.5 11.4 2.2 10.2 L1.6 6.6 C1.4 5.2 2 4.1 3.4 3.9 Z"/><path class="ink" style="stroke-width:1.15" d="M2.2 7 H8.6 M11.4 7 H21.8 M8.6 7 L4.6 11.6 M11.4 7 L14.8 11.6 M10 8.7 L9.8 10.2"/></g><g transform="rotate(-9 15.6 12)"><path class="ink" style="stroke-width:1.1" d="M15.8 11.8 V13.6"/><path class="ink-fill" style="stroke-width:1.4" d="M15.7 13.7 L18.4 17 L17.2 17 L19.9 20.7 L11.5 20.8 L14.1 17.1 L12.9 17.1 Z"/><path class="ink" style="stroke-width:1.6" d="M15.7 21 V22.6"/></g></svg>`,
  // joke glasses and a moustache: another artist's song passing itself off as hers
  jokeglasses: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round" d="M1.9 5.2 C3.8 2.8 7.2 2.6 9.6 4.2 C7.8 4.3 4.8 4.6 2.6 6.4 Z M22.4 3.2 C20 .9 16.4 1.2 14.4 3.4 C16.4 3 19 3.2 21.9 4.7 Z"/><circle class="ink-fill" style="stroke-width:1.6" cx="6.2" cy="10.2" r="3.9"/><circle class="ink-fill" style="stroke-width:1.6" cx="18" cy="9.8" r="3.9"/><path class="ink-fill" style="stroke-width:1.6" d="M10.2 9.2 C10.7 11.4 9.4 12.8 9.2 14.5 C9 16.4 10.6 17 12.2 17 C13.8 17 15.2 16.3 15 14.4 C14.8 12.7 13.6 11 14 8.9"/><path class="ink" style="stroke-width:1.4" d="M10.1 8.9 C11.2 7.9 12.9 7.8 14 8.7"/><path fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round" d="M12.2 18.1 C10.6 16.9 7.6 17.3 5.6 19.5 C4.8 20.5 4 20.8 2.9 20.6 C5.4 23.2 9.6 23.1 12.2 21.1 C14.8 23 19.2 22.7 21.6 20 C20.3 20.4 19.4 20 18.6 19.1 C16.6 17.2 13.8 16.9 12.2 18.1 Z"/></svg>`,
  // a comic strip's swearing, all marks and no words
  comicswear: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M12.4 1.4 L14.4 5.2 L19 2.6 L18.7 7 L23.2 7.5 L20.8 11.1 L23.4 14.3 L18.9 15.2 L19.6 19.8 L14.8 17.4 L12.8 22.4 L10.2 17.8 L5.4 20.4 L5.6 15.6 L.9 15 L3.3 11.4 L.9 7.8 L5.4 7 L4.6 2.6 L9.6 5 Z"/><path class="ink" style="stroke-width:1.05" d="M7 9.2 L6.6 13.6 M8.8 9 L8.4 13.4 M5.7 10.6 H9.6 M5.6 12.2 H9.4"/><path class="ink" style="stroke-width:1.1" d="M13 9 L12.9 13 M11.3 10 L14.6 12.1 M14.7 10 L11.2 12.1"/><path class="ink" style="stroke-width:1.6" d="M17.4 8.7 L17.1 11.3"/><circle cx="16.9" cy="13.5" r=".85" fill="currentColor"/></svg>`,
  // the typed shrug, as a person
  shrug: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M12.1 1.4 C14.8 1.4 16.6 3.2 16.5 5.8 C16.4 8.3 14.6 10 12 9.9 C9.5 9.9 7.7 8.2 7.8 5.7 C7.9 3.2 9.6 1.4 12.1 1.4 Z"/><path class="ink" style="stroke-width:1.15" d="M10.3 4.3 L10.5 5.4 M13.3 4.1 L13.5 5.2 M10.4 7.4 C12 7.8 13.6 7.1 14.4 6.4"/><path class="ink-fill" style="stroke-width:1.6" d="M8.1 22.4 V17 C8 14.4 9.4 12.9 12 12.9 C14.7 12.9 16.1 14.3 16.1 16.9 V22.4"/><path class="ink" style="stroke-width:1.5" d="M8.2 15.4 L5 18.7 L3.3 13 M15.95 15.2 L19.1 18.5 L20.7 12.7"/><path class="ink" style="stroke-width:1.7" d="M.9 10.6 C1.5 12.6 4.1 13.1 5.9 11.5 M23.1 10.2 C22.6 12.3 20 12.9 18.1 11.3"/></svg>`,
  // another name up in lights
  namelights: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-width=".5" stroke-linejoin="round" d="M12.1 .9 L13.1 3.1 L15.5 3.4 L13.7 5 L14.3 7.4 L12.1 6.1 L9.8 7.2 L10.4 4.9 L8.6 3.2 L11 3 Z"/><path class="ink-fill" style="stroke-width:1.6" d="M4 9 L20.2 8.7 L20.5 17.4 L3.8 17.7 Z"/><path class="ink" style="stroke-width:1.3" d="M6.6 15 C6.9 12.8 7.9 11 8.6 11.4 C9.3 11.9 7.9 14.2 8.5 14.8 C9.1 15.2 9.9 12.9 10.7 13 C11.3 13.1 10.7 14.7 11.4 14.7 C12.2 14.7 12.6 12.8 13.4 12.8 C14 12.9 13.6 14.4 14.3 14.4 C15.1 14.4 15.6 12.9 17.8 12.4"/><g fill="currentColor"><circle cx="2.9" cy="6" r=".95"/><circle cx="6.4" cy="5.8" r=".95"/><circle cx="17.9" cy="5.6" r=".95"/><circle cx="21.4" cy="5.5" r=".95"/><circle cx="1.3" cy="9.7" r=".95"/><circle cx="1.2" cy="13.4" r=".95"/><circle cx="1.1" cy="17.2" r=".95"/><circle cx="22.9" cy="9.2" r=".95"/><circle cx="23" cy="13" r=".95"/><circle cx="23.1" cy="16.8" r=".95"/><circle cx="2.8" cy="20.8" r=".95"/><circle cx="6.5" cy="20.7" r=".95"/><circle cx="10.2" cy="20.7" r=".95"/><circle cx="13.9" cy="20.6" r=".95"/><circle cx="17.6" cy="20.6" r=".95"/><circle cx="21.3" cy="20.5" r=".95"/></g></svg>`,
  // a cactus and a tumbleweed, miles from the page you wanted
  cactus: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M7.2 20.6 V15.7 H5.9 C3.4 15.7 2.2 14.2 2.2 11.9 V9.7 C2.2 7.5 5.3 7.5 5.3 9.7 V11.3 C5.3 12.1 5.7 12.5 6.4 12.5 H7.2 V4.9 C7.2 1.2 12.5 1.2 12.5 4.9 V8.6 H13.4 C14.2 8.6 14.6 8.2 14.6 7.4 V5.7 C14.6 3.5 17.7 3.5 17.7 5.7 V7.8 C17.7 10.4 16.3 11.8 14 11.8 H12.5 V20.6"/><path class="ink" style="stroke-width:1.1" d="M9.9 5.2 V7 M9.7 10.2 V12 M10 15.6 V17.2"/><path class="ink" style="stroke-width:1.5" d="M1.6 20.9 H22.6"/><path class="ink" style="stroke-width:0.85" d="M21.93 17.72 C21.76 17.82 21.27 18.25 20.93 18.34 C20.58 18.42 20.14 18.34 19.85 18.22 C19.57 18.1 19.34 17.82 19.24 17.61 C19.14 17.39 19.17 17.11 19.27 16.94 C19.36 16.78 19.59 16.64 19.8 16.62 C20 16.6 20.31 16.67 20.5 16.83 C20.7 16.98 20.91 17.27 20.97 17.55 C21.03 17.84 21.01 18.24 20.86 18.52 C20.72 18.81 20.41 19.12 20.1 19.28 C19.78 19.43 19.33 19.49 18.98 19.44 C18.64 19.4 18.26 19.21 18 19.01 C17.75 18.81 17.57 18.5 17.47 18.25 C17.37 18.01 17.38 17.72 17.42 17.52 C17.47 17.32 17.6 17.14 17.74 17.05 C17.88 16.97 18.1 16.94 18.25 17.01 C18.4 17.08 18.59 17.26 18.64 17.46 C18.7 17.66 18.7 17.99 18.56 18.23 C18.43 18.46 18.15 18.76 17.84 18.87 C17.53 18.99 17.07 19.04 16.72 18.94 C16.37 18.85 15.97 18.59 15.72 18.3 C15.48 18.01 15.31 17.58 15.26 17.2 C15.22 16.83 15.31 16.39 15.47 16.06 C15.62 15.73 15.91 15.41 16.19 15.23 C16.48 15.05 16.86 14.95 17.15 14.96 C17.45 14.97 17.77 15.11 17.94 15.27 C18.12 15.44 18.22 15.73 18.21 15.93 C18.2 16.13 18.05 16.37 17.89 16.47 C17.74 16.58 17.47 16.61 17.3 16.55 C17.13 16.49 16.94 16.31 16.86 16.13 C16.78 15.94 16.77 15.67 16.83 15.44 C16.89 15.2 17.04 14.93 17.23 14.73 C17.42 14.52 17.69 14.3 17.97 14.18 C18.26 14.06 18.63 13.97 18.94 13.99 C19.26 14.01 19.62 14.13 19.86 14.3 C20.09 14.47 20.28 14.77 20.34 15.02 C20.39 15.26 20.31 15.59 20.18 15.78 C20.05 15.97 19.77 16.12 19.56 16.15 C19.36 16.18 19.08 16.1 18.94 15.97 C18.8 15.84 18.69 15.59 18.72 15.37 C18.75 15.16 18.88 14.87 19.11 14.69 C19.33 14.51 19.69 14.32 20.05 14.28 C20.41 14.25 20.9 14.3 21.25 14.47 C21.61 14.65 22.01 14.99 22.2 15.34 C22.38 15.69 22.47 16.2 22.39 16.59 C22.31 16.97 21.85 17.48 21.74 17.65"/></svg>`,
  // an arcade claw letting go of the die again
  clawdrop: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.6" d="M12 .9 V2.9"/><path class="ink-fill" style="stroke-width:1.6" d="M9.7 2.9 H14.4 L15.4 6.4 H8.6 Z"/><path fill="currentColor" stroke="currentColor" style="stroke-width:.9" stroke-linejoin="round" d="M8.7 6.8 L3.9 9.7 C3.1 11.6 2.8 13.6 2.9 16 C4.1 14.1 5.3 12.6 7 11.4 L9.9 9.5 Z M15.3 6.8 L20 9.5 C20.9 11.4 21.2 13.4 21.2 15.8 C20 14 18.7 12.4 17 11.3 L14.1 9.4 Z M11.1 6.8 H12.9 L12.7 10.2 L12 11.6 L11.3 10.2 Z"/><g transform="rotate(14 12.2 18.2)"><rect class="ink-fill" style="stroke-width:1.5" x="8.8" y="15" width="6.8" height="6.8" rx="1.5"/><circle cx="10.7" cy="16.9" r="0.82" fill="currentColor" stroke="none"/><circle cx="12.2" cy="18.4" r="0.82" fill="currentColor" stroke="none"/><circle cx="13.7" cy="19.9" r="0.82" fill="currentColor" stroke="none"/></g></svg>`,
  // a desk lamp turned on a sealed charm, which isn't talking
  interrogation: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.5" d="M1.4 22 H22.6"/><path class="ink" style="stroke-width:1.7" d="M12.2 4.1 L20.4 9.5 L18.7 19.8"/><circle cx="20.4" cy="9.5" r="1.4" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M15.2 22 C15.4 18.4 22 18.3 22.2 22 Z"/><g transform="translate(9 6.9) rotate(35)"><path fill="currentColor" stroke="none" d="M-2.2 2.9 C-2.2 6 2.2 6 2.2 2.9 Z"/><path class="ink-fill" style="stroke-width:1.6" d="M-1.8 -3.7 C-3.8 -2.4 -4.9 0 -5 2.8 H5 C4.9 0 3.8 -2.4 1.8 -3.7 Z"/></g><path class="ink" style="stroke-width:1.2" d="M3.9 10.6 L3 12.7 M10.4 13.7 L10.9 15.9"/><path fill="currentColor" fill-rule="evenodd" stroke="none" d="M8.47 19.11 Q8.28 20.47 6.94 20.77 Q5.86 21.75 4.69 20.87 Q3.37 20.64 3.03 19.34 Q2.10 18.25 2.93 17.09 Q3.08 15.70 4.46 15.43 Q5.55 14.70 6.71 15.33 Q8.17 15.41 8.37 16.86 Q9.20 17.95 8.47 19.11 Z M5.92 16.26 L6.24 17.51 L7.52 17.74 L6.43 18.44 L6.60 19.72 L5.60 18.89 L4.44 19.46 L4.92 18.25 L4.02 17.32 L5.31 17.40 Z"/></svg>`,
  // the map board at the cemetery gate: plots, and the path round them
  plotboard: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.7" d="M1.5 6.9 L12.1 2 L22.5 6.6"/><path class="ink" style="stroke-width:1.6" d="M4.3 6 V22.2 M19.8 5.8 V22.2"/><path class="ink" style="stroke-width:1.4" d="M4.3 8.7 H19.8 M4.3 18.7 H19.8"/><path fill="currentColor" stroke="none" d="M6.3 13.9 V12.1 C6.3 9.9 9.8 9.9 9.8 12.1 V13.9 Z"/><path fill="currentColor" stroke="none" d="M14.2 17.1 V15.2 C14.2 13 17.8 13 17.8 15.2 V17.1 Z"/><circle cx="6.9" cy="16.6" r="0.63" fill="currentColor" stroke="none"/><circle cx="9.1" cy="16.7" r="0.58" fill="currentColor" stroke="none"/><circle cx="11.1" cy="15.8" r="0.63" fill="currentColor" stroke="none"/><circle cx="12" cy="13.9" r="0.58" fill="currentColor" stroke="none"/><circle cx="12.9" cy="12" r="0.63" fill="currentColor" stroke="none"/><circle cx="14.9" cy="11.2" r="0.58" fill="currentColor" stroke="none"/><circle cx="17.1" cy="11.1" r="0.63" fill="currentColor" stroke="none"/></svg>`,
  // the sun and the moon on a seesaw
  sunseesaw: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M12.1 14.6 L8.6 21.9 H15.8 Z"/><path class="ink" style="stroke-width:1.9" d="M1.8 18.8 L22 9.2"/><circle class="ink" style="stroke-width:1.5" cx="18.2" cy="6.4" r="2.4"/><path class="ink" style="stroke-width:1.2" d="M17 1.5 L17.3 2.5 M21.5 2 L20.8 2.9 M22.9 5.4 L22.1 5.7 M13.8 3.6 L14.6 4.2 M13.4 7.6 L14.3 7.4"/><path class="ink-fill" style="stroke-width:1.5" d="M5.2 8.2 C1.4 8.8 .8 13.6 3.8 15.4 C5.6 16.4 8.2 15.4 8.9 13.4 C6 13.8 3.8 11 5.2 8.2 Z"/></svg>`,
  // a mailbox hanging open with nothing in it
  emptymailbox: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" d="M2.9 15.2 V9.4 C2.9 4.9 9.4 4.9 9.4 9.4 V15.2 Z"/><path class="ink" style="stroke-width:1.6" d="M6.7 6.1 H17.6 C20.4 6 21.8 7.6 21.8 9.8 V15.5 H10"/><path class="ink-fill" style="stroke-width:1.4" d="M2.8 15.8 L1.5 19.2 C1.1 21.5 7.4 21.9 8.2 20 L9.6 15.8"/><path class="ink" style="stroke-width:1.5" d="M12.8 15.7 L12.9 22.6 H16.4 V15.7"/><path class="ink" style="stroke-width:1.3" d="M12.8 10 H18.4"/><path fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round" d="M16.2 10 H18.6 V12.4 H16.2 Z"/></svg>`,
  // a foot, noted: a bare print, an asterisk, and two lines of small print
  footnote: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M9.5 9 C13 8.3 15 10.2 14.6 12.8 C14.2 14.9 12.4 15.8 12.5 18 C12.6 20.7 11.4 22.5 9.2 22.5 C6.9 22.5 6 20.8 5.7 18.4 C5.4 16 3.6 14.8 3.7 12.3 C3.9 10.2 6.3 9.6 9.5 9 Z"/><ellipse cx="3.7" cy="6.4" rx="1.8" ry="2.35" fill="currentColor" stroke="none" transform="rotate(-14 3.7 6.4)"/><ellipse cx="7.5" cy="4.7" rx="1.25" ry="1.65" fill="currentColor" stroke="none" transform="rotate(-3 7.5 4.7)"/><ellipse cx="10.4" cy="4.9" rx="1.15" ry="1.5" fill="currentColor" stroke="none" transform="rotate(8 10.4 4.9)"/><ellipse cx="12.8" cy="6" rx="1.05" ry="1.3" fill="currentColor" stroke="none" transform="rotate(20 12.8 6)"/><ellipse cx="14.8" cy="7.8" rx="0.95" ry="1.15" fill="currentColor" stroke="none" transform="rotate(32 14.8 7.8)"/><path class="ink" style="stroke-width:1.5" d="M19.4 7 L20 1.6 M17.4 5.3 L22.1 3.2 M17.5 2.9 L21.9 5.8"/><path class="ink" style="stroke-width:1.3" d="M16.8 14.6 H22.3 M16.9 18.1 H20.7"/></svg>`,

  /* ---- The word charms drawn (2026-12-28) ----
     The four charms read off the Songbook's Words tab, each picked from four or five drawings. */
  // one word eaten all the way round: every song that sings it, answered
  applecore: `<svg viewBox="0 0 24 24"><g transform="rotate(7 12 12)"><path class="ink-fill" style="stroke-width:1.7" d="M5.9 6.3 C7.2 4.5 10.2 4.6 12 5.9 C13.9 4.4 17 4.5 18.2 6.4 C18.9 7.7 18 8.8 16.7 9 C16.3 10.2 15.2 10.3 14.7 11 C15.1 12.1 14.6 12.9 14.6 13.8 C15.6 14.4 15.4 15.6 16.4 16.2 C17.7 16.8 17.9 18.3 16.8 19.4 C15.4 20.8 13.4 21 12 20.1 C10.6 21.1 8.6 20.7 7.4 19.4 C6.4 18.3 6.7 16.9 8 16.3 C8.9 15.6 8.6 14.5 9.5 13.9 C9.4 12.9 8.9 12 9.4 11 C8.7 10.2 7.8 10.1 7.5 9 C6 8.6 5.1 7.5 5.9 6.3 Z"/><path class="ink" style="stroke-width:1.5" d="M12 5.9 C11.8 4.3 12.3 2.8 13.5 1.6"/><path fill="currentColor" d="M11.3 11.2 C12 12 12.1 13.3 11.4 14.1 C10.6 13.4 10.6 12 11.3 11.2 Z"/><path fill="currentColor" d="M13 12.6 C13.6 13.4 13.6 14.6 13 15.4 C12.4 14.7 12.4 13.4 13 12.6 Z"/></g></svg>`,
  // the song's twenty stitches were in a hospital room, so they went on a plaster
  stitchedplaster: `<svg viewBox="0 0 24 24"><g transform="rotate(-36 12 12)"><path class="ink-fill" style="stroke-width:1.7" d="M4.6 7.6 C9.6 7.2 14.6 7.2 19.5 7.5 C24.6 8 24.5 16 19.4 16.4 C14.6 16.8 9.4 16.8 4.5 16.5 C-.5 16 -.4 8 4.6 7.6 Z"/><path class="ink" style="stroke-width:1.2" opacity=".55" d="M7.4 7.6 V16.5 M16.7 7.5 V16.5"/><path class="ink" style="stroke-width:1.3" d="M8.9 12.2 C10.6 11.6 13.4 12.6 15.3 11.8"/><path class="ink" style="stroke-width:1.2" d="M9.9 10.4 L9.7 13.6 M12 10.6 L12.2 13.9 M14.3 10.4 L14.1 13.7"/><path fill="currentColor" d="M3.6 10 a.65 .65 0 1 0 .1 0 Z M3.8 12.8 a.65 .65 0 1 0 .1 0 Z M5.4 11.5 a.6 .6 0 1 0 .1 0 Z M20.3 10 a.65 .65 0 1 0 .1 0 Z M20.1 12.8 a.65 .65 0 1 0 .1 0 Z M18.5 11.5 a.6 .6 0 1 0 .1 0 Z"/></g></svg>`,
  // in at page one and out through the back cover, with every page in between eaten
  bookworm: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.7" d="M12.7 21.6 L4.6 21.7 C3.1 21.7 2.2 20.8 2.2 19.4 L2.3 5 C2.3 3.6 3.1 2.8 4.5 2.8 L12.6 2.6 L12.7 13.7 M12.7 18.5 L12.7 21.6"/><path class="ink" style="stroke-width:1.3" d="M2.4 19.3 C2.6 18.1 3.5 17.8 4.6 17.8 L10.4 17.8"/><path class="ink" style="stroke-width:1.2" opacity=".55" d="M5.4 6.4 L9.8 6.3 M5.4 9 L8.6 9"/><path class="ink-fill" style="stroke-width:1.6" d="M12.7 13.7 C14.6 13.8 15.9 13.6 15.9 12.5 C15.9 11.6 14.6 11 14.5 9.1 C14.4 6.8 16 5.2 18.2 5.2 C20.6 5.2 22 7 22 9.8 C22.1 15.2 18.8 18.7 12.7 18.5"/><path class="ink" style="stroke-width:1.1" opacity=".55" d="M15.9 12.7 C17.6 12.4 19.6 12.8 21.3 13.6 M14.9 13.9 C16.4 14.8 17.6 16 18 17.3"/><path fill="currentColor" d="M16.8 7.7 a.8 .8 0 1 0 .1 0 Z M19.7 7.6 a.8 .8 0 1 0 .1 0 Z"/><path class="ink" style="stroke-width:1.1" d="M17.2 10.7 C17.9 11.4 18.9 11.4 19.6 10.6"/><path class="ink" style="stroke-width:1.1" d="M17 5.2 C16.8 4 16.2 3.2 15.4 2.8 M19.5 5.3 C19.9 4 20.5 3.3 21.4 3"/></svg>`,
  // it pointed one way for days, and then the wind got up
  heartvane: `<svg viewBox="0 0 24 24"><g transform="rotate(-7 12 8)"><path class="ink-fill" style="stroke-width:1.6" d="M1.6 8.2 C3.4 4.4 6.3 3.4 7.6 5.2 C8.5 6.5 8 7.6 7.2 8.2 C8.1 8.9 8.5 10.1 7.5 11.3 C6 13 3.2 12 1.6 8.2 Z"/><path class="ink" style="stroke-width:1.7" d="M7.3 8.2 L20 8"/><path class="ink-fill" style="stroke-width:1.4" d="M17 8 L19.4 4.9 L22.7 4.8 L20.6 8 L22.8 11.2 L19.5 11.2 Z"/></g><path class="ink" style="stroke-width:1.8" d="M12.4 8.4 L12.6 20.9"/><path fill="currentColor" d="M12.4 6.4 a1.7 1.7 0 1 0 .1 0 Z"/><path class="ink" style="stroke-width:1.5" d="M7.4 15.3 L17.8 14.9"/><path fill="currentColor" d="M7 14 a1.25 1.25 0 1 0 .1 0 Z M18 13.6 a1.25 1.25 0 1 0 .1 0 Z"/><path class="ink" style="stroke-width:1.7" d="M7.6 21.8 C10.6 21.1 14.6 21 17.6 21.6"/></svg>`,

  /* ---- The charms of the great review drawn (2026-12-31) ----
     Thirty-nine charms, each picked from four drawings. A harder charm's drawing is pressed into wax as well (brokenSealSvg),
     where the paper inside an ink-fill shape is left out, so it has to read by its lines and its solid ink alone. */
  // a note folded into a paper plane. It is the note your friend passed you, folded up and thrown across the class.
  paperplane: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M22.2 3.8 L1.8 8.6 L7.8 13 Z M7.8 13 L9.6 21.6 L22.2 3.8 L19 19.9 L12.6 17.7"/><path class="ink" style="stroke-width:1.2" d="M7.4 9.3 L13.4 7.8"/></svg>`,
  // a velvet rope. It is what stands between the door and anybody who is not on the list.
  velvetrope: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.6" d="M4.2 6 L4.4 18.4 M19.8 5.8 L19.6 18.4"/><circle cx="4.2" cy="4.3" r="1.9" fill="currentColor" stroke="none"/><circle cx="19.8" cy="4.1" r="1.9" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" style="stroke-width:1" d="M1.8 20.7 C2.2 18.2 6.7 18.1 7.1 20.7 Z M16.9 20.7 C17.2 18.1 21.8 18.2 22.1 20.7 Z"/><path class="ink" style="stroke-width:2.7" d="M7.2 9 C8.8 12.8 10.4 14.1 12.1 14.1 C13.9 14.1 15.3 12.6 16.8 8.8"/><path class="ink" style="stroke-width:1.4" d="M4.4 7.9 L7 8.8 M19.6 7.7 L17 8.6"/></svg>`,
  // a flower pressed in a notebook. Somebody took their time over it and meant to keep it.
  pressedflower: `<svg viewBox="0 0 24 24"><g transform="rotate(-5 12 12)"><path class="ink-fill" style="stroke-width:1.6" d="M6.2 2.2 L19.4 2 C20.6 2 21.2 2.6 21.2 3.8 L21.3 20 C21.3 21.2 20.7 21.8 19.5 21.8 L6.3 22 C5.1 22 4.5 21.4 4.5 20.2 L4.4 4 C4.4 2.8 5 2.2 6.2 2.2 Z"/><path class="ink" style="stroke-width:1.5" d="M2.2 5.9 H6.5 M2.3 10.1 H6.6 M2.2 14.2 H6.5 M2.4 18.3 H6.7"/><g transform="translate(1.3 .7)"><path fill="currentColor" stroke="none" d="M12.6 7.3 C11.6 5.6 11.6 4.2 12.8 3.9 C14 3.7 14.5 5 14 6.6 C15.4 5.6 16.8 5.6 17.2 6.7 C17.5 7.9 16.3 8.6 14.8 8.7 C16.2 9.5 16.7 10.8 15.8 11.6 C14.8 12.3 13.8 11.3 13.4 9.9 C12.7 11.3 11.6 12.1 10.6 11.4 C9.7 10.6 10.4 9.3 11.8 8.7 C10.3 8.4 9.3 7.5 9.8 6.4 C10.3 5.4 11.6 6 12.6 7.3 Z"/><path class="ink" style="stroke-width:1.3" d="M13.1 9.6 C13 12.6 12.4 15.6 10.9 18.6"/></g><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" style="stroke-width:.5" d="M13.9 14.6 C14.6 12.9 16.4 12.3 18.6 12.9 C17.9 14.9 16.1 15.7 13.9 14.6 Z M12.6 17.4 C12.4 15.4 11 14.3 9 14.5 C9.2 16.5 10.5 17.8 12.6 17.4 Z"/></g></svg>`,
  // a wig on its stand. Put it on and you are somebody else for the night.
  wigstand: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" style="stroke-width:1" fill-rule="evenodd" d="M12 1.8 C7.4 1.8 5 5 5 9.6 C5 12.2 4.6 13.8 3.4 15.4 C5.1 16.5 7.4 16.5 8.9 15.6 L8.8 9.4 C11.4 9.2 13.2 8.2 14 6.6 C14.4 7.8 15 8.6 15.6 9.1 L15.3 15.5 C16.8 16.5 19.2 16.4 20.7 15.2 C19.4 13.6 19.2 12.2 19.1 9.6 C18.9 4.8 16.4 1.8 12 1.8 Z M12.8 3 C9.2 3 6.6 5.2 6.4 9.8 C8.4 8.2 10.8 6 12.8 3 Z"/><path class="ink" style="stroke-width:1.5" d="M9.2 14 C9.8 15.8 14.2 16 15 13.8"/><path class="ink" style="stroke-width:1.7" d="M12.1 15.6 V20.4"/><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" style="stroke-width:1.1" d="M7.4 21.8 C8 20 16.4 19.8 17 21.7 Z"/></svg>`,
  // a diary with a heart lock. Words nobody else has ever read, kept shut with a lock.
  heartdiary: `<svg viewBox="0 0 24 24"><g transform="rotate(-6 12 12)"><path class="ink-fill" d="M6 2.6 L17.6 2.3 C18.9 2.3 19.6 3 19.6 4.3 L19.8 19.6 C19.8 21 19.1 21.7 17.7 21.7 L6.1 21.8 C4.6 21.8 3.7 20.9 3.7 19.5 L3.6 5 C3.6 3.5 4.5 2.6 6 2.6 Z"/><path class="ink" opacity=".55" style="stroke-linecap:butt" d="M7.2 3.4 L7.3 21"/><path fill="currentColor" stroke="none" d="M15.6 10.7 H19.7 V13.2 H15.4 Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M13.5 16.7 C10.4 14.5 9.3 13 9.4 11.2 C9.5 8.6 12.4 8 13.5 10 C14.7 7.9 17.5 8.7 17.5 11.2 C17.5 13 16.5 14.5 13.5 16.7 Z M13.5 10.9 C12.7 10.9 12.2 11.4 12.2 12.1 C12.2 12.6 12.4 12.9 12.8 13.1 L12.7 14.6 H14.3 L14.2 13.1 C14.6 12.9 14.8 12.6 14.8 12.1 C14.8 11.4 14.3 10.9 13.5 10.9 Z"/></g></svg>`,
  // a skywriting plane. It is writing the first letter of her name across the sky in smoke.
  skywriting: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:2.1" d="M10.8 10.9 C7.8 9 3.8 9.8 4 12.6 C4.3 15.6 14.6 14.4 14.8 18.1 C15 21.9 8.2 22.6 5 20.7"/><path fill="currentColor" stroke="none" d="M1.95 18.7 C1.95 18.23 2.33 17.85 2.8 17.85 C3.27 17.85 3.65 18.23 3.65 18.7 C3.65 19.17 3.27 19.55 2.8 19.55 C2.33 19.55 1.95 19.17 1.95 18.7 Z"/><path fill="currentColor" stroke="none" d="M1.4 16.3 C1.4 16.02 1.62 15.8 1.9 15.8 C2.18 15.8 2.4 16.02 2.4 16.3 C2.4 16.58 2.18 16.8 1.9 16.8 C1.62 16.8 1.4 16.58 1.4 16.3 Z"/><path fill="currentColor" stroke="currentColor" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round" d="M21.57 3.43 C21.98 3.99 21.38 4.86 20.41 5.57 L19.44 6.27 L19.01 12.33 L17.96 13.09 L16.68 8.27 L14.82 9.44 L14.79 11.44 L13.98 12.03 L13.07 9.6 L11.04 7.99 L11.85 7.4 L13.76 7.99 L15.45 6.57 L11.26 3.87 L12.31 3.11 L18.2 4.57 L19.17 3.87 C20.14 3.16 21.16 2.86 21.57 3.43 Z"/></svg>`,
  // a can of gasoline. Five bridges do not burn down on their own.
  gascan: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M4 7.4 H12.4 L17 11 V20.5 C17 21.6 16.4 22.2 15.3 22.2 L4.2 22.3 C3.1 22.3 2.5 21.7 2.5 20.6 L2.3 9 C2.3 7.9 2.9 7.4 4 7.4 Z"/><path class="ink-fill" d="M4.4 7.2 L4.5 3.6 H10.8 V7.2"/><path class="ink" style="stroke-width:2.6;stroke-linecap:butt" d="M14.8 8.8 L17.4 5.2 C18.3 4 19.6 4 20.6 5.2 L21.4 6.3"/><path fill="currentColor" stroke="none" d="M21.5 8.8 C21.8 10 22.8 10.7 22.7 11.8 C22.7 12.7 22.1 13.2 21.4 13.2 C20.7 13.2 20.2 12.6 20.2 11.8 C20.2 10.7 21.2 10 21.5 8.8 Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M9.9 10.4 C10.2 12.8 13.4 14 13.2 16.8 C13.1 18.8 11.7 20 9.8 20 C7.8 20 6.4 18.7 6.4 16.8 C6.4 15.2 7.1 14.2 7.8 13.4 C8 14.1 8.3 14.5 8.8 14.7 C8.7 13 9 11.5 9.9 10.4 Z"/></svg>`,
  // a phone off the hook. The song has him ringing up again, and this is how you make sure he can't.
  offthehook: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.7 21.9 C1.9 18.2 3.2 15.4 5 13.2 L11 13.1 C12.8 15.3 14 18 14.3 21.7 Z"/><path class="ink" d="M5.5 13 V10.3 M10.4 13 L10.5 10.2"/><circle class="ink" cx="8" cy="17.7" r="1.9"/><path class="ink-fill" d="M6.6 2.6 C11.6 .8 18.4 2.4 21.8 6.6 L20 10 L16.6 8.6 L17.1 6.9 C14.9 5.5 12.4 5 9.9 5.4 L9.1 7 L5.6 6 Z"/><path class="ink" d="M19.3 10 C22.6 11.5 22.8 14.4 20.4 15.1 C18.2 15.7 17.8 17.4 19.6 18.1 C22 19.1 21 21.9 18.5 21.3 C16.7 20.8 16.2 18.7 13.6 18.5"/></svg>`,
  // an acoustic guitar. She picked it back up, played every one of them again, and now they are hers.
  guitar: `<svg viewBox="0 0 24 24"><g transform="translate(-1.1 1.4) rotate(40 12 12) translate(.6 1.6) scale(.95)"><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="0.6" d="M9.9 -3.6 L14.1 -3.7 L13.5 .6 H10.5 Z"/><path class="ink" style="stroke-width:2.3;stroke-linecap:butt" d="M12 .4 V8"/><path class="ink-fill" d="M10.4 8 C8.2 7.6 7 9.2 7.2 11.1 C7.3 12.6 8.5 13 7.4 14.2 C4.9 16 5 18.8 6.3 20.5 C8.4 23 15.5 23 17.6 20.4 C19 18.6 19 15.9 16.5 14.1 C15.4 12.9 16.6 12.5 16.7 11 C16.8 9.1 15.7 7.6 13.6 8 Z"/><circle cx="12" cy="13.4" r="1.8" fill="currentColor" stroke="none"/><path class="ink" d="M9.9 18.4 H14.1"/></g></svg>`,
  // a house with its lights still up. The bulbs are still strung across the roof in January, which is just what the song asks for.
  houselights: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.7 13.2 L5.2 4.8 L18.9 4.6 L22.3 13 Z"/><path class="ink" style="stroke-width:1.5" d="M14 4.6 V1.7 H17.6 V4.6"/><path class="ink" style="stroke-width:1.6" d="M3.9 13.4 L4 22.2 L20.2 22.1 L20.1 13.2"/><path class="ink" style="stroke-width:1.2" d="M4.6 6.9 C8.5 8.9 15.4 8.9 19.5 6.7"/><g transform="translate(7.3 7.9) rotate(4) scale(.95 .92)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M-.8 -.3 H.8 V.9 C1.7 1.8 1.4 3.2 0 4.2 C-1.4 3.2 -1.7 1.8 -.8 .9 Z"/></g><g transform="translate(12.1 8.4) rotate(-3) scale(.95 .92)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M-.8 -.3 H.8 V.9 C1.7 1.8 1.4 3.2 0 4.2 C-1.4 3.2 -1.7 1.8 -.8 .9 Z"/></g><g transform="translate(16.7 7.8) rotate(-5) scale(.95 .92)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M-.8 -.3 H.8 V.9 C1.7 1.8 1.4 3.2 0 4.2 C-1.4 3.2 -1.7 1.8 -.8 .9 Z"/></g><path class="ink" style="stroke-width:1.4" d="M13.1 22 V16.6 H16.8 V22"/><path class="ink" style="stroke-width:1.3" d="M7 16.7 H10.2 V19.4 H7 Z"/></svg>`,
  // a heart-cut diamond. A stone this well cut took a lot of patient work, and so did 160 charms.
  heartgem: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M12 21.8 L2.5 11.6 C1.1 8.3 2.7 4.1 6.2 3.2 C8.8 2.6 11 3.8 12 5.8 C13.2 3.7 15.4 2.6 18 3.3 C21.5 4.2 22.9 8.4 21.4 11.6 Z"/><path class="ink" style="stroke-width:1.3" d="M8 9 L16.1 8.9 L17.6 12 L12 17.2 L6.4 12.1 Z M8 9 L6 3.4 M16.1 8.9 L18.2 3.5 M17.6 12 L21.3 11.7 M6.4 12.1 L2.6 11.7 M12 17.2 V21.6"/></svg>`,
  // a stitched-up heart. Your lives are hearts, and this one split down the middle and got sewn back together.
  stitchedheart: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M12.2 21.7 C10.6 20.4 1.8 15.4 1.7 8.6 C1.7 5.1 4.2 2.8 7.2 2.8 C9.4 2.8 11.2 4 12 6 C12.9 3.9 14.8 2.6 17.1 2.7 C20.1 2.8 22.4 5.2 22.3 8.6 C22.1 15.2 13.8 20.4 12.2 21.7 Z"/><path class="ink" style="stroke-width:1.4" d="M12 6 C10.9 8.8 13.3 11.4 12.3 14.4 C11.7 16.4 11.7 18.8 12.2 21.4"/><path class="ink" style="stroke-width:1.5" d="M8.8 9.6 L14.7 9 M9.9 13.4 L15.8 13 M9 16.7 L14.6 17.3"/></svg>`,
  // a lipstick with its cap off. In the song a name on the list is in red and underlined, and this is what you underline it with.
  lipstick: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2.4 13 H10.8 L10.9 22 L2.3 22.1 Z"/><path class="ink" d="M4 12.8 V9.6 H9.2 V12.8"/><path fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" d="M4.7 9 V4.2 C5.4 2.6 7 1.7 8.7 1.6 V9 Z"/><path class="ink-fill" d="M14.4 22 L14.5 10.6 C14.5 9.6 15 9.1 16 9.1 L20.4 9 C21.4 9 21.9 9.5 21.9 10.5 L22 21.9 Z"/></svg>`,
  // a smashed light bulb. The bright idea was there, and then you smashed it yourself.
  smashedbulb: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M8.8 16.4 C8.6 13.4 4.8 12.4 4.8 8 C4.8 4.4 7 2 10.2 1.6 L10.8 5.8 L13.6 6 L13 9.8 L18.9 9 C18.6 13 15.2 13.4 15.2 16.4 Z"/><path fill="currentColor" d="M8.8 17.9 L15.2 17.8 L15 19.5 L9 19.6 Z M9.4 20.6 L14.7 20.5 L13.6 22.6 L10.6 22.7 Z"/><path fill="currentColor" stroke="currentColor" stroke-width=".7" stroke-linejoin="round" d="M13.6 1.7 L17.2 2.4 L15 4.8 Z M18.6 4.4 L22 3.8 L20.7 7.2 Z"/></svg>`,
  // a sheep with a 7 on it. Sheep are there to be counted, and this one has its number painted on.
  sevensheep: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M18.3 12.8 C18.2 16.4 14.2 17.9 11.9 16.2 C10.4 17.8 7.6 17.6 6.6 16 C4.2 16.6 2.2 14.6 2.9 12.4 C1.2 10.8 1.7 8.2 3.9 7.5 C4 5.1 6.6 3.9 8.5 5.1 C9.8 3.1 12.8 3 13.9 5 C15 4.2 16.6 4.4 17.4 5.6"/><path fill="currentColor" stroke="currentColor" stroke-width="0.3" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd" d="M16.2 7.2 C16.6 5.4 18.8 4.7 20.2 5.9 C21.6 7.2 22.6 10 22.4 11.6 C22.2 13.2 20.2 13.6 18.8 12.8 C16.8 11.6 15.8 9.2 16.2 7.2 Z M18.75 8.4 C18.75 8.04 19.04 7.75 19.4 7.75 C19.76 7.75 20.05 8.04 20.05 8.4 C20.05 8.76 19.76 9.05 19.4 9.05 C19.04 9.05 18.75 8.76 18.75 8.4 Z"/><path fill="currentColor" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" stroke-linecap="round" d="M17 7.6 C16.2 9.3 14.6 10 13.4 9.5 C13.6 8.2 14.9 7 16.4 6.6 Z"/><path class="ink-fill" style="stroke-width:1.8" d="M5.8 17 L5.7 21.6 M9 17.4 L9 20.8 M12.4 17.4 L12.5 20.8 M15.5 16.9 L15.6 21.6"/><path class="ink" style="stroke-width:1.7" d="M6 8.2 L10.6 8 L7.8 13.9"/></svg>`,
  // a heart necklace in two halves. It is the best friends necklace, and either half is only part of a heart.
  heartnecklace: `<svg viewBox="0 0 24 24"><path class="ink" d="M1.8 1.5 C3.2 5 7.6 7.2 12.2 7 C17 6.8 20.6 4.8 22.2 1.6 M5.8 5.6 V9 M18.6 5.2 V8.2"/><path class="ink-fill" d="M10.4 11.8 C9 8.4 1.8 8 1.7 13.8 C1.7 17.2 5.4 20 9.4 22.3 L8.4 19 L10.9 16.8 L8.2 14.3 Z"/><path class="ink-fill" d="M14.8 11.2 C16.6 7.8 22.4 7.8 22.3 13.2 C22.2 17 18 19.7 13.4 21.7 L12.6 18.5 L15.3 16.1 L12.8 13.6 Z"/></svg>`,
  // two birds on one wire. One line is holding up both of them, which is what your lyric line did with the two words.
  twobirds: `<svg viewBox="0 0 24 24"><g transform="translate(0 .8)"><path class="ink" d="M11 8.5 L9.7 7.3 C9.3 5.4 8 4.2 6.3 4.4 C4.5 4.7 3.7 6.2 3.7 8.1 C3.7 10 2.9 11.4 1.6 12.8 L3.3 14.1 C4.2 14.8 5.3 15.1 6.4 15 C9 14.8 10.3 12.7 10 10.3 Z"/><path class="ink" d="M6.9 9.2 C7.2 10.9 6.4 12 4.7 12.4"/><circle cx="7" cy="7.2" r="0.85" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12.9 9.4 L14.1 8.1 C14.5 6.3 15.8 5.1 17.5 5.3 C19.3 5.5 20.2 7 20.2 8.7 C20.3 10.6 21.2 12 22.6 13.2 L20.9 14.5 C19.9 15.3 18.8 15.6 17.6 15.5 C15 15.3 13.6 13.3 13.9 10.9 Z M16.35 8 a.8 .8 0 1 0 1.6 0 a.8 .8 0 1 0 -1.6 0 Z M16.7 10.6 C16.4 12.4 17.5 13.7 19.5 13.7 C18 13 17.3 12 16.7 10.6 Z"/><path class="ink" d="M6.3 15.2 L6.3 17.4 M17.7 15.6 L17.7 17.4"/><path class="ink" d="M1.5 17.3 C7 18 17 18 22.5 17.4"/></g></svg>`,
  // a carousel horse. It goes round and round, and it always ends up where it began.
  carousel: `<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M11.3 1.5 L11.3 10 M11.3 14 L11.3 22.4"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M15.9 4.9 L16.1 2.7 L17.4 4.5 C18.7 5.3 19.6 6.5 20.6 7.8 C21.4 8.9 20.9 10.2 19.7 10.2 C18.6 10.2 17.9 9.3 16.9 9.3 C16.9 10.9 17.5 12.1 16.8 13.7 C16 15.3 13.8 15.2 11.6 14.9 C9.6 14.7 8.5 15.6 6.8 15.1 C4.6 14.4 4.2 11.6 5.6 9.9 C7 8.5 9.4 9.7 11.4 9.5 C13.4 9.3 12.8 6.2 15.9 4.9 Z M16.9 6.4 a.6 .6 0 1 0 1.2 0 a.6 .6 0 1 0 -1.2 0 Z M8.7 9.9 C8.9 12.4 10 13.4 11.4 13.3 C12.8 13.2 13.6 12 13.6 9.4 L12.7 9.7 C12.6 11.5 12.1 12.3 11.3 12.3 C10.4 12.3 9.8 11.6 9.7 10 Z"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M15.6 13 L20.1 12.8 L20.9 15.7"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M14.4 13.7 L16 17.6 L18.3 20.2"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M6.6 13.4 L6.9 16.8 L4 19.6"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M7.6 13.8 L9 17.4 L7.3 20.8"/><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M5.6 10.6 C3.2 9.2 3.4 13 1.7 13.7"/></svg>`,
  // a wind-up key. It is what keeps the clock wound all the way up.
  windupkey: `<svg viewBox="0 0 24 24"><g transform="rotate(24 12 12)"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 5.3 C10.9 3.2 8.9 2 6.4 2.1 C3.3 2.3 1.5 4.4 1.6 7 C1.7 9.8 3.9 11.6 6.7 11.5 C8.4 11.4 9.7 10.8 10.6 9.9 L10.6 15.4 L9.2 15.5 L9 22.2 L15.2 22 L15 15.3 L13.5 15.4 L13.4 9.8 C14.4 10.8 15.8 11.3 17.4 11.3 C20.3 11.2 22.4 9.3 22.4 6.7 C22.3 4 20.3 2 17.5 2 C15.1 2 13.1 3.2 12 5.3 Z M4.4 6.8 a2.1 2 0 1 0 4.2 0 a2.1 2 0 1 0 -4.2 0 Z M15.600000000000001 6.6 a2 2.1 0 1 0 4 0 a2 2.1 0 1 0 -4 0 Z M11 17.6 L10.9 20.2 L13.3 20.1 L13.2 17.5 Z"/></g></svg>`,
  // a sprout from a tree stump. It was cut right down, and it is growing again.
  sprout: `<svg viewBox="0 0 24 24"><path class="ink" d="M5.4 13.4 C5.5 15.4 5.6 17.2 5.2 18.6 C4.8 20 3.7 20.9 2.4 21.6 L21.6 21.5 C20.2 20.8 19.1 19.9 18.8 18.5 C18.4 17 18.6 15.3 18.7 13.3"/><path class="ink" d="M5.4 13.4 C5.4 11.4 8.2 10.4 11.9 10.4 C15.8 10.4 18.7 11.4 18.7 13.3 C18.7 15.3 15.8 16.4 12 16.4 C8.2 16.4 5.4 15.4 5.4 13.4 Z"/><path class="ink" d="M12 13.3 C11.9 10.6 12 8.8 12.4 6.9"/><path class="ink" d="M12.4 7.2 C9.1 7.9 6.7 6.2 6.2 3 C9.6 2.4 12 4 12.4 7.2 Z"/><path class="ink" d="M12.5 6.2 C12.7 3.6 14.9 1.7 18.4 1.8 C18.3 5 16 6.9 12.5 6.2 Z"/><path class="ink" style="stroke-width:1.3" d="M9.1 18.6 L8.9 21.3 M14.6 18.7 L14.9 21.3"/></svg>`,
  // a unicorn. It is the one of a kind everybody hopes to find.
  unicorn: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M10.6 5.4 C7.4 4.9 5.4 6.6 5.5 9 C3.6 9.7 3 11.8 3.9 13.6 C2.3 14.8 2.1 17 3.4 18.5 C2.6 19.6 2.5 20.7 2.8 22 L7.4 22 C6.9 17.4 7.5 12.6 10.6 9.4 Z"/><path class="ink" d="M10.4 8.6 L10.2 3.9 L12.6 6.1 C14.4 6.6 15.8 7.8 16.7 9.5 L20.3 14.3 C21.4 15.9 20.8 17.9 19 18.4 C17.5 18.7 15.7 18.4 14.2 17.4 C14.1 19 14.7 20.6 15.7 22 C11 21.4 7.4 21.5 3.6 21.9"/><path class="ink" d="M13.8 6 L20 1.7 L16.5 8.3"/><circle cx="13.8" cy="10.6" r="0.95" fill="currentColor" stroke="none"/></svg>`,
  // two theater masks. One face for the challenge and one for its dark side, a moment later.
  theatermasks: `<svg viewBox="0 0 24 24"><path class="ink" d="M8.6 16.6 C4.2 14.8 1.6 10 1.9 4.1 C5.8 5.1 10.4 4.5 13.6 2 C14.2 3.8 14.5 5.6 14.5 7.6"/><path class="ink" style="stroke-width:1.3" d="M4.6 8.2 C5.2 7.3 6.3 7.2 7 7.9 M9.6 7.4 C10.1 6.5 11.1 6.2 11.9 6.8"/><path fill="currentColor" stroke="none" d="M5.1 10.6 C6.8 11.5 8.3 11.5 9.9 10.9 L10 13.8 C9.6 14 9.2 14.1 8.8 14 C6.8 13.7 5.5 12.6 5.1 10.6 Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M11 9.9 C14.8 11.1 19 10.7 22.4 8.6 C23.1 14.4 21.5 20.2 17.3 22.4 C12.8 20.8 10.5 15.6 11 9.9 Z M12.9 13.1 C13.1 14.6 14.8 15.1 15.9 13.7 C15.1 12.6 13.9 12.4 12.9 13.1 Z M18 13.4 C18.6 14.8 20.5 14.6 21 12.9 C20 12.1 18.8 12.3 18 13.4 Z M14.6 19.4 C15 16.5 19 15.9 20.2 18.4 C18.4 17.9 16.4 18.2 14.6 19.4 Z"/></svg>`,
  // a palm tree on an island. As far from your home album as you can get.
  palmtree: `<svg viewBox="0 0 24 24"><path class="ink" d="M11.2 9.6 C10.2 12.6 9.4 15.4 9.3 18.6 M13.6 9.6 C12.9 12.6 12.6 15.4 12.9 18.5"/><path fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round" d="M12.4 8.2 C9.6 5.6 4.4 6.4 1.8 11.6 C5.4 9.4 9 8.8 12.4 9.4 Z M12.4 8.4 C11 4.4 7 1.8 2.8 3.4 C6.6 4 9.8 5.8 12.4 8.4 Z M12.4 8.4 C11.6 5 13.4 2.2 17.4 1.6 C16.2 4.2 14.6 6.4 12.4 8.4 Z M12.4 8.4 C15.2 4.6 19.4 4.2 22.4 7 C18.8 6.6 15.6 7.2 12.4 8.6 Z M12.4 8.4 C16.8 7.6 20.6 9.6 21.4 14 C18.6 11.2 15.6 9.8 12.4 9.4 Z"/><path class="ink-fill" d="M2.6 22 C5.4 17.6 17.8 17.4 21.4 21.9 Z"/></svg>`,
  // a toy train. The engine goes first and the rest have to come after it.
  toytrain: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M10.1 17 L10.1 8 L14.4 8 L14.4 17 M14.4 11.2 L20.2 11.2 C21.4 11.2 21.8 11.8 21.8 12.8 L21.7 17 L10.1 17"/><path class="ink-fill" style="stroke-width:2.1" d="M8.8 7.6 L15 7.5"/><path fill="currentColor" stroke="currentColor" stroke-width="0.6" stroke-linejoin="round" stroke-linecap="round" d="M18 7.6 L21.4 7.5 L20.7 9 L20.7 11 L18.8 11 L18.8 9 Z"/><path fill="currentColor" stroke="none" d="M10.3 18.4 C10.3 16.91 11.51 15.7 13 15.7 C14.49 15.7 15.7 16.91 15.7 18.4 C15.7 19.89 14.49 21.1 13 21.1 C11.51 21.1 10.3 19.89 10.3 18.4 Z"/><path fill="currentColor" stroke="none" d="M17.8 19.3 C17.8 18.31 18.61 17.5 19.6 17.5 C20.59 17.5 21.4 18.31 21.4 19.3 C21.4 20.29 20.59 21.1 19.6 21.1 C18.61 21.1 17.8 20.29 17.8 19.3 Z"/><path class="ink-fill" style="stroke-width:1.6" d="M1.9 11.8 L2.3 17 L7.7 17 L8.1 11.7 Z"/><path class="ink" style="stroke-width:1.6" d="M7.7 17 L10.1 17"/><path fill="currentColor" stroke="none" d="M1.7 19.2 C1.7 18.26 2.42 17.5 3.3 17.5 C4.18 17.5 4.9 18.26 4.9 19.2 C4.9 20.14 4.18 20.9 3.3 20.9 C2.42 20.9 1.7 20.14 1.7 19.2 Z"/><path fill="currentColor" stroke="none" d="M5.6 19.2 C5.6 18.26 6.32 17.5 7.2 17.5 C8.08 17.5 8.8 18.26 8.8 19.2 C8.8 20.14 8.08 20.9 7.2 20.9 C6.32 20.9 5.6 20.14 5.6 19.2 Z"/><path fill="currentColor" stroke="currentColor" stroke-width="0.3" stroke-linejoin="round" stroke-linecap="round" d="M19.6 5.9 C18.6 6 18 5.5 17.7 4.8 C16.8 5.2 15.9 4.8 15.6 4.1 C14.8 4.3 14 4 13.9 3.3 C13.8 2.5 14.6 2 15.4 2.3 C16 1.6 17.2 1.6 17.7 2.4 C19.2 1.9 21 2.7 21 4.3 C21 5.3 20.4 5.8 19.6 5.9 Z"/></svg>`,
  // a letter under a wax seal. Kept shut, and only one person knows what it says.
  sealedletter: `<svg viewBox="0 0 24 24"><g transform="rotate(-7 12 12)"><path class="ink-fill" d="M3.4 4.6 L20.7 4.5 C21.6 4.5 22 5 22 5.8 L22.1 18.2 C22.1 19.1 21.6 19.5 20.8 19.5 L3.3 19.6 C2.4 19.6 2 19.1 2 18.3 L1.9 5.9 C1.9 5.1 2.4 4.6 3.4 4.6 Z"/><path class="ink" d="M2.6 5.4 L8 9.9 M21.4 5.3 L15.9 9.8"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 8 C13.2 7.5 14.4 8.1 14.9 9 C16.3 9.2 17 10.4 16.7 11.6 C17.5 12.8 17.1 14.3 15.9 14.9 C15.5 16.3 14 16.9 12.8 16.4 C11.6 17.3 10 16.8 9.3 15.6 C7.9 15.4 7.1 14.1 7.4 12.9 C6.6 11.7 7.2 10.1 8.5 9.7 C8.9 8.2 10.6 7.4 12 8 Z M12.1 15.1 C13.8 13.8 14.6 12.8 14.6 11.6 C14.5 10.2 12.8 10 12.1 11.4 C11.3 10 9.6 10.2 9.6 11.7 C9.6 12.9 10.5 13.9 12.1 15.1 Z"/></g></svg>`,
  // a tour shirt with the dates on the back. The person who knows every song by one artist went to the show and bought the shirt.
  tourshirt: `<svg viewBox="0 0 24 24"><path class="ink-fill" style="stroke-width:1.6" d="M8.2 2.7 C9.8 4.7 14.2 4.7 15.8 2.6 L19 3.9 C20.5 5.5 21.7 7.3 22.6 9.3 L19.2 11.3 L17.8 9.8 L18 21.6 L6.1 21.8 L6.3 10 L4.8 11.5 L1.4 9.5 C2.3 7.3 3.5 5.5 5 4 Z"/><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" style="stroke-width:0.5" d="M12.1 6.9 L12.9 8.6 L14.8 8.8 L13.4 10.2 L13.8 12 L12.1 11.1 L10.4 12.1 L10.7 10.2 L9.3 8.9 L11.2 8.6 Z"/><path class="ink" style="stroke-width:1.2" d="M9.2 14.4 L15 14.3 M10 16.7 L14.2 16.6 M9.3 19 L14.9 18.9"/></svg>`,
  // a tortoise. It takes the long way, and it gets there with ten.
  tortoise: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M1.9 16 C1.9 9.9 5 6.1 9.1 6.1 C13.1 6.1 16 9.8 16 15.9 Z"/><path class="ink" d="M6.8 10.1 H11.3 L12.5 12.9 L11.6 15.6 M6.8 10.1 L5.5 12.9 L6.5 15.6"/><path class="ink-fill" d="M15.6 12.5 C17.2 12.2 16.9 10.6 17.3 9.4 C17.9 7.6 19.4 7 20.8 7.5 C22.4 8 23 9.7 22.4 11.4 C21.6 14 19 15.8 16.1 15.9"/><circle cx="20.2" cy="9.9" r="0.85" fill="currentColor" stroke="none"/><path class="ink-fill" d="M3.7 16.3 V19.3 C3.7 20.7 7.6 20.7 7.6 19.3 V16.3 M10.6 16.3 V19.3 C10.6 20.7 14.5 20.7 14.5 19.3 V16.3"/></svg>`,
  // a rooster, crowing. Up every morning, and singing as loud as it can.
  rooster: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1" d="M6.5 4.5 L1.9 4.2 L6.2 6.3 Z M6.2 6.6 L2.9 8.4 L6.3 8.2 Z"/><path fill="currentColor" stroke="none" d="M6.9 3.2 C6 1.6 7.6 .9 8.3 2 C8.8 .5 10.6 .9 10.4 2.4 C11.9 1.9 12.8 3.3 11.7 4.3 C12.9 4.8 12.6 6.4 11.3 6.7 L9.3 3.8 Z"/><path class="ink-fill" d="M6.6 3.7 C7.6 2.9 9 3 9.9 3.8 C11 5 10.8 6.8 11.4 8.4 C12.2 10.4 13.6 11 15.6 10.6 M6.3 7.6 C6.2 9.8 4.9 11 5.1 13.7 C5.5 16.8 8.1 18.6 11.7 18.5 C15.6 18.4 17.8 16.4 18.4 13.4"/><circle cx="8.6" cy="5.9" r="0.85" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M4.9 10.1 C6 10.4 5.7 13.1 4.2 13.1 C2.6 13.1 3.2 10.8 4.9 10.1 Z"/><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="0.4" d="M14.6 11 C14 5.8 16.4 1.8 20.8 2 C18.6 3.8 17.7 6.8 18 10.6 L18.6 13.8 L17.2 13 Z M17.8 13 C19.2 11.6 19 9.6 19.8 8 C20.5 6.6 21.4 6.2 22.5 6.5 C21.6 7.6 21.9 9 21.6 10.5 C21.2 12.9 20 14.4 18.2 15 Z"/><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="0.4" d="M8.6 12.6 C9.8 11.4 12.8 12 15 13.5 C13 16.1 8.6 15.9 8.6 12.6 Z"/><path class="ink" d="M10 18.8 L9.8 22 M7.6 22.2 H11 M14.1 18.5 L14.2 22 M12.9 22.2 H16"/></svg>`,
  // a beach umbrella. It is where you would spend all three of them.
  beachumbrella: `<svg viewBox="0 0 24 24"><g transform="rotate(-19 11.5 11)"><path class="ink" d="M2.3 11.4 C2.5 6.3 6.6 3 11.7 3 C16.8 3 20.9 6.2 21.2 11.2 C18.2 9.9 16.6 10 14.6 11.3 C12.8 10 10.8 10 8.9 11.4 C6.8 10.1 5.2 10.1 2.3 11.4 Z"/><path fill="currentColor" stroke="none" d="M11.7 3 C7.6 3 3 5.6 2.3 11.4 C5.2 10.1 6.8 10.1 8.9 11.4 C8.8 8.4 9.6 5.2 11.7 3 Z M11.7 3 C15.9 3 20.6 5.6 21.2 11.2 C18.2 9.9 16.6 10 14.6 11.3 C14.6 8.2 13.8 5.2 11.7 3 Z"/><path class="ink" d="M11.7 3 L11.7 1.6 M11.8 11.4 L11.9 20.4"/></g><path class="ink" d="M2.4 21.4 C6 20 9.6 21.1 13 20.8 C16.4 20.5 19.2 20 21.8 21.2"/></svg>`,
  // big Ben. It is the first thing you say goodbye to when you leave.
  bigben: `<svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-width="0.3" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd" d="M12 1 L12.7 3.4 L13.6 3.8 L15.6 6.7 L16.9 6.7 L17.4 4.7 L18 6.7 L17.9 15 L16.7 15.7 L16.8 20.7 L18.3 20.9 L18.3 22.5 L5.7 22.5 L5.7 20.9 L7.2 20.7 L7.3 15.7 L6.1 15 L6 6.7 L6.6 4.7 L7.1 6.7 L8.4 6.7 L10.4 3.8 L11.3 3.4 Z M8.6 10.9 C8.6 9.02 10.12 7.5 12 7.5 C13.88 7.5 15.4 9.02 15.4 10.9 C15.4 12.78 13.88 14.3 12 14.3 C10.12 14.3 8.6 12.78 8.6 10.9 Z M9.5 16.3 h1.3 v1.7 h-1.3 Z M13.2 16.3 h1.3 v1.7 h-1.3 Z M9.5 19.2 h1.3 v1.7 h-1.3 Z M13.2 19.2 h1.3 v1.7 h-1.3 Z"/><path class="ink" style="stroke-width:1.1" d="M12 9 L12 11.1 L13.5 11.9"/></svg>`,
  // a pair of binoculars. You have to look closely to catch the capitals.
  binoculars: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M2 17.6 C2 15.5 3.84 13.8 6.1 13.8 C8.36 13.8 10.2 15.5 10.2 17.6 C10.2 19.7 8.36 21.4 6.1 21.4 C3.84 21.4 2 19.7 2 17.6 Z"/><path class="ink-fill" d="M13.8 17.4 C13.8 15.3 15.64 13.6 17.9 13.6 C20.16 13.6 22 15.3 22 17.4 C22 19.5 20.16 21.2 17.9 21.2 C15.64 21.2 13.8 19.5 13.8 17.4 Z"/><path class="ink-fill" d="M2.1 16.6 L4.2 6.2 L9.2 6.1 L10 16 M21.9 16.4 L19.7 6.1 L14.8 6.1 L14 15.8"/><path fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" d="M4.6 2.6 L8.8 2.5 L9.1 5.6 L4.2 5.8 Z M15.2 2.5 L19.2 2.6 L19.8 5.7 L14.8 5.6 Z"/><path fill="currentColor" stroke="currentColor" stroke-width="0.6" stroke-linejoin="round" stroke-linecap="round" d="M9.6 8.4 L14.4 8.4 L14.2 12.2 L9.8 12.2 Z"/><path class="ink" style="stroke-width:1.2" d="M4.5 17.3 C4.7 16.4 5.3 15.9 6.1 15.8 M16.2 17.1 C16.4 16.2 17 15.7 17.8 15.6"/></svg>`,
  // a letter on a chain. It is the necklace in the song, with one letter on it and nothing else.
  initialchain: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.5" d="M2.2 1.6 C4 5.2 7.4 7.2 10.6 7.6 M13.5 7.6 C17 7.1 20.2 5 21.8 1.5"/><path class="ink-fill" style="stroke-width:1.4" d="M10.45 7.8 C10.45 6.97 11.14 6.3 12 6.3 C12.86 6.3 13.55 6.97 13.55 7.8 C13.55 8.63 12.86 9.3 12 9.3 C11.14 9.3 10.45 8.63 10.45 7.8 Z"/><path fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="0.6" fill-rule="evenodd" d="M10.1 9.9 L14 9.8 L19.8 22.1 L15.9 22.2 L14.8 19.7 L9.1 19.8 L8.1 22.3 L4.2 22.2 Z M10.1 17 L13.7 16.9 L11.9 12.7 Z"/></svg>`,
  // one bowling pin going over. One pin going down is a score of one, and nobody can say you missed them all.
  bowlingpin: `<svg viewBox="0 0 24 24"><g transform="translate(.4 .7) scale(.94) rotate(25 16 12)"><path class="ink-fill" d="M17 1.2 C19 1.2 20.1 2.7 19.8 4.7 C19.6 6.2 19.3 7.2 20 9 C20.9 11.2 21.8 12.6 21.6 15.2 C21.5 17.2 20.9 18.6 20.1 20 C19.8 20.6 19.4 20.8 18.8 20.8 L15.4 20.8 C14.8 20.8 14.4 20.6 14.1 20 C13.3 18.6 12.7 17.2 12.6 15.2 C12.5 12.6 13.3 11.2 14.1 9 C14.8 7.2 14.5 6.2 14.2 4.7 C13.9 2.7 15 1.2 17 1.2 Z"/><path class="ink" d="M14.8 7.7 L19.4 7.7"/></g><path fill="currentColor" fill-rule="evenodd" d="M5.2 13.6 a4.1 4.1 0 1 0 .1 0 Z M5.6 14.8 a.75 .75 0 1 0 .1 0 Z M7.6 15.5 a.75 .75 0 1 0 .1 0 Z M6 16.9 a.75 .75 0 1 0 .1 0 Z"/></svg>`,
  // a block calendar. Two wooden blocks turned to the 29, for the date in the song.
  blockcalendar: `<svg viewBox="0 0 24 24"><g transform="translate(.98 1.7) scale(.92)"><path class="ink-fill" style="stroke-width:1.6" d="M2 2.8 L10.3 2.6 L10.4 16.4 L2.1 16.5 Z"/><path class="ink-fill" style="stroke-width:1.6" d="M13.6 2.7 L21.9 2.9 L21.7 16.5 L13.5 16.3 Z"/><path class="ink" style="stroke-width:1.6" d="M4.3 7.4 C4.5 4.9 8.3 4.7 8.2 7.5 C8.2 9.8 5 11.2 4.2 13.6 H8.4"/><path class="ink" style="stroke-width:1.6" d="M19.6 8.2 C19.2 10.4 15.8 10.3 15.8 7.8 C15.8 5 19.6 4.8 19.7 7.9 C19.8 10.2 18.9 12.3 17.4 13.6"/></g><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1.2 17.1 L22.7 16.9 L22.8 21 L1.3 21.2 Z"/></svg>`,
  // a black cat under a ladder. Two pieces of bad luck in one place, on the unluckiest day.
  catunderladder: `<svg viewBox="0 0 24 24"><path class="ink" style="stroke-width:1.7" d="M1.9 22.2 L10 2 M7 22.2 L13.6 2.2"/><path class="ink" style="stroke-width:1.4" d="M3.5 18.4 H8.2 M5.2 14 H9.6 M6.9 9.7 H11 M8.6 5.6 H12.4"/><path class="ink" style="stroke-width:1.9" d="M9.4 2 H15.2"/><path class="ink" style="stroke-width:1.6" d="M14.8 2.2 L22.3 22.2"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M11 22.2 C10.4 19.8 11 17.8 12.5 16.6 C11.6 15.4 11.6 13.4 12 11.2 L13.7 12.8 H15.4 L17 11 C17.4 13.4 17.3 15.2 16.4 16.6 C17.5 17.8 17.6 19.8 17.4 22.2 Z M13.5 14.2 a.55 .55 0 1 0 .1 0 Z M15.6 14.1 a.55 .55 0 1 0 .1 0 Z"/><path class="ink" style="stroke-width:1.3" d="M16.8 21.55 C19.2 21.7 20 20.2 19 18.9"/></svg>`,
  // a safe standing open, a song inside. From The Vault, with the door open and the song still in there.
  opensafe: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M11.7 3.4 H3.6 C2.5 3.4 1.9 4 1.9 5.1 L2 18 C2 19.1 2.6 19.6 3.7 19.6 L11.7 19.5 M11.8 3.6 L21.6 1.9 V21.4 L11.8 19.4 Z"/><path fill="currentColor" stroke="none" d="M3.8 20.2 H6 V22.1 H3.8 Z M8.6 20.2 H10.8 V22.1 H8.6 Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M2 4 H12 V19 H2 Z M7.4 6.3 C7.6 8.4 10.2 8.6 9.9 12.3 C9.4 11 8.6 10.4 7.5 10.2 V15 C7.5 16.6 6.2 17.6 5.1 17.4 C3.9 17.2 3.7 15.8 4.4 14.9 C4.9 14.2 5.5 14 6.1 14.1 V6.3 Z"/><ellipse class="ink" cx="16.7" cy="11.6" rx="1.85" ry="2.2"/><path class="ink" d="M16.7 9.2 V7 M18.3 12.9 L19.5 14.2 M15.1 12.9 L13.9 14.1"/></svg>`,
  // odd buttons. A handful of buttons with no two alike.
  oddbuttons: `<svg viewBox="0 0 24 24"><path class="ink-fill" d="M7.7 1.7 C10.8 1.7 13.2 4.2 13.2 7.3 C13.2 10.4 10.8 12.8 7.7 12.8 C4.6 12.8 2.1 10.3 2.1 7.3 C2.1 4.2 4.6 1.7 7.7 1.7 Z"/><path fill="currentColor" stroke="none" d="M5.15 5.8 a0.95 0.95 0 1 0 1.9 0 a0.95 0.95 0 1 0 -1.9 0 Z M8.35 5.7 a0.95 0.95 0 1 0 1.9 0 a0.95 0.95 0 1 0 -1.9 0 Z M5.25 9 a0.95 0.95 0 1 0 1.9 0 a0.95 0.95 0 1 0 -1.9 0 Z M8.45 8.9 a0.95 0.95 0 1 0 1.9 0 a0.95 0.95 0 1 0 -1.9 0 Z"/><g transform="translate(-.4 -1.4) rotate(-9 17 17) scale(1.06)"><path class="ink-fill" style="stroke-width:1.6" d="M17.1 22.2 C15.4 20.9 12.4 18.9 12.4 15.8 C12.4 14 13.5 12.9 14.9 12.9 C15.9 12.9 16.7 13.5 17.1 14.6 C17.6 13.4 18.5 12.8 19.6 12.8 C21 12.9 22 14 22 15.8 C21.9 18.9 18.6 20.9 17.1 22.2 Z"/><path fill="currentColor" stroke="none" d="M14.8 17 a0.8 0.8 0 1 0 1.6 0 a0.8 0.8 0 1 0 -1.6 0 Z M17.8 16.9 a0.8 0.8 0 1 0 1.6 0 a0.8 0.8 0 1 0 -1.6 0 Z"/></g><path class="ink-fill" style="stroke-width:1.5" d="M6.7 15.7 C8.6 15.7 10 17.1 10 18.9 C10 20.8 8.6 22.2 6.7 22.2 C4.8 22.2 3.4 20.8 3.4 18.9 C3.4 17.1 4.8 15.7 6.7 15.7 Z"/><path fill="currentColor" stroke="none" d="M5.05 19.7 a0.75 0.75 0 1 0 1.5 0 a0.75 0.75 0 1 0 -1.5 0 Z M6.85 18.2 a0.75 0.75 0 1 0 1.5 0 a0.75 0.75 0 1 0 -1.5 0 Z"/></svg>`,
  // a director's chair. It has somebody's name across the back.
  directorschair: `<svg viewBox="0 0 24 24"><g transform="rotate(-2 12 12)"><path class="ink-fill" d="M4.2 2 L19.8 2.2 L19.6 8.6 L4.4 8.5 Z"/><path class="ink" style="stroke-width:1.3" d="M7 6.4 C7.6 4 8.6 4.2 8.5 6 C9.3 4.4 10.2 4.6 10.2 6 C11.2 6.6 12 4.6 12.8 5.8 C13.6 6.4 14.8 5.6 16.8 5.3"/><path class="ink-fill" d="M5.6 8.6 L5.6 12.8 M18.4 8.6 L18.4 12.8"/><path fill="currentColor" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round" stroke-linecap="round" d="M3.2 12.4 L20.9 12.3 L20.8 13.9 C15 15.1 9 15.1 3.3 14 Z"/><path class="ink-fill" d="M5.4 14.4 L19.6 21.8 M18.6 14.4 L4.2 21.7"/></g></svg>`,
  // a party popper. The bang and the streamers, let off for an album instead of a person.
  partypopper: `<svg viewBox="0 0 24 24"><g transform="rotate(43 12 12)"><path class="ink-fill" style="stroke-width:1.5" d="M7 13.6 L11.4 25.2 C11.7 25.9 12.5 25.9 12.8 25.2 L17 13.5"/><path class="ink-fill" style="stroke-width:1.4" d="M12 11.5 C14.8 11.5 17 12.4 17 13.5 C17 14.7 14.8 15.6 12 15.6 C9.2 15.6 7 14.7 7 13.6 C7 12.4 9.2 11.5 12 11.5 Z"/><path class="ink" style="stroke-width:1.4" d="M8.9 18.7 C10.8 19.8 13.2 19.8 15.1 18.6"/><path class="ink" style="stroke-width:1.5" d="M12 11.4 C13.6 9.6 10.2 8 12 6 C13.6 4.2 10.6 3 12.2 .8"/><path class="ink" style="stroke-width:1.5" d="M8.6 9.6 C8.8 7.6 6.6 7.6 6.4 5.8 C6.3 4.8 7 4 6.6 2.8 M15.6 9.5 C15.4 7.4 17.8 7.8 17.8 5.8 C17.8 4.6 17 4.2 17.4 3"/><path fill="currentColor" stroke="none" d="M8.4 1 L10 .4 L10.4 2.2 L8.8 2.6 Z M14.2 1.6 L15.8 2 L15.2 3.8 L13.8 3.2 Z"/></g></svg>`,
};

/* ---------- Mastery marks ----------
   Mastery iconography lives in its own namespace, apart from the achievement charm set.
   The two sets answer different questions (a charm says what you did; a mastery mark says
   how far you have climbed) and the charm set is crowded: `feather` alone is worn by seven
   achievements, so a prestige mark can never be redrawn without collateral damage while
   the two share a table. The entries below either ALIAS an ACH_ICONS glyph (where the
   achievement drawing genuinely means the same thing) or are drawn here for Mastery alone.
   Read through masteryMarkup() in app.js; keys are named by MASTERY_TIER_ICONS and the
   `icon` field on a mastery reward. The five skills are not in here: their marks are the
   linocut blocks in js/skillmarks.js.

   DRAWING NOTES for anything added to MASTERY_OWN_ICONS. A mark renders in two different
   ways depending on the surface, and has to work in both: on the reward tiles and the tier
   medallions it is a `.charm`, where `.ink-fill` is fill:none + a 1.7 stroke, so the mark is
   a pure outline; on the ascent track and the header seals `.ink-fill` really is filled. So
   a shape must read as both a line drawing and a silhouette, thin features must stay wider
   than about 2.5 units or the outline closes up, and a `var(--paper)` knockout is expendable
   detail only (it disappears entirely in outline mode). Detail that must always show is an
   `ink` stroke. And the size that decides everything is the small one: 15px on the ascent
   track, 12px in the mobile query. */
// Marks the mastery board draws itself, because nothing in ACH_ICONS means what they mean.
// The tape roll the three tape marks share: a roll, and its end pulled out to the right and torn.
// The strip's left edge IS the roll's edge (an arc of the same circle), so it never crosses it.
const TAPE_ROLL = `<path class="ink-fill" d="M15.8 9.4 H21.4 L22.2 10.7 L21.5 11.9 L22.4 13.2 L21.6 14.6 L22.3 16.2 H9 A6.8 6.8 0 0 0 15.8 9.4 Z"/><circle class="ink-fill" cx="9" cy="9.4" r="6.8"/>`;
const TAPE_HOLE = `<circle class="ink" stroke-width="1.3" fill="var(--paper)" cx="9" cy="9.4" r="2.6"/>`;
// Objects dropped or pressed on a desk, tilted off square, not symbols set straight.
const MASTERY_OWN_ICONS = {
  /* The three tape rolls (levels 1-3) are one family: the same roll, its end pulled out to the
     right and torn, the strip sharing the roll's own edge so nothing overlaps in outline. Only the
     print on the strip differs, which is the whole point of the ladder. Each print is drawn
     twice: as ink lines, which show when the mark is an outline, and as paper knockouts laid
     over them, which show when a stamp fills it solid. */
  tapedots: `<svg viewBox="0 0 24 24"><g transform="rotate(-9 12 12)">${TAPE_ROLL}<g class="ink" stroke-width="0.9"><circle cx="17.4" cy="11.9" r="1.25"/><circle cx="20.4" cy="14.4" r="1.15"/><circle cx="16.6" cy="15.1" r="1.1"/></g>` +
    `<g fill="var(--paper)"><circle cx="17.4" cy="11.9" r="0.95"/><circle cx="20.4" cy="14.4" r="0.85"/><circle cx="16.6" cy="15.1" r="0.8"/></g>${TAPE_HOLE}</g></svg>`,
  tapegingham: `<svg viewBox="0 0 24 24"><g transform="rotate(-9 12 12)">${TAPE_ROLL}<path class="ink" stroke-width="0.9" d="M16.4 11.6 H21.4 M15.2 14.1 H21.6 M17.6 9.4 V16.2 M20 9.4 V16.2"/>` +
    `<g fill="var(--paper)"><rect x="17.9" y="9.7" width="1.8" height="1.7"/><rect x="15.6" y="11.9" width="1.8" height="1.9"/><rect x="20.3" y="11.9" width="1.4" height="1.9"/><rect x="17.9" y="14.4" width="1.8" height="1.6"/></g>${TAPE_HOLE}</g></svg>`,
  tapemusic: `<svg viewBox="0 0 24 24"><g transform="rotate(-9 12 12)">${TAPE_ROLL}<path class="ink" stroke-width="0.8" d="M16.6 11.3 H21.6 M15.6 13.2 H21.8 M14.6 15 H21.6"/>` +
    `<path fill="none" stroke="var(--paper)" stroke-width="0.7" d="M16.6 11.3 H21.6 M15.6 13.2 H21.8 M14.6 15 H21.6"/>${TAPE_HOLE}</g>` +
    `<ellipse class="ink-fill" cx="18.4" cy="6.2" rx="1.75" ry="1.25" transform="rotate(-22 18.4 6.2)"/><path class="ink" stroke-width="1.3" d="M19.9 5.6 V1.4 C21 2.2 22.2 2.8 22.6 4.4"/></svg>`,
  /* The super-hard seal (level 6): two hilted blades crossed off square, the under one
     passing behind. The depth is a HOLE IN THE GEOMETRY, not a knockout: the under
     sword's blade is two closed paths with a real 6.4-unit gap between them, so the
     crossing reads identically whether ink-fill is a silhouette or an outline. The
     drawing this replaced expressed the same depth with a var(--paper) knockout stroke,
     which the reward tiles and tier medallions never render (there ink-fill is
     fill:none plus a 1.7 stroke), so on exactly the two surfaces that show this mark
     the two blades collapsed into each other. Grip and guard are also kept over 2.5
     units thick, or their own two edges' strokes meet at 12px and the hilt goes solid. */
  swords: `<svg viewBox="0 0 24 24"><g transform="rotate(-9 12 12) translate(0 -0.7)"><g transform="rotate(-135 12 12.5) translate(-2.2 0.5)"><circle class="ink-fill" cx="2.9" cy="12" r="1.35"/><rect class="ink-fill" x="3.9" y="10.85" width="3" height="2.3" rx="1.1"/><rect class="ink-fill" x="6.8" y="8.7" width="2.4" height="6.6" rx="1.15"/><path class="ink-fill" d="M9.2 10.05 L11 10.17 L11 13.83 L9.2 13.95 Z"/><path class="ink-fill" d="M17.4 10.58 L20 10.75 L23 12 L20 13.25 L17.4 13.42 Z"/></g><g transform="rotate(-45 12 12.5) translate(-1 0.5)"><circle class="ink-fill" cx="2.9" cy="12" r="1.35"/><rect class="ink-fill" x="3.9" y="10.85" width="3" height="2.3" rx="1.1"/><rect class="ink-fill" x="6.8" y="8.7" width="2.4" height="6.6" rx="1.15"/><path class="ink-fill" d="M9.2 10.05 L20 10.75 L23 12 L20 13.25 L9.2 13.95 Z"/></g></g></svg>`,

  /* The sticker vault's seal (level 9): a die-cut sticker, said with ONE closed path and the
     corner sliced clean off. Everything else was tried and taken back out, so save the trip:
     this mark's main surface is `.rb-ms-seal`, which paints ink-fill AND ink in the same flat
     foil (see styles.css), so the peel cannot be a second shape laid against the body: a
     filled wedge in the removed corner adds back up to the rounded square it started as, and a
     stroked flap outside it merges into the silhouette it is supposed to lift away from. Both
     read at 18px as a plain blob. Negative space is the only thing that separates two shapes
     here, the way `swords` above uses a real gap, and a gap wide enough to read at this size
     would eat a third of the sticker.
     So the slice IS the drawing, and it is enough: a die cut with one corner gone reads as a
     sticker with the corner lifted, and it survives being a silhouette, an outline and a 12px
     mark on the mobile ascent track. Nothing inside the body for the same reason, and because
     a blank die cut is what an unearned sticker looks like anyway. */
  sticker: `<svg viewBox="0 0 24 24"><g transform="rotate(-8 12 12)"><path class="ink-fill" d="M7.3 3.6 H16.4 C18.61 3.6 20.4 5.39 20.4 7.6 V12.9 L12.9 20.4 H7.3 C5.09 20.4 3.6 18.61 3.6 16.4 V7.6 C3.6 5.39 5.09 3.6 7.3 3.6 Z"/></g></svg>`,

  /* The four prestige tier marks (MASTERY_TIER_ICONS). Four objects off one desk rather than
     four ranks of the same badge, each drawn from its tier's name: a pressed laurel sprig,
     an arched bridge, the department chair, a showgirl's plume fan. Deliberately four
     different silhouettes, because on the rail they are read side by side. */
  laurel: `<svg viewBox="0 0 24 24"><g transform="rotate(-5 12 12)"><path class="ink" stroke-width="1.4" fill="none" d="M5.4 21.4 C9 18 13.6 12.2 17 3.4"/><g class="ink-fill"><ellipse cx="5.2" cy="15.4" rx="3.2" ry="1.6" transform="rotate(-26 5.2 15.4)"/><ellipse cx="8.8" cy="9.9" rx="3.2" ry="1.6" transform="rotate(-34 8.8 9.9)"/><ellipse cx="12.2" cy="17.9" rx="3.2" ry="1.6" transform="rotate(34 12.2 17.9)"/><ellipse cx="15.2" cy="11.9" rx="3.2" ry="1.6" transform="rotate(26 15.2 11.9)"/><ellipse cx="17" cy="5.6" rx="2.9" ry="1.45" transform="rotate(16 17 5.6)"/></g></g></svg>`,
  bridge: `<svg viewBox="0 0 24 24"><g transform="rotate(-3 12 12)"><path class="ink" stroke-width="1.7" fill="none" d="M1.4 17.6 C4.2 7.4 19.8 7.4 22.6 17.6"/><path class="ink" stroke-width="1.2" fill="none" d="M1.4 14 C4.6 4.6 19.4 4.6 22.6 14"/><g class="ink" stroke-width="1" opacity="0.8"><path d="M5.4 12.6 V9"/><path d="M12 10.9 V7.2"/><path d="M18.6 12.6 V9"/></g><path class="ink" stroke-width="1.3" fill="none" d="M7.2 17.7 C8.2 13 15.8 13 16.8 17.7"/><g class="ink" stroke-width="1.1" opacity="0.7"><path d="M2 20.4 C4.2 19.2 6 21.2 8.2 20 C10.4 18.8 12.2 20.8 14.4 19.6 C16.6 18.4 18.4 20.4 20.6 19.2"/><path d="M3.6 22.8 C5.8 21.6 7.6 23.6 9.8 22.4 C12 21.2 13.8 23.2 16 22"/></g></g></svg>`,
  chair: `<svg viewBox="0 0 24 24"><g transform="rotate(-5 12 12)"><rect class="ink-fill" x="6.8" y="2.4" width="10.4" height="10" rx="2.6"/><g class="ink" stroke-width="0.9" opacity="0.75"><path d="M10 5.2 V9.8"/><path d="M14 5.2 V9.8"/></g><rect class="ink-fill" x="4.4" y="12.6" width="15.2" height="2.8" rx="1"/><g class="ink" stroke-width="1.6"><path d="M6.6 15.6 V21.2"/><path d="M17.4 15.6 V21.2"/></g></g></svg>`,
  plumes: `<svg viewBox="0 0 24 24"><g transform="rotate(-4 12 12)"><g transform="rotate(-38 12 19.6)"><path class="ink-fill" d="M12 15.9 C9.3 13.7 8.9 8.8 10.7 5.6 C11.6 4 13.5 3.7 14.3 5.3 C15.9 8.4 15.1 13.5 12 15.9 Z"/><path class="ink" stroke-width="1" fill="none" d="M12 19.6 C11.9 18.2 11.9 17 12 15.9 C11.6 13.2 11.8 9.4 12.6 6.4"/></g><g transform="rotate(36 12 19.6)"><path class="ink-fill" d="M12 15.9 C9.3 13.7 8.9 8.8 10.7 5.6 C11.6 4 13.5 3.7 14.3 5.3 C15.9 8.4 15.1 13.5 12 15.9 Z"/><path class="ink" stroke-width="1" fill="none" d="M12 19.6 C11.9 18.2 11.9 17 12 15.9 C11.6 13.2 11.8 9.4 12.6 6.4"/></g><g transform="rotate(-1 12 19.6) translate(12 19.6) scale(1.12) translate(-12 -19.6)"><path class="ink-fill" d="M12 15.9 C9.3 13.7 8.9 8.8 10.7 5.6 C11.6 4 13.5 3.7 14.3 5.3 C15.9 8.4 15.1 13.5 12 15.9 Z"/><path class="ink" stroke-width="1" fill="none" d="M12 19.6 C11.9 18.2 11.9 17 12 15.9 C11.6 13.2 11.8 9.4 12.6 6.4"/></g><rect class="ink-fill" x="9.2" y="18.6" width="5.6" height="3.2" rx="1.1"/><path class="ink" stroke-width="0.8" opacity="0.55" d="M9.4 20.2 H14.6"/></g></svg>`,

  /* The two capstones (level 13), the last marks in the game. The Showgirl takes the stage:
     a stand mic, tipped back the way one is left after a bow. The Swiftie takes the bracelet:
     a finished strand tied into a closed ring, knot and tails still hanging. */
  mic: `<svg viewBox="0 0 24 24"><g transform="rotate(-11 12 12)"><circle class="ink-fill" cx="12" cy="7.6" r="5"/><g class="ink" stroke-width="0.9" opacity="0.75"><path d="M8.4 5.4 H15.6"/><path d="M7.4 7.6 H16.6"/><path d="M8.4 9.8 H15.6"/></g><rect class="ink-fill" x="10.6" y="12.2" width="2.8" height="4.8" rx="1"/><path class="ink-fill" d="M6.6 21.2 C7.2 18 16.8 18 17.4 21.2 Z"/></g></svg>`,
  braceletring: `<svg viewBox="0 0 24 24"><g transform="rotate(-14 12 12)"><ellipse class="ink" cx="12" cy="11.6" rx="7.5" ry="6.6" fill="none" stroke-width="1.2"/><g class="ink-fill"><circle cx="19.5" cy="11.6" r="1.55"/><circle cx="17.3" cy="16.3" r="1.15"/><circle cx="12" cy="18.2" r="1.55"/><circle cx="6.7" cy="16.3" r="1.15"/><circle cx="4.5" cy="11.6" r="1.55"/><circle cx="6.7" cy="6.9" r="1.15"/><circle cx="12" cy="5" r="1.55"/><circle cx="17.3" cy="6.9" r="1.15"/></g><path class="ink" stroke-width="1.2" fill="none" d="M10.4 19.2 C9.6 21 8.8 21.8 7.4 22.4 M13.2 19 C13.4 20.8 14 21.8 15.2 22.6"/></g></svg>`,
};

export const MASTERY_ICONS = Object.assign(Object.fromEntries([
  // the quill, worn by the Poet titles
  "feather", "sparkle", "key",
  // marks worn by prestige titles alongside the ones below
  "nib", "book", "gem",
  // the marks worn by prestige titles in the stepper (the TIERS have their own, drawn above)
  "drop", "tower", "note", "quote", "brain", "crown", "star",
  // the shared padlock
  "lock",
].map((k) => [k, ACH_ICONS[k]])), MASTERY_OWN_ICONS);

/* ---------- Challenge wax seals ----------
   Every challenge's icon is a red sealing-wax stamp with its motif pressed in relief,
   echoing the notebook's red margin rule. Realistic matte wax (sheen, never gloss):
   turbulence-displaced blob, diffuse-lit grain, a crisp circular die with beaded border
   and engraved ring, rim relief following the blob's own outline, pinhole bubbles and a
   two-layer contact shadow. The die motif is the only thing that changes per seal.
   Motifs are bold filled silhouettes (roughly 30 units across, centred on 32,32) designed
   from each challenge's name + rule description. fr is the motif's fill-rule: "evenodd"
   for plain cutouts, "nonzero" where overlapping subpaths must union (holes are then cut
   by reversing a subpath's winding). */
/* The stand-in motif for a freshly built challenge: a plain upright question mark, deliberately
   generic so an unfinished seal reads as unfinished at a glance. Swap each one for a real motif
   drawn from its challenge's name + rule (see the notes above) as they're designed. */
const PLACEHOLDER_MOTIF_D = "M32 19 A7 7 0 0 1 39 26 C39 30 34.5 31 33.5 34 L30.5 34 C31.5 29.5 36 28.5 36 26 A4 4 0 0 0 28 26 L25 26 A7 7 0 0 1 32 19 Z M29.8 37.4 a2.2 2.2 0 1 1 4.4 0 a2.2 2.2 0 1 1 -4.4 0";
const WAX_SEAL_MOTIFS = {
  // a circle dissolving into scattering dots: the word vanishing before your eyes
  "vanishing-word": { wax: 1, fr: "nonzero", d: "M32 19 A13 13 0 0 0 32 45 Z M37.5 22.5 m-2.7 0 a2.7 2.7 0 1 1 5.4 0 a2.7 2.7 0 1 1 -5.4 0 M40 32 m-3.1 0 a3.1 3.1 0 1 1 6.2 0 a3.1 3.1 0 1 1 -6.2 0 M37.5 41.5 m-2.7 0 a2.7 2.7 0 1 1 5.4 0 a2.7 2.7 0 1 1 -5.4 0 M43.5 25.5 m-1.7 0 a1.7 1.7 0 1 1 3.4 0 a1.7 1.7 0 1 1 -3.4 0 M44.8 36.5 m-1.6 0 a1.6 1.6 0 1 1 3.2 0 a1.6 1.6 0 1 1 -3.2 0 M46.7 31 m-1.1 0 a1.1 1.1 0 1 1 2.2 0 a1.1 1.1 0 1 1 -2.2 0" },
  // a vinyl record, label and spindle hole pressed in: one single album
  "deep-cut": { wax: 2, fr: "nonzero", d: "M18.5 32 a13.5 13.5 0 1 1 27 0 a13.5 13.5 0 1 1 -27 0 M23.7 32 a8.3 8.3 0 1 0 16.6 0 a8.3 8.3 0 1 0 -16.6 0 M25.7 32 a6.3 6.3 0 1 1 12.6 0 a6.3 6.3 0 1 1 -12.6 0 M30.2 32 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0" },
  // a word as three bars, warping more with every line until it breaks apart
  "word-modifiers": { wax: 4, fr: "nonzero", d: "M22 22.5 H42 V26 H22 Z M22 30.5 C26 28.5 28 32.5 32 30.5 C36 28.5 38 32.5 42 30.5 L42 34 C38 36 36 32 32 34 C28 36 26 32 22 34 Z M21.5 39 C25 36.5 28 41.5 31 39 L31 42.5 C28 45 25 40 21.5 42.5 Z M34 38.5 C37 36 40 41 43.5 38.5 L43.5 42 C40 44.5 37 39.5 34 41.5 Z" },
  // one lone song: a single bold eighth note
  "one-of-a-kind": { wax: 5, fr: "nonzero", d: "M24.2 40.4 a4.2 4.2 0 1 1 8.4 0 a4.2 4.2 0 1 1 -8.4 0 M31.4 22.6 H34 V40.4 H31.4 Z M34 22.6 C39 24.6 40.6 28.5 39.4 33.1 C38.5 30.3 36.7 28.7 34 28.1 Z" },
  // a forking road: one path in, two ways out
  "choose-your-path": { wax: 6, fr: "nonzero", d: "M30 46 V37.2 L22 24.6 A2.7 2.7 0 0 1 26.4 21.9 L32 31.2 L37.6 21.9 A2.7 2.7 0 0 1 42 24.6 L34 37.2 V46 Z" },
  // a tilted playing card with a question mark: the rule you can't predict
  "wildcard": { wax: 7, fr: "evenodd", d: "M22.6 23.8 L37.3 20.7 L41.4 40.2 L26.7 43.3 Z M28.3 29.5 A4.2 4.2 0 1 1 34.5 32.4 L33.4 30.5 A1.9 1.9 0 1 0 30.6 29.1 Z M31.8 32.8 L33.9 32.6 L34.1 35.4 L32 35.6 Z M31.4 38.7 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0" },
  // a revolving door from above: the ring and its spinning vanes
  "revolving-door": { wax: 8, fr: "evenodd", d: "M19 32 a13 13 0 1 1 26 0 a13 13 0 1 1 -26 0 M21 32 a11 11 0 1 1 22 0 a11 11 0 1 1 -22 0 M30.7 21.5 H33.3 V42.5 H30.7 Z M21.5 30.7 H42.5 V33.3 H21.5 Z M29 32 a3 3 0 1 1 6 0 a3 3 0 1 1 -6 0" },
  // a stopwatch nearly empty, only a thin wedge of time left
  "shrinking-timer": { wax: 9, fr: "nonzero", d: "M21.7 34.2 a10.3 10.3 0 1 1 20.6 0 a10.3 10.3 0 1 1 -20.6 0 M24.3 34.2 a7.7 7.7 0 1 0 15.4 0 a7.7 7.7 0 1 0 -15.4 0 M32 34.2 L32 27.3 A6.9 6.9 0 0 1 37.6 30.9 Z M29.7 20.5 H34.3 V24.2 H29.7 Z" },
  // a title ribbon with the word slotted inside it
  "title-in": { wax: 43, fr: "evenodd", d: "M18.8 27 H45.2 L41.8 32 L45.2 37 H18.8 L22.2 32 Z M24.8 30.7 H39.2 V33.3 H24.8 Z" },
  // a little name tag with a heart: short and sweet
  "short-title": { wax: 11, fr: "evenodd", d: "M22 32 L28 25.5 H40.9 Q42.5 25.5 42.5 27.1 V36.9 Q42.5 38.5 40.9 38.5 H28 Z M25.3 32 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M35 35.6 C33 33.8 31.5 32.4 31.5 30.5 C31.5 28.5 33.9 27.9 35 29.7 C36.1 27.9 38.5 28.5 38.5 30.5 C38.5 32.4 37 33.8 35 35.6 Z" },
  // a heart holding a quotation: the lyric line, loved word for word
  "lyric-lover": { wax: 12, fr: "evenodd", d: "M32 45 C25.5 39.5 20.5 35 20.5 28.8 C20.5 22.4 28.4 20.6 32 26 C35.6 20.6 43.5 22.4 43.5 28.8 C43.5 35 38.5 39.5 32 45 Z M29.4 27.6 C31.2 28.3 31.5 30.7 30 33.6 L28.6 33 C29.7 30.8 29.6 29.2 28.8 28.3 Z M35 27.6 C36.8 28.3 37.1 30.7 35.6 33.6 L34.2 33 C35.3 30.8 35.2 29.2 34.4 28.3 Z" },
  // a fountain-pen nib, breather hole and slit pressed in: the only challenge whose currency
  // is ink. It replaced a scroll of written lines, which said "a page of writing" but sat in
  // the same family as half the set; the nib is one object, and it is the one this rule is
  // about: how much of it you get onto the paper.
  "lyric-ink": { fr: "evenodd", d: "M32 20 L39.2 31 L32 44.2 L24.8 31 Z M29.9 28.3 a2.1 2.1 0 1 1 4.2 0 a2.1 2.1 0 1 1 -4.2 0 M31.05 31.6 H32.95 V41.6 H31.05 Z" },
  // three chain links running corner to corner: each song wrapped onto the last
  "wrapped-chain": { wax: 13, fr: "evenodd", d: "M20.9 26.6 a4.5 4.5 0 1 1 9 0 a4.5 4.5 0 1 1 -9 0 M23.4 26.6 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0 M27.5 32 a4.5 4.5 0 1 1 9 0 a4.5 4.5 0 1 1 -9 0 M30 32 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0 M34.1 37.4 a4.5 4.5 0 1 1 9 0 a4.5 4.5 0 1 1 -9 0 M36.6 37.4 a2 2 0 1 1 4 0 a2 2 0 1 1 -4 0" },
  // a stage microphone: every night a different album on cue
  "on-tour": { wax: 14, fr: "nonzero", d: "M31.3 25.5 a5.2 5.2 0 1 1 10.4 0 a5.2 5.2 0 1 1 -10.4 0 M33.85 29.12 L35.95 30.28 L28.05 44.58 L25.95 43.42 Z M22 45.4 a6.5 1.9 0 1 1 13 0 a6.5 1.9 0 1 1 -13 0" },
  // an alarm clock, hands frozen mid-run: the one shared clock
  "its-a-clock": { wax: 15, fr: "nonzero", d: "M22 33.5 a10 10 0 1 1 20 0 a10 10 0 1 1 -20 0 M24.4 33.5 a7.6 7.6 0 1 0 15.2 0 a7.6 7.6 0 1 0 -15.2 0 M31 34.5 V27.8 H33 V32.5 H36.8 V34.5 Z M20.8 24.4 a3.2 3.2 0 1 1 6.4 0 a3.2 3.2 0 1 1 -6.4 0 M36.8 24.4 a3.2 3.2 0 1 1 6.4 0 a3.2 3.2 0 1 1 -6.4 0 M24.4 41.9 L26 42.9 L24.4 45.5 L22.8 44.5 Z M39.6 41.9 L38 42.9 L39.6 45.5 L41.2 44.5 Z" },
  // two arrows trading places: title one page, lyric the next
  "switch-up": { wax: 16, fr: "nonzero", d: "M22 26.2 H36 V23.4 L42.5 28 L36 32.6 V29.8 H22 Z M42 37.8 H28 V35 L21.5 39.6 L28 44.2 V41.4 H42 Z" },
  // two beamed notes: every page wants a pair of songs
  "double-trouble": { wax: 17, fr: "nonzero", d: "M22.4 40.3 a3.5 3.5 0 1 1 7 0 a3.5 3.5 0 1 1 -7 0 M28.2 25.2 H30.2 V40.3 H28.2 Z M34.4 38.3 a3.5 3.5 0 1 1 7 0 a3.5 3.5 0 1 1 -7 0 M40.2 23.5 H42.2 V38.3 H40.2 Z M28.2 25.2 L42.2 23.2 V27.2 L28.2 29.2 Z" },
  // the devil's own fork: a trident with a wavering path for a shaft
  "devils-path": { wax: 18, fr: "nonzero", d: "M24.2 29 H39.8 V31.6 H24.2 Z M24.2 22.3 L25.4 19.7 L26.6 22.3 V29.3 H24.2 Z M30.8 21.4 L32 18.8 L33.2 21.4 V29.3 H30.8 Z M37.4 22.3 L38.6 19.7 L39.8 22.3 V29.3 H37.4 Z M30.7 31.4 H33.3 C32.2 34.4 34.6 36.2 33.5 39.2 C32.7 41.4 34.2 42.8 33.2 45.4 H30.6 C31.6 42.8 30.1 41.4 30.9 39.2 C32 36.2 29.6 34.4 30.7 31.4 Z" },
  // an eye with a lightning-bolt iris: read the flash before it's gone
  "ready-for-it": { wax: 19, fr: "evenodd", d: "M18.5 32 C23 24.5 41 24.5 45.5 32 C41 39.5 23 39.5 18.5 32 Z M34 26.8 L28.4 33.4 H31.6 L30.6 37.2 L35.6 30.7 H32.8 Z" },
  // a house split by a jagged crack: every miss steals from the home clock
  "home-invasion": { wax: 20, fr: "evenodd", d: "M32 19.8 L38.4 25 V21.9 H42 V27.9 L44.6 30 H42.2 V43.4 H21.8 V30 H19.4 Z M31.3 23.2 L33.7 23.2 L31.9 30.4 L34.6 30.4 L29.9 41 L31.1 33.4 L28.5 33.4 Z" },
  // the number itself, stamped like a year on a document seal
  "thirty-one": { wax: 21, fr: "nonzero", d: "M24.5 23 H34.9 V25.7 H24.5 Z M26.3 30.7 H34.9 V33.3 H26.3 Z M24.5 38.3 H34.9 V41 H24.5 Z M32.3 23 H34.9 V41 H32.3 Z M38.7 23 H41.3 V41 H38.7 Z M36.3 26.6 L38.7 23 L38.7 26.6 Z M36.5 38.3 H43.5 V41 H36.5 Z" },
  // a magnifying glass over a tiny tilted scrap of a word
  "smallest-song": { wax: 22, fr: "nonzero", d: "M20.6 28.3 a7.7 7.7 0 1 1 15.4 0 a7.7 7.7 0 1 1 -15.4 0 M22.6 28.3 a5.7 5.7 0 1 0 11.4 0 a5.7 5.7 0 1 0 -11.4 0 M33.1 34.5 L34.5 33.1 L42.9 41.5 L41.5 42.9 Z M25.7 29.9 L30.7 28 L31.2 29.3 L26.2 31.2 Z" },
  // the flag you raise on a fake: a pennant on its pole
  "impostor": { wax: 23, fr: "nonzero", d: "M26.2 20 H28.8 V45.4 H26.2 Z M28.6 20.8 C33.8 22.6 37.9 21.4 42.8 24.6 C38 27.8 33.8 26.6 28.6 28.4 Z" },
  // a song bobbing on open water: fish the right title out of the sea
  "sea-of-songs": { wax: 24, fr: "nonzero", d: "M24.6 30.6 a2.9 2.9 0 1 1 5.8 0 a2.9 2.9 0 1 1 -5.8 0 M30.1 21 H31.9 V30.6 H30.1 Z M31.9 21 C35.4 22.6 36.6 25.4 35.8 28.7 C35.1 26.5 33.8 25.3 31.9 24.9 Z M21.5 34.8 C24.5 32.4 27.5 32.4 30.5 34.8 C33.5 37.2 36.5 37.2 39.5 34.8 C40.6 33.9 41.6 33.3 42.5 33.1 L42.5 35.9 C41.6 36.1 40.6 36.7 39.5 37.6 C36.5 40 33.5 40 30.5 37.6 C27.5 35.2 24.5 35.2 21.5 37.6 Z M21.5 39.8 C24.5 37.4 27.5 37.4 30.5 39.8 C33.5 42.2 36.5 42.2 39.5 39.8 C40.6 38.9 41.6 38.3 42.5 38.1 L42.5 40.9 C41.6 41.1 40.6 41.7 39.5 42.6 C36.5 45 33.5 45 30.5 42.6 C27.5 40.2 24.5 40.2 21.5 42.6 Z" },
  // a needle drawing one thread through everything: the word all three lines share
  "common-thread": { wax: 25, fr: "nonzero", d: "M21.3 43.2 L39 24.4 Q40.5 23 42 24.5 Q43.5 26 42.1 27.5 L23.3 45.2 Z M39.3 25.9 a1.2 1.2 0 1 0 2.4 0 a1.2 1.2 0 1 0 -2.4 0 M41.2 26.3 C45.6 29.7 43.6 35.2 38.3 36 C33.6 36.7 30.9 40 32 44.4 L30.4 44.8 C29 39.4 32.5 35.2 37.7 34.4 C41.9 33.6 43.4 30 40.1 27.4 Z" },
  // a two-by-two grid of pressed dots, three solid and one hollow: tap the one that doesn't belong
  "odd-one-out": { wax: 26, fr: "evenodd", d: "M20.3 25.5 a5.2 5.2 0 1 1 10.4 0 a5.2 5.2 0 1 1 -10.4 0 M33.3 25.5 a5.2 5.2 0 1 1 10.4 0 a5.2 5.2 0 1 1 -10.4 0 M20.3 38.5 a5.2 5.2 0 1 1 10.4 0 a5.2 5.2 0 1 1 -10.4 0 M33.3 38.5 a5.2 5.2 0 1 1 10.4 0 a5.2 5.2 0 1 1 -10.4 0 M35.8 38.5 a2.7 2.7 0 1 1 5.4 0 a2.7 2.7 0 1 1 -5.4 0" },
  // a speech bubble holding one blank line: no prompt word, just whose line it is
  "whose-line": { wax: 27, fr: "evenodd", d: "M23.5 21.5 H40.5 Q43.5 21.5 43.5 24.5 V32.5 Q43.5 35.5 40.5 35.5 H30.5 L23.8 41.8 L26 35.5 H23.5 Q20.5 35.5 20.5 32.5 V24.5 Q20.5 21.5 23.5 21.5 Z M25.5 26.8 H38.5 V29.9 H25.5 Z" },
  // two words as overlapping discs, the shared lens pressed in with one bead: the song holding both
  "both-of-us": { wax: 37, fr: "evenodd", d: "M17 32 a9 9 0 1 1 18 0 a9 9 0 1 1 -18 0 M29 32 a9 9 0 1 1 18 0 a9 9 0 1 1 -18 0 M30.2 32 a1.8 1.8 0 1 1 3.6 0 a1.8 1.8 0 1 1 -3.6 0" },
  // three eighth notes on one beam: Double Trouble's pair, plus the one that proves it
  "name-three": { wax: 29, fr: "nonzero", d: "M20.6 39.6 a3 3 0 1 1 6 0 a3 3 0 1 1 -6 0 M28.4 38.5 a3 3 0 1 1 6 0 a3 3 0 1 1 -6 0 M36.2 37.4 a3 3 0 1 1 6 0 a3 3 0 1 1 -6 0 M25.6 25.1 H27.5 V39.6 H25.6 Z M33.4 24.1 H35.3 V38.5 H33.4 Z M41.1 22.9 H43 V37.4 H41.1 Z M25.6 24.9 L43 22.6 L43 26.1 L25.6 28.4 Z" },
  // a lucky horseshoe: the same luck a stake-won bead's trinket wears on the bracelet
  "press-your-luck": { wax: 30, fr: "evenodd", d: "M26.9 41.4 A12 12 0 1 1 37.1 41.4 L35.2 37.3 A7.5 7.5 0 1 0 28.8 37.3 Z M21.1 30.5 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0 M23.95 23.6 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0 M30.85 20.75 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0 M37.75 23.6 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0 M40.6 30.5 a1.15 1.15 0 1 0 2.3 0 a1.15 1.15 0 1 0 -2.3 0" },
  // a stack of chips with one more tossed on top: the stake laid before the clock runs
  "confidence-wager": { wax: 31, fr: "nonzero", d: "M23.5 25.9 L39 22.3 A2.4 2.4 0 0 0 38 17.7 L22.5 21.3 A2.4 2.4 0 0 0 23.5 25.9 Z M24.9 27.1 a2.4 2.4 0 0 0 0 4.8 H38.1 a2.4 2.4 0 0 0 0 -4.8 Z M27.4 32.7 a2.4 2.4 0 0 0 0 4.8 H40.6 a2.4 2.4 0 0 0 0 -4.8 Z M25.4 38.3 a2.4 2.4 0 0 0 0 4.8 H38.6 a2.4 2.4 0 0 0 0 -4.8 Z" },
  // a tilted die landed on two: the pot that doubles, or goes. Shelved with its challenge
  // (see CHALLENGES above); seed 32 stays reserved so the seal returns with the same pour.
  // "double-or-nothing": { wax: 32, fr: "evenodd", d: "M24.8 21 L43 24.8 L39.2 43 L21 39.2 Z M26.9 27.6 a2.3 2.3 0 1 1 4.6 0 a2.3 2.3 0 1 1 -4.6 0 M32.5 36.4 a2.3 2.3 0 1 1 4.6 0 a2.3 2.3 0 1 1 -4.6 0" },
  // a numeral one, slab-footed like a typewriter's: the only song there is
  "the-1": { fr: "nonzero", d: "M30 45 V25.6 L25 28.4 V23.9 L31.2 19.6 H35 V41 H39.6 V45 H25.4 V41 H30 Z" },
  // a shield holding one bead safe inside it: every shield you keep is worth beads
  "insurance": { wax: 33, fr: "evenodd", d: "M32 18.5 C36 21 40 21.8 44 22.2 V31 C44 38.5 39 43.5 32 46.5 C25 43.5 20 38.5 20 31 V22.2 C24 21.8 28 21 32 18.5 Z M27 31 a5 5 0 1 1 10 0 a5 5 0 1 1 -10 0 M29.6 31 a2.4 2.4 0 1 1 4.8 0 a2.4 2.4 0 1 1 -4.8 0" },
};

/* ---------- The wax, poured once per seal ----------
   The die is ONE physical stamp: same 20-unit circle, same engraved ring, same relief
   lighting on every challenge, with only the motif swapped in the middle. The wax it gets
   pressed into is what differs, because a puddle of wax never pools the same way twice.
   So the blob outline, the bead ring, the pinhole bubbles, the sheen and the squeeze marks
   at the rim are all generated from one small integer (`wax` on the motif entry) instead of
   being shared literals.

   THE CONSTRAINT that caps how wild a shape can get: the die is drawn ON TOP of the wax and
   is NOT clipped to it (the clip group closes before the die circle below). If the puddle's
   edge ever came inside r≈22, the die's hard circular rim would hang out over bare paper and
   the whole illusion dies. Hence WAX_R_MIN, and hence every seal still being a roughly round
   pour. Anything more dramatic (a drip, a squarish press, wax run to one side) needs the die
   clipped to the blob first, which is a different job.

   SEEDS. A pour is a pure function of its seed, so two seals holding the same number are the
   same outline twice. There are two classes of seed, kept in disjoint ranges so they can
   never collide with each other:
     - LOCKED (below WAX_AUTO_BASE): a small integer written into the motif entry by hand,
       chosen by eye in the dev panel's seal gallery. A seal is an identity object and must
       never change once a player has seen it, so a reviewed shape gets pinned here.
     - AUTO (WAX_AUTO_BASE and up): derived from the challenge id when the entry omits `wax`.
       A new challenge therefore gets a unique, stable shape for free, and the gallery marks
       it as never-reviewed so it can be auditioned and locked whenever you get to it.
   The gallery flags a duplicate seed in red, so a hash collision between two auto ids (or a
   locked number typed twice) shows up the moment you look rather than shipping two twins. */
const WAX_R_MIN = 23.0;   // the die is r=20; this keeps a lip of wax proud of it at every angle
const WAX_R_MAX = 28.6;   // viewBox is -2..66 and the contact shadow is offset (1.7,2.5) + blurred

// mulberry32: small, fast, and good enough that neighbouring seeds give unrelated shapes
// (a plain LCG gave visibly similar pours for 7 and 8, which defeats the point of auditioning).
function waxRng(seed) {
  let a = (seed >>> 0) + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const w1 = (v) => Math.round(v * 10) / 10;

// Auto seeds live above every hand-locked one, so the two classes can never collide.
const WAX_AUTO_BASE = 1000;
// FNV-1a over the challenge id. Only needs to scatter well enough that two ids rarely land
// on the same pour; the gallery's duplicate flag is the backstop if they ever do.
function waxAutoSeed(id) {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return WAX_AUTO_BASE + (h % 900000);
}
const waxSeedOf = (id, motif) => motif.wax || waxAutoSeed(id);

// Everything about one pour. Anchors come back out with it because the squeeze marks are
// placed against real anchor radii rather than a guessed constant, which is the only way to
// be sure they land in wax on a lopsided blob.
function waxPour(seed) {
  const rnd = waxRng(seed);
  const lobes = 10 + Math.floor(rnd() * 4);          // 10-13, so lobe COUNT differs, not just size
  const amp = 1.1 + rnd() * 1.7;                     // how lumpy this particular pour is
  const base = 25.5 + rnd() * 0.9;
  const ox = (rnd() - 0.5) * 1.2;                    // a hand press is never dead centre
  const oy = (rnd() - 0.5) * 1.2;
  const spin = rnd() * Math.PI * 2;
  const floor = WAX_R_MIN + Math.hypot(ox, oy);      // keep the offset pour clear of the die too
  const pts = [];
  for (let i = 0; i < lobes; i++) {
    const a = spin + (i / lobes) * Math.PI * 2 + (rnd() - 0.5) * (Math.PI / lobes) * 0.8;
    const r = Math.min(WAX_R_MAX, Math.max(floor, base + (rnd() * 2 - 1) * amp));
    pts.push([32 + ox + Math.cos(a) * r, 32 + oy + Math.sin(a) * r, a, r]);
  }

  // Closed Catmull-Rom through the anchors, expressed as cubics so the result is the same
  // shape of path the hand-drawn original was.
  const at = (i) => pts[(i + lobes) % lobes];
  const segs = [];
  let blob = `M${w1(pts[0][0])} ${w1(pts[0][1])}`;
  for (let i = 0; i < lobes; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    segs.push([[p1[0], p1[1]], c1, c2, [p2[0], p2[1]]]);
    blob += ` C${w1(c1[0])} ${w1(c1[1])} ${w1(c2[0])} ${w1(c2[1])} ${w1(p2[0])} ${w1(p2[1])}`;
  }
  blob += " Z";

  // The beaded rim: count and phase vary, and the dot shrinks as the count climbs so a
  // 28-bead rim reads as finer rather than crowded.
  const nb = 24 + 2 * Math.floor(rnd() * 3);
  const dot = nb >= 28 ? 0.78 : nb >= 26 ? 0.85 : 0.92;
  const phase = rnd() * Math.PI * 2;
  let beads = "";
  for (let i = 0; i < nb; i++) {
    const a = phase + (i / nb) * Math.PI * 2;
    beads += `M${w1(32 + Math.cos(a) * 17.4)} ${w1(32 + Math.sin(a) * 17.4)} ` +
      `m-${dot} 0 a${dot} ${dot} 0 1 0 ${dot * 2} 0 a${dot} ${dot} 0 1 0 ${-dot * 2} 0 `;
  }

  // Pinhole bubbles, in the lip band between die and outline (r=20 to the blob edge, so
  // ~21 is always safely inside wax and always outside the die).
  const holes = [];
  for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) {
    const a = rnd() * Math.PI * 2, r = 20.9 + rnd() * 0.9;
    holes.push([w1(32 + Math.cos(a) * r), w1(32 + Math.sin(a) * r), w1(0.45 + rnd() * 0.25)]);
  }

  // Squeeze marks: the little creases where wax was pressed out past the die. Hung off real
  // anchors at 0.87 of their radius, so they can never drift outside a shallow lobe.
  const nicks = [];
  for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) {
    const [, , a, r] = pts[Math.floor(rnd() * lobes)];
    const rr = r * 0.87;
    const dir = rnd() < 0.5 ? -1 : 1;
    nicks.push(`M${w1(32 + Math.cos(a) * rr)} ${w1(32 + Math.sin(a) * rr)} ` +
      `q${w1(dir * (1.0 + rnd() * 0.6))} ${w1(0.9 + rnd() * 0.5)} ${w1(dir * (0.6 + rnd() * 0.5))} ${w1(2.2 + rnd() * 0.8)}`);
  }

  // Sheen stays in the upper-left because the relief lighting does (azimuth 235), with the
  // faint bounce opposite it. Only the shape and placing wander; moving a highlight to
  // another quadrant would just read as a lighting bug across the set.
  const sheen = {
    x: w1(20 + rnd() * 3), y: w1(16.4 + rnd() * 2.4), rx: w1(11.5 + rnd() * 2.6),
    ry: w1(7 + rnd() * 1.8), rot: w1(-38 + rnd() * 16),
    x2: w1(42.5 + rnd() * 3), y2: w1(46.5 + rnd() * 3), rx2: w1(9 + rnd() * 2.4),
    ry2: w1(4.8 + rnd() * 1.6), rot2: w1(-33 + rnd() * 16),
  };

  return {
    blob, segs, beads: beads.trim(), holes, nicks, sheen,
    warp: 1 + Math.floor(rnd() * 90), grain: 1 + Math.floor(rnd() * 90),
    freq: w1(0.095 + rnd() * 0.035) , scale: w1(1.8 + rnd() * 0.8),
  };
}

/* The generator has one characteristic fault worth flagging, and it is worth being precise
   about what it is, because the first guess was wrong.

   Both pours rejected in the first 33-seal review (Title...? on seed 10, Both Of Us on 28)
   looked like stamped metal tokens rather than poured wax: straight runs of edge meeting at
   corners. The obvious explanations did not survive measurement. Neither had a thin lip of
   wax past the die: at 3.9 and 3.5 units both were roomier than the thinnest KEPT seal at
   3.1, and per-segment chord deflection ranked one of them mid-pack among the seals that
   passed. Whatever the eye was objecting to, it was not either of those.

   What does separate them is where the curvature SITS. On a convincing pour it is spread
   fairly evenly around the outline; on a token it is concentrated into a few corners with
   near-straight edge between. Sampling the outline and taking peak turn-per-unit-length over
   mean turn-per-unit-length scores the two rejects at 5.18 and 4.67, against a ceiling of
   4.19 across the 31 that were kept: a clean split with room either side.

   WAX_KINK_MAX sits in that gap. Over 2000 random pours it flags 4.3%, close to the 2-in-33
   rejected by eye, so it should stay a rare nudge rather than constant noise. Re-measure
   before touching it: the score is sensitive to the sampling rate below, and an earlier
   threshold picked against a finer sampler let one of the two known-bad pours through.
   Advisory only: nothing refuses to render, because a rejection loop inside waxPour would
   silently re-pour seals that are already locked and approved. */
const WAX_KINK_MAX = 4.4;

function waxPourFaults(seed) {
  const { segs } = waxPour(seed);
  // Walk the outline as one polyline, ~24 samples per cubic.
  const pts = [];
  for (const [p0, c1, c2, p3] of segs) {
    for (let i = 0; i < 24; i++) {
      const t = i / 24, u = 1 - t;
      pts.push([
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p3[1],
      ]);
    }
  }
  const n = pts.length;
  let sum = 0, peak = 0, lip = Infinity;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n];
    const v1x = b[0] - a[0], v1y = b[1] - a[1], v2x = c[0] - b[0], v2y = c[1] - b[1];
    const l1 = Math.hypot(v1x, v1y) || 1e-9, l2 = Math.hypot(v2x, v2y) || 1e-9;
    // turn angle per unit length: discrete curvature
    const k = Math.abs(Math.atan2(v1x * v2y - v1y * v2x, v1x * v2x + v1y * v2y)) / ((l1 + l2) / 2);
    sum += k;
    if (k > peak) peak = k;
    lip = Math.min(lip, Math.hypot(b[0] - 32, b[1] - 32) - 20);
  }
  const kink = peak / (sum / n);
  return {
    kink: Math.round(kink * 100) / 100,
    lip: Math.round(lip * 100) / 100,   // reported for context; WAX_R_MIN already guards it
    kinked: kink > WAX_KINK_MAX,
  };
}

// The shared wax recipe. `id` scopes the SVG's internal ids so several seals can
// coexist in one document; the motif is stamped three times (shadow, highlight, face)
// to sit in raised relief on the die. `seed` overrides the motif's locked pour, which is
// what lets the dev gallery audition alternates without editing this file.
// The grain at the end of the fx filter is a straight product (arithmetic k1) and not feBlend
// multiply: where the wax edge is part-transparent, a blend lets the bare grey light map through,
// which cream paper hides and dark cloth or the night page shows as a grey line round the seal.
function waxSealSvg(id, motif, seed) {
  const p = `wax-${id}`, w = waxPour(seed == null ? waxSeedOf(id, motif) : seed);
  const { defs, shadow, wax } = waxParts(p, w, `<path id="${p}-m" d="${motif.d}" fill-rule="${motif.fr || "nonzero"}"/>`, WAX_CUT_MOTIF(p));
  return `<svg viewBox="-2 -2 68 68" aria-hidden="true">
    <defs>${defs}</defs>${shadow}${wax}
  </svg>`;
}
// A seal in its parts, so that one can be broken: what it defines, the shadow it throws, and the wax with the die's
// mark in it. `motif` is the mark's own element, and `pressed` is how the mark is raised off the die.
const WAX_CUT_MOTIF = (p) => `<use href="#${p}-m" transform="translate(1.05,1.2)" fill="rgba(50,6,9,0.6)" filter="url(#${p}-b04)"/>
      <use href="#${p}-m" transform="translate(-0.6,-0.7)" fill="rgba(252,198,180,0.45)" filter="url(#${p}-b04)"/>
      <use href="#${p}-m" fill="url(#${p}-fct)" stroke="rgba(88,14,18,0.4)" stroke-width="0.4"/>`;
function waxParts(p, w, motif, pressed) {
  return {
    defs: `
      <path id="${p}-blob" d="${w.blob}"/>
      ${motif}
      <path id="${p}-beads" d="${w.beads}"/>
      <clipPath id="${p}-cb"><use href="#${p}-blob"/></clipPath>
      <radialGradient id="${p}-g" cx="40%" cy="35%" r="75%">
        <stop offset="0" stop-color="#b8413f"/>
        <stop offset="0.4" stop-color="#a72e33"/>
        <stop offset="0.75" stop-color="#93232a"/>
        <stop offset="1" stop-color="#781a20"/>
      </radialGradient>
      <radialGradient id="${p}-fg" cx="42%" cy="38%" r="70%">
        <stop offset="0" stop-color="#ae363b"/>
        <stop offset="0.6" stop-color="#9c282e"/>
        <stop offset="1" stop-color="#8a2028"/>
      </radialGradient>
      <linearGradient id="${p}-fct" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#cd5c55"/>
        <stop offset="0.45" stop-color="#ad353a"/>
        <stop offset="1" stop-color="#96262d"/>
      </linearGradient>
      <filter id="${p}-b04" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.4"/></filter>
      <filter id="${p}-b08" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="0.8"/></filter>
      <filter id="${p}-b18" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.8"/></filter>
      <filter id="${p}-b26" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.6"/></filter>
      <filter id="${p}-fx" x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="${w.freq}" numOctaves="3" seed="${w.warp}" result="warp"/>
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="${w.scale}" xChannelSelector="R" yChannelSelector="G" result="disp"/>
        <feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="3" seed="${w.grain}" result="grain"/>
        <feDiffuseLighting in="grain" lighting-color="#ffffff" surfaceScale="1.4" diffuseConstant="1" result="lit">
          <feDistantLight azimuth="235" elevation="55"/>
        </feDiffuseLighting>
        <feComponentTransfer in="lit" result="litsoft">
          <feFuncR type="linear" slope="0.3" intercept="0.76"/>
          <feFuncG type="linear" slope="0.3" intercept="0.76"/>
          <feFuncB type="linear" slope="0.3" intercept="0.76"/>
        </feComponentTransfer>
        <feComposite in="disp" in2="litsoft" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/>
      </filter>
    `,
    shadow: `
    <use href="#${p}-blob" transform="translate(1.7,2.5)" fill="rgba(46,33,25,0.2)" filter="url(#${p}-b26)"/>
    <use href="#${p}-blob" transform="translate(0.6,1.0)" fill="rgba(46,33,25,0.3)" filter="url(#${p}-b08)"/>
`,
    wax: `    <g filter="url(#${p}-fx)">
      <use href="#${p}-blob" fill="url(#${p}-g)" stroke="rgba(74,13,17,0.6)" stroke-width="0.8"/>
      <use href="#${p}-blob" fill="none" stroke="rgba(60,8,12,0.42)" stroke-width="2.4" filter="url(#${p}-b08)" clip-path="url(#${p}-cb)"/>
      <use href="#${p}-blob" transform="translate(0.8,0.9) translate(32,32) scale(0.9) translate(-32,-32)" fill="none" stroke="rgba(70,10,14,0.42)" stroke-width="1.7" filter="url(#${p}-b08)"/>
      <use href="#${p}-blob" transform="translate(-0.6,-0.7) translate(32,32) scale(0.9) translate(-32,-32)" fill="none" stroke="rgba(250,188,168,0.4)" stroke-width="1.6" filter="url(#${p}-b08)"/>
      <g clip-path="url(#${p}-cb)">
        <ellipse cx="${w.sheen.x}" cy="${w.sheen.y}" rx="${w.sheen.rx}" ry="${w.sheen.ry}" transform="rotate(${w.sheen.rot} ${w.sheen.x} ${w.sheen.y})" fill="rgba(255,216,198,0.17)" filter="url(#${p}-b18)"/>
        <ellipse cx="${w.sheen.x2}" cy="${w.sheen.y2}" rx="${w.sheen.rx2}" ry="${w.sheen.ry2}" transform="rotate(${w.sheen.rot2} ${w.sheen.x2} ${w.sheen.y2})" fill="rgba(255,190,170,0.06)" filter="url(#${p}-b18)"/>
      </g>
      <circle cx="32" cy="32" r="20" fill="url(#${p}-fg)"/>
      <path d="M14.7 42.0 A20 20 0 0 0 42.0 14.7" fill="none" stroke="rgba(56,7,10,0.55)" stroke-width="1.2" stroke-linecap="round" filter="url(#${p}-b04)"/>
      <path d="M49.9 21.7 A20.7 20.7 0 0 1 21.7 49.9" fill="none" stroke="rgba(246,182,162,0.38)" stroke-width="1.1" stroke-linecap="round" filter="url(#${p}-b04)"/>
      <circle cx="32" cy="32" r="19.1" fill="none" stroke="rgba(60,8,11,0.42)" stroke-width="0.6"/>
      <circle cx="32" cy="32" r="19.1" transform="translate(0.5,0.55)" fill="none" stroke="rgba(246,184,164,0.28)" stroke-width="0.5"/>
      <use href="#${p}-beads" transform="translate(0.55,0.65)" fill="rgba(56,7,10,0.5)" filter="url(#${p}-b04)"/>
      <use href="#${p}-beads" transform="translate(-0.4,-0.5)" fill="rgba(250,192,172,0.5)"/>
      <use href="#${p}-beads" fill="#b04046"/>
      ${pressed}
      <g fill="rgba(56,7,10,0.45)">${w.holes.map((h) => `<circle cx="${h[0]}" cy="${h[1]}" r="${h[2]}"/>`).join("")}</g>
      <g fill="rgba(252,198,182,0.5)">${w.holes.map((h) => `<circle cx="${w1(h[0] - 0.2)}" cy="${w1(h[1] - 0.3)}" r="${w1(h[2] * 0.37)}"/>`).join("")}</g>
      ${w.nicks.map((d) => `<path d="${d}" fill="none" stroke="rgba(70,10,14,0.35)" stroke-width="0.9" stroke-linecap="round"/>`).join("")}
    </g>`,
  };
}
/* A harder charm's own seal, the moment it breaks: the same wax off the same press, with the charm's drawing where a
   challenge has its mark, snapped across. The pour, the break, and the crumbs all come from the charm's id, so no two
   are alike and none of them ever changes. The drawing is lines and not a shape, so it is raised by its strokes
   (.seal-art in styles.css), and takes its three colours from `color`. Goes through sealMarkup like every other seal. */
const WAX_LINE_MOTIF = (p) => `<use href="#${p}-m" transform="translate(0.95,1.1)" style="color:rgba(44,4,7,0.85)" filter="url(#${p}-b04)"/>
      <use href="#${p}-m" transform="translate(-0.6,-0.7)" style="color:rgba(255,206,188,0.7)" filter="url(#${p}-b04)"/>
      <use href="#${p}-m" style="color:#d56d62"/>`;
export function brokenSealSvg(charm) {
  const p = `wax-${charm.id}`, seed = waxSeedOf(charm.id, {}), w = waxPour(seed), rnd = waxRng(seed + 77);
  const art = (ACH_ICONS[charm.icon] || "").replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, "");
  const { defs, wax } = waxParts(p, w, `<g id="${p}-m" class="seal-art"><g transform="translate(32,32) scale(1.2) translate(-12,-12)">${art}</g></g>`, WAX_LINE_MOTIF(p));
  // The break: down the seal at a lean of its own, in seven steps that are never the same length, then turned to that lean.
  const lean = (rnd() - 0.5) * 0.9, sin = Math.sin(lean), cos = Math.cos(lean), at = (x, y) => [w1(32 + x * cos - y * sin), w1(32 + x * sin + y * cos)];
  const line = [];
  let y = -30, side = rnd() < 0.5 ? 1 : -1;
  while (y < 30) {
    line.push([side * (0.8 + rnd() * 2.9), y]);
    y += 4.6 + rnd() * 6.4;
    side = rnd() < 0.78 ? -side : side;
  }
  const crack = [[0, -50], ...line, [0, 50]].map(([x, yy]) => at(x, yy)), d = (pts) => "M" + pts.map((q) => q.join(" ")).join("L");
  const half = (dir) => d([...crack, at(dir * 60, 50), at(dir * 60, -50)]) + "Z";
  const opens = rnd() < 0.6 ? 1 : -1;   // at the top, or at the foot
  const piece = (k, dir) => {
    const turn = w1(dir * opens * (2 + rnd() * 2.6)), gap = 1.5 + rnd() * 0.5, [x, yy] = [w1(dir * gap * cos), w1(dir * gap * sin + (rnd() - 0.5) * 1.8)];
    const cut = `clip-path="url(#${p}-${k})"`;
    // Its shadow, the thickness of the wax under it, the wax itself, and the light and the dark along the break.
    return `<g transform="translate(${x},${yy}) rotate(${turn} 32 32)">
      <g transform="translate(1.7,2.5)" filter="url(#${p}-b26)"><use href="#${p}-blob" ${cut} fill="rgba(46,33,25,0.24)"/></g>
      <g transform="translate(0.6,1)" filter="url(#${p}-b08)"><use href="#${p}-blob" ${cut} fill="rgba(46,33,25,0.34)"/></g>
      <g transform="translate(0.75,0.95)"><use href="#${p}-blob" ${cut} fill="#5b1015"/></g>
      <g ${cut}><use href="#${p}-all"/><g clip-path="url(#${p}-cb)"><path d="${d(crack)}" fill="none" stroke="${dir < 0 ? "rgba(60,8,12,0.55)" : "rgba(250,188,168,0.62)"}" stroke-width="1.5" stroke-linejoin="round"/></g></g>
    </g>`;
  };
  const crumb = () => {
    const [cx, cy] = at((rnd() - 0.5) * 3, (rnd() < 0.5 ? -1 : 1) * (25 + rnd() * 5)), r = 0.9 + rnd() * 1.1, n = 4 + Math.floor(rnd() * 2), from = rnd() * 6;
    const chip = d(Array.from({ length: n }, (_, i) => { const a = from + i / n * 6.283, q = r * (0.75 + rnd() * 0.5); return [w1(cx + q * Math.cos(a)), w1(cy + q * Math.sin(a))]; })) + "Z";
    return `<path d="${chip}" transform="translate(0.6,0.8)" fill="rgba(46,33,25,0.34)"/><path d="${chip}" fill="#9c282e" stroke="#c4504c" stroke-width="0.35" stroke-linejoin="round"/>`;
  };
  return `<svg viewBox="-7 -6 78 77" aria-hidden="true">
    <defs>${defs}<g id="${p}-all">${wax}</g>
      <clipPath id="${p}-l"><path d="${half(-1)}"/></clipPath><clipPath id="${p}-r"><path d="${half(1)}"/></clipPath></defs>
    ${piece("l", -1)}${piece("r", 1)}${crumb()}${crumb()}
  </svg>`;
}

export const CHALLENGE_SEALS = Object.fromEntries(
  Object.keys(WAX_SEAL_MOTIFS).map((id) => [id, waxSealSvg(id, WAX_SEAL_MOTIFS[id])])
);
// For the dev panel's seal gallery: the seed each seal is currently pouring from, which of
// them are auto (never reviewed, still free to change) and a re-pour at an arbitrary seed, so
// alternates can be auditioned in the browser before a `wax` value is locked into the table.
export const WAX_SEEDS = Object.fromEntries(
  Object.entries(WAX_SEAL_MOTIFS).map(([id, m]) => [id, waxSeedOf(id, m)])
);
export const WAX_AUTO_IDS = Object.keys(WAX_SEAL_MOTIFS).filter((id) => !WAX_SEAL_MOTIFS[id].wax);
export { waxPourFaults };
export function reseedSeal(id, seed) {
  const m = WAX_SEAL_MOTIFS[id];
  return m ? waxSealSvg(id, m, seed) : "";
}
// The word charms' numbers: the fewest songs a word needs before finishing it counts, the finished
// words Twenty Stitches asks for, and how many times running Change Of Heart wants the same song.
export const FINISH_WORD_SONGS = 3;
export const FINISH_WORDS_STITCHES = 20;
export const CHANGE_OF_HEART_RUN = 5;

/* Charm names are LYRIC FRAGMENTS, not song titles: every name below is a real contiguous
   phrase in songs.json, so reading the collection rewards knowing the words rather than the
   tracklist. A handful of titles survive because the title IS the joke and no fragment beats
   it: Fearless and its (Taylor's Version) pair, Who's Afraid Of Little Old Me?, Two Is Better
   Than One, Is It Over Now?, The Lucky One. Several of those are sung lines anyway. New charms
   follow the fragment rule; keep the phrase to two or three words where you can, and check it
   against the catalogue before you use it. Names describe flavour and are free to change. Ids
   describe the feat in lowercase kebab-case, are derived from desc, and are permanent storage
   keys. Change an existing id only through an appended ACH_ID_MIGRATIONS row.

   `tier` is how hard the feat is, and it is AUTHORED, not measured: one player and no
   telemetry means a "rarest 2%" figure would be a number we made up. Three bands, and the
   tile draws each as a material rather than as motion or as a fourth colour (--bead is the
   theme group's and stays the theme group's):
     absent: pencil. The floor: one-sitting feats, counters, and the odd secret you trip
              over. It gets no decoration at all, because a tier system that dresses up its
              floor has no floor.
     2:      punched. Needs more than one sitting, OR is a peak single-run performance that
              is not the top of its own ladder.
     3:      struck. The top of a ladder (no strictly harder version of the same feat exists
              in the roster) or a commitment measured in weeks. Keep this band small; every
              entry added to it makes the ones already there worth less.
   `tier` is NOT `sitting`. `sitting` asks "could this be closed right now, in one go" for the
   one-sitting plate and excludes secrets; tier asks how heavy the feat is and rates secrets
   alongside everything else. A charm is often absent from both, and that is not a mistake.
   When two charms are the same feat at different depths (recall 10 / 50 / 300 / 1,000 lines),
   only the last one is struck. */
export const ACHIEVEMENTS = [
  { id: "first-game-finished",        name: "The Very First Page", desc: "Finish your first game (not bonus games or the Ruthless Game)",              secret: false, icon: "wand", sitting: true, earn: { cat: "difficulty", diff: "relaxed" } },
  { id: "perfect-13",       name: "All By Design",    desc: "Score 13/13 (Classic or Daily)",               secret: false, icon: "queen", sitting: true, earn: { cat: "difficulty" } },
  { id: "finish-with-no-timeouts",         name: "Fearless",         desc: "Finish a timed game without losing a page to the clock (Classic or Daily)",             secret: false, icon: "dress", sitting: true, earn: { cat: "difficulty", clock: true } },
  { id: "answer-under-2s",        name: "Don't Wait",       desc: "Get a page right in under 2 seconds",        secret: false, icon: "speech", sitting: true, earn: { cat: "difficulty" } },
  { id: "play-5-games",      name: "Watched It Begin Again", desc: "Finish 5 Classic games",              secret: false, icon: "tally" },
  { id: "answer-under-1s-left",      name: "The Great Escape", desc: "Get a page right with under a second left", secret: true,  icon: "car" },
  { id: "streak-5",        name: "I Polish Up Nice", desc: "Get 5 right in a row",             secret: false, icon: "strand", sitting: true, earn: { cat: "difficulty" } },
  { id: "finish-on-5-streak-after-miss", name: "Climbed Right Back Up", desc: "Miss a page, then get the last five or more right (Classic or Daily)",  secret: false,  icon: "scribbleline" },
  { id: "first-daily-finished", name: "Today Was A Fairytale", desc: "Finish your first Daily Challenge", secret: false, icon: "coach", sitting: true, earn: { cat: "daily" } },
  { id: "finish-lyricist-game",     name: "I Remember It All", desc: "Finish a Lyricist game (Classic)",          secret: false, icon: "scarf", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "score-12", name: "Crestfallen On The Landing", desc: "Score 12/13, one short of perfect (Classic or Daily)",            secret: true,  icon: "flute" },
  { id: "score-zero",        name: "I'm The Problem",  desc: "Score 0/13 (Classic or Daily)",                          secret: true,  icon: "votepin" },
  { id: "play-all-three-game-types",   name: "Hits Different",   desc: "Finish a Classic run, an Infinite run, and a Daily", secret: false, icon: "guitarpicks", sitting: true, kinds: "ever" },
  { id: "play-15-games",          name: "When You're Fifteen", desc: "Finish 15 Classic games",             tier: 2, secret: false, icon: "locker" },
  { id: "recall-5-lyric-lines-one-game", name: "You Knew The Line", desc: "Sing 5 lyric lines in one game (Classic, Infinite, or Daily)",  secret: false, icon: "note", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "reach-round-50-infinite", name: "In The Clear Yet?", desc: "Reach page 50 in Infinite", tier: 2,      secret: false, icon: "pines", sitting: true, earn: { cat: "infinite" } },
  { id: "reach-round-22-infinite",       name: "Feelin' Twenty-Two", desc: "Reach page 22 in Infinite",  secret: false, icon: "balloons", sitting: true, earn: { cat: "infinite" } },
  { id: "reach-round-89-infinite", name: "It Keeps You Guessing",         desc: "Reach page 89 in Infinite", tier: 3,          secret: false, icon: "skyline", sitting: true, earn: { cat: "infinite" } },
  { id: "streak-10",       name: "The Lights Go Wild", desc: "Get 10 right in a row",            tier: 2, secret: false, icon: "sparkler", sitting: true, earn: { cat: "difficulty" } },
  { id: "win-ultra-10-correct",        name: "We Survived",      desc: "Score 10 or more on Ultra (Classic)",     tier: 2, secret: false, icon: "poppy", sitting: true, earn: { cat: "difficulty", diff: "ultra" } },
  { id: "perfect-13-hard",        name: "Mountains We Moved", desc: "Score 13/13 on Hard or Ultra (Classic)",      tier: 2, secret: false, icon: "coronet", sitting: true, earn: { cat: "difficulty", diff: "hard" } },
  // The two hardest single runs the game can ask for, and the top of their own ladders: Mountains We
  // Moved takes either of the top two difficulties, I Remember It All only asks you to FINISH a
  // Lyricist game. These stay unearned long after the rest of the collection is closed.
  { id: "perfect-13-ultra",      name: "Who's Afraid Of Little Old Me?", desc: "Score 13/13 on Ultra (Classic)", tier: 3, secret: false, icon: "cage", sitting: true, earn: { cat: "difficulty", diff: "ultra" } },
  { id: "perfect-13-lyricist",         name: "Alive In My Head", desc: "Score 13/13 in Lyricist (Classic)",           tier: 3, secret: false, icon: "cameo", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "round-1-under-2s",     name: "Let The Games Begin", desc: "Get page 1 right in under 2 seconds",            secret: false, icon: "rocket", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-3-pages-under-1s-left-one-game", name: "It Just Felt So Good", desc: "Get three pages right in one game, each with under a second left", tier: 2, secret: true, icon: "match" },
  // The top of the buzzer ladder, and struck for it: a page with under a second left, three of them in one game, and
  // then a reading that rounds to nothing. The window is real but tiny: the clock's own interval only checks
  // for expiry every 100ms, so a page whose time has genuinely run out stays answerable until
  // that check lands. Landing inside it is mostly nerve and a little luck, which is the charm.
  { id: "answer-with-a-hundredth-of-a-second-left", name: "Nick Of Time", desc: "Get a page right with under a hundredth of a second left", tier: 3, secret: true, icon: "lastfuse" },
  { id: "streak-3-same-album",       name: "Time To Branch Out?", desc: "Get 3 right in a row from one album (Classic or Daily)", secret: true, icon: "branch" },
  // Pinned to Easy because its common words sit on nearly every album, so most pages can be matched.
  // On Ultra's pool a run of three hardly ever exists to be found.
  { id: "answer-page-era-colour-3-in-a-row", name: "In Screaming Color", desc: "Answer three pages in a row off the album whose color the page is wearing, in a game where the color changes", secret: false, icon: "chameleon", sitting: true, earn: { cat: "difficulty", diff: "easy" } },
  { id: "score-nearly-every-studio-album-one-game",        name: "The Eras Tour",    desc: "Score from 11 of the 12 studio albums in one game (Classic or Daily)", tier: 2, secret: false, icon: "ticket", sitting: true, earn: { cat: "difficulty" } },
  { id: "perfect-daily",         name: "Golden Like Daylight", desc: "Score 13/13 on a Daily",               tier: 2, secret: false, icon: "sunrise", sitting: true, earn: { cat: "daily" } },
  { id: "daily-streak-7",      name: "Next Chapter",     desc: "Keep a 7-day Daily streak",           tier: 2, secret: false, icon: "openbook" },
  { id: "daily-streak-30",         name: "Ever And Evermore", desc: "Reach a 30-day Daily streak",         tier: 3, secret: false, icon: "oak" },
  { id: "earn-13-achievements",            name: "Coming Back Around", desc: "Earn 13 charms",                tier: 2, secret: false, icon: "cat" },
  { id: "play-between-midnight-and-1am",        name: "Midnights Become My Afternoons", desc: "Finish a game between midnight and 1am (not bonus games or the Ruthless Game)",             secret: true,  icon: "clock" },
  { id: "recover-after-miss-3-times-one-game",     name: "I Keep Cruisin'",  desc: "Get back on track after a miss three separate times in one game (Classic or Daily)", secret: false, icon: "bounce" },
  { id: "finish-without-timer-red-zone",            name: "I Kept Calm",      desc: "Score 7 or more with over 3 seconds left on every page (Classic or Daily)",  secret: false, icon: "dove", sitting: true, earn: { cat: "difficulty", clock: true } },
  { id: "average-under-3s-per-answer",    name: "Perfect Storm",    desc: "Score 7 or more in a timed game, averaging under 3 seconds a page (Classic or Daily)", secret: false, icon: "storm", sitting: true, earn: { cat: "difficulty", clock: true } },
  { id: "answer-cardigan-betty-august-one-game",     name: "The Triangle",     desc: "Get cardigan, betty, and august right in one game (Classic, Infinite, or Daily)", secret: true, icon: "trihearts" },
  { id: "streak-3-b-titles", name: "My Mind Is Alive", desc: "Get 3 titles in a row starting with B (Classic, Infinite, or Daily)", secret: true, icon: "bee" },
  { id: "lose-3-lives-first-4-rounds",     name: "Summer's A Knife", desc: "Lose all 3 lives in the first 4 pages of an Infinite run", secret: true, icon: "lolly" },
  { id: "finish-with-no-answers",   name: "I Can't See You",  desc: "Finish a game without answering once (Classic or Daily)", secret: true, icon: "blindfold" },
  { id: "miss-1000-rounds-lifetime",    name: "A Thousand Cuts",          desc: "Miss 1,000 pages in total", tier: 3, secret: true, icon: "scissors" },
  { id: "reach-round-13-infinite-from-scratch",      name: "Where We Stood",   desc: "Start a new Infinite run with 13 right in a row", secret: false, icon: "summit", sitting: true, earn: { cat: "infinite" } },
  { id: "answer-if-this-was-a-movie",      name: "Spicy Drama",      desc: "Answer with “If This Was A Movie”. Fearless or Speak Now? Fans still argue", secret: true, icon: "clapper" },
  { id: "recall-lyric-line-word-perfect",    name: "Word For Word",    desc: "Answer by singing a lyric line, word-perfect",     secret: false, icon: "quote", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "open-settings-menu", name: "I Look In People's Windows", desc: "Open the settings menu",      secret: true,  icon: "window" },
  /* The page drawings you can touch: the little inked mark beside every inside page's title
     (see PAGE_MARK_KINDS). Lifetime and set-shaped: every mark in that array, in any order,
     across any number of sittings. Nothing invites the tap and the cursor never changes, so this one
     is found by fidgeting; the mark jumps when you press it so at least the fidgeting answers. */
  { id: "tap-every-page-mark", name: "Dust On Every Page", desc: "Poke the little drawing beside the title of every part of the notebook", secret: true, icon: "manicule" },
  { id: "play-easy-3-times-in-row",   name: "Safe & Sound",     desc: "Finish three Classic games on Easy in a row",       secret: false, icon: "lantern", sitting: true, earn: { cat: "difficulty", diff: "easy" } },
  { id: "beat-personal-best-score",          name: "I Come Back Stronger",    desc: "Beat your own best score in Classic or Infinite, without hints", secret: false, icon: "dumbbell", sitting: true, earn: { cat: "difficulty", beat: true } },
  { id: "perfect-13-every-mode",       name: "Every Version Of Yourself", desc: "Score 13/13 on Easy, Normal, Hard, and Ultra (Classic)", tier: 3, secret: false, icon: "mirrorball" },
  { id: "streak-3-rare-words-no-ultra",         name: "All My White Diamonds", desc: "Get 3 words in a row right that five songs or fewer sing (not on Ultra)", secret: false, icon: "diamond", sitting: true, earn: { cat: "difficulty", rare: true } },
  { id: "win-fuzzy-lyric-match",        name: "Mistakes Are Forgiven",        desc: "Get a page right with a lyric line you got slightly wrong",    secret: false, icon: "mendedcup", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "recall-10-lyric-lines-word-perfect",     name: "I've Got You Down", desc: "Sing 10 lyric lines word-perfect in total",   tier: 2, secret: false, icon: "pencil" },
  { id: "recall-50-lyric-lines-word-perfect",         name: "I Know You By Heart", desc: "Sing 50 lyric lines word-perfect in total", tier: 2, secret: false, icon: "locket" },
  { id: "recall-300-lyric-lines-word-perfect",    name: "Know Where I Start", desc: "Sing 300 lyric lines word-perfect in total", tier: 2, secret: false, icon: "spiral" },
  { id: "recall-1000-lyric-lines-word-perfect",    name: "I Hang On Every Word", desc: "Sing 1,000 lyric lines word-perfect in total", tier: 3, secret: false, icon: "trophy" },
  { id: "recall-whole-verse-word-perfect",     name: "Overachiever",     desc: "Sing four lines or more as one answer, word-perfect", tier: 2, secret: false, icon: "aplus", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  // The top of the verse ladder: Overachiever on every page of one thirteen-page game. Any mode
  // that deals the thirteen counts, so it is not filed under Lyricist's earn shelf.
  { id: "recall-whole-verse-every-page",    name: "Memorized For So Long", desc: "Sing four lines or more, word-perfect, on all 13 pages of one game (Classic or Daily)", tier: 3, secret: false, icon: "versehead", sitting: true, earn: { cat: "difficulty" } },
  { id: "sing-same-song-5-pages-one-game",         name: "My Favorite Song", desc: "Sing lines from the same song on five pages of one game", secret: true, icon: "jukebox" },
  // Asked for by a player who typed out Blank Space from top to bottom to see if the game would notice.
  { id: "write-out-a-whole-song", name: "Wrote Down Our Song", desc: "Type out a whole song as one answer, no pasting (150 words or more)", tier: 2, secret: true, icon: "foldout" },
  { id: "make-10-fuzzy-matches-one-lyricist-game",      name: "Eyes Closed",      desc: "Get 10 pages right in one Lyricist game with lines you got slightly wrong", secret: false, icon: "eyeclosed" },
  { id: "answer-paris-for-somewhere",            name: "We Were Somewhere Else", desc: "Answer “Paris” when the word is “somewhere”", secret: true, icon: "tower" },
  { id: "answer-every-catalogue-song",   name: "I Knew Everything", desc: "Name every song in the catalogue at least once", tier: 3, secret: false, icon: "checklist" },
  { id: "answer-nemesis-word",             name: "The Cycle Ends",   desc: "Answer your nemesis word after it has beaten you five times", tier: 2, secret: false, icon: "banjo" },
  { id: "answer-rain-on-monday",   name: "It's Raining And It's Monday", desc: "Get the word “rain” right on a Monday", secret: true, icon: "umbrella" },
  { id: "perfect-13-no-hints-used",                name: "Finally Clean",    desc: "Score 13/13 on Relaxed without taking a hint (Classic)",  secret: false, icon: "drop", sitting: true, earn: { cat: "difficulty", diff: "relaxed" } },
  { id: "win-every-difficulty", name: "Everything & Nothing All At Once", desc: "Score 7 or more on Easy, Normal, Hard, and Ultra (Classic)", tier: 2, secret: false, icon: "yinyang" },
  { id: "finish-no-timeouts-2-games-in-row",      name: "Fearless (Taylor's Version)", desc: "Finish two timed games in a row without losing a page to the clock (Classic, Daily, or Album Focus)", tier: 2, secret: false, icon: "vinyl", sitting: true, earn: { cat: "difficulty", clock: true } },
  { id: "play-every-required-mode",         name: "Down Different Roads",         desc: "Finish Relaxed to Ultra in Classic and in both kinds of Infinite", tier: 2, secret: false, icon: "compass" },
  { id: "play-all-seven-weekdays",            name: "Seven",            desc: "Finish a game on all seven days of the week (not bonus games or the Ruthless Game)", tier: 2, secret: false,  icon: "swing" },
  { id: "save-first-bracelet-keepsake", name: "Make The Friendship Bracelets", desc: "Copy, save, or share the bracelet from a run", secret: false, icon: "tiedbracelet", sitting: true, earn: { cat: "difficulty" } },
  { id: "type-reputation-tv", name: "The Piano Was Hissing", desc: "Type “reputation tv” as an answer or as your name",    secret: true,  icon: "piano" },
  { id: "quit-round-1-before-typing",       name: "She Must Bolt",    desc: "Quit a game on page 1 before typing anything (not challenges or the Daily)", secret: true,  icon: "door" },
  { id: "give-up-after-12-before-13",       name: "No Closure",       desc: "Quit on page 13 without answering it (Classic)", secret: true, icon: "unclasped" },
  /* ---- Run-scoped charms: how the thirteen pages were played ----
     None of these read a stored counter. They are judged off the run's own arrays: the
     per-page stopwatch (roundTimes) and the log of submissions that never resolved a page
     (roundRejects), so every one of them is winnable again on the very next game and none
     can be missed by having already passed some milestone. The end-of-run half all demand a
     FULL thirteen pages, and the mid-run half unlock the moment they happen. */
  { id: "answer-all-13-rounds-under-3s", name: "Faster Than The Wind", desc: "Score 7 or more, answering every page in under 3 seconds (Classic or Daily)", tier: 2, secret: false, icon: "gustpage", sitting: true, earn: { cat: "difficulty" } },
  // Easy and Relaxed only, and that is the charm rather than a limitation of it: Normal's
  // clock is 10s, so "every answer over 10 seconds" cannot happen there, and Hard and Ultra
  // are shorter still. Sitting on a page you have already solved is the whole feat.
  { id: "win-with-every-answer-over-10s", name: "Slow Motion", desc: "Score 7 or more, taking over 10 seconds to answer every page (Classic, on Easy or Relaxed)", secret: true, icon: "dwell" },
  { id: "answer-in-final-second-all-13-rounds", name: "I Take My Time", desc: "Send in all 13 answers in their final second, right or wrong (Classic or Daily)", tier: 2, secret: true, icon: "lasttick" },
  { id: "answer-under-1s-three-rounds-running", name: "Just Like That", desc: "Get 3 right in a row, each in under a second", tier: 2, secret: false, icon: "snapthree", sitting: true, earn: { cat: "difficulty" } },
  { id: "perfect-13-every-answer-under-2s", name: "You Are The Best Thing", desc: "Score 13/13 with every answer in under 2 seconds (Classic or Daily)", tier: 3, secret: false, icon: "blurstar", sitting: true, earn: { cat: "difficulty" } },
  { id: "win-without-clock-dropping-below-half", name: "It's Half Full", desc: "Score 7 or more with over half the clock left on every page (Classic, on Normal, Hard, or Ultra)", tier: 2, secret: false, icon: "halfdial", sitting: true, earn: { cat: "difficulty", clock: true } },
  { id: "perfect-13-no-wrong-submissions", name: "One For The Money", desc: "Score 13/13 without sending in a single wrong answer (Classic or Daily)", tier: 2, secret: false, icon: "cleanpage", sitting: true, earn: { cat: "difficulty" } },
  { id: "submit-same-wrong-answer-5-times-one-round", name: "Just Repeating Myself", desc: "Submit the same wrong answer 5 times on one page", secret: true, icon: "parrot" },
  { id: "answer-right-with-song-given-wrongly-earlier", name: "Lost In Translation", desc: "Get a page right with a song that was wrong on an earlier page of the same game", secret: true, icon: "tincans" },
  { id: "answer-13-wrong-having-typed-every-round", name: "I Was Wrong", desc: "Send in an answer on all 13 pages and get every one wrong (Classic or Daily)", secret: true, icon: "everycrossed" },
  // The mirror of that one: a run that dropped nothing except the two pages holding it up.
  // Eleven right in the middle and both ends crossed out, which is the only miss pattern in
  // the game you can see at a glance on the finished bracelet.
  { id: "miss-only-first-and-last-round", name: "Bookends", desc: "Miss the first and last page of a run and nothing else (Classic or Daily)", secret: true, icon: "bookends" },
  { id: "time-out-with-right-answer-typed", name: "The Words I Held Back", desc: "Run out of time with the right answer typed", secret: true, icon: "unsentword" },
  { id: "type-nothing-until-2s-left-then-answer-right", name: "Holding My Breath", desc: "Type nothing until under 2 seconds are left, then get the page right", secret: true, icon: "heldbreath" },
  { id: "take-first-suggestion-all-13-rounds", name: "Took The Money", desc: "Take the first suggestion on all 13 pages, right or wrong (Classic or Daily)", secret: true, icon: "topofthelist" },
  /* ---- The free charms of The whole notebook's batch: readings, not new state ----
     Every one of these is a read against something the notebook already keeps: the lifetime
     per-word tally, the run history, the metrics record, the calendar ledger, or the run's own
     arrays. Nothing here adds a stored field, and nothing here can be locked out: each is a
     standing condition that comes round again rather than a window that closes. */
  { id: "perfect-13-all-one-album", name: "This Is Our Place", desc: "Score 13/13 with every answer off one album (Classic or Daily)", tier: 2, secret: false, icon: "onesleeve", sitting: true, earn: { cat: "difficulty", diff: "easy" } },
  /* The nemesis thread. The tally is folded once per finished game, so a word missed three
     times in one run counts once, which is exactly what "three separate games" wants. */
  { id: "answer-word-missed-in-earlier-game", name: "The Moment I Knew", desc: "Answer a word you missed in an earlier game", secret: false, icon: "butterflynet", sitting: true, earn: { cat: "difficulty", missed: true } },
  { id: "miss-same-word-in-3-games", name: "Haunted", desc: "Miss the same word in 3 separate games", tier: 2, secret: true, icon: "ghost" },
  { id: "be-dealt-500-words", name: "You Learn My Secrets", desc: "Be dealt 500 different words", tier: 2, secret: false, icon: "wordscroll" },
  /* Charms judged against the runs BEFORE this one. "In a row" means among runs of the same
     game type: the sandboxed types are invisible to them, neither extending nor breaking a
     chain, which is the rule noTimeoutStreak already set for a cross-run counter. */
  { id: "score-zero-then-perfect-13-next-game", name: "What Died Didn't Stay Dead", desc: "Score 0/13, then 13/13 in your next game of the same kind (Classic or Daily)", secret: true, icon: "relit" },
  { id: "perfect-13-two-games-in-row", name: "Two For The Show", desc: "Score 13/13 twice in a row, both in Classic or both in the Daily", tier: 2, secret: false, icon: "twostars", sitting: true, earn: { cat: "difficulty" } },
  { id: "same-final-score-3-games-in-row", name: "It's All The Same", desc: "Finish three games of the same kind in a row on the same score (Classic, Infinite, or Daily)", tier: 2, secret: true, icon: "samescore" },
  /* The long haul. The two dated ones read the calendar ledger rather than the run history,
     which is capped. See DATES_KEY. None of these carry `sitting`, and neither does You Learn
     My Secrets: the goal card only ever pins what an evening could actually close, and a charm measured in
     months or in hundreds of words would sit there as a reproach rather than a destination. */
  { id: "play-on-13-different-days", name: "I'm Thirteen Now", desc: "Finish a game on 13 different days (not bonus games or the Ruthless Game)", tier: 2, secret: false, icon: "thirteendays" },
  { id: "play-in-every-month", name: "Brave The Seasons", desc: "Finish a game in all twelve months of the year (not bonus games or the Ruthless Game)", tier: 3, secret: false, icon: "twelvemonths" },
  { id: "answer-500-rounds-correct-lifetime", name: "The Rest Is History", desc: "Get 500 pages right in total, by the count on Stats", tier: 2, secret: false, icon: "pagestack" },
  { id: "play-1989-rounds-lifetime", name: "1989", desc: "Play 1,989 pages in total, by the count on Stats", tier: 3, secret: false, icon: "ledger" },
  { id: "play-89-games", name: "A Thousand Memories", desc: "Finish 89 Classic games", tier: 2, secret: false, icon: "pegged" },
  /* The streak that outlives the run it started in: fifty correct answers with the game
     boundaries counting for nothing. Only the game types the cross-game counter can see
     extend it (see crossGameStreakCounts), and the sandboxed ones can neither feed it nor
     snap it. Counted in METRICS_KEY, per answer rather than per run. */
  { id: "answer-50-correct-in-a-row-across-games", name: "The Walls We Crashed Through", desc: "Get 50 pages right in a row, over as many games as it takes (Classic, Infinite, Daily, or Album Focus)", tier: 3, secret: false, icon: "brokenwall" },
  /* Answered with the same song more than once. Distinct from My Favorite Song,
     which counts sung LINES from one song; these count the credited answer however it arrived. */
  { id: "answer-same-song-twice-in-row", name: "Over And Over", desc: "Answer with the same song twice in a row", secret: true, icon: "pinwheel" },
  { id: "answer-same-song-3-times-one-game", name: "Here We Go Again", desc: "Answer with the same song 3 times in one game", secret: true, icon: "boomerang" },
  { id: "miss-round-after-every-hint", name: "Bullet Holes", desc: "On Relaxed, use every hint on a page and still miss it", secret: true, icon: "hintsburnt" },
  // Read off the RAW line, before the matcher lowercases it, which it does very early.
  { id: "submit-answer-in-all-caps", name: "JE SUIS CALME", desc: "Submit an answer in full caps", secret: true, icon: "shoutcaps" },
  { id: "submit-prompt-word-as-answer", name: "A Crook Who Was Caught", desc: "Send the word on the page back as your answer", secret: true, icon: "handcuffs" },
  // Fires on the soft-reject itself (rejectOffLimits), so it catches every path a title pick
  // can arrive by, dropdown, Enter, exact-title, not just a clean typed submission.
  { id: "submit-title-answer-off-limits", name: "It's Me, Hi", desc: "Try an answer with the word right there in the title, in a mode that won't allow it", secret: true, icon: "hellotag" },
  /* The dated ones. "august" is the folklore song, not a prompt word: there is no "august"
     in words.json, so the song title is the only reading of this that can ever fire. */
  { id: "answer-august-in-august", name: "August Slipped Away", desc: "Answer with “august” in the month of August", secret: true, icon: "tornmonth" },
  { id: "score-7-on-the-7th", name: "I Hit My Peak At Seven", desc: "Score exactly 7/13 on the 7th of a month (Classic or Daily)", secret: true, icon: "sevenseven" },
  { id: "play-whole-game-in-3am-hour", name: "3 AM And I'm Still Awake", desc: "Play a whole game between 3am and 4am (not bonus games or the Ruthless Game)", secret: true, icon: "nightlamp" },
  { id: "play-at-1313-on-the-13th", name: "A Wrinkle In Time", desc: "Play at 13:13 on the 13th", secret: true, icon: "meltedclock" },
  // The date comes off TS_MILESTONES, which already knows her birthday. See the dated
  // marginalia. Hardcoding 13 December a second time is how the two drift apart.
  { id: "play-on-taylors-birthday", name: "Happy Birthday To You", desc: "Finish a game on Taylor's birthday (not bonus games or the Ruthless Game)", secret: true, icon: "cakeslice" },
  // Self-referential, so it is evaluated after every unlock alongside the other meta charms,
  // and its price moves whenever a theme is added to ACH_GROUPS.
  { id: "earn-charm-in-every-theme", name: "The Things That I Love", desc: "Earn a charm in every theme", tier: 3, secret: false, icon: "fullbracelet" },
  { id: "play-word-from-searcher", name: "You Drew Stars", desc: "Look a word up in the lyric searcher and play it from there", secret: false, icon: "lenstoline" },
  /* ---- The whole notebook (id core): its own batch (2026-08-13) ----
     The theme stopped meaning anything when the four-way split carved Perfect, Clock, Misfires and
     The long haul out of it and left eleven charms behind as residue. This batch is what
     the theme is FOR, written down: breadth across the shelf, and the collection talking about itself.
     Nothing here is about how one mode plays; that is what every other theme is for, and
     nothing here is mode-flavoured enough to be repatriated later.

     None can be locked out. The two ledgers they read (SHELF_TYPES and the dice counter) only
     ever grow, the day-scoped one comes round again every day, and the meta rungs are
     re-evaluated after every unlock. */
  { id: "finish-run-in-5-game-types", name: "On Every Corner", desc: "Finish five of these: Classic, Infinite, the Daily, Album Focus, Custom, a challenge, and a guest", tier: 2, secret: false, icon: "signpost" },
  { id: "finish-run-in-every-game-type", name: "I Can Go Anywhere", desc: "Finish a Classic, Infinite, Daily, Album Focus, Custom, challenge, and guest run", tier: 2, secret: false, icon: "suitcase" },
  // The only one of the three scoped to a sitting rather than a lifetime, which is why it is
  // the only one of the three worth pinning as a goal.
  { id: "finish-3-game-types-one-day", name: "A Busy Day Today", desc: "Finish three kinds of run in one day (not bonus games or the Ruthless Game)", secret: false, icon: "daysheet", sitting: true, kinds: "today" },
  /* The dice. The randomiser has never earned a single charm despite being the one launcher
     that can open every door in the notebook, which is exactly the breadth this theme is about. Two
     halves of one line, for the two rungs. */
  { id: "play-first-dice-pick", name: "Devils Roll The Dice", desc: "Start a game the dice picked for you", secret: false, icon: "diecast", sitting: true, dice: true },
  { id: "play-13-dice-picks", name: "Angels Roll Their Eyes", desc: "Start 13 games the dice picked for you", tier: 2, secret: false, icon: "dicehalo" },
  /* The collection talking about itself. Self-referential like the four meta charms already
     here, so they are evaluated after every unlock and their price moves on its own as the
     roster grows, which is the honest behaviour for a charm whose subject IS the roster. */
  { id: "earn-40-achievements", name: "Still Bejeweled", desc: "Earn 40 charms", tier: 2, secret: false, icon: "jewelring" },
  { id: "earn-80-achievements", name: "Your String Of Lights", desc: "Earn 80 charms", tier: 2, secret: false, icon: "fairylights" },
  // A whole theme, not a charm from each: the rung above The Things That I Love rather than a
  // second reading of it. The smallest theme runs to four charms, so this is real but not a wall.
  { id: "complete-one-charm-theme", name: "One Single Thread Of Gold", desc: "Earn every charm in one theme", tier: 2, secret: false, icon: "goldspool" },
  { id: "complete-three-charm-themes", name: "We Gather Stones", desc: "Earn every charm in three themes", tier: 3, secret: false, icon: "cairn" },
  // Not "All At Once", which is the obvious name and sits one row from Everything & Nothing All
  // At Once on this very page. Three Times is the same line's other half of the idea and reads
  // as its own charm.
  { id: "earn-3-achievements-one-run", name: "Three Times", desc: "Do what three charms ask for in a single game or run (not bonus games or the Ruthless Game)", secret: false, icon: "threescoops", sitting: true, earn: { cat: "difficulty" } },
  { id: "defeat-first-challenge",       name: "Ready For Combat", desc: "Defeat your first challenge",           secret: false, icon: "bow", sitting: true, earn: { cat: "challenge" } },
  { id: "defeat-every-challenge",      name: "Get The Crown",    desc: "Defeat every challenge",                tier: 3, secret: false, icon: "bigcrown" },
  { id: "defeat-13-challenges",      name: "I Like Shiny Things", desc: "Defeat 13 challenges", tier: 2,                secret: false, icon: "rings" },
  // Dark sides. Milestones only: a challenge's own dark reward is its black wax seal and
  // violet tick, so there is deliberately no per-challenge charm here.
  { id: "beat-first-dark-side",    name: "Old Habits Die Screaming", desc: "Beat your first dark side",             secret: false, icon: "blackdog", sitting: true, earn: { cat: "dark" } },
  { id: "beat-5-dark-sides",    name: "Cross The Line",   desc: `Beat ${DARK_SIDE_MILESTONE} dark sides`, tier: 2, secret: false, icon: "halo" },
  { id: "beat-every-dark-side", name: "Darkest Little Paradise", desc: "Beat every dark side",           tier: 3, secret: false, icon: "eden" },
  { id: "defeat-challenge-no-misses",   name: "Our Slates Are Clean", desc: "Defeat a challenge without missing a single page", tier: 2, secret: false, icon: "feather", sitting: true, earn: { cat: "challenge" } },
  { id: "defeat-challenge-after-7-runs", name: "At Least I'm Trying", desc: "Defeat a challenge after seeing it through 7 times", tier: 2, secret: true, icon: "crumple" },
  { id: "fall-for-first-impostor",      name: "In Plain Sight",                  desc: "In Impostor, fall for the first impostor of the game", secret: true, icon: "hooked" },
  /* ---- Flourish charms: win one named challenge the hard way ----
     Masked until that challenge has been DEFEATED (`reveal` names it), then they show as
     ordinary locked targets in this theme. Every condition here demands deliberate play:
     never tap a decoy, never a fuzzy recall, never twice on the same letter, so a
     permanently secret flourish is one nobody would ever trip over by accident, and its
     charm would go undrawn-on. Revealing on defeat makes each win hand you the next goal:
     now do it properly. They stay deliberately selective, NOT one per challenge: only the
     challenges with a flourish worth naming carry one. Every one of them
     counts toward Is It Over Now?, revealed or not (countsAsSecret in app.js). */
  { id: "defeat-impostor-flawlessly",  name: "Should've Known That Word", desc: "Win Impostor with every impostor flagged and every real word answered", tier: 2, secret: true, reveal: "impostor", icon: "nosign" },
  { id: "defeat-common-thread-every-line",  name: "Tied Together", desc: "Win Common Thread with all 13 pages right", tier: 2, secret: true, reveal: "common-thread", icon: "thread" },
  { id: "beat-revolving-door-before-swap",   name: "Two Steps Ahead",   desc: "Win Revolving Door with every right answer in before its word swaps", tier: 2, secret: true, reveal: "revolving-door", icon: "twosteps" },
  { id: "win-home-invasion-clock-untouched",  name: "My Walls Stood Tall", desc: "Win Home Invasion with all 13 pages right", tier: 2, secret: true, reveal: "home-invasion", icon: "wall" },
  { id: "win-shrinking-timer-all-pages-under-10s",         name: "Tick-Tock",         desc: "Win Shrinking Timer without missing a page that starts with under 10 seconds", tier: 2, secret: true, reveal: "shrinking-timer", icon: "stopwatch" },
  { id: "win-sea-of-songs-no-decoys",      name: "Like The Red Sea",      desc: "Win Sea of Songs without ever tapping a decoy", tier: 2, secret: true, reveal: "sea-of-songs", icon: "partedsea" },
  { id: "win-lyric-lover-all-lines-word-perfect", name: "Knowing All The Words", desc: "Win Lyric Lover with every line word-perfect", tier: 2, secret: true, reveal: "lyric-lover", icon: "cassette" },
  // Long Story Long's two, and they pull in opposite directions on purpose: one asks you to
  // refuse the cheap page every single time, the other asks you to write faster than the
  // target needs. A run that does both has played the challenge at its limit.
  { id: "win-long-story-long-no-titles-banked", name: "Every Word I Said", desc: "Win Long Story Long without ever answering with a title", tier: 2, secret: true, reveal: "lyric-ink", icon: "filledlines" },
  { id: "win-long-story-long-filling-target-early",   name: "The Ink Bleeds",    desc: `Win Long Story Long by filling the target within ${INK_FLOURISH_PAGES} pages`, tier: 2, secret: true, reveal: "lyric-ink", icon: "inkwell" },
  { id: "clear-double-trouble-all-13-two-songs-each",     name: "Two Is Better Than One", desc: "Win Double Trouble with all 13 pages right", tier: 2, secret: true, reveal: "double-trouble", icon: "cherries" },
  { id: "win-vanishing-word-all-answers-blind",       name: "Blank Space",       desc: "Win Vanishing Word (not its dark side) without typing a letter until each word has gone", tier: 2, secret: true, reveal: "vanishing-word", icon: "vanish" },
  { id: "win-deep-cut-all-correct-same-album", name: "Been Here All Along", desc: "Win Deep Cut with every right answer off one album", tier: 2, secret: true, reveal: "deep-cut", icon: "heartlabel" },
  // The risk three. Flourishes like the rest, so they carry `reveal` and stay masked until
  // their challenge is beaten; nobody rides a pot five deep by accident. Each one asks for
  // the thing its rule is really about: depth on Press, restraint on Insurance, nerve on
  // Wager. Deliberately NOT a rule that every challenge gets one; three of thirty-three.
  { id: "bank-press-your-luck-pot-5-pages-deep", name: "Bonnie And Clyde",       desc: `In Press Your Luck, let one pot ride for ${PRESS_FLOURISH_RIDE} pages and bank it`, tier: 2, secret: true, reveal: "press-your-luck", icon: "getaway" },
  { id: "win-insurance-no-shields-spent",       name: "Untouchable",       desc: "Win Insurance with every shield still unspent", tier: 2, secret: true, reveal: "insurance", icon: "belljar" },
  { id: "win-confidence-wager-max-every-page",           name: "Let The Players Play", desc: "Win Confidence Wager having staked the most you could hold on every page", tier: 2, secret: true, reveal: "confidence-wager", icon: "allin" },
  /* The pratfall on the other end of Untouchable, and NOT a flourish: same fact (not one
     shield spent) read at the wrong end of the run. Page one is the whole joke, because an
     uninsured miss is simply how every Insurance run ends and a charm for that would fire on
     the first defeat like a participation trophy. Deliberately no `reveal`: the flourishes
     mask until their challenge is DEFEATED, and the player who just died on page one has
     obviously not done that, so gating it there would hide it from the only person earning it. */
  { id: "lose-insurance-page-1-shields-unspent", name: "Can't Have Nice Things", desc: "Lose Insurance on page one with every shield still unspent", secret: true, icon: "struckglass" },
  // Dark sides. A milestone rather than a flourish (no challenge named), so it stays visible.
  { id: "beat-dark-side-no-misses",        name: "Now I Breathe Flames", desc: "Beat a dark side without missing a single page", tier: 2, secret: false, icon: "flame", sitting: true, earn: { cat: "dark" } },
  { id: "beat-first-album-focus", name: "Girl On A Mission",     desc: "Beat an album in Album Focus: 9 or more, no hints", secret: false, icon: "map", sitting: true, earn: { cat: "album" } },
  { id: "beat-all-12-album-focus",           name: "Stand Up Champions", desc: "Beat all 12 albums in Album Focus",     tier: 2, secret: false, icon: "butterfly" },
  { id: "perfect-album-focus",        name: "Gleaming, Twinkling", desc: "Perfect an album in Album Focus: 13/13, no hints", secret: false, icon: "coins", sitting: true, earn: { cat: "album" } },
  { id: "perfect-all-12-album-focus",        name: "Made Of Starlight", desc: "Perfect all 12 albums in Album Focus",  tier: 3, secret: false, icon: "constellation" },
  // Gleaming, Twinkling perfects at any difficulty; these are the two top rungs, and they ask for
  // different things: naming a record cold on a 5s clock, or having its words by heart.
  { id: "perfect-album-focus-ultra", name: "Salute To Me",     desc: "Perfect an album in Album Focus, on Ultra",            tier: 2, secret: false, icon: "kingcard", sitting: true, earn: { cat: "album", diff: "ultra" } },
  { id: "perfect-album-focus-lyricist",   name: "Write What You Know", desc: "Perfect an album in Album Focus, in Lyricist",         tier: 2, secret: false, icon: "manuscript", sitting: true, earn: { cat: "album", diff: "lyricist" } },
  /* ---- Custom mode (your own levers, your own rules) ---- */
  /* Custom is the one destination category whose entries differ by LEVERS rather than by
     difficulty, so two of these charms name a `lever` as well as a cat: a preset that ends at
     13 pages is not a door to a round-50 endless run, and a comfortable preset is not a door to
     Aim At The Devil. The named levers are resolved in app.js (CUSTOM_GOAL_LEVERS), which is
     also where the button's wording for them lives. A charm whose lever matches none of the
     player's own presets honestly has no open destination yet, and the card says so.
     Keeping presets on the shelf is a drawer action rather than a run, so it stays without an
     `earn` the way the desk charms do. */
  { id: "finish-first-custom-run",             name: "My Choice Is You", desc: "Finish your first Custom run",         secret: false, icon: "levers", sitting: true, earn: { cat: "custom" } },
  { id: "keep-5-custom-presets",             name: "A Drawer Of My Things", desc: `Keep ${CUSTOM_PRESET_SHELF} filed Custom modes at once`, secret: false, icon: "presetbox", sitting: true },
  { id: "reach-round-50-endless-custom", name: "Forever & Always", desc: `Reach page ${CUSTOM_ENDLESS_MILESTONE} of an endless Custom run`, tier: 2, secret: false, icon: "infinity", sitting: true, earn: { cat: "custom", lever: "endless" } },
  // The one Custom charm that rewards authoring something punishing rather than comfortable.
  // "No easier than Ultra" is checked lever by lever against MODES.ultra (see customAtLeastUltra),
  // so retuning Ultra retunes this with it rather than leaving a stale set of numbers here.
  { id: "perfect-custom-at-least-ultra",      name: "Aim At The Devil", desc: "Perfect a full Custom run tuned no easier than Ultra", tier: 2, secret: false, icon: "pitchfork", sitting: true, earn: { cat: "custom", lever: "ultra" } },
  /* ---- Guest shelf (other artists' catalogues) ---- */
  { id: "admit-guest", name: "Been Waitin' For You", desc: "Admit a guest: 13/13 on their songs, no hints", secret: false, icon: "neckpass", sitting: true, earn: { cat: "guest" } },
  // Admission already means a perfect, hint-free run, so these are the rungs above it.
  { id: "admit-guest-hard",       name: "The Bravest Thing", desc: "Admit a guest on Hard or Ultra",       tier: 2, secret: false, icon: "handstamp", sitting: true, earn: { cat: "guest", diff: "hard" } },
  { id: "admit-guest-lyricist", name: "Know You Better",        desc: "Admit a guest in Lyricist", tier: 2, secret: false, icon: "duetmic", sitting: true, earn: { cat: "guest", diff: "lyricist" } },
  /* ---- Bonus games shelf ----
     A bonus run is otherwise sandboxed to its own best score; these charms are the ONE thing
     it writes outside BONUS_KEY, and that is deliberate: a charm is a collection entry, never
     a ranking, so it doesn't breach the rule that a bonus run is never ranked beside the main
     game. Nothing here may fold stats, history, records or skill XP.
     A charm tied to one game names it as `game` in its earn, so the goal button deals that game
     rather than any on the shelf. The endless charms carry no earn: the dice only
     deal a ten-page run, which could never award them. */
  { id: "finish-first-bonus-run",    name: "Play It Again",    desc: "Finish your first bonus run",          secret: false, icon: "openzine", sitting: true, earn: { cat: "bonus" } },
  { id: "play-every-bonus-game",      name: "Vinyl Shelf",      desc: "Play every bonus game",         tier: 2, secret: false, icon: "crate" },
  { id: "clean-sweep-bonus-game",     name: "A Clean Kill",     desc: "Clear all ten pages of a bonus game", tier: 2, secret: false, icon: "broom", sitting: true, earn: { cat: "bonus", pages: true } },
  { id: "clean-sweep-every-bonus-game", name: "Every Single One", desc: "Clear all ten pages of every bonus game but Track by Track",  tier: 3, secret: false, icon: "goldrecord" },
  { id: "keep-bonus-back-cover", name: "One Last Souvenir", desc: "Copy, save, or share a bonus game's back cover", secret: false, icon: "backcover", sitting: true, earn: { cat: "bonus", pages: true } },
  // One per game, and five of the seven are that game's clean sweep said in its own voice. The
  // two that aren't ask for something a sweep doesn't: exactness on Sing It Back, nerve on
  // Redacted. They are NOT masked like the challenge flourishes; a bonus game has no defeat
  // to reveal them on, so they stand as ordinary named targets from the start.
  { id: "sweep-spot-the-slip", name: "Something's Changed", desc: "Clear all ten pages of Spot the Slip",             tier: 2, secret: false, icon: "ringedword", sitting: true, earn: { cat: "bonus", game: "spot-the-slip" } },
  { id: "sweep-name-that-song-one-line-each",   name: "The First Note",   desc: "Clear all ten pages of Name That Song", tier: 2, secret: false, icon: "tuningfork", sitting: true, earn: { cat: "bonus", game: "name-that-song" } },
  { id: "sweep-sing-it-back-all-words-exact", name: "Right Where You Left Me", desc: "Clear all ten pages of Sing It Back with every word exactly right", tier: 2, secret: false, icon: "jigsaw", sitting: true, earn: { cat: "bonus", game: "sing-it-back" } },
  { id: "name-redacted-song-no-strips-removed",      name: "Blind Faith",      desc: "Name a Redacted song without peeling a strip", tier: 2, secret: false, icon: "taped", sitting: true, earn: { cat: "bonus", game: "redacted" } },
  { id: "take-rarest-only-here-card-all-10-pages",       name: "Rarest Air",       desc: "Take the rarest card on all ten pages of Only Here", tier: 2, secret: false, icon: "airballoon", sitting: true, earn: { cat: "bonus", game: "only-here" } },
  { id: "finish-then-what-unbroken-chain", name: "Follow The Sparks", desc: "Pick every next line right in a whole Then What run", tier: 2, secret: false, icon: "chain", sitting: true, earn: { cat: "bonus", game: "then-what" } },
  { id: "sweep-running-order", name: "I Know Places", desc: "Clear all ten pages of Running Order", tier: 2, secret: false, icon: "foxhead", sitting: true, earn: { cat: "bonus", game: "running-order" } },
  // The one page-level charm outside Redacted's pair, and it asks for the thing the game is
  // actually about: the track named while half the clock is still there. Priced off the
  // COUNTDOWN, which is on screen and ticking the whole time the page is live, rather than off
  // a stopwatch the player never sees. That is the Ruthless roster's lesson, and it survived
  // the page's rebuild even though the number it used to be priced in did not.
  { id: "name-running-order-page-with-half-the-clock-left", name: "You Got Here Early", desc: "Name a Running Order track with half the clock still on it", tier: 2, secret: false, icon: "heartdial", sitting: true, earn: { cat: "bonus", game: "running-order" } },
  /* Track by Track's four. None of them is a sweep, because the game has no pages to sweep:
     a run is a whole record or it is nothing, so what is left to ask for is how CLEANLY, how
     FAST, how LONG a record, and how MANY of them. All four stay winnable on a notebook that has
     done anything at all: every album can be written out again, so none of these can be walked
     past.

     The fast one is priced PER TRACK rather than as a flat time, so it is the same test on the
     debut and on the Anthology; a flat line would only ever be won on the shortest record. Two
     seconds a track is set against the player's own folklore best of 18.44 (about 1.15 a
     track), so it asks for a record known that well, not for the fastest run ever written. */
  { id: "write-out-an-album-with-no-wrong-guesses", name: "Never Miss A Beat", desc: "Write out an album in Track by Track without a single wrong guess", tier: 2, secret: false, icon: "cleaneraser", sitting: true, earn: { cat: "bonus", game: "track-by-track" } },
  { id: "write-out-an-album-at-under-two-seconds-a-track", name: "Fast Forward", desc: "Write out an album in Track by Track at under two seconds for each song you write", tier: 3, secret: false, icon: "ffmark", sitting: true, earn: { cat: "bonus", game: "track-by-track" } },
  { id: "write-out-the-longest-album", name: "Gonna Be A Long Road", desc: "Write out The Tortured Poets Department, the longest album, in Track by Track", tier: 2, secret: false, icon: "longscroll", sitting: true, earn: { cat: "bonus", game: "track-by-track", longest: true } },
  { id: "write-out-all-twelve-albums", name: "I've Heard Every Album", desc: "Write out all twelve albums in Track by Track", tier: 3, secret: false, icon: "twelvering" },
  { id: "sweep-word-cloud", name: "A Cloud Of Sparkling Dust", desc: "Clear all ten pages of Word Cloud", tier: 2, secret: false, icon: "wordcloud", sitting: true, earn: { cat: "bonus", game: "word-cloud" } },
  // Word Cloud's second, and NOT a re-skin of You Got Here Early above: this one is not about speed at
  // all. The run's late pages deal a spare cloud (see CLOUD_WIDE_PAGES), so the player can see
  // the page thinning out under them, and clearing all five of the thin ones is the game's own
  // flex: knowing a song off less of it. Priced in something on screen, like everything else
  // on this shelf: the cloud you are looking at and the page number above it.
  { id: "clear-every-spare-word-cloud-page", name: "You Saw Enough", desc: "Clear the last five pages of a Word Cloud run, where the clouds get thinner", tier: 2, secret: false, icon: "spectacles", sitting: true, earn: { cat: "bonus", game: "word-cloud" } },
  /* So Many Signs' three. The sweep is the ordinary one. Pictures In My Mind is the game's own
     flex and the reason the rescue exists: a sweep named off every first row, never turned
     over, which is the full twenty. Didn't Even See The Signs is the shelf's pratfall slot (secret):
     a page lost after its TITLE had been spelled out in pictures, which only a song whose
     second row is a title rebus can deal, and three in four of them are. All three stay winnable
     for ever: every run is a fresh deal. Named off "Picture perfect shiny family" (Midnight
     Rain), "I'm taking pictures in my mind" (Stay Beautiful) and "You didn't even see the
     signs" (exile), the song the game's own name comes from. */
  { id: "sweep-so-many-signs", name: "Picture Perfect", desc: "Clear all ten pages of So Many Signs", tier: 2, secret: false, icon: "prizeframe", sitting: true, earn: { cat: "bonus", game: "so-many-signs" } },
  { id: "sweep-so-many-signs-on-first-clues", name: "Pictures In My Mind", desc: "Clear all ten pages of So Many Signs off the first row of pictures", tier: 3, secret: false, icon: "thoughtrow", sitting: true, earn: { cat: "bonus", game: "so-many-signs" } },
  { id: "miss-a-signs-page-after-its-title-was-spelled-out", name: "Didn't Even See The Signs", desc: "Miss a So Many Signs page even after its title was spelled out in pictures", secret: true, icon: "bonk" },
  /* The Capitals' two. The sweep is the ordinary one and takes the reachable ceiling's shape,
     but the PAGE charm is the interesting half and it is Both Ways' argument almost exactly:
     four of the seventy-two messages are a single proper noun ("Toby.", "SAG.", "Adam.",
     "Tay."), which is the one page in the pool that cannot be reasoned towards at all: there
     is no register to hear and no era to place, only whether you have read that booklet. It is
     a page and not a run because a ten-page deal can contain none of them, and a charm you
     cannot work towards on the page in front of you is a lottery wearing a collection's clothes.
     Named off "Say my name and everything just stops" (Dress), which the shelf can deal, and
     the sweep off "I didn't read between the lines" (The Outside), which is the game itself. */
  { id: "sweep-the-capitals", name: "Between The Lines", desc: "Clear all ten pages of The Capitals", tier: 2, secret: false, icon: "magnifier", sitting: true, earn: { cat: "bonus", game: "the-capitals" } },
  { id: "name-a-one-word-capitals-message", name: "Say My Name", desc: "In The Capitals, place a secret message that's only one word", tier: 2, secret: false, icon: "oneinitial", sitting: true, earn: { cat: "bonus", game: "the-capitals" } },
  /* ---- The endless side (2026-09-13) ----
     Two rungs and a pratfall, and all three are shelf-wide rather than Running Order's: the
     feat is how far an endless run got, which is the same feat out of whichever zine it was
     played. A game gaining an endless side later inherits them and needs no charms of its own.
     Priced in the only number an endless run has, the pages cleared, which is on screen the
     whole way up. Nothing here can be locked out: an endless run is always there to play again,
     and the run that ends on page one is the cheapest thing on the shelf to go and do. */
  { id: "clear-13-pages-in-an-endless-bonus-run", name: "On And On", desc: "Clear 13 pages in a row in an endless bonus game", tier: 2, secret: false, icon: "concertina", sitting: true, shelf: "endless" },
  { id: "clear-25-pages-in-an-endless-bonus-run", name: "It Never Ends", desc: "Clear 25 pages in a row in an endless bonus game", tier: 3, secret: false, icon: "paperstairs", sitting: true, shelf: "endless" },
  // The secrets, bar Both Ways, which is shown. Three of them are failures worn well (the register of I'm The Problem), which is the
  // shelf's own tone: these games have soft edges and losing on them is funny rather than sore.
  /* Aaron or Jack's first charm, and a single PAGE rather than a run. It has to be: just four
     songs in the pool are joint productions, so "get them all" would be a lifetime ledger of
     four facts kept outside BONUS_KEY, which the shelf's sandbox does not do for anything but
     the two shelf-wide walks. One page, answered right, is a fact the page itself knows.
     Named off "The knife cuts both ways" (long story short), which is on evermore and so is a
     song this very game can deal. */
  { id: "name-a-joint-production",             name: "Both Ways",        desc: "In Aaron or Jack, call a song they both produced", secret: false, icon: "overprint" },
  /* Aaron or Jack's sweep, and deliberately MORE than a sweep: the ten pages have to include a
     joint production called as one. A plain sweep on a deal with no "both" in it is ten coin
     flips read right, which the shelf-wide sweep charms already pay for; the page that asks for
     the third stamp is the one this game exists to ask, so the charm waits for it. About two
     deals in five carry one (four joint songs in a pool of 87), and every run is a fresh deal,
     so nothing here can be walked past. It is visible on the back cover too, where that page is
     noted "both". Named off "Did all the extra credit" (Bejeweled),
     which is on Midnights and so is a song this game can deal. */
  { id: "sweep-aaron-or-jack-with-a-joint-production", name: "Extra Credit", desc: "Clear all ten pages of Aaron or Jack, with a song they both produced among them", tier: 2, secret: false, icon: "twostamps", sitting: true, earn: { cat: "bonus", game: "aaron-or-jack" } },
  /* Who Held The Pen's two, and they are Aaron or Jack's pair in shape: one ordinary sweep, and
     one PAGE that asks for the thing the game was built around. The page charm is the solo
     credit on a record that almost never carried one: the twelve titles PEN_GUESTS brings up
     from 1989 onward, where "she wrote this by herself" is the call nobody makes by default.
     It has to be a page rather than a run: a ten-page deal can contain none of them, and a
     charm you cannot work towards on the page in front of you is a lottery in a collection's
     clothes. Secret, because saying it out loud would hand over half of what
     the pool is hiding, which is that the late records have solos on them at all.
     Named off "Watched as you signed your name" (marjorie) and "I'm alone, on my own" (A Place
     In This World), which this game can itself deal. */
  { id: "sweep-who-held-the-pen", name: "Signed Your Name", desc: "Clear all ten pages of Who Held The Pen", tier: 2, secret: false, icon: "signature", sitting: true, earn: { cat: "bonus", game: "who-held-the-pen" } },
  { id: "call-a-late-solo-credit", name: "On My Own", desc: "In Who Held The Pen, spot a song she wrote alone on 1989 or later", secret: true, icon: "oneline" },
  /* Nashville's three, and NO SWEEP among them, which is the decision. A sweep here is ten calls
     and no passes, so a charm for it would pay for never using the door the whole game is built
     around; Every Single One already asks for Nashville's sweep, and that is enough.
     Now That I Know Better is the game's own skill said as a charm: a run with no wrong call in it and at
     least NASHVILLE_KNOW_BETTER right, passes allowed; you called what you knew and left the
     rest. The floor is what stops ten passes earning it.
     The other two are failures worn well, and both could exist on no other zine, because this
     is the only page on the shelf that charges. Nothing Safe is a run finished below zero.
     Just Walk Away is a run that PASSES its last page and lands on exactly zero, the door taken
     at the very end with the books balanced (two right calls to every wrong one), and it needs
     at least one page CALLED, or ten passes (a zero with nothing risked) would be the cheap way in.
     Named off "If I didn't know better" (marjorie), "Nothing safe is worth the drive"
     (Treacherous) and "Just walk away" (Cold As You). */
  { id: "finish-nashville-run-with-no-wrong-calls", name: "Now That I Know Better", desc: `Finish a Nashville run with ${NASHVILLE_KNOW_BETTER} or more right and none wrong`, tier: 2, secret: false, icon: "emptycross", sitting: true, earn: { cat: "bonus", game: "nashville" } },
  { id: "finish-nashville-run-below-zero", name: "Nothing Safe", desc: "Finish a Nashville run below zero", secret: true, icon: "dipchart" },
  { id: "pass-last-nashville-page-to-finish-on-zero", name: "Just Walk Away", desc: "Get a Nashville page right, pass the last one, and finish on exactly zero", secret: true, icon: "levelscale" },
  { id: "take-commonest-only-here-card",      name: "I Bought It",      desc: "Take the commonest card in an Only Here hand", secret: true, icon: "receipt" },
  { id: "name-redacted-song-after-buying-all-strips",   name: "Knew The Price",   desc: "Peel every strip on a Redacted page and still name the song", secret: true, icon: "peeled" },
  /* Three more, one each for the games that had only their sweep (2026-10-21).
     Wrong Turn is Then What's own mistake: the PARALLEL decoy, the line sung at the same point
     in another section of the same kind (verse 2 against verse 1). The builder already tags it
     (`from: "parallel"` on the card), so the charm asks the tap rather than the page. A failure
     worn well, and a common one, roughly three decoys in ten. Off "And we took a wrong turn"
     (Wonderland).
     Just One Time is Sing It Back's knowledge flex: the lifted word is one she sang exactly once
     in the whole catalogue (`blankSungOnce`). About one page in fourteen deals one, so half of all
     runs carry a chance at it, and luck cannot win it because you still have to know the word.
     The reveal says "the only time she sings it" so the unlock is never a mystery. Off "Just one time"
     (Electric Touch).
     Close Enough To Touch is Name That Song's near miss, priced in the "right record" note the
     page already prints: the wrong title, off the right album. Off Sparks Fly. */
  { id: "pick-a-then-what-line-from-the-wrong-verse", name: "Wrong Turn", desc: "In Then What, pick the line from the same spot in another verse or chorus", secret: true, icon: "wrongturn" },
  { id: "write-back-a-word-sung-only-once", name: "Just One Time", desc: "In Sing It Back, write back a word she only ever sang once", secret: true, icon: "shootingstar" },
  { id: "name-wrong-song-off-the-right-record", name: "Close Enough To Touch", desc: "In Name That Song, name the wrong song off the right album", secret: true, icon: "horseshoe" },
  { id: "time-out-all-10-only-here-pages", name: "Never Heard Silence", desc: "Let all ten Only Here clocks run out without a card played", secret: true, icon: "spider" },
  { id: "finish-bonus-run-one-page-short-of-sweep",    name: "Almost Had It",    desc: "Clear exactly nine of a bonus game's ten pages", secret: true, icon: "dart" },
  { id: "flag-spot-the-slip-impostor-under-2s",    name: "Saw It Coming",    desc: "Flag a Spot the Slip impostor inside two seconds", secret: true, icon: "mask" },
  { id: "end-an-endless-bonus-run-on-its-first-page", name: "Ending So Suddenly", desc: "End an endless bonus game on its very first page", secret: true, icon: "pulledplug" },
  /* ---- Ruthless: the mode where the clock is the score (2026-08-18) ----
     Eight charms. The first roster went in unvetted and came back out the same day, and the
     lesson it left is the rule this one is built on: NOTHING HERE MAY BE PRICED IN A NUMBER THE
     MODE NEVER SHOWS YOU. The old batch charged for naming a page inside a snap window the
     player could only learn afterwards from a bead. Every threshold below is either on screen
     while you play (the word count, the title arriving) or on the board you just came off.

     Three registers, which is what stops eight charms in one mode reading as one charm eight
     times. The FLEX is what you knew: one word, and the clean ten. The LADDER is what you can
     do to the board, three rungs of it, the only place this mode keeps a standard. And the two
     SHEEPISH ones are what the mode costs you: the page the song had to name for you, and the
     page you walked away from.

     NOTHING HERE CAN BE LOCKED OUT. The board is the reason: a lens is always open, always
     dealt fresh, and a best is a thing you go and beat rather than a window that shuts. The one
     that had to be re-cut for this is the give-up charm: it was going to ask you to hand a page
     back and still post a new lens best, which a notebook with six near-perfect bests on it can
     never do again, so it asks you to beat your LAST run down that lens instead. That is the
     same decision (cut the loss, come out ahead) against a mark that moves every time you
     play. */
  { id: "name-ruthless-page-off-one-word",                 name: "One Look",           desc: "Name a Ruthless Game page off a single word", secret: false, icon: "oneword", sitting: true, earn: { cat: "ruthless" } },
  { id: "finish-ruthless-run-naming-all-ten",              name: "Never Gave In",      desc: "Name all ten pages of a Ruthless Game run", tier: 2, secret: false, icon: "heldknot", sitting: true, earn: { cat: "ruthless" } },
  { id: "finish-ruthless-run-with-no-wrong-guess",         name: "Sure Of Everything", desc: "Finish a Ruthless Game run without typing a single wrong song", tier: 2, secret: false, icon: "eraser", sitting: true, earn: { cat: "ruthless" } },
  // The ladder, read off the BOARD and not off the run that happened to close it. Three rungs of
  // the same shape so the descriptions can be read side by side and the only thing that changes
  // is the number, which is the whole point of a ladder.
  { id: "every-ruthless-lens-best-under-90s",              name: "Green Light, Go",    desc: "Hold a best under 90 seconds on all six Ruthless Game sections", tier: 2, secret: false, icon: "greenlight", earn: { cat: "ruthless" } },
  { id: "every-ruthless-lens-best-under-60s",              name: "Time Moves Faster",  desc: "Hold a best under 60 seconds on all six Ruthless Game sections", tier: 2, secret: false, icon: "clockrush", earn: { cat: "ruthless" } },
  { id: "every-ruthless-lens-best-under-45s",              name: "Blink Of An Eye",    desc: "Hold a best under 45 seconds on all six Ruthless Game sections", tier: 3, secret: false, icon: "blink", earn: { cat: "ruthless" } },
  // Walking away, priced as the decision it is rather than the surrender it looks like.
  { id: "give-up-a-page-and-still-beat-last-ruthless-run", name: "The Strong Thing", desc: "Give up a page and still finish faster than your last run on that section", secret: false, icon: "walkedaway", sitting: true, earn: { cat: "ruthless", again: true } },
  /* The secret, and the only charm in the notebook for being told the answer. The stream runs
     on past your lens into the rest of the song, so a page you cannot place will eventually
     sing its own name at you, and taking it within a few words is a visible, specific, faintly
     embarrassing moment rather than a slow page. Secret because a card that described it would
     be teaching a tactic, and because the shelf writes its failures this way. Named off "forgets
     he ever even heard my name" (Mr. Perfectly Fine); it was Say My Name until The Capitals took
     that name for a charm that is literally a name. */
  { id: "name-ruthless-page-just-after-its-title-appears", name: "Heard My Name",      desc: "In the Ruthless Game, name a song just after it runs past your section and sings its own title", secret: true, icon: "heardit" },
  /* ---- Catalogue knowledge: what you know about the records (2026-08-18 batch) ----
     Twenty-two charms, most in the Catalogue theme, and every one of them is priced in a fact
     about the catalogue rather than in how well the run was played. Three shapes:

       - the named pair, where one specific word wants one specific song;
       - the structural read, where the answer's PLACE in the catalogue is the feat (a fifth
         track, a thirteenth, a vault track, an alternate take, the first or last line);
       - the egg, four charms earned by getting the page WRONG on purpose, because the thing
         being tested is not in the lyrics at all (see the block at the end).

     Every condition is gated on the guest shelf being off: "the thirteenth track" and "a
     vault track" are facts about Taylor's records and mean nothing on a guest's, so they are
     judged against her catalogue or not at all.

     Nothing here can be locked out. Each is a standing condition on a page that comes round
     again, the two dated ones come round weekly, and the single lifetime set (Say The Quiet
     Part) only ever grows. `sitting` is deliberately sparse: it is only on the ones an evening
     can actually chase, never on the ones that need a particular word to be dealt first. */
  { id: "answer-song-titled-the-prompt-word", name: "Well, Yes!", desc: "Answer with the song named after the word (Easy, Relaxed, or Lyricist)", secret: false, icon: "handmirror" },
  { id: "answer-5-songs-titled-the-prompt-word", name: "Say The Quiet Part", desc: "Answer five different words with the song named after each (Easy, Relaxed, or Lyricist)", tier: 2, secret: false, icon: "fivewords" },
  { id: "answer-alternate-version-when-base-would-do", name: "Which Version Of You", desc: "Name an alternate version when the original would have counted", secret: false, icon: "parens", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-3-fifth-tracks-one-game", name: "Track 5 Lover", desc: "Answer with three different track 5s in one game", secret: false, icon: "trackfive", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-thirteenth-track-on-page-13", name: "Right On Thirteen", desc: "Answer page 13 with an album's thirteenth track", secret: false, icon: "bookmark", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-aoty-word-from-another-aoty-album", name: "Albums Of The Year", desc: "When the word is also a song on Fearless, 1989, folklore, or Midnights, answer off another of the four", tier: 2, secret: false, icon: "laurel" },
  { id: "answer-vault-track-for-tv-track-title", name: "Inside A Vault", desc: "When the word is also a song on a Taylor's Version album, answer with a different song From The Vault", tier: 2, secret: false, icon: "vault" },
  { id: "answer-song-saying-word-20-times", name: "Time And Time Again", desc: "Answer with a song that sings the word 20 times or more", secret: false, icon: "sameagain", sitting: true, earn: { cat: "difficulty", diff: "easy" } },
  { id: "answer-song-with-word-in-first-line", name: "Opening Line", desc: "Answer with a song that holds the word in its very first line", secret: false, icon: "firstline", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-song-with-word-in-last-line", name: "Closing Line", desc: "Answer with a song that holds the word in its very last line", secret: false, icon: "lastline", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-shortest-and-longest-titles-one-game", name: "Long Story Short", desc: "Answer with the shortest and the longest title in the catalogue, in one game", secret: false, icon: "shortlong" },
  // Read off the RAW line, before the matcher drops the punctuation: the same trick JE SUIS
  // CALME plays with capitals. A dropdown CLICK never fills the box, so demanding that the
  // line itself spell the title out is what keeps this something the player typed.
  { id: "type-title-punctuation-exactly", name: "Once Again With Feeling", desc: "Type out a title that has a “!”, “?”, or “.” in it, marks and all", secret: false, icon: "punctuation" },
  { id: "answer-title-starting-with-last-word-of-previous", name: "I Always Get The Last Word", desc: "Follow a right answer with a different title that starts with its last word", secret: false, icon: "wordchain" },
  /* The word charms (2026-12-23), read off the record behind the Songbook's Words tab. A word is
     finished when every song that sings it has answered it, and words with fewer than
     FINISH_WORD_SONGS songs don't count, since one song would finish them on sight. All three
     read the record as it stands, so words finished before the charms existed count too.
     "page" is the third one's word because exactly thirteen songs sing it, New Year's Day (the
     charm's own song) is one, and none has it in the title, so any mode can finish it.
     Change Of Heart is masked because naming it asks the player to repeat a song on purpose. It
     reads the ORDER of a word's latest answers, never whether a song is new to the word: that is
     what keeps it open on a notebook that has already used every song (see changeOfHeart). */
  { id: "answer-word-with-every-song-that-sings-it", name: "Nothing New", desc: `Over time, answer one word with every song that sings it (${FINISH_WORD_SONGS} or more)`, secret: false, icon: "applecore" },
  { id: "answer-20-words-with-every-song-that-sings-them", name: "Twenty Stitches", desc: `Over time, answer ${FINISH_WORDS_STITCHES} words with every song that sings them (${FINISH_WORD_SONGS} or more each)`, tier: 2, secret: false, icon: "stitchedplaster" },
  { id: "answer-page-with-every-song-that-sings-it", name: "The Last Page", desc: "Over time, answer “page” with every song that sings it", tier: 3, secret: false, icon: "bookworm" },
  { id: "answer-word-with-other-song-after-same-song-5-times-running", name: "Change Of Heart", desc: `Answer a word with the same song ${CHANGE_OF_HEART_RUN} times running, then with a different one`, secret: true, icon: "heartvane" },
  /* The named pairs. Secret to a charm: each one is a joke that only lands if you find it,
     and a visible card naming the song would be the answer printed on the box. */
  { id: "answer-karma-for-cat", name: "Karma Is A Cat", desc: "Answer “Karma” when the word is “cat”", secret: true, icon: "pawprint" },
  { id: "answer-gold-rush-for-folklore", name: "Don't Be Fooled", desc: "Answer “gold rush” when the word is “folklore”", secret: true, icon: "goldpan" },
  { id: "answer-way-back-home", name: "Taylor Wrote That?! Talent.", desc: "Answer with “You'll Always Find Your Way Back Home”", secret: true, icon: "homepath" },
  // The two dated pairs, both written into the line itself: Begin Again watches it begin again
  // on a Wednesday, and I'm Only Me is a Friday night beneath the stars. Weekly, so neither
  // can be missed. See also It's Raining And It's Monday, which set this shape.
  { id: "answer-begin-again-for-wednesday-on-a-wednesday", name: "Wednesday In A Café", desc: "Answer “Begin Again” for “Wednesday”, on a Wednesday", secret: true, icon: "coffeecup" },
  { id: "answer-only-me-for-friday-on-a-friday-night", name: "Friday Night Beneath The Stars", desc: "Answer “I'm Only Me When I'm With You” for “Friday”, on a Friday night", secret: true, icon: "starrytent" },
  /* The eggs. Four charms for knowing something the lyrics don't say, which means all four are
     WRONG answers that spend the page: a graffitied wall in a music video, a song about a
     wedding that never says the word, and the album a same-named track sits on. Deliberately
     capped at four; the joke is only funny while it is rare, and every one of them costs a
     page. They fire on the attempt rather than the verdict, exactly as the Paris egg does. */
  { id: "submit-the-man-for-karma", name: "13th Street Station", desc: "Answer “The Man” when the word is “karma”", secret: true, icon: "stationsign" },
  { id: "submit-speak-now-for-wedding", name: "White Veil Occasion", desc: "Answer “Speak Now” when the word is “wedding”", secret: true, icon: "weddingbells" },
  { id: "submit-lwymmd-for-grave", name: "Here Lies Your Answer Streak", desc: "Answer “Look What You Made Me Do” when the word is “grave”", secret: true, icon: "headstone" },
  { id: "submit-wrong-song-from-same-titled-albums-record", name: "Burning Red (With Anger)", desc: "When the word is a song's title, miss with another song off its album", secret: true, icon: "burningsleeve" },
  /* ---- Skills & Mastery ---- */
  { id: "unlock-mastery", name: "You've Made Us Proud", desc: "Earn 40 skill levels and unlock Mastery", tier: 2, secret: false, icon: "waxpress" },
  { id: "reach-level-10-one-skill",        name: "Superstar",        desc: `Take a single skill all the way to level ${SKILL_MAX_LEVEL}`, tier: 2, secret: false, icon: "rosette" },
  { id: "wear-prestige-title", name: "Call It What You Want", desc: "Wear a prestige title beside your name", tier: 2, secret: false, icon: "nameplate" },
  /* The two rungs above Superstar. MASTERY_GATE lets you through on a SUM, so it can be cleared
     with one maxed skill carrying four idle ones; All The Stars Aligned asks for that same total
     spread evenly, and The Whole Place Shimmer asks for the lot. Neither can be locked out:
     skill ink only ever accrues, and a plain classic run pays into all five. */
  { id: "all-five-skills-level-8", name: "All The Stars Aligned", desc: `Have all five skills at level ${SKILL_EVEN_LEVEL} or higher`, tier: 3, secret: false, icon: "spiritlevel" },
  { id: "cap-every-skill", name: "The Whole Place Shimmer", desc: `Take all five skills to level ${SKILL_MAX_LEVEL}`, tier: 3, secret: false, icon: "chandelier" },
  { id: "reach-mastery-max-level", name: "Long Live", desc: `Reach Mastery level ${MASTERY_MAX_LEVEL}`, tier: 3, secret: false, icon: "topladder" },
  /* Ink in all five in ONE run, which is really a charm about the contribution mask: a Challenge
     pays resolve alone, relaxed never pays tempo, Ruthless never runs the round loop. It takes a
     timed classic run with a sung line, a streak held and answers reaching across albums. */
  { id: "earn-ink-in-all-five-skills-one-run", name: "None Of It Was Accidental", desc: "Grow all five skills in a single game (Classic, Infinite, or Daily)", secret: false, icon: "inkedhand" },
  /* The wardrobe. Around forty cosmetics come off that ladder and nothing rewarded wearing them. */
  { id: "wear-every-mastery-cosmetic-at-once", name: "Style", desc: "Swap the plain tape, paper, trinket, button finish, and button words for Mastery ones, all at once", tier: 3, secret: false, icon: "dressednotebook" },
  { id: "wear-blank-start-button", name: "Sweet Nothing", desc: "Wear the blank start button", secret: true, icon: "restbar" },
  { id: "set-every-cosmetic-to-random", name: "Hands Of Fate", desc: "Set your trinket, button finish, and button words all to keep changing", secret: true, icon: "fortuneteller" },
  /* ---- The curious charms (2026-12-26) ----
     For trying something odd to see whether there is a charm for it. All secret, since each one IS
     its own answer, and all repeatable on any notebook. The typed ones are read off the line as it
     was sent and never say whether it was right (js/curious.js). */
  { id: "submit-own-signature", name: "Whatever You Decide", desc: "Answer with the name you signed the notebook with", secret: true, icon: "namecup" },
  { id: "submit-delicate-chant", name: "One, Two, Three", desc: "Answer with the crowd's chant from Delicate", secret: true, icon: "threefingers" },
  { id: "submit-taylor-swift", name: "You Look Like Taylor Swift", desc: "Answer “Taylor Swift”", secret: true, icon: "swiftbird" },
  { id: "submit-title-backwards", name: "Go Back To December", desc: "Answer with a song title spelled backwards", secret: true, icon: "rearview" },
  { id: "submit-guest-artist-song", name: "The Wrong Guy", desc: "Answer with a guest artist's song in one of Taylor's games", secret: true, icon: "jokeglasses" },
  { id: "submit-only-punctuation", name: "You're Speechless", desc: "Answer with nothing but punctuation or emoji", secret: true, icon: "comicswear" },
  { id: "submit-i-dont-know", name: "I Don't Know What To Think", desc: "Answer “idk”, “no idea”, or “help”", secret: true, icon: "shrug" },
  { id: "submit-album-that-is-no-song", name: "Another Name", desc: "Answer with the name of an album that isn't also a song", secret: true, icon: "namelights" },
  { id: "find-404-page", name: "Every Dead-End Street", desc: "Go to a page of this site that doesn't exist", secret: true, icon: "cactus" },
  { id: "throw-dice-13-times-without-playing", name: "Stupid Games", desc: "Throw the dice 13 times in a row without playing what they deal", secret: true, icon: "clawdrop" },
  { id: "tap-same-secret-charm-13-times", name: "Can I Ask You A Question?", desc: "Tap the same secret charm 13 times in a row", secret: true, icon: "interrogation" },
  { id: "visit-every-graveyard-plot", name: "I Keep Maps", desc: "Visit every plot in the graveyard", secret: true, icon: "plotboard" },
  { id: "flip-day-and-night-13-times", name: "When The Sun Came Up", desc: "Switch between day and night 13 times in one sitting", secret: true, icon: "sunseesaw" },
  { id: "search-word-she-never-sang", name: "Nobody's There", desc: "Search the lyric searcher for a word she has never sung", secret: true, icon: "emptymailbox" },
  { id: "read-whole-glossary", name: "Beggin' For Footnotes", desc: "Read the glossary from top to bottom", secret: true, icon: "footnote" },
  /* ---- The charms review's new ones (2026-12-31) ----
     Thirty-nine picked off a list of fifty. What each one asks is read in js/charmfeats.js or where js/app.js gives it, and every one of them can be
     won on a notebook that has already done everything. */
  // For a game somebody sent you, any score. Nothing here asks a player to share, and your own link does not count.
  { id: "finish-game-a-friend-sent", name: "You Pass Me A Note", desc: "Finish a game a friend sent you", secret: false, icon: "paperplane" },
  // Between 80 and the whole set, which used to be two hundred charms with nothing on the way.
  { id: "earn-160-achievements", name: "A Diamond's Gotta Shine", desc: "Earn 160 charms", tier: 3, secret: false, icon: "heartgem" },
  { id: "score-7-on-guest", name: "Someone Else Before", desc: "Score 7 or more on a guest's songs", secret: false, icon: "wigstand", sitting: true, earn: { cat: "guest" } },
  { id: "admit-every-guest", name: "On The List", desc: "Admit every guest on the shelf", tier: 3, secret: false, icon: "velvetrope" },
  { id: "answer-every-song-by-one-guest", name: "I Know Your Favorite Songs", desc: "Name every song by one guest, over as many games as it takes", tier: 2, secret: false, icon: "tourshirt" },
  { id: "answer-every-song-on-one-album", name: "Took The Time To Memorize Me", desc: "Name every song on one studio album, over as many games as it takes", tier: 2, secret: false, icon: "pressedflower" },
  { id: "answer-every-vault-song", name: "Locked Inside My Memory", desc: "Name every song From The Vault, over as many games as it takes", tier: 2, secret: false, icon: "opensafe" },
  { id: "answer-unreleased-song", name: "Words That Nobody Knows", desc: "Answer with a song she never released", secret: false, icon: "heartdiary" },
  { id: "spell-swift-with-5-titles", name: "Spellin' Out Your Name", desc: "Five pages in a row, answer with titles that start with S, W, I, F, and T", tier: 2, secret: false, icon: "skywriting" },
  { id: "answer-number-song-on-its-own-page", name: "Making It Count", desc: "Get a page right with the song of its number: “the 1” on page 1, “seven” on page 7, “Fifteen” on page 15, or “22” on page 22", secret: false, icon: "sevensheep" },
  { id: "answer-3-tracks-in-album-order", name: "I'll Follow You", desc: "Three pages in a row, answer with three songs that follow each other on the album", tier: 2, secret: false, icon: "toytrain" },
  { id: "answer-5-titles-with-names-one-game", name: "Read Off Our Names", desc: "Answer with five different songs that have somebody's name in the title, in one 13-page game", tier: 2, secret: false, icon: "directorschair", sitting: true, earn: { cat: "difficulty" } },
  { id: "answer-3-pages-with-initials-one-game", name: "His Initial On A Chain", desc: "Answer three pages in one game with just the song's initials", secret: false, icon: "initialchain", sitting: true, earn: { cat: "difficulty" } },
  { id: "type-taylors-version-after-title", name: "They Can't Take What's Ours", desc: "Write “(Taylor's Version)” after the title of a song she re-recorded", secret: true, icon: "guitar" },
  { id: "answer-london-boy-then-so-long-london", name: "How Much Sad", desc: "Answer “London Boy”, then “So Long, London”, in one game", secret: true, icon: "bigben" },
  { id: "type-thank-you-aimee-capitals", name: "Real Defining Clues", desc: "Write “thanK you aIMee” with the capitals where she put them", tier: 2, secret: true, icon: "binoculars" },
  { id: "sing-5-bridges-one-game", name: "Bridges Burn", desc: "Sing lines from the bridges of five different songs in one game (Classic, Infinite, or Daily)", tier: 2, secret: false, icon: "gascan", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "sing-10-minute-version-line", name: "Kept Me Like A Secret", desc: "Sing a line that's only in the 10 minute version of “All Too Well”", secret: false, icon: "sealedletter" },
  { id: "score-10-lyricist-no-chorus", name: "Take The Long Way", desc: "Score 10 or more in Lyricist without singing one line from a chorus (Classic)", tier: 2, secret: false, icon: "tortoise", sitting: true, earn: { cat: "difficulty", diff: "lyricist" } },
  { id: "sing-10-pages-one-daily", name: "We Sing It Proudly", desc: "Get ten pages of one Daily right by singing a line each time", tier: 2, secret: false, icon: "rooster" },
  { id: "streak-10-on-last-life-infinite", name: "Came Out Alive", desc: "Get 10 right in a row in Infinite with one of your three lives left", tier: 2, secret: false, icon: "stitchedheart" },
  { id: "answer-30-songs-no-repeats-infinite", name: "Never Be The Same", desc: "Get 30 pages right in one Infinite run without naming a song twice", tier: 2, secret: false, icon: "oddbuttons" },
  { id: "answer-13-words-missed-before", name: "A List Of Names", desc: "Answer 13 different words that had beaten you before", tier: 2, secret: false, icon: "lipstick" },
  { id: "perfect-13-no-home-album", name: "Off In A Foreign Land", desc: "Score 13/13 without one song off your home album (Classic or Daily)", tier: 2, secret: false, icon: "palmtree", sitting: true, earn: { cat: "difficulty" } },
  { id: "beat-album-on-its-birthday", name: "Like It's My Birthday", desc: "Beat an album in Album Focus on the anniversary of its release", secret: false, icon: "partypopper" },
  // Six more flourishes, masked until their challenge is beaten like the ones above.
  { id: "sing-both-words-in-one-line", name: "All Of You, All Of Me", desc: "In Both Of Us, answer with one lyric line that sings every word on the page", tier: 2, secret: true, reveal: "both-of-us", icon: "twobirds" },
  { id: "close-the-chain", name: "'Round And 'Round", desc: "Win Wrapped Like A Chain with a chain that ends on the letter it began with", tier: 2, secret: true, reveal: "wrapped-chain", icon: "carousel" },
  { id: "win-its-a-clock-with-clock-full", name: "Just Like Clockwork", desc: "Win It's A Clock! with the clock full at the end", tier: 2, secret: true, reveal: "its-a-clock", icon: "windupkey" },
  { id: "win-confidence-wager-after-losing-every-bead", name: "Making A Comeback", desc: "Win Confidence Wager after losing every bead", tier: 2, secret: true, reveal: "confidence-wager", icon: "sprout" },
  { id: "win-one-of-a-kind-first-page-first-guess", name: "I Knew It, I Knew You", desc: "Win One Of A Kind on the first page your song fits, with your first guess", tier: 2, secret: true, reveal: "one-of-a-kind", icon: "unicorn" },
  { id: "fill-name-three-page-from-one-album", name: "Three Summers", desc: "Fill a Name Three page with songs all from one album", secret: true, reveal: "name-three", icon: "beachumbrella" },
  { id: "beat-challenge-then-its-dark-side-next", name: "I Search For Your Dark Side", desc: "Beat a challenge, then its dark side in your very next game", tier: 2, secret: false, icon: "theatermasks" },
  { id: "answer-never-ever-twice-one-game", name: "Like, Ever", desc: "Answer with “We Are Never Ever Getting Back Together” twice in one game", secret: true, icon: "offthehook" },
  { id: "type-right-answer-then-send-wrong", name: "I Thought I Had It Right", desc: "Write the right answer, rub it out, and send a wrong one", secret: true, icon: "smashedbulb" },
  { id: "two-scores-add-up-to-13", name: "The Other Half", desc: "Finish two games in a row whose scores add up to 13, both in Classic or both in the Daily", secret: true, icon: "heartnecklace" },
  { id: "score-1", name: "One Thing Right", desc: "Score 1/13 (Classic or Daily)", secret: true, icon: "bowlingpin" },
  { id: "answer-christmas-song-in-january", name: "Lights Up 'Til January", desc: "Answer with one of her Christmas songs in January", secret: true, icon: "houselights" },
  { id: "answer-song-on-the-date-it-names", name: "Where I Was April 29th", desc: "Answer “High Infidelity” on April 29, “Last Kiss” on July 9, or “New Year's Day” on January 1", tier: 2, secret: true, icon: "blockcalendar" },
  { id: "play-on-friday-the-13th", name: "A Little Superstitious", desc: "Finish a game on a Friday the 13th (not bonus games or the Ruthless Game)", secret: false, icon: "catunderladder" },
  { id: "find-every-polaroid-keepsake", name: "You Took A Polaroid Of Us", desc: "Find every polaroid keepsake", tier: 3, secret: false, icon: "polaroid" },
  { id: "earn-75-secret-achievements",   name: "Is It Over Now?",  desc: "Earn 75 secret charms",         tier: 3, secret: false,  icon: "hourglass" },
  { id: "earn-every-other-achievement",    name: "The Lucky One",    desc: "Earn every other charm",          tier: 3, secret: false,  icon: "clover" },
];
// A challenge's harder charm can be pinned as soon as it can be read, and there is only one place to go for it.
for (const a of ACHIEVEMENTS) if (a.reveal) a.earn = { cat: "challenge", only: a.reveal };
export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

// Append-only. Never delete a row: it is the only record of what an old
// storage key meant.
export const ACH_ID_MIGRATIONS = {
  "enchanted": "first-game-finished",
  "mastermind": "perfect-13",
  "fearless": "finish-with-no-timeouts",
  "speak-now": "answer-under-2s",
  "begin-again": "play-5-games",
  "getaway-car": "answer-under-1s-left",
  "bejeweled": "streak-5",
  "long-story-short": "finish-on-5-streak-after-miss",
  "today-was-a-fairytale": "first-daily-finished",
  "all-too-well": "finish-lyricist-game",
  "champagne-problems": "score-12",
  "anti-hero": "score-zero",
  "hits-different": "play-all-three-game-types",
  "fifteen": "play-15-games",
  "you-knew-the-line": "recall-5-lyric-lines-one-game",
  "out-of-the-woods": "survive-20-rounds-infinite",
  "twenty-two": "reach-round-22-infinite",
  "nineteen-eighty-nine": "reach-round-89-infinite",
  "sparks-fly": "streak-10",
  "great-war": "win-ultra-10-correct",
  "long-live": "perfect-13-hard",
  "whos-afraid": "perfect-13-ultra",
  "marjorie": "perfect-13-lyricist",
  "ready-for-it": "round-1-under-2s",
  "i-did-something-bad": "answer-under-half-second-left",
  "branch-out": "streak-3-same-album",
  "eras-tour": "score-nearly-every-studio-album-one-game",
  "daylight": "perfect-daily",
  "story-of-us": "daily-streak-7",
  "evermore": "daily-streak-30",
  "karma": "earn-13-achievements",
  "midnights": "play-between-midnight-and-1am",
  "shake-it-off": "recover-after-miss-3-times-one-game",
  "peace": "finish-without-timer-red-zone",
  "perfect-storm": "average-under-3s-per-answer",
  "the-triangle": "answer-cardigan-betty-august-one-game",
  "my-mind-is-alive": "streak-3-b-titles",
  "cruel-summer": "lose-3-lives-first-4-rounds",
  "i-cant-see-you": "finish-with-no-answers",
  "thousand-cuts": "miss-1000-rounds-lifetime",
  "holy-ground": "reach-round-13-infinite-from-scratch",
  "spicy-drama": "answer-if-this-was-a-movie",
  "word-for-word": "recall-lyric-line-word-perfect",
  "i-look-in-windows": "open-settings-menu",
  "snow-on-the-beach": "watch-snow-fall",
  "autumn-leaves-falling": "watch-autumn-leaves-fall",
  "safe-and-sound": "play-easy-3-times-in-row",
  "revenge": "beat-personal-best-score",
  "mirrorball": "perfect-13-every-mode",
  "diamonds": "streak-3-rare-words-no-ultra",
  "wordsmith": "win-fuzzy-lyric-match",
  "got-you-down": "recall-10-lyric-lines-word-perfect",
  "by-heart": "recall-50-lyric-lines-word-perfect",
  "where-i-start": "recall-100-lyric-lines-word-perfect",
  "clearly-ready": "recall-1000-lyric-lines-word-perfect",
  "overachiever": "recall-whole-verse-word-perfect",
  "fav-song": "answer-3-rounds-same-song",
  "eyes-closed": "make-10-fuzzy-matches-one-lyricist-game",
  "paris": "answer-paris-for-somewhere",
  "i-hate-it-here": "answer-every-catalogue-song",
  "mean": "answer-nemesis-word",
  "raining-monday": "answer-rain-on-monday",
  "clean": "win-with-no-hints-or-timeouts",
  "everything-nothing": "win-every-difficulty",
  "fearless-tv": "finish-no-timeouts-2-games-in-row",
  "explorer": "play-every-required-mode",
  "seven": "play-all-seven-weekdays",
  "youre-on-your-own-kid": "save-first-bracelet-keepsake",
  "piano-was-hissing": "type-reputation-tv",
  "the-bolter": "quit-round-1-before-typing",
  "no-closure": "give-up-after-12-before-13",
  "the-archer": "defeat-first-challenge",
  "the-alchemy": "defeat-every-challenge",
  "paper-rings": "unlock-every-challenge",
  "the-black-dog": "beat-first-dark-side",
  "dont-blame-me": "beat-5-dark-sides",
  "darkest-paradise": "beat-every-dark-side",
  "state-of-grace": "defeat-challenge-no-misses",
  "this-is-me-trying": "defeat-challenge-after-7-runs",
  "smallest-man": "fall-for-first-impostor",
  "shouldve-said-no": "defeat-impostor-flawlessly",
  "invisible-string": "defeat-common-thread-every-line",
  "two-steps-ahead": "beat-revolving-door-before-swap",
  "walls-stood-tall": "win-home-invasion-clock-untouched",
  "tick-tock": "win-shrinking-timer-all-pages-under-10s",
  "part-the-sea": "win-sea-of-songs-no-decoys",
  "knowing-all-the-words": "win-lyric-lover-all-lines-word-perfect",
  "two-is-better": "clear-double-trouble-all-13-two-songs-each",
  "blank-space": "win-vanishing-word-all-answers-blind",
  "you-belong-with-me": "win-deep-cut-all-correct-same-album",
  "i-knew-you-were-trouble": "bank-press-your-luck-pot-5-pages-deep",
  "untouchable": "win-insurance-no-shields-spent",
  "the-man": "win-confidence-wager-max-every-page",
  "mad-woman": "beat-dark-side-no-misses",
  "a-place-in-this-world": "beat-first-album-focus",
  "change": "beat-all-12-album-focus",
  "gold-rush": "perfect-album-focus",
  "starlight": "perfect-all-12-album-focus",
  "king-of-my-heart": "perfect-album-focus-ultra",
  "the-manuscript": "perfect-album-focus-lyricist",
  "ours": "finish-first-custom-run",
  "mine": "keep-5-custom-presets",
  "forever-and-always": "reach-round-50-endless-custom",
  "dear-reader": "perfect-custom-at-least-ultra",
  "welcome-to-new-york": "admit-guest",
  "better-man": "admit-guest-hard",
  "everything-has-changed": "admit-guest-lyricist",
  "play-it-again": "finish-first-bonus-run",
  "vinyl-shelf": "play-every-bonus-game",
  "a-clean-kill": "clean-sweep-bonus-game",
  "every-single-one": "clean-sweep-every-bonus-game",
  "one-last-souvenir": "keep-bonus-sleeve",
  "somethings-changed": "sweep-spot-the-slip",
  "the-first-note": "sweep-name-that-song-one-line-each",
  "right-where-you-left-me": "sweep-sing-it-back-all-words-exact",
  "blind-faith": "name-redacted-song-no-strips-removed",
  "rarest-air": "take-rarest-only-here-card-all-10-pages",
  "follow-the-sparks": "finish-then-what-unbroken-chain",
  "i-bought-it": "take-commonest-only-here-card",
  "both-ways": "name-a-joint-production",
  "signed-your-name": "sweep-who-held-the-pen",
  "on-my-own": "call-a-late-solo-credit",
  "knew-the-price": "name-redacted-song-after-buying-all-strips",
  "never-heard-silence": "time-out-all-10-only-here-pages",
  "almost-had-it": "finish-bonus-run-one-page-short-of-sweep",
  "saw-it-coming": "flag-spot-the-slip-impostor-under-2s",
  "bigger-than-the-whole-sky": "unlock-mastery",
  "superstar": "reach-level-10-one-skill",
  "call-it-what-you-want": "wear-prestige-title",
  "you-took-a-polaroid-of-us": "find-every-polaroid-keepsake",
  "is-it-over-now": "earn-every-hidden-achievement",
  "the-lucky-one": "earn-every-other-achievement",
  /* The bonus shelf stopped being a rack of records, so its keepsake stopped being a
     sleeve. This is the SECOND rename of that charm, so it is a CHAIN: the row above
     ("one-last-souvenir" → "keep-bonus-sleeve") still has to run first, which is why a
     new row is appended rather than dropped in wherever it reads best. */
  "keep-bonus-sleeve": "keep-bonus-back-cover",
  /* Running Order lost its per-page points the day after it shipped, so the charm that was
     priced in them had to be re-cut against the clock instead. The feat is the same one (you
     had it instantly), but the id has to describe what the game now actually asks. */
  "name-running-order-page-at-full-value": "name-running-order-page-with-half-the-clock-left",
  // Finally Clean lost its "no hints" half when the hint ladder became Relaxed-only: in a timed
  // mode there was no hint left to decline, so the clause was always true. It now asks for the
  // perfect page in a mode that DOES offer the ladder, with the ladder left shut.
  "win-with-no-hints-or-timeouts": "perfect-13-no-hints-used",
  /* The charms review (2026-12-31). Each of these asks for something else now, so its id has to say so. Whoever had
     the old one keeps it. */
  "survive-20-rounds-infinite": "reach-round-50-infinite",
  "unlock-every-challenge": "defeat-13-challenges",
  "be-dealt-every-prompt-word": "be-dealt-500-words",
  "answer-under-half-second-left": "answer-3-pages-under-1s-left-one-game",
  "answer-3-rounds-same-song": "sing-same-song-5-pages-one-game",
  "recall-100-lyric-lines-word-perfect": "recall-300-lyric-lines-word-perfect",
  "earn-every-hidden-achievement": "earn-75-secret-achievements",
};
// Charms that were cut. Their migration rows stay (the table is append-only), and an id here is
// stripped from a stored notebook once the migrations have run, so an old unlock never counts.
export const RETIRED_ACH_IDS = ["watch-snow-fall", "tap-scarf-doodle-13-times", "sweep-correct-the-slip",
  "watch-autumn-leaves-fall", "tap-desk-mug-1000-times", "play-7-days-in-row"];

// Achievements are shown grouped by theme on the Charm Collection page. Order here is
// the section order. The final "Secret charms" section is render-only (not a group).
export const ACH_GROUPS = [
  { id: "core",      label: "The whole notebook",     short: "Notebook" },
  { id: "perfect",   label: "Scores & streaks",       short: "Scores" },
  { id: "clock",     label: "Against the clock",      short: "Clock" },
  { id: "misfires",  label: "The crossed-out lines",  short: "Crossed out" },
  { id: "daily",     label: "Daily challenge",        short: "Daily" },
  { id: "infinite",  label: "Infinite mode",          short: "Infinite" },
  { id: "lyricist",  label: "Lyricist & lyric lines", short: "Lyricist" },
  { id: "catalogue", label: "Catalogue knowledge",    short: "Catalogue" },
  { id: "nemesis",   label: "The words",              short: "Words" },
  { id: "challenges", label: "Challenges",             short: "Challenges" },
  { id: "albumFocus", label: "Album Focus",            short: "Album Focus" },
  { id: "custom",    label: "Custom mode",            short: "Custom" },
  { id: "guests",    label: "Guest shelf",            short: "Guests" },
  { id: "bonus",     label: "Bonus games",            short: "Bonus" },
  { id: "ruthless",  label: "Ruthless Game",          short: "Ruthless" },
  { id: "longhaul",  label: "The long haul",          short: "Long haul" },
  { id: "margins",   label: "In the margins",         short: "Margins" },
  { id: "mastery",   label: "Skills & Mastery",       short: "Mastery" },
];
/* The order a theme's locked charms are shown in, where the order they were written in splits a
   ladder: 89 games sat six places below 15, so an easy rung read as a hard one's afterthought.
   Each ladder is together here and climbs from its first rung. Only the themes that need it are
   listed, and a charm missing from its theme's list still shows, after the ones that are on it. */
export const ACH_THEME_ORDER = {
  perfect: ["streak-5", "streak-10", "beat-personal-best-score", "perfect-13", "perfect-13-no-hints-used",
    "perfect-13-no-home-album", "perfect-13-no-wrong-submissions", "perfect-13-all-one-album", "perfect-13-two-games-in-row", "win-ultra-10-correct",
    "perfect-13-hard", "perfect-13-ultra", "perfect-13-every-mode", "perfect-13-lyricist"],
  infinite: ["reach-round-13-infinite-from-scratch", "reach-round-22-infinite", "streak-10-on-last-life-infinite",
    "answer-30-songs-no-repeats-infinite", "reach-round-50-infinite", "reach-round-89-infinite"],
  challenges: ["defeat-first-challenge", "defeat-challenge-no-misses", "beat-first-dark-side",
    "beat-challenge-then-its-dark-side-next", "beat-dark-side-no-misses", "beat-5-dark-sides", "defeat-13-challenges", "defeat-every-challenge", "beat-every-dark-side"],
  albumFocus: ["beat-first-album-focus", "beat-album-on-its-birthday", "perfect-album-focus", "beat-all-12-album-focus", "perfect-album-focus-lyricist",
    "perfect-album-focus-ultra", "perfect-all-12-album-focus"],
  core: ["first-game-finished", "finish-game-a-friend-sent", "play-all-three-game-types", "finish-3-game-types-one-day", "finish-run-in-5-game-types",
    "finish-run-in-every-game-type", "play-every-required-mode", "play-easy-3-times-in-row", "win-every-difficulty",
    "play-first-dice-pick", "play-13-dice-picks", "earn-3-achievements-one-run", "earn-13-achievements",
    "earn-40-achievements", "earn-80-achievements", "earn-160-achievements", "earn-charm-in-every-theme", "complete-one-charm-theme",
    "complete-three-charm-themes", "earn-75-secret-achievements", "earn-every-other-achievement"],
  clock: ["finish-with-no-timeouts", "finish-no-timeouts-2-games-in-row", "answer-under-2s", "round-1-under-2s",
    "answer-under-1s-three-rounds-running", "average-under-3s-per-answer", "answer-all-13-rounds-under-3s",
    "perfect-13-every-answer-under-2s", "finish-without-timer-red-zone", "win-without-clock-dropping-below-half"],
  lyricist: ["finish-lyricist-game", "recall-lyric-line-word-perfect", "recall-5-lyric-lines-one-game",
    "recall-10-lyric-lines-word-perfect", "recall-50-lyric-lines-word-perfect", "recall-300-lyric-lines-word-perfect",
    "recall-1000-lyric-lines-word-perfect", "recall-whole-verse-word-perfect", "recall-whole-verse-every-page",
    "sing-10-minute-version-line", "sing-5-bridges-one-game", "score-10-lyricist-no-chorus", "win-fuzzy-lyric-match", "make-10-fuzzy-matches-one-lyricist-game"],
  longhaul: ["play-5-games", "play-15-games", "play-89-games", "play-all-seven-weekdays", "play-on-13-different-days",
    "play-in-every-month", "answer-500-rounds-correct-lifetime", "play-1989-rounds-lifetime",
    "answer-50-correct-in-a-row-across-games"],
  daily: ["first-daily-finished", "sing-10-pages-one-daily", "perfect-daily", "daily-streak-7", "daily-streak-30"],
  guests: ["score-7-on-guest", "admit-guest", "admit-guest-hard", "admit-guest-lyricist", "answer-every-song-by-one-guest",
    "admit-every-guest"],
  nemesis: ["answer-song-titled-the-prompt-word", "answer-5-songs-titled-the-prompt-word", "answer-word-missed-in-earlier-game",
    "answer-13-words-missed-before", "answer-nemesis-word", "answer-word-with-every-song-that-sings-it",
    "answer-20-words-with-every-song-that-sings-them", "answer-page-with-every-song-that-sings-it", "be-dealt-500-words"],
};
// One muted notebook hue per theme: the section marks and the by-theme breakdown bars.
/* TOKENS, not hexes, for the same reason ACH_FAMILY_COLORS below is: every one of these is
   written into a style attribute (--bead on a charm, --ach-theme on a recap name, --plate on
   a plate), and an inline custom property cannot be reached by any stylesheet rule. As the
   day hexes they were chosen against cream paper, and twelve of the eighteen came in under
   3:1 on the night sheet; "challenges" was --ink's day value at 1.04:1, which is a charm
   mark drawn in invisible ink. The night and high-contrast columns in styles.css are the
   same hues with their OKLab lightness moved until they clear the sheet, so nothing here has
   been re-picked; a theme added here needs a row in all four columns or it keeps the day hue
   on every page. */
export const ACH_GROUP_COLORS = {
  core:       "var(--ach-th-core)",
  perfect:    "var(--ach-th-perfect)",
  clock:      "var(--ach-th-clock)",
  misfires:   "var(--ach-th-misfires)",
  daily:      "var(--ach-th-daily)",
  infinite:   "var(--ach-th-infinite)",
  lyricist:   "var(--ach-th-lyricist)",
  catalogue:  "var(--ach-th-catalogue)",
  nemesis:    "var(--ach-th-nemesis)",
  challenges: "var(--ach-th-challenges)",
  albumFocus: "var(--ach-th-album-focus)",
  custom:     "var(--ach-th-custom)",
  guests:     "var(--ach-th-guests)",
  bonus:      "var(--ach-th-bonus)",
  ruthless:   "var(--ach-th-ruthless)",   // the Ruthless stamp's own rust, so the section mark matches the door in
  longhaul:   "var(--ach-th-longhaul)",
  margins:    "var(--ach-th-margins)",
  mastery:    "var(--ach-th-mastery)",
};

/* Families: one layer ABOVE the themes, so eighteen equal rows read as four groups of
   related ones. Nothing merges. A family is only a bag of theme ids, which means
   ACH_GROUPS stays the unit a charm belongs to and the unit the theme-completion charms
   (The Things That I Love, One Single Thread Of Gold, We Gather Stones) count: adding a
   family can never change what any of them cost.
   The split is by what the charm is priced in, not by which screen you were on: craft is
   how well you played, shelf is what you played, catalogue is what you know, and off the
   page is where you were sitting. A theme left out of every family here is not lost. See
   achFamilies() in app.js, which sweeps orphans into the last family rather than dropping
   them off the page. */
export const ACH_FAMILIES = [
  { id: "craft",     label: "The craft",     blurb: "how well you played",
    themes: ["core", "perfect", "clock", "misfires", "longhaul"] },
  { id: "shelf",     label: "The shelf",     blurb: "what you played",
    themes: ["daily", "infinite", "lyricist", "albumFocus", "custom", "guests", "bonus", "ruthless", "challenges"] },
  { id: "knowledge", label: "The catalogue", blurb: "what you know",
    themes: ["catalogue", "nemesis"] },
  { id: "offpage",   label: "Off the page",  blurb: "where you were sitting",
    themes: ["margins", "mastery"] },
];
// One hue per family, for the index tabs down the collection. Deliberately drawn from the
// middle of each family's own themes so a tab and the dots beneath it read as one run.
//
// TOKENS, not literals, and for the reason the other three inline palettes in this project
// were tokenised: these are written into a style attribute as --fam, and a custom property
// set inline cannot be overridden by any stylesheet rule, so a hex here is unthemeable by
// construction. As five hexes chosen for a cream page they came out at 2.14:1 to 2.64:1
// against the night sheet, four of the five tabs and every family heading under them. The
// four columns (day, night, and a high-contrast twin for each) live beside --red-pen in
// styles.css; a new family needs a row in all four or its tab silently keeps the day hue.
export const ACH_FAMILY_COLORS = {
  craft:     "var(--ach-fam-craft)",
  shelf:     "var(--ach-fam-shelf)",
  knowledge: "var(--ach-fam-knowledge)",
  offpage:   "var(--ach-fam-offpage)",
  // Not a family in ACH_FAMILIES: the trailing Secret section gets a tab of its own, and it
  // takes the plain ink of the masked charms rather than a hue that would hint at a theme.
  sealed:    "var(--ach-fam-sealed)",
};

// Membership: only the non-core ids are listed; everything else defaults to "core"
// (groupOf in app.js). Keeps this in sync without re-listing every achievement.
export const ACH_GROUP_OF = {
  "first-daily-finished": "daily", "perfect-daily": "daily", "daily-streak-7": "daily", "daily-streak-30": "daily",
  "reach-round-50-infinite": "infinite", "reach-round-22-infinite": "infinite",
  "lose-3-lives-first-4-rounds": "infinite", "reach-round-13-infinite-from-scratch": "infinite",
  "finish-lyricist-game": "lyricist", "recall-5-lyric-lines-one-game": "lyricist", "recall-lyric-line-word-perfect": "lyricist",
  "win-fuzzy-lyric-match": "lyricist", "make-10-fuzzy-matches-one-lyricist-game": "lyricist",
  "recall-10-lyric-lines-word-perfect": "lyricist", "recall-50-lyric-lines-word-perfect": "lyricist", "recall-300-lyric-lines-word-perfect": "lyricist",
  "recall-1000-lyric-lines-word-perfect": "lyricist", "recall-whole-verse-word-perfect": "lyricist", "recall-whole-verse-every-page": "lyricist", "sing-same-song-5-pages-one-game": "lyricist",
  "write-out-a-whole-song": "lyricist",
  "streak-3-same-album": "catalogue", "answer-page-era-colour-3-in-a-row": "catalogue", "score-nearly-every-studio-album-one-game": "catalogue", "answer-cardigan-betty-august-one-game": "catalogue",
  "streak-3-b-titles": "catalogue", "miss-1000-rounds-lifetime": "misfires", "answer-if-this-was-a-movie": "catalogue",
  "streak-3-rare-words-no-ultra": "catalogue", "answer-paris-for-somewhere": "catalogue", "answer-every-catalogue-song": "catalogue",
  /* The 2026-08-18 batch: every charm in it is a fact about the records, bar the two about a word that is a title. */
  "answer-song-titled-the-prompt-word": "nemesis", "answer-5-songs-titled-the-prompt-word": "nemesis",
  "answer-alternate-version-when-base-would-do": "catalogue", "answer-3-fifth-tracks-one-game": "catalogue",
  "answer-thirteenth-track-on-page-13": "catalogue", "answer-aoty-word-from-another-aoty-album": "catalogue",
  "answer-vault-track-for-tv-track-title": "catalogue", "answer-song-saying-word-20-times": "catalogue",
  "answer-song-with-word-in-first-line": "catalogue", "answer-song-with-word-in-last-line": "catalogue",
  "answer-shortest-and-longest-titles-one-game": "catalogue", "type-title-punctuation-exactly": "catalogue",
  "answer-title-starting-with-last-word-of-previous": "catalogue", "answer-karma-for-cat": "catalogue",
  "answer-gold-rush-for-folklore": "catalogue", "answer-way-back-home": "catalogue",
  "answer-begin-again-for-wednesday-on-a-wednesday": "margins", "answer-only-me-for-friday-on-a-friday-night": "margins",
  "submit-the-man-for-karma": "catalogue", "submit-speak-now-for-wedding": "catalogue",
  "submit-lwymmd-for-grave": "catalogue", "submit-wrong-song-from-same-titled-albums-record": "catalogue",
  "answer-word-with-every-song-that-sings-it": "nemesis", "answer-20-words-with-every-song-that-sings-them": "nemesis",
  "answer-page-with-every-song-that-sings-it": "nemesis",
  "answer-word-with-other-song-after-same-song-5-times-running": "nemesis",
  "defeat-first-challenge": "challenges", "defeat-every-challenge": "challenges", "defeat-13-challenges": "challenges",
  "defeat-challenge-no-misses": "challenges", "defeat-challenge-after-7-runs": "challenges",
  "defeat-impostor-flawlessly": "challenges", "fall-for-first-impostor": "challenges", "defeat-common-thread-every-line": "challenges",
  "beat-revolving-door-before-swap": "challenges", "win-home-invasion-clock-untouched": "challenges", "win-shrinking-timer-all-pages-under-10s": "challenges",
  "win-sea-of-songs-no-decoys": "challenges", "win-lyric-lover-all-lines-word-perfect": "challenges", "clear-double-trouble-all-13-two-songs-each": "challenges",
  "win-vanishing-word-all-answers-blind": "challenges", "win-deep-cut-all-correct-same-album": "challenges",
  "bank-press-your-luck-pot-5-pages-deep": "challenges", "win-insurance-no-shields-spent": "challenges", "win-confidence-wager-max-every-page": "challenges",
  "lose-insurance-page-1-shields-unspent": "challenges",
  "win-long-story-long-no-titles-banked": "challenges", "win-long-story-long-filling-target-early": "challenges",
  "beat-dark-side-no-misses": "challenges",
  /* Dark sides are a challenge's hard mode, so the three rungs of the dark ladder sit in
     Challenges beside the base ones rather than off in a section of their own. */
  "beat-first-dark-side": "challenges", "beat-5-dark-sides": "challenges", "beat-every-dark-side": "challenges",
  "beat-first-album-focus": "albumFocus", "beat-all-12-album-focus": "albumFocus", "perfect-album-focus": "albumFocus", "perfect-all-12-album-focus": "albumFocus",
  "perfect-album-focus-ultra": "albumFocus", "perfect-album-focus-lyricist": "albumFocus",
  "finish-first-custom-run": "custom", "keep-5-custom-presets": "custom", "reach-round-50-endless-custom": "custom", "perfect-custom-at-least-ultra": "custom",
  "admit-guest": "guests", "admit-guest-hard": "guests", "admit-guest-lyricist": "guests",
  "finish-first-bonus-run": "bonus", "play-every-bonus-game": "bonus", "clean-sweep-bonus-game": "bonus",
  "clean-sweep-every-bonus-game": "bonus", "keep-bonus-back-cover": "bonus", "sweep-spot-the-slip": "bonus",
  "sweep-name-that-song-one-line-each": "bonus", "sweep-sing-it-back-all-words-exact": "bonus", "name-redacted-song-no-strips-removed": "bonus",
  "take-rarest-only-here-card-all-10-pages": "bonus", "finish-then-what-unbroken-chain": "bonus", "take-commonest-only-here-card": "bonus", "name-a-joint-production": "bonus",
  "name-redacted-song-after-buying-all-strips": "bonus", "time-out-all-10-only-here-pages": "bonus", "finish-bonus-run-one-page-short-of-sweep": "bonus",
  "sweep-aaron-or-jack-with-a-joint-production": "bonus", "pick-a-then-what-line-from-the-wrong-verse": "bonus",
  "write-back-a-word-sung-only-once": "bonus", "name-wrong-song-off-the-right-record": "bonus",
  "miss-a-signs-page-after-its-title-was-spelled-out": "bonus",
  "write-out-an-album-with-no-wrong-guesses": "bonus", "write-out-an-album-at-under-two-seconds-a-track": "bonus", "write-out-the-longest-album": "bonus", "write-out-all-twelve-albums": "bonus",
  "sweep-running-order": "bonus", "name-running-order-page-with-half-the-clock-left": "bonus",
  "sweep-word-cloud": "bonus", "clear-every-spare-word-cloud-page": "bonus",
  "sweep-so-many-signs": "bonus", "sweep-so-many-signs-on-first-clues": "bonus",
  "sweep-the-capitals": "bonus", "name-a-one-word-capitals-message": "bonus",
  "sweep-who-held-the-pen": "bonus", "call-a-late-solo-credit": "bonus",
  "finish-nashville-run-with-no-wrong-calls": "bonus", "finish-nashville-run-below-zero": "bonus",
  "pass-last-nashville-page-to-finish-on-zero": "bonus",
  "clear-13-pages-in-an-endless-bonus-run": "bonus", "clear-25-pages-in-an-endless-bonus-run": "bonus",
  "end-an-endless-bonus-run-on-its-first-page": "bonus",
  "name-ruthless-page-off-one-word": "ruthless", "finish-ruthless-run-naming-all-ten": "ruthless",
  "finish-ruthless-run-with-no-wrong-guess": "ruthless", "every-ruthless-lens-best-under-90s": "ruthless",
  "every-ruthless-lens-best-under-60s": "ruthless", "every-ruthless-lens-best-under-45s": "ruthless",
  "give-up-a-page-and-still-beat-last-ruthless-run": "ruthless",
  "name-ruthless-page-just-after-its-title-appears": "ruthless",
  "flag-spot-the-slip-impostor-under-2s": "bonus",
  "unlock-mastery": "mastery", "reach-level-10-one-skill": "mastery", "wear-prestige-title": "mastery",
  "all-five-skills-level-8": "mastery", "cap-every-skill": "mastery", "reach-mastery-max-level": "mastery",
  "earn-ink-in-all-five-skills-one-run": "mastery", "wear-every-mastery-cosmetic-at-once": "mastery",
  "wear-blank-start-button": "mastery", "set-every-cosmetic-to-random": "mastery",
  "reach-round-89-infinite": "infinite",
  /* The words: every charm about the word on the page and not the song that answers it. The ones that beat you, the
     ones you have named every song for, and the ones that are a title. The id is still "nemesis", from when only the
     words you keep missing were here. */
  "answer-nemesis-word": "nemesis", "answer-word-missed-in-earlier-game": "nemesis",
  "miss-same-word-in-3-games": "nemesis",
  "be-dealt-500-words": "nemesis",
  /* The long haul: everything priced in days on the calendar or rounds on the clock rather than
     in one good run. Pulled out of The whole notebook, which used to hold nearly half the roster on its own. */
  "play-on-13-different-days": "longhaul",
  "play-in-every-month": "longhaul", "answer-500-rounds-correct-lifetime": "longhaul",
  "play-1989-rounds-lifetime": "longhaul", "play-89-games": "longhaul",
  /* The games-played ladder, whole. 5 and 15 sat in The whole notebook while 89 sat here, which read as two
     unrelated charms rather than three rungs of one. A game count is priced in runs on the clock, so all three belong here. */
  "play-5-games": "longhaul", "play-15-games": "longhaul",
  "answer-50-correct-in-a-row-across-games": "longhaul",
  /* Scores & streaks: the 13/13 board and the streaks that lead to it. A charm belongs here when
     the feat is "nothing dropped", whatever mode it was dropped in, so the mode-flavoured
     perfects (Ultra, Lyricist, one album) sit with their siblings rather than in their modes,
     where each would be the odd perfectionist out. */
  "perfect-13": "perfect", "perfect-13-hard": "perfect", "perfect-13-ultra": "perfect",
  "perfect-13-lyricist": "perfect", "perfect-13-every-mode": "perfect", "perfect-13-all-one-album": "perfect",
  "perfect-13-no-wrong-submissions": "perfect", "perfect-13-two-games-in-row": "perfect",
  "win-ultra-10-correct": "perfect", "beat-personal-best-score": "perfect",
  "perfect-13-no-hints-used": "perfect", "streak-5": "perfect", "streak-10": "perfect",
  /* Against the clock: everything priced in seconds. Both directions count, the sub-second
     answers and the deliberate crawls, because what they share is that the timer, not the
     song, is the thing being played. */
  "answer-under-2s": "clock", "round-1-under-2s": "clock", "answer-under-1s-left": "clock",
  "answer-3-pages-under-1s-left-one-game": "clock", "answer-with-a-hundredth-of-a-second-left": "clock",
  "average-under-3s-per-answer": "clock",
  "answer-all-13-rounds-under-3s": "clock", "answer-under-1s-three-rounds-running": "clock",
  "perfect-13-every-answer-under-2s": "clock", "win-without-clock-dropping-below-half": "clock",
  "finish-without-timer-red-zone": "clock", "answer-in-final-second-all-13-rounds": "clock",
  "win-with-every-answer-over-10s": "clock", "time-out-with-right-answer-typed": "clock",
  "type-nothing-until-2s-left-then-answer-right": "clock", "finish-with-no-timeouts": "clock",
  "finish-no-timeouts-2-games-in-row": "clock",
  /* The crossed-out lines: the charms you earn by getting it wrong, giving up, or repeating
     yourself. Nearly all of them are secret, so the section stays empty until the first one
     lands: recover-after-miss keeps it from being a theme with no visible way in. */
  "recover-after-miss-3-times-one-game": "misfires", "finish-on-5-streak-after-miss": "misfires", "score-zero": "misfires", "score-12": "misfires",
  "finish-with-no-answers": "misfires", "submit-same-wrong-answer-5-times-one-round": "misfires",
  "answer-13-wrong-having-typed-every-round": "misfires", "miss-round-after-every-hint": "misfires",
  "miss-only-first-and-last-round": "misfires",
  "submit-answer-in-all-caps": "misfires", "submit-prompt-word-as-answer": "misfires",
  "submit-title-answer-off-limits": "misfires",
  "submit-own-signature": "misfires", "submit-delicate-chant": "misfires", "submit-taylor-swift": "misfires",
  "submit-title-backwards": "misfires", "submit-guest-artist-song": "misfires", "submit-only-punctuation": "misfires",
  "submit-i-dont-know": "misfires", "submit-album-that-is-no-song": "misfires",
  "quit-round-1-before-typing": "misfires", "give-up-after-12-before-13": "misfires",
  "take-first-suggestion-all-13-rounds": "misfires", "answer-same-song-twice-in-row": "misfires",
  "answer-same-song-3-times-one-game": "misfires", "same-final-score-3-games-in-row": "misfires",
  "answer-right-with-song-given-wrongly-earlier": "misfires", "score-zero-then-perfect-13-next-game": "misfires",
  /* In the margins: everything earned off the answer line. The eggs and props you have to go
     looking for, the keepsakes, and the coincidences of clock and calendar: a charm here is
     about when or where you were sitting, never how well you played. */
  "tap-every-page-mark": "margins",
  "find-404-page": "margins", "throw-dice-13-times-without-playing": "margins",
  "tap-same-secret-charm-13-times": "margins", "visit-every-graveyard-plot": "margins",
  "flip-day-and-night-13-times": "margins", "search-word-she-never-sang": "margins", "read-whole-glossary": "margins",
  "type-reputation-tv": "margins", "open-settings-menu": "margins",
  "save-first-bracelet-keepsake": "margins", "find-every-polaroid-keepsake": "margins",
  "play-word-from-searcher": "margins", "play-between-midnight-and-1am": "margins",
  "play-whole-game-in-3am-hour": "margins",
  "answer-rain-on-monday": "margins", "answer-august-in-august": "margins",
  "score-7-on-the-7th": "margins", "play-at-1313-on-the-13th": "margins",
  "play-on-taylors-birthday": "margins", "play-all-seven-weekdays": "longhaul",
  // The charms review's new ones.
  "score-7-on-guest": "guests",
  "admit-every-guest": "guests",
  "answer-every-song-by-one-guest": "guests",
  "answer-every-song-on-one-album": "catalogue",
  "answer-every-vault-song": "catalogue",
  "answer-unreleased-song": "catalogue",
  "spell-swift-with-5-titles": "catalogue",
  "answer-number-song-on-its-own-page": "catalogue",
  "answer-3-tracks-in-album-order": "catalogue",
  "answer-5-titles-with-names-one-game": "catalogue",
  "answer-3-pages-with-initials-one-game": "catalogue",
  "type-taylors-version-after-title": "catalogue",
  "answer-london-boy-then-so-long-london": "catalogue",
  "type-thank-you-aimee-capitals": "catalogue",
  "sing-5-bridges-one-game": "lyricist",
  "sing-10-minute-version-line": "lyricist",
  "score-10-lyricist-no-chorus": "lyricist",
  "sing-10-pages-one-daily": "daily",
  "streak-10-on-last-life-infinite": "infinite",
  "answer-30-songs-no-repeats-infinite": "infinite",
  "answer-13-words-missed-before": "nemesis",
  "perfect-13-no-home-album": "perfect",
  "beat-album-on-its-birthday": "albumFocus",
  "sing-both-words-in-one-line": "challenges",
  "close-the-chain": "challenges",
  "win-its-a-clock-with-clock-full": "challenges",
  "win-confidence-wager-after-losing-every-bead": "challenges",
  "win-one-of-a-kind-first-page-first-guess": "challenges",
  "fill-name-three-page-from-one-album": "challenges",
  "beat-challenge-then-its-dark-side-next": "challenges",
  "answer-never-ever-twice-one-game": "misfires",
  "type-right-answer-then-send-wrong": "misfires",
  "two-scores-add-up-to-13": "misfires",
  "score-1": "misfires",
  "answer-christmas-song-in-january": "margins",
  "answer-song-on-the-date-it-names": "margins",
  "play-on-friday-the-13th": "margins",
};

/* ---------- Easter-egg art ---------- */
export const PEN_SVG = {
  // A feather quill: a barbed plume, a bare curved rachis, and a sharpened cut nib.
  quill: `<svg viewBox="0 0 24 24"><g transform="rotate(-45 12 12)"><path class="vane" d="M8.4 12 Q14 4.6 21 6.9 Q15.2 9.9 9.6 12.7 Z"/><g class="barb"><path d="M10.6 11.2 L12.1 8.4"/><path d="M12.8 10.6 L14.4 7.6"/><path d="M15 9.9 L16.6 7.2"/><path d="M17.4 9.2 L18.9 7"/></g><path class="spine" d="M2.7 12.7 Q9 12.2 21 6.9"/><path class="tip" d="M2.1 13 L4.5 12.05 L4.7 13.25 Z"/><path class="slit" d="M2.9 12.85 L4 12.45"/></g></svg>`,
  // A fountain pen: barrel, gold trim band, leaf-shaped nib with slit + breather hole, pocket clip.
  fountain: `<svg viewBox="0 0 24 24"><g transform="rotate(-45 12 12)"><path class="barrel" d="M8 10.2 H20 Q21.6 10.2 21.6 12 Q21.6 13.8 20 13.8 H8 Z"/><path class="barrel" d="M8 10.5 L6.4 11.1 L6.4 12.9 L8 13.5 Z"/><path class="nib" d="M2.3 12 Q4.2 10.7 6.3 10.7 L6.3 13.3 Q4.2 13.3 2.3 12 Z"/><path class="slit" d="M2.9 12 H5.5"/><circle class="hole" cx="5.5" cy="12" r="0.55"/><rect class="band" x="7.5" y="10.2" width="1.1" height="3.6" rx="0.3"/><path class="barrel" d="M16.4 10.3 Q18.4 9.2 19.2 10 Q19.6 10.6 18.6 11.1 L17.4 11.1 Z"/></g></svg>`,
  // A sleek gel pen: barrel, conical metal tip, gold grip + end cap, with glints of glitter.
  glitter: `<svg viewBox="0 0 24 24"><g transform="rotate(-45 12 12)"><path class="barrel" d="M8 10 H20 Q22 10 22 12 Q22 14 20 14 H8 Z"/><rect class="grip" x="6" y="10.2" width="2.4" height="3.6" rx="0.4"/><path class="tip" d="M6 10.4 L3 11.6 Q2.3 12 3 12.4 L6 13.6 Z"/><circle class="glitter-spark" cx="2.7" cy="12" r="0.6"/><rect class="band" x="19" y="10" width="1.6" height="4" rx="0.6"/></g><g class="glitter-spark"><path d="M5 6 l0.5 1.4 1.4 0.5 -1.4 0.5 -0.5 1.4 -0.5 -1.4 -1.4 -0.5 1.4 -0.5 z"/><path d="M18 17 l0.4 1.1 1.1 0.4 -1.1 0.4 -0.4 1.1 -0.4 -1.1 -1.1 -0.4 1.1 -0.4 z"/><circle cx="11" cy="5.5" r="0.7"/><circle cx="16" cy="19" r="0.6"/></g></svg>`,
};

export const STAR_SVG = `<svg viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="currentColor" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
// The twinkle, likewise one drawing: four arms of four lengths, pinched off-centre, never the
// mirror-perfect compass rose it used to be.
export const SPARKLE_PATH = "M12.4 1.2 Q13.4 9.4 22.6 11.4 Q13.8 13.2 11.6 22.8 Q10.6 14 1.6 12.6 Q10.8 10.2 12.4 1.2 Z";
export const SPARKLE_SVG = `<svg viewBox="0 0 24 24"><path d="${SPARKLE_PATH}" fill="currentColor"/></svg>`;

// Yes, whale! A whale's tail surfacing from behind the top edge of the notebook
// (see surfaceWhale in app.js): a thick stalk leaning out of the water and two long
// pointed flukes in a lopsided Y, one sweeping up and one reaching out sideways.
// Same slate-and-spray palette as the "yes, whale!" polaroid so the keepsake reads
// as a photo of this exact visitor. How long it treads water is
// WHALE_SURFACE_MS, 13 seconds, of course.
export const WHALE_SURFACE_MS = 13000;
export const WHALE_TAIL_SVG = `<svg viewBox="0 0 100 100" role="img"><title>A whale's tail flukes rising from behind the page</title>
  <path d="M10 100 C14 88 22 76 31 66 C33.5 63 35 60.5 35.5 58 C31 49 30.5 38 34.5 28 C37.5 19.5 42 11 47.5 3 C52.5 10.5 56 20 56.3 30 C56.5 36 56 41 55 45 C61 41.5 69 41.5 77 44.5 C84 47 90 49.5 96.5 50 C91.5 57 84 64.5 73 66.5 C64 68 55.5 65.5 49 62 C43 73 39 86 37 100 Z" fill="#27384a"/>
  <path d="M19 95 C23 83 30 72 39.5 62 M40.5 46 C38.5 36 40.5 24 46 13 M60 53.5 C69 51.5 79 52.5 89 54" stroke="#3d5166" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>
  <g fill="#dfe7ec"><circle cx="46" cy="22" r=".9"/><circle cx="50" cy="31" r=".75"/><circle cx="45" cy="38" r=".8"/><circle cx="52" cy="17" r=".55"/><circle cx="66" cy="50" r=".85"/><circle cx="75" cy="56" r=".7"/><circle cx="85" cy="53" r=".9"/><circle cx="71" cy="47" r=".6"/><circle cx="80" cy="59" r=".55"/></g>
  <g fill="#6d94a8"><path d="M30 10 q1.7 2.8 0 4.3 q-1.7 -1.5 0 -4.3 z"/><path d="M86 32 q1.6 2.6 0 4 q-1.6 -1.4 0 -4 z"/><path d="M64 26 q1.4 2.3 0 3.6 q-1.4 -1.3 0 -3.6 z"/><circle cx="24" cy="24" r="1.2"/><circle cx="94" cy="40" r="1.1"/></g>
</svg>`;
export const WHALE_SPLASH_SVG = `<svg viewBox="0 0 120 60" aria-hidden="true">
  <g fill="#6d94a8"><circle cx="18" cy="28" r="3"/><circle cx="38" cy="13" r="2.4"/><circle cx="60" cy="7" r="3.2"/><circle cx="82" cy="13" r="2.4"/><circle cx="102" cy="28" r="3"/><circle cx="28" cy="42" r="2"/><circle cx="92" cy="42" r="2"/></g>
  <g fill="#9fb8c4"><circle cx="48" cy="21" r="1.6"/><circle cx="72" cy="21" r="1.6"/><circle cx="60" cy="35" r="1.8"/><circle cx="12" cy="16" r="1.3"/><circle cx="108" cy="16" r="1.3"/></g>
</svg>`;

// Message in a bottle: a corked sea-glass bottle with a rolled note inside,
// drifting out from behind the SIDE edge of the notebook (see surfaceBottle in
// app.js) and bobbing on a little wake for BOTTLE_SURFACE_MS before floating back.
// Catch it with a click and the cork pops, the note unrolls, and a real Taylor
// liner-note secret message (from secret-messages.json, lazy-loaded on first
// surface) is revealed with its song + album. Sea-glass + kraft-cork palette so it
// sits on the desk like the whale does, no album art. Lies horizontal, cork pointing
// outward (right); the wrapper flips it with scaleX when it surfaces on the left edge.
// The outline is inked as separate strokes rather than one stroked silhouette, so the
// pen can run heavy round the base and lighten off through the shoulder and neck; the
// weights step down in small increments and overlap, because a big jump between two
// neighbouring strokes reads as a joint rather than as a hand easing off. The bottle
// is genuinely OPEN at the lip: a rim of glass with the bore going through it, and
// the cork is a stepped object seated in that bore, its shank covered by the wash of
// neck glass painted back over it. It is its own `.bottle-cork` group, so the caught
// state can draw it out of the mouth and leave the hole behind.
export const BOTTLE_SURFACE_MS = 13000;
export const BOTTLE_SVG = `<svg viewBox="0 0 132 64" role="img"><title>A corked glass bottle with a rolled note inside, bobbing beside the page</title>
  <!-- the rolled note, seen through the glass: a paper tube with the near end open on
       its spiral, the far end in shadow, and one seam where the roll stops wrapping -->
  <g transform="rotate(-1.6 43 32.4)">
    <path d="M19.2 22.3 C36 21.7 52 21.8 68.2 22.2 L68 42.6 C51.6 43.1 35.4 43.2 19 42.5 Z" fill="#f3e8ca"/>
    <ellipse cx="19.2" cy="32.4" rx="3.5" ry="10.2" fill="#ddcb9c"/>
    <path d="M57.8 22.6 C57 28.2 57.1 36.6 58 42.3" fill="none" stroke="#c9b381" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
    <g stroke="#96814f" stroke-linecap="round" fill="none">
      <path d="M25.4 26.6 q2.4 -1.1 4.6 0 t4.4 0 t4.6 0 t4.4 0 t4.2 0" stroke-width="1.25" opacity=".74"/>
      <path d="M23.6 31.4 q2.2 -1 4.4 0 t4.6 0 t4.4 0 t4.6 0 t4.4 0 t4.4 0" stroke-width="1" opacity=".66"/>
      <path d="M26 36.2 q2.6 -1.1 5 0 t4.6 0 t4.8 0 t4.2 0" stroke-width="1.2" opacity=".7"/>
      <path d="M24.2 40 q2.2 -0.9 4.4 0 t4.6 0 t4.2 0" stroke-width="0.9" opacity=".56"/>
  </g>
  <ellipse cx="68.1" cy="32.4" rx="3.8" ry="10.3" fill="#faf3de"/>
  <ellipse cx="68.6" cy="32.5" rx="1.5" ry="4.2" fill="#d5c194"/>
  <path d="M69.8 23.4 C66.4 26.4 65.9 30.6 68.2 32.2" fill="none" stroke="#c3ad7c" stroke-width="1.05" stroke-linecap="round"/>
  </g>

  <!-- the glass itself: one sea-glass wash, then the outline inked in separate strokes
       so the pen runs heavy round the base and lightens off through the neck. The
       weights step down in small increments and each stroke starts a few units back
       inside the one before it, so the change of pressure reads as a hand easing off
       rather than as a joint between two different pens. -->
  <path d="M16.4 10.8 C43 10.2 62 10.4 77.4 10.7 C86.6 10.9 92.6 15.4 95.2 23.2 Q95.7 24.2 97.1 24.3
           L108.3 24.2 L108.5 22.3 L112.4 22.4 L112.4 41.7 L108.2 41.8 L108.4 39.5
           L97 39.4 Q95.6 39.5 95.1 40.5 C92.2 48.5 86.2 53.3 77.2 53.5 C60 53.9 40 53.8 16.2 53.2
           C9.5 53 4.7 49 4.9 42.5 L5.1 21.8 C5.2 15.2 9.8 11 16.4 10.8 Z" fill="#9cc0b0" fill-opacity=".38"/>
  <g fill="none" stroke="#6f9a88" stroke-linecap="round" stroke-linejoin="round">
    <path d="M17.8 10.88 C10.8 11.05 5.2 15.3 5.1 21.9 L4.9 42.5 C4.7 49 9.4 52.95 15.8 53.16 C22.4 53.38 29 53.52 36 53.62" stroke-width="2.62"/>
    <path d="M32 53.58 C39.4 53.68 46.6 53.75 53.6 53.78" stroke-width="2.42"/>
    <path d="M49.6 53.77 C57 53.82 64 53.81 70.2 53.73" stroke-width="2.24"/>
    <path d="M66.6 53.76 C71.8 53.72 76.2 53.63 80.6 53.44" stroke-width="2.06"/>
    <path d="M17.6 10.85 C24.4 10.63 31.4 10.52 38.8 10.48" stroke-width="2.5"/>
    <path d="M35 10.49 C43 10.45 51 10.46 58.8 10.51" stroke-width="2.32"/>
    <path d="M55 10.48 C62 10.53 69 10.59 76 10.66" stroke-width="2.16"/>
    <path d="M72.6 10.62 C84 10.76 91 14.6 93.8 21.6 Q94.8 24 97.1 24.3 L103.4 24.24" stroke-width="2"/>
    <path d="M77.4 53.5 C86.6 53.24 92.2 48.4 95.1 40.5 Q95.6 39.5 97 39.4 L103.2 39.44" stroke-width="1.94"/>
    <path d="M100 24.26 L108.3 24.2 L108.5 22.3 L112.3 22.38" stroke-width="1.86"/>
    <path d="M100 39.42 L108.4 39.5 L108.2 41.8 L112.3 41.72" stroke-width="1.8"/>
  </g>
  <!-- the mouth. The bottle is OPEN at this end: the lip is a ring of glass with the
       bore going through it, and that is the hole the cork below is seated in. When
       the cork works free the dark of the bore is what is left behind. -->
  <ellipse cx="112.4" cy="32.05" rx="2.45" ry="9.72" fill="#8fb6a5" fill-opacity=".62"/>
  <ellipse cx="112.9" cy="32.05" rx="1.35" ry="7.1" fill="#33564a" fill-opacity=".88"/>
  <path d="M112.4 22.33 C114.2 24.5 114.85 28.1 114.85 32.05 C114.85 36 114.2 39.6 112.4 41.77"
        fill="none" stroke="#6f9a88" stroke-width="1.72" stroke-linecap="round"/>
  <ellipse cx="112.9" cy="32.05" rx="1.3" ry="7.1" fill="none" stroke="#6f9a88" stroke-width="0.8" opacity=".55"/>
  <!-- thickness in the base wall, and the shadow gathering under the shoulder -->
  <path d="M11.4 19.4 C9.1 25.6 9 39.4 11.1 45.4" fill="none" stroke="#6f9a88" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>
  <path d="M79.8 50.2 C86.4 49.3 90.6 44.9 92.9 38.4" fill="none" stroke="#6f9a88" stroke-width="1.4" stroke-linecap="round" opacity=".34"/>
  <!-- bubbles caught in the pour, only where the glass stands empty -->
  <g fill="#f2faf5" opacity=".7"><circle cx="12.9" cy="27.6" r="1.55"/><circle cx="15.4" cy="36.6" r="1"/><circle cx="12.1" cy="42.4" r="0.75"/><circle cx="85.8" cy="20.8" r="1.2"/><circle cx="89.6" cy="29.4" r="0.85"/><circle cx="74.4" cy="15.6" r="0.9"/></g>
  <!-- highlights -->
  <path d="M15.4 16.2 C10.4 19.2 9 26.2 9.4 32.6" fill="none" stroke="#ffffff" stroke-width="3.1" stroke-linecap="round" opacity=".45"/>
  <path d="M83 15.2 C87.4 16.5 90.4 19.2 92.2 22.4" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".32"/>
  <path d="M27 49.4 C36 50.1 47 50.2 56.4 49.8" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" opacity=".22"/>

  <!-- the cork: a kraft barrel grained across its outer half, stepping down to the
       shank that plugs the bore. Head and shank are inked the same, because they are
       one object; what sells the shank as being INSIDE the bottle is the wash of
       neck glass laid back over it below, which the cork slides out from under. -->
  <g class="bottle-cork">
    <path d="M108.4 25.9 C107 25.9 106.5 26.7 106.5 27.8 L106.5 36.3 C106.5 37.4 107 38.2 108.4 38.2
             L114.6 38.2 L114.6 25.9 Z" fill="#b9834a" stroke="#8f6231" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M113.4 24.5 C117.3 23.1 122.7 22.9 126.3 24.1 C127.3 24.5 127.4 39.7 126.4 40.1
             C122.7 41.3 117.1 41.1 113.3 39.7 C112.3 39.3 112.3 24.9 113.4 24.5 Z"
          fill="#c8925a" stroke="#8f6231" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M113.4 24.5 C114.4 24.15 115.6 23.95 116.6 23.85 C117.5 24.65 117.4 39.6 116.5 40.3
             C115.4 40.2 114.2 40 113.3 39.7 C112.3 39.3 112.3 24.9 113.4 24.5 Z"
          fill="#a9743c" opacity=".5"/>
    <g stroke="#8f6231" stroke-width="1" stroke-linecap="round" fill="none" opacity=".5">
      <path d="M119.8 27.6 C121.2 27.4 122.8 27.5 124 27.8"/>
      <path d="M119.1 32.4 C121 32.2 122.4 32.3 124.7 32.6"/>
      <path d="M120.6 37 C121.8 36.9 123 37 123.8 37.1"/>
    </g>
  </g>
  <!-- the neck's own glass, laid back over whatever is inside it -->
  <path d="M97.4 24.9 L112.5 24.9 L112.5 39 L97.4 39 Z" fill="#9cc0b0" fill-opacity=".42"/>
  <path d="M99.6 27 C104 26.4 108 26.5 110.4 27" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity=".26"/>
</svg>`;
// A gentle wake the bottle rides on: two nested waves beneath it plus a pair of far
// crests above, sea tint. Every bump is its own width and height: an evenly repeated
// t-command swell reads as clip art next to the hand-drawn doodles.
export const BOTTLE_WAVE_SVG = `<svg viewBox="0 0 140 24" aria-hidden="true">
  <path d="M18.4 5 q5.6 -3.6 10.6 -0.2 M95.6 4.4 q5 -3.2 9.8 0.2" fill="none" stroke="#a6c3cd" stroke-width="1.6" stroke-linecap="round" opacity=".38"/>
  <path d="M2.6 10.4 q6.2 -6.2 12.4 -0.4 q6.6 5.6 13.6 0.2 q7 -5.4 12.8 0.6 q6.2 6 13.4 -0.4 q7.2 -5.8 13.4 0.4 q6.4 5.8 13.8 -0.6 q6.8 -5.2 12.6 0.4 q7 5.6 13.6 -0.2 q6.6 -5.6 13 0.6 q6.4 5.4 13.2 -0.4"
        fill="none" stroke="#7fa8b6" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
  <path d="M7.8 18.2 q7.4 -5.4 14.2 0.4 q7 5 14 -0.4 q7.4 -5 13.4 0.6 q6.8 5.4 14.4 -0.4 q7.6 -5 14 0.4 q7 5.2 13.8 -0.6 q7.2 -4.8 13.6 0.4 q7 5 14.2 -0.4 q7.4 -4.8 13.6 0.6"
        fill="none" stroke="#a6c3cd" stroke-width="2" stroke-linecap="round" opacity=".55"/>
</svg>`;

/* ---------- Glossary ----------
   The notebook has invented a lot of nouns, and a player meets each one mid-flow with nothing
   to look it up in. This is the ONE place a term is defined. It is a source, not a second
   description: the glossary page renders these entries, and the surfaces that use a term pull
   their tooltip from the same row (see glossaryDefn in app.js). If you rename a mechanic or
   retune what a word means, this array is the edit, and every surface follows.

   `seen` is a gate key, not a condition: config stays free of live state, and app.js maps the
   key to a predicate over the player's notebook (GLOSSARY_GATES). Its job is only to keep the
   page from spoiling what the player has not met yet, so a term that names a thing already on
   the front page is "always" and one that names a thing you have to earn your way to names a
   flag. Gate on the CHEAPEST honest flag: one boolean the notebook already stores, never a
   re-derivation of another system's unlock logic.

   `also` cross-links sibling terms. It carries the distinctions the game leans on hardest and
   never states anywhere: a charm is not a trinket is not a sticker, and nothing on a surface
   says so. Those three rows are the reason this page exists.

   A word with two meanings gives `defn` as an array, one sense per entry, the way a dictionary
   numbers them. Tooltips read the senses run together.

   Stored alphabetically so this array can be read as the reference itself. */
export const GLOSSARY = [
  { term: "bead", slug: "bead", seen: "always", also: ["bracelet", "challenge"],
    defn: ["One per page on the bracelet, in the colour of that page's album.",
      "On the risk challenges, beads are your score: a run pays them out, a wrong page takes them back, and banking them is what makes them yours."] },
  { term: "bonus game", slug: "bonus-game", seen: "always", also: ["run"],
    defn: "A short game on its own shelf, played for its own best score. A bonus run never counts toward your records, stats, or streaks in the main game." },
  { term: "bracelet", slug: "bracelet", seen: "always", also: ["bead", "trinket", "charm"],
    defn: "Your run, as a strand of beads. Each page threads one bead, and every page you name hangs a trinket from it. Charms are not kept on the bracelet." },
  { term: "challenge", slug: "challenge", seen: "always", also: ["token", "tape", "dark-side"],
    defn: "A run with the rules of the game bent. Challenges are sandboxed: they keep their own records and never touch your ordinary stats." },
  { term: "charm", slug: "charm", seen: "always", also: ["sticker", "trinket"],
    defn: "An achievement. Charms are for performance, doing something well or doing something hard, and they're kept on the charms page, not on the bracelet." },
  { term: "dark side", slug: "dark-side", seen: "challengeDefeated", also: ["challenge"],
    defn: "A harder version of the same challenge. Beat the ordinary one to open it. Its scores are kept separately." },
  { term: "era", slug: "era", seen: "always", also: ["ink"],
    defn: "An album, worn as colour and mood. Eras tint the desk during a run; they never show album art." },
  { term: "guest", slug: "guest", seen: "always", also: ["run"],
    defn: "Another artist's catalogue, played as its own thing on its own shelf. A guest's songs are never mixed into Taylor's pool." },
  { term: "hint", slug: "hint", seen: "always", also: ["suggestion"],
    defn: "Help you ask for, a step at a time, on the modes that allow it. Each step gives away a little more. Not the same as a suggestion, which turns up on its own." },
  { term: "ink", slug: "ink", seen: "albumBeaten", also: ["era"],
    defn: "The colour the word Song is written in, in the title at the top. It starts out gold. Beat an album in Album Focus and you can write it in that album's ink." },
  { term: "keepsake", slug: "keepsake", seen: "always", also: ["polaroid", "sticker"],
    defn: "The drawer, not the things in it. Keepsakes is where the collections that aren't charms are kept." },
  { term: "mastery", slug: "mastery", seen: "always", also: ["skill", "trinket"],
    defn: `The reward ladder your five skills climb together. Until it opens, its count is your five skill levels added up, and it opens at ${MASTERY_GATE}. It's what unlocks the things you get to choose: your tape, your paper, your trinket, your title.` },
  { term: "page", slug: "page", seen: "always", also: ["run"],
    defn: "One word, and your answer to it. The whole game is counted in pages: a run is usually thirteen, and your score is how many you named." },
  { term: "page mark", slug: "page-mark", seen: "always", also: ["rule-mark"],
    defn: "The small inked doodle beside the handwritten title of every inside page. It says which page you are on, and it kicks if you poke it." },
  { term: "polaroid", slug: "polaroid", seen: "polaroidFound", also: ["keepsake"],
    defn: "A photograph pegged up inside the keepsakes drawer. It develops when you find it, not when you score well." },
  { term: "rarity stamp", slug: "rarity-stamp", seen: "always", also: ["page", "rule-mark"],
    defn: "Pressed beside a word that very few songs sing. RARE FIND is five songs or fewer, SCARCE is two, and ONE OF ONE is one." },
  { term: "rule mark", slug: "rule-mark", seen: "always", also: ["page-mark", "challenge"],
    defn: "The five small icons that set out a page's terms before you play: the clock, suggestions, hints, which words can come up, and how you're allowed to answer. A crossed-out mark means that one is off here." },
  { term: "run", slug: "run", seen: "always", also: ["page", "take"],
    defn: "One whole game, from the first page to the results." },
  { term: "run stamp", slug: "run-stamp", seen: "always", also: ["run"],
    // The conditions restate RUN_STORIES in app.js (and its STORY_ numbers); retune one there and
    // this row has to follow. ON REPEAT goes unlisted: it shares its feat with a secret charm.
    defn: "A word pressed in red on the results when a run had a shape worth noticing. CLEAN COPY: every page named, with no misses and no help. COMEBACK: three pages missed or more, then the last five right. FROM MEMORY: three or more pages answered by singing a lyric line when the title would have done. Where only lyric lines are taken, the stamps are about the singing instead: WHOLE VERSE, WORD PERFECT, FULL SETLIST for lines from eight albums, LATE CUE for lines landed at the last second, and one more to find. Most runs get none." },
  { term: "section", slug: "section", seen: "ruthlessPlayed", also: ["run"],
    defn: "In the Ruthless Game, where each song starts: from the top, or at one named part of it. Each section keeps its own best time." },
  { term: "skill", slug: "skill", seen: "always", also: ["mastery"],
    defn: "One of five kinds of progress that grow from how you play rather than what you score: Instinct, Quick Pen, By Heart, The Long Game, and Discography. Together they feed Mastery." },
  { term: "sticker", slug: "sticker", seen: "stickerEarned", also: ["charm", "keepsake"],
    defn: "A die-cut collectible, stuck to the closed cover of the notebook. Some are for noticing things, and some are for playing well. Once stuck, a sticker never moves." },
  { term: "suggestion", slug: "suggestion", seen: "always", also: ["hint"],
    defn: "The list of matching titles that drops down as you type, on the modes that allow it. It costs nothing and you never ask for it, which is what makes it not a hint." },
  { term: "take", slug: "take", seen: "always", also: ["run"],
    defn: "One finished run, as the records page writes it down. Every take is numbered from your very first, and the one that still holds a record is circled in red." },
  { term: "tape", slug: "tape", seen: "always", also: ["challenge"],
    defn: "How hard a challenge is. The four tapes on the challenges page run from easy to brutal, and each card wears one to four. A tape with its two tabs snapped off has been won clean." },
  { term: "token", slug: "token", seen: "always", also: ["challenge"],
    defn: "What unlocks a challenge. You start with one and earn another each time you beat a new challenge. If you finish seven runs of one you unlocked and still can't beat it, you can hand it back for its token." },
  { term: "trinket", slug: "trinket", seen: "always", also: ["bracelet", "charm"],
    defn: "The little dangle hung from the bead of every page you name. It starts out as a star, Mastery lets you pick another, and a few pages earn a special one of their own." },
  { term: "verse bonus", slug: "verse-bonus", seen: "always", also: ["page", "run"],
    defn: "Extra points for answering with the lyric line instead of the title. The more of the line you write, the bigger it is. It's counted on its own, never in your score, and keeps its own best on the records page." },
  { term: "wax seal", slug: "wax-seal", seen: "always", also: ["challenge"],
    defn: "The wax pressed onto each challenge card. Faded is still locked, red is still to beat, grey with a red edge is beaten, and violet means its dark side is beaten too. Black with a gold rim is won clean: its hardest side, without missing a page." },
  { term: "won clean", slug: "won-clean", seen: "challengeDefeated", also: ["challenge", "dark-side", "wax-seal"],
    defn: "A challenge beaten without missing a single page. If it has a dark side, that's the side you have to win clean." },
];

/* ---------- The graveyard ----------
   Features this notebook used to have and does not any more, one plot each. Reached from the
   last How to play card and from /graveyard, and from nowhere else: it is a page for a reader
   who went looking, not a notice board.

   What earns a plot is a DECISION, not a deletion. A thing belongs here when it was removed on
   purpose and there is no plan to bring it back, which is why an online leaderboard is not here
   (turned down before it was ever built, so there was nothing to bury) and why nothing secret is,
   since an easter egg written down on a public page has been spent rather than retired.

   Each row is two beats, and the order matters: `was` is what the player had, in the present
   tense they had it in, and `why` is the argument that ended it. There is deliberately no line
   for the charms that went into the ground alongside a plot: the reader arrives fresh, and a
   charm they never earned is a lyric naming a prize they never saw. `born`/`died` are written "4 July 2026", which the page both
   prints and counts from (graveLife, graveLasted). The ORDER is kept by hand: plots run in burial order, oldest death first, and a new grave goes
   at the end. Two deaths on one day keep the order they were dug in.

   Words wrapped in *asterisks* print in italics (album and game names, the odd stressed word);
   everything else is escaped as plain text. */
export const GRAVEYARD = [
  {
    id: "hof",
    name: "The Hall of Fame",
    born: "13 June 2026", died: "17 June 2026",
    icon: "hof",
    was: `It was a leaderboard on the front page. Sabrina Carpenter was at the top with a perfect ` +
      `13, one ahead of Taylor Swift, and if you beat somebody on it, you got to sign your own ` +
      `name to the list.`,
    why: `I made all of it up. Sabrina has never played this game (as far as I know). The names were ` +
      `typed in by hand and they were the same for everybody, so it looked like an online ` +
      `leaderboard when there was NOTHING online about it. Also, 13 is the highest score there ` +
      `is, so the best you could ever do was tie with her. Now the only person you have to beat ` +
      `is yourself, and those scores are real.`,
  },
  {
    id: "sacrifice",
    name: "Sacrificing charms",
    born: "22 June 2026", died: "13 July 2026",
    icon: "sacrifice",
    was: `You could permanently give up a charm you had earned and receive a challenge token in ` +
      `return.`,
    why: `It was designed to help players who had run out of tokens keep unlocking challenges. But it ` +
      `made challenge tokens abundant all of a sudden, especially with so many charms in the game. ` +
      `At that point, why have tokens at all? Why not just have every challenge unlocked from the ` +
      `start? Also, a collection you can *spend* is REALLY weird, because then it stops being a ` +
      `collection. The challenge tokens stayed, but now you only get them by beating a challenge for ` +
      `the first time or by playing one seven times without beating it and handing it back.`,
  },
  {
    id: "study",
    name: "Study mode",
    born: "4 July 2026", died: "24 July 2026",
    icon: "study",
    was: `It was a review deck. It would put the words you kept missing into boxes and feed them back ` +
      `to you on a schedule until they stuck.`,
    why: `It worked, but it was like stepping away from your game to do homework. No one wants that. ` +
      `It is NOT coming back.`,
  },
  {
    id: "string",
    name: "Invisible String",
    born: "1 August 2026", died: "4 August 2026",
    icon: "string",
    was: `It was a bonus game with five lyric lines on the left and five songs on the right, and you ` +
      `had to thread each line to its song.`,
    why: `It was BORING. End of story. Alright, to be fair, that's not the full truth. It was a little ` +
      `interesting, but a few problems plagued it, and in the end they got it removed altogether. ` +
      `It was basically *Name That Song* with no feedback and the answers handed to you. Holding ` +
      `back the reveal until you had answered all five meant that by the end you had forgotten ` +
      `which ones you weren't sure about. But revealing any earlier would make the rest easier and ` +
      `ruin the game. Also, by the fourth pair, it solved itself, which made it way less ` +
      `satisfying. It had to go.`,
  },
  {
    id: "adaptive",
    name: "Adaptive mode",
    born: "25 June 2026", died: "13 August 2026",
    icon: "adaptive",
    was: `It was a run type where the words got rarer if you did well and easier again when you ` +
      `started slipping.`,
    why: `It really wasn't a game type. Adaptive was just Classic with a difficulty knob turning by itself. The worst part was that the score ` +
      `only had three possible values, so once you could reliably reach the highest tier, every run ` +
      `scored the same. And if you were good, the climb was over in as few as four pages, and the ` +
      `rest was simply Classic on Hard.`,
  },
  {
    id: "tickets",
    name: "Persistence tickets",
    born: "31 July 2026", died: "14 August 2026",
    icon: "tickets",
    was: `It was a consolation prize. If you finished a challenge enough times without beating it, you ` +
      `would get a ticket. Tickets could be redeemed to unlock more challenges.`,
    why: `Rewarding persistence was fine. If a player genuinely can't beat a challenge, they shouldn't ` +
      `be stuck on it forever. But having a second currency to earn and hold was confusing. The new ` +
      `(better!) feature that replaced it is called challenge returns, and it does the same job. ` +
      `Now, you hand a challenge back if you can't beat it and get your token back to spend on ` +
      `another. It's simpler, and it asks you to give something up rather than pile something up.`,
  },
  {
    id: "snake",
    name: "The slithering snake",
    born: "14 June 2026", died: "24 August 2026",
    icon: "snake",
    was: `It was a *reputation* easter egg. A snake would occasionally slither over the desk on the ` +
      `right sort of page.`,
    why: `It looked REALLY BAD, even after a number of revisions, and I just couldn't make it work. It ` +
      `was added very early on in development and turned out to be one of those ideas that you move ` +
      `on from. But *reputation* pages still get a little nod. The ink goes near-black on them, or silver ` +
      `in dark mode.`,
  },
  {
    id: "atoz",
    name: "From A to Z",
    born: "22 June 2026", died: "4 September 2026",
    icon: "atoz",
    was: `It was a challenge: name a song with the word, but each title had to start on the same ` +
      `letter as the last or a later one.`,
    why: `Every other challenge tests what you know or what you're willing to risk. But this one ` +
      `tested whether you could cross-reference the alphabet in ten seconds… I can't even believe I ` +
      `ever thought that would be fun. The real decision, how far along the alphabet to jump, was ` +
      `hidden, because nothing showed how much of the catalogue was left after each letter. Trust ` +
      `me, you didn't miss anything.`,
  },
  {
    id: "rain",
    name: "Midnight Rain",
    born: "11 July 2026", died: "24 September 2026",
    icon: "rain",
    was: `It was a rain effect that would fall across the entire screen from midnight to 12:01 each ` +
      `night.`,
    why: `It started out running from midnight to 1am, which was far too long, but even cut down to a ` +
      `single minute, it was still wildly annoying. It was grey dashes over the page, and honestly it ` +
      `looked more like a mistake than something intentional. Realistically, it was just ugly.`,
  },
  {
    id: "desk",
    name: "The scrolling desk",
    born: "6 July 2026", died: "26 September 2026",
    icon: "desk",
    was: `It was more desk. On a computer, the further down you scrolled, the more turned up on the ` +
      `wood on either side of the notebook: spilled beads, half-finished bracelets, coffee ` +
      `stains, and whatever else had been dropped there.`,
    why: `It was supposed to look like somebody had been sitting there making bracelets. It just ` +
      `looked like a MESS. It also didn't help that the game was already running slowly, and that's ` +
      `a lot to put up with for some beads you were scrolling past anyway. The things at the top of the desk were each ` +
      `designed for their spot, and nothing scattered further down ever looked as good next to ` +
      `them. So those stayed, and the rest got swept up.`,
  },
  {
    id: "doodles",
    name: "Margin doodles",
    born: "14 June 2026", died: "4 October 2026",
    icon: "doodles",
    was: `They were small ink sketches by the margin rule on some pages, things like a scarf, a ` +
      `mirrorball, and a paper plane. Page five of a Classic run always got a fence with five holes ` +
      `in it, and there was a pegacorn waiting for Halloween that never got to come out.`,
    why: `They never looked right, even after every single one was redrawn, some more than once. At ` +
      `margin size they came out either too bare to read or too busy, and often they just looked ` +
      `messy. On a phone, the margin is a sliver, and they all but disappeared. They were around ` +
      `for AGES, but ultimately they had to go.`,
  },
  {
    id: "tumblr",
    name: "Tumblr messages",
    born: "8 September 2026", died: "8 October 2026",
    icon: "tumblr",
    was: `It was a third keepsakes shelf, under polaroids and stickers. It held real posts from her ` +
      `Tumblr, blacked out line by line until something you did in a game unlocked one, almost like ` +
      `a reply to what you'd just done.`,
    why: `They were added for no real reason, just because I felt like it. The issue was that the ` +
      `unlocks had to be invented around them, so they felt very shoehorned in. Also, it looked ` +
      `plain and basic: just a white card in a phone font, which, unlike everything else in the ` +
      `keepsakes drawer, didn't feel like it came off the desk. Maybe the messages will come back ` +
      `one day, but they'll need a proper reason to exist this time.`,
  },
  {
    id: "charred",
    name: "The charred seal",
    born: "14 August 2026", died: "17 October 2026",
    icon: "charred",
    was: `It was a feature where you could click on the seal of a challenge once you had beaten its ` +
      `dark side, and the seal would burn up and turn a charred black colour, staying that way ` +
      `until you reloaded the page.`,
    why: `It was just a fun visual easter egg, and there was nothing particularly wrong with it. But ` +
      `then I had a better idea for a black seal: you get one for beating a challenge's hardest side ` +
      `without missing a page. There couldn't be two.`,
  },
  {
    id: "correct",
    name: "Correct the Slip",
    born: "18 October 2026", died: "27 December 2026",
    icon: "correct",
    was: `It was the other side of *Spot the Slip*. You turned the corner of the page over, and now ` +
      `finding the wrong word was only half the job. You had to write the real one back in, too.`,
    why: `It just didn't fit. It was the ONLY bonus game with a second side, and if half of them had ` +
      `one, then maybe it would have been okay, but on its own it felt like bloat. It was really ` +
      `just *Spot the Slip* and *Sing It Back* stuck together, and you could already play both of ` +
      `those. Also, the curled corner you had to press to get to it looked particularly bad.`,
  },
];

/* ---------- The credits ----------
   The notebook's liner notes: who made it, what it quotes, and who it is for. Reached from the
   About tab in settings and from /credits. Every line is the same three beats a sleeve uses:
   the `role` small and typed, the `who` in the hand, and `what` saying plainly what that credit
   covers. `icon` names a credit-* symbol in index.html; `hands` closes the line with the
   notebook's own heart hands instead of an emoji, so it draws the same on every device.

   The engineering line is deliberately one line with no numbers. The split between the two
   tools was measured (roughly nine to one) and deliberately not printed: a count on a page
   goes stale with the next change, and the page is about who did what, not a tally. */
export const CREDITS = [
  { role: "Written by", who: "Corey Shurdington", icon: "nib",
    what: "The idea, every mode and challenge, every charm name, the look of the notebook, and every call about what stays in and what comes out." },
  { role: "Playtested by", who: "Corey Shurdington", icon: "mug",
    what: "Every page, every mode, and every challenge, played more times than is reasonable. Anything that feels right here felt wrong first." },
  { role: "Engineered with", who: "Claude Code, and a little Codex", icon: "typewriter",
    what: "The code was written by AI coding tools working from my direction: mostly Claude Code, with a little help from Codex. I said what I wanted, they built it, and I played it and sent it back until it was right." },
  { role: "Lyrics", who: "Taylor Swift and her co-writers", icon: "cassette",
    what: "And the guest shelf\u2019s artists and theirs. Quoted for a fan-made word game. They belong to the people who wrote them, not to me." },
  { role: "Sounds", who: "Made for this notebook", icon: "glockenspiel",
    what: "Paper, pens, glass and bone beads, a guitar, a marimba, a music box, and one mantel clock. Every sound was made for this game, and the notes all share one key." },
  { role: "Type", who: "Caveat and Courier Prime", icon: "specimen",
    what: "Caveat for the hand, Courier Prime for the typewriter, and for the one newspaper cutting in the notebook, UnifrakturCook and Playfair Display. All four under the SIL Open Font License." },
  { role: "Small print", who: "Made by a fan", icon: "star",
    what: "Not affiliated with or endorsed by Taylor Swift, her team, or her labels." },
  { role: "Special thanks", who: "Taylor, for the songs, and for everything", icon: "letter", hands: true },
];
