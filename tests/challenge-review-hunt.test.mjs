// One Of A Kind, Deep Cut, On Tour!, The 1, and what they share with the rest of the game: the rarity
// stamp, the title the clock cuts off, and the box that asks for one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { CHALLENGE_BY_ID, STUDIO_ALBUMS, TOTAL_ROUNDS, MODES, ONE_SONG_WORDS } from '../js/config.js';
import { escapeHtml, normalizeTitle } from '../js/util.js';
import { wordRegex } from '../js/match.js';
import { RULE_MARKS } from '../js/rulemarks.js';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const song = (title, album = 'Red', extra = {}) => { const s = { title, album, lyrics: '', _norm: normalizeTitle(title), ...extra }; s._family ??= s; return s; };

/* ---------- Deep Cut counts answers ---------- */

test('Deep Cut says answers wherever it states its goal, never a number of songs', () => {
  const c = CHALLENGE_BY_ID['deep-cut'];
  const env = { STUDIO_ALBUMS, TOTAL_ROUNDS, CHALLENGE_BY_ID, escapeHtml, roundResults: Array(5).fill(true), roundAlbums: Array(5).fill('Red'),
    fnv1a: () => 1, albumInWords: (a) => a, briefWinHTML: (win) => win, briefCardHTML: (_c, o) => `${o.body} ${o.win}`, currentChallenge: c, newSongLivesMax: 3 };
  const f = lift(APP, ['deepCutLeader', 'challengeTally', 'judgedBestUnit', 'challengeWinCheck', 'challengeIntroHTML', 'challengeBriefHTML', 'challengeTagline'], env);
  // One song on five pages is five answers off its album, and the win.
  assert.equal(f.deepCutLeader().count, 5);
  assert.equal(f.challengeWinCheck(c), true);
  for (const side of [c, { ...c, ...c.hard, dark: true, album: 'Red' }]) {
    env.currentChallenge = side;
    const tally = f.challengeTally(side);
    const said = { tagline: side.tagline, desc: side.desc, win: side.win, briefing: plain(f.challengeIntroHTML(side)),
      tally: `5 ${tally.unit}`, one: `1 ${tally.one}`, best: `best 5${f.judgedBestUnit(side, 5)}`, closest: `closest 1${f.judgedBestUnit(side, 1)}` };
    for (const [where, text] of Object.entries(said))
      assert.doesNotMatch(text, /\b(\d+|one|two|three|four|five|six|\{need\}) (different |more )?songs?\b/i, `${where}: ${text}`);
    for (const where of ['tagline', 'win', 'briefing']) assert.match(said[where], /\banswers?\b/, where);
    assert.equal(said.tally, '5 answers from Red');
    assert.equal(said.one, '1 answer from Red');
    assert.equal(said.best, 'best 5 answers from one album');
    assert.equal(said.closest, 'closest 1 answer from one album');
  }
});

/* ---------- One Of A Kind ---------- */

const HUNT = { gameType: 'challenge', currentChallenge: { rule: 'newsong' } };

test('the hunt gives no stamp and no heavier swipe, so its page cannot be told by its word', () => {
  const stamp = { dataset: {}, classList: { remove() {}, add() {} }, get textContent() { return this.innerHTML; } }, wrap = { dataset: {}, style: { setProperty(k, v) { wrap[k] = v; } }, toggleAttribute() {} };
  const no = () => false, one = [song('Dear John')];
  const env = { ...HUNT, $: (id) => (id === 'rarityStamp' ? stamp : { parentNode: wrap }), currentMode: MODES.medium, currentWord: 'sandlot', currentSongs: one, bothWords: [], rareFindMax: 5,
    wordConcealed: false, impostorRuleActive: no, commonRuleActive: no, tapGridActive: no, oneSongRuleActive: no, songCount: (l) => l.length, validSongs: () => one };
  const f = lift(APP, ['renderRarityStamp', 'stampSongs', 'rarityTier', 'newSongRuleActive'], env);
  f.renderRarityStamp();
  assert.deepEqual([stamp.innerHTML, wrap.dataset.rarity, wrap['--rarity']], ['', 'common', 0]);
  env.gameType = 'classic';
  f.renderRarityStamp();
  assert.deepEqual([stamp.innerHTML, wrap.dataset.rarity], ['one of one', 'singular']);
});

test('a page the hunted song fits says so, but not twice', () => {
  const target = song('Dear John', 'Speak Now'), other = song('Down Bad', 'Midnights'), third = song('seven', 'folklore');
  const no = () => false;
  const say = (typed, isTimeout, songs = [third, other, target], more = {}) => {
    const fb = { innerHTML: '', querySelector: () => null }, cards = [];
    const env = { ...HUNT, $: (id) => (id === 'feedback' ? fb : { value: typed, addEventListener() {} }), challengeTargetSong: target, newSongFoundPage: 0, huntPassed: false,
      currentWord: 'sky', currentSongs: songs, roundBonusSongs: [], sameSong: (a, b) => a === b, currentMode: { examples: 3 }, settings: { showExamples: true }, roundNamed: [], hintTier: 0,
      lyricModeNow: no, commonRuleActive: no, tapGridActive: no, tapKnowledgeActive: no, bothRuleActive: no, multiRuleActive: no, comboRuleActive: no, titleProofActive: no, titleOnlyNow: no,
      waveVerdictActive: () => true, wordRegex: () => /sky/, soCloseLine: () => null, deepCutRevealSong: () => null, revealedHintSong: () => null, rankByProximity: (l) => l,
      isAlbumAnswer: () => true, oneVersionEach: (l) => l, countWord: String, pageLeavesSongsOut: no, lyricCard: (s) => { cards.push(s.title); return ''; }, moreSongsBlock: () => '',
      isNotFound: no, albumColor: () => '#737', escapeHtml, censor: (t) => t, normalizeTitle, verdictMark: () => '', verdictWord: () => 'sky', siblingClause: () => 'sky', waveProof: () => '',
      pageWave: () => null, turnSlip: () => '', seaSlipNote: () => '', verdictMarkup: (head) => head.replace(/<p/g, ' <p'), verdictNextLabel: () => '', bothMissHead: () => '', breakInNote: () => '', fillCountDots() {}, playVerdict() {}, ...more };
    lift(APP, ['showWrongFeedback', 'missSentence', 'halfWrittenTitle', 'titleBegun', 'huntedSongHere', 'huntMissedNote', 'newSongRuleActive', 'roundTakesSong'], env)
      .showWrongFeedback(isTimeout ? null : song('Lover'), isTimeout);
    return [plain(fb.innerHTML), cards];
  };
  assert.deepEqual(say('', false), ['your answer, Lover never sings sky your song fit here: Dear John', ['Dear John', 'seven', 'Down Bad']]);
  assert.match(say('', true, undefined, { huntPassed: true })[0], /^you passed on sky your song fit here: Dear John$/);
  // Cut off half written: named once when it is the hunted song itself, and both when it is not.
  assert.deepEqual(say('dear j', true), ['so close: you were writing Dear John', ['Dear John', 'seven', 'Down Bad']]);
  assert.deepEqual(say('down b', true), ['so close: you were writing Down Bad your song fit here: Dear John', ['Dear John', 'Down Bad', 'seven']]);
  // A page it does not fit says nothing about it.
  assert.equal(say('', true, [other])[0], 'the page ran out on sky');
  // A loose song goes first too when it is the one that was being written.
  assert.equal(say('down b', true, [third, other], { isAlbumAnswer: (s) => s === third })[1][0], 'Down Bad');
});

test('a pass waits out a double press, and only turns a live page', () => {
  // Three seconds into the page. A page with no clock has only the time it was laid to go by, so all of them are asked that.
  const run = (over) => { const sent = []; const env = { ...HUNT, roundLocked: false, roundClockPending: false, settingsPauseActive: false, huntPassed: false,
      curtainUp: () => false, clocklessPass: () => false, performance: { now: () => 5000 }, roundStart: 2000, LATE_ENTER_MS: 700, ...over };
    env.submitAnswer = (...a) => sent.push([...a, env.huntPassed]);
    lift(APP, ['passPage', 'newSongRuleActive'], env).passPage();
    assert.equal(env.huntPassed, false, 'the flag never outlives the page');
    return sent; };
  assert.deepEqual(run({}), [[null, true, true]]);
  assert.deepEqual(run({ roundStart: 4600 }), []);
  for (const shut of [{ roundLocked: true }, { roundClockPending: true }, { settingsPauseActive: true }, { curtainUp: () => true }, { currentChallenge: { rule: 'album5' } }])
    assert.deepEqual(run(shut), [], JSON.stringify(shut));
});

test('Enter on an empty line passes the page, but not just after a title was turned away', () => {
  let passes = 0, now = 5000; const box = { value: '' };
  const env = { ...HUNT, performance: { now: () => now }, $: () => box, settingsPauseActive: false, roundLocked: false, roundClockPending: false, huntSentAt: -Infinity, switchSettleLeft: () => 0, passPage: () => { passes++; } };
  // Cut the function off where the hunt's own lines end, since the rest of it judges a song.
  const src = app.slice(app.indexOf('function submitAnswer(song, isTimeout) {'), app.indexOf('  // A clock that runs out on a held tie (enterTieOf) hands in the top match, exactly what that')) + '\n}';
  const submit = new Function('env', `with (env) { return (${src}); }`)(new Proxy(env, { has: (t, k) => typeof k === 'string' && k !== 'Infinity', get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : k === 'newSongRuleActive' ? () => true : undefined) }));
  submit(null, false); assert.equal(passes, 1);
  box.value = 'Dear John'; submit(null, false); assert.equal(passes, 1);
  box.value = ''; now += 300; submit(null, false); assert.equal(passes, 1, 'the second half of a double press');
  now += 500; submit(null, false); assert.equal(passes, 2);
});

test('the results say where the hunted song was', () => {
  const env = { escapeHtml, newSongFoundPage: 6, newSongLives: 2, newSongLivesMax: 3, challengeTargetSong: song('Dear John'), challengeForcedRound: 9, challengeForcedWordVal: 'sandlot',
    roundPrompts: ['tide', 'harbour'], effectiveStrict: () => false, effectiveNoTitle: () => false, validSongs: (w) => (w === 'tide' ? [] : [song('Dear John')]), sameSong: (a, b) => a.title === b.title };
  const say = (won, over = {}) => plain(lift(APP, 'huntGoalLine', { ...env, ...over }).huntGoalLine({ win: 'x' }, won));
  assert.equal(say(true), 'found on page 6, with 2 guesses left');
  assert.equal(say(true, { newSongLives: 1 }), 'found on page 6, with 1 guess left');
  assert.equal(say(true, { newSongLives: 3 }), 'found on page 6, with all 3 guesses left');
  assert.equal(say(true, { newSongLives: 1, newSongLivesMax: 1 }), 'found on page 6, on your only guess');
  // Every page that said "your song fit here" is owned up to, and never the one dealt for it twice.
  assert.equal(say(false), 'It was waiting on page 9. The word was sandlot. It also fit page 2.');
  assert.equal(say(false, { roundPrompts: ['tide', ...Array(8).fill('harbour')] }), 'It was waiting on page 9. The word was sandlot. It also fit pages 2, 3, 4, 5, 6, 7, and 8.');
  assert.equal(say(false, { roundPrompts: ['tide'] }), 'It was waiting on page 9. The word was sandlot.');
  // The stamps for how a run went judge its pages, which this card is not about.
  const story = lift(APP, ['runStory', 'newSongRuleActive'], { ...HUNT, dailyResultIsSealed: () => false, devStoryForce: null, RUN_STORIES: [{ id: 'comeback', test: () => true }] });
  assert.equal(story.runStory(), null);
});

/* ---------- On Tour! ---------- */

test('a tour page is a word two of the night’s songs sing, while there is one', () => {
  const sung = { lonely: ['a'], pair: ['a', 'b'], twins: ['a', 'a2'], spare: ['b'] };
  const fams = { a: {}, b: {} }; fams.a2 = fams.a;
  const env = { round: 1, tourSetlist: ['Red'], albumWordMap: { Red: Object.keys(sung) }, usedWords: [], TOUR_MIN_SONGS: +app.match(/const TOUR_MIN_SONGS = (\d+)/)[1],
    shuffle: (l) => l, effectiveStrict: () => false, effectiveNoTitle: () => false, songCount: (l) => new Set(l.map((s) => s._family)).size,
    validSongs: (w) => [...sung[w].map((t) => ({ album: 'Red', _family: fams[t] })), { album: 'Lover', _family: {} }] };
  env.wordSpent = (w) => env.usedWords.includes(w);
  const { pickTourWord } = lift(APP, 'pickTourWord', env);
  assert.equal(env.TOUR_MIN_SONGS, 2);
  assert.equal(pickTourWord(), 'pair', 'a remix does not make a word sung twice, nor does another night’s song');
  assert.equal(pickTourWord(), 'lonely', 'a night with nothing better left still gets a page it can win');
});

test('the ticket says the last night is where the tour opened', () => {
  const env = { TOTAL_ROUNDS, tourSetlist: [...STUDIO_ALBUMS, STUDIO_ALBUMS[0]], escapeHtml, albumColor: () => '#333', songCount: (l) => l.length, releasedSongs: () => Array(16).fill(song('x', STUDIO_ALBUMS[0])) };
  const at = (round) => plain(lift(APP, ['tourPageCardHTML', 'albumInWords'], { ...env, round }).tourPageCardHTML());
  // By name it would read as every song in the game (albumInWords).
  assert.match(at(1), new RegExp(`tonight, only songs from ?her debut album ?16 songs on the setlist ?stop ?1 ?of 13`));
  assert.match(at(13), /last night, back where you opened/);
});

/* ---------- The 1 ---------- */

test('The 1 never deals two words from one song in a run', () => {
  const homes = new Map(), albums = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'));
  const lyrics = albums.flatMap((a) => a.songs.map((s) => [s.title, s.sections.flatMap((x) => x.lines).join('\n')]));
  for (const w of ONE_SONG_WORDS) { const rx = wordRegex(w, false); homes.set(w, { _family: lyrics.find(([, l]) => rx.test(l))[0] }); }
  const env = { gameType: 'challenge', currentChallenge: { rule: 'onesong' }, usedWords: [], openerWords: () => null, bothRuleActive: () => false,
    oneSongChallengeWords: () => ONE_SONG_WORDS, validSongs: (w) => [homes.get(w)] };
  env.wordSpent = (w) => env.usedWords.includes(w);
  const src = app.match(/  } else if \(oneSongWords\?\.length\) \{\n([^]*?)\n  } else \{/)[1];
  const { oneSongHome } = lift(APP, 'oneSongHome', env);
  const deal = new Function('usedWords', 'oneSongWords', 'oneSongHome', `let bucket; ${src}\nreturn bucket;`);
  for (let run = 0; run < 200; run++) {
    const used = [];
    for (let page = 0; page < TOTAL_ROUNDS; page++) { const left = deal(used, ONE_SONG_WORDS, oneSongHome); used.push(left[Math.floor(Math.random() * left.length)]); }
    assert.equal(new Set(used.map((w) => homes.get(w)._family)).size, TOTAL_ROUNDS);
  }
});

/* ---------- The rarity stamp ---------- */

test('the stamp counts every song that sings the word, on the pages that take only some of them', () => {
  const all = [1, 2, 3], page = [1];
  const counts = (gameType, rule) => lift(APP, 'stampSongs', { gameType, currentChallenge: rule ? { rule } : null, currentSongs: page, validSongs: () => all,
    STAMP_WHOLE: new Set(JSON.parse(app.match(/const STAMP_WHOLE = new Set\((\[[^\]]*\])\)/)[1])) }).stampSongs();
  assert.equal(counts('album'), all, 'an everyday word is not one of one because one album sings it once');
  for (const rule of ['setlist', 'titleHas', 'shorttitle', 'chain']) assert.equal(counts('challenge', rule), all, rule);
  for (const rule of ['wildcard', 'devil', 'bothwords']) assert.equal(counts('challenge', rule), page, rule);
  for (const type of ['classic', 'infinite', 'daily', 'custom', 'guest', 'lineup']) assert.equal(counts(type), page, type);
});

/* ---------- The title the clock cut off, and the box ---------- */

test('five letters that open a right title are the title being written, and four are not', () => {
  const no = () => false, box = { value: '' };
  const env = { $: () => box, normalizeTitle, currentSongs: [song('All Too Well (10 Minute Version)'), song('All Too Well'), song('The Lucky One')],
    lyricModeNow: no, commonRuleActive: no, tapGridActive: no, bothRuleActive: no, multiRuleActive: no };
  const f = lift(APP, ['halfWrittenTitle', 'titleBegun'], env);
  const half = (t) => { box.value = t; return f.halfWrittenTitle()?.title ?? null; };
  assert.equal(half('the lu'), 'The Lucky One');
  assert.equal(half('the l'), null, 'four letters and a space');
  assert.equal(half('all too'), 'All Too Well', 'the plain pressing before the long one');
  assert.equal(half('all too well (10'), 'All Too Well (10 Minute Version)');
  assert.equal(half('lucky one'), null);
  for (const rule of ['bothRuleActive', 'multiRuleActive', 'lyricModeNow']) { env[rule] = () => true; assert.equal(half('the lucky'), null, rule); env[rule] = no; }
});

test('a bonus page that asks for a title says it too', () => {
  const titleIndex = new Map([song('Karma'), song('Karma (Remix)')].map((s) => [s._norm, s]));
  const say = (typed, list = true, isTimeout = true) => { const env = { bonusGame: { id: 'name-that-song' }, bonusPuzzle: { song: song('Better Than Revenge'), also: ['Karma'] }, bonusTimed: () => false,
      bonusWrote: isTimeout ? '' : 'Mean', $: (id) => (id === 'bonusInput' ? { value: typed } : list ? {} : null), normalizeTitle, titleIndex, censor: (t) => t };
    return lift(APP, ['bonusBannerText', 'titleBegun'], env).bonusBannerText(false, isTimeout); };
  assert.equal(say('better th'), 'so close: you were writing Better Than Revenge');
  assert.equal(say('karma'), 'so close: you were writing Karma');
  assert.equal(say('reveng'), 'the page ran out');
  assert.equal(say('better th', false), 'the page ran out', 'a page owed a word has no titles in it');
  assert.equal(say('better th', true, false), 'not Mean');
});

test('a page with no suggestions asks for what it takes: a title, its initials, or the line', () => {
  const no = () => false;
  const ask = (over = {}) => { const input = {}; const env = { hintTier: 0, gameType: 'classic', currentChallenge: null, currentMode: MODES.ultra, settings: {}, keycap: (t) => `[${t}]`, enterCap: () => '[Enter]',
      commonRuleActive: no, verseRuleActive: no, inkRuleActive: no, lyricModeNow: no, effectiveDropdown: no, dropdownLate: no, titleOnlyNow: no, asksForTitleWord: no, bothRuleActive: no,
      newSongRuleActive: no, modeOffersHints: no, multiRuleActive: no, shortTitleRuleActive: no, ...over };
    const segs = lift(APP, 'typeHintSegments', env).typeHintSegments(input);
    return [input.placeholder, plain(segs[0].short)]; };
  assert.deepEqual(ask(), ['title, initials, or the line', 'type the title or its initials']);
  assert.deepEqual(ask({ titleOnlyNow: () => true }), ['the title, or its initials', 'type the title or its initials']);
  // A one-word title has no initials to give.
  assert.deepEqual(ask({ gameType: 'challenge', currentChallenge: { rule: 'shorttitle' }, shortTitleRuleActive: () => true }), ['a one-word title… or the line', 'type the one-word title']);
  // Nothing else on the page asks for the title in full either.
  assert.doesNotMatch(app, /<b>full title<\/b>/);
  for (const mark of Object.values(RULE_MARKS)) assert.doesNotMatch(`${mark.on} ${mark.off} ${mark.only}`, /in full|full title/);
  for (const id of ['the-1', 'on-tour']) assert.match(CHALLENGE_BY_ID[id].hard.desc, /Initials will do for a long title\.$/, id);
});

/* ---------- The picture of a run ---------- */

test("a card judged on something other than pages says so on its bracelet's picture", () => {
  // One Of A Kind's own lines, as endChallenge writes them down.
  const hunted = app.match(/\n    hunt: (c\.rule === "newsong"[^]*?),\n  \};/)[1];
  const picture = (rule, figures, won = false) => {
    const c = Object.values(CHALLENGE_BY_ID).find((x) => x.rule === rule);
    const env = { window: {}, todayKey: () => '2026-12-25', fmtClock: () => '', tallyTime: () => null, roundResults: figures.pages || [], settings: {}, censor: String, hintsUsed: 0, perkHints: false, runOfferedHints: () => false, dailyResultIsSealed: () => false,
      gameType: 'challenge', deepCutLeader: () => ({ album: 'Red', count: figures.album }), gameVersePerfect: figures.lines, score: 13, impostorFlagged: 9, newSongFoundPage: figures.page, albumInWords: String };
    const f = lift(APP, ['challengeJudgedFigure', 'judgedBestUnit', 'judgedForCard', 'buildCardMeta'], env);
    env.challengeCard = { name: c.name, dark: false, bead: false, ink: null, secs: null, survived: null, total: 13, score: 13, won, judged: f.judgedForCard(c),
      hunt: new Function('c', 'won', 'challengeTargetSong', 'newSongFoundPage', 'albumColor', 'challengeForcedRound', 'newSongLives', 'newSongLivesMax', `return ${hunted};`)(c, won, song('Dear John'), figures.page, () => '#33447a', 9, 2, 3) };
    return f.buildCardMeta();
  };
  const card = (...run) => { const { headline, stats } = picture(...run); return [...headline, ...stats.filter((s) => s.l === 'needed')].map((h) => `${h.v} ${h.l}`); };   // what was needed is a fact in the row under the score
  assert.equal(picture('impostor', {}, true).perfect, true, 'a flawless win is foiled here as it is on the results');
  assert.equal(picture('impostor', {}).perfect, false);
  assert.deepEqual(card('verse', { lines: 3 }), ['3 whole lines', '6 needed'], 'thirteen pages cleared and a lost run');
  assert.deepEqual(card('album5', { album: 1 }), ['1 answer from', '5 needed']);
  assert.equal(picture('album5', { album: 1 }).headline[0].name, 'Red', 'and the album it was from is written beside the number');
  assert.deepEqual(card('impostor', {}), ['4 real words named', '6 needed']);
  assert.deepEqual(card('chain', {}), ['13 songs chained', '6 needed']);
  // One Of A Kind is headed by its song, on a win and a loss alike.
  const found = picture('newsong', { page: 4, pages: [true, false, true, true] }, true), hunt = ({ headline: [{ v, l, song }], perfect }) => [v, l, song, perfect];
  assert.deepEqual(hunt(found), ['Dear John', 'found on page 4', 'found', false]);
  assert.deepEqual(hunt(picture('newsong', { page: 0, pages: Array(13).fill(true) })), ['Dear John', 'it was waiting on page 9', 'lost', false],
    'thirteen right answers and the song never found is a lost run, and is not foiled');
});
