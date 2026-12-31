import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/bonus.js';
import { censorText, escapeHtml, mulberry32 } from '../js/util.js';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const grouped = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'));
const all = grouped.flatMap((g) => g.songs.map((s) => ({
  ...s, album: g.album, lyrics: (s.sections || []).flatMap((x) => x.lines || []).join('\n'),
})));
const released = all.filter((s) => s.album !== 'Unreleased');
const song = (title) => all.find((s) => s.title === title);

/* Lift top-level functions out of app.js and run them in a scope where every free name is read
   from `stubs`, so a test names exactly what the code under test reaches for. A name the source
   does not have is skipped, which lets a test written against a fix still run (and fail) on the
   code before it. */
function lift(name) {
  const at = app.indexOf(`\nfunction ${name}(`);
  return at < 0 ? '' : app.slice(at, app.indexOf('\n}\n', at) + 2);
}
function load(names, stubs) {
  const scope = new Proxy(stubs, {
    has: (t, k) => typeof k === 'string' && (k in t || !(k in globalThis)),
    get: (t, k) => (k === Symbol.unscopables ? undefined : t[k]),
  });
  const have = names.filter((n) => lift(n));
  return new Function('scope',
    `with (scope) {\n${have.map(lift).join('\n')}\nreturn { ${have.join(', ')} };\n}`)(scope);
}
function fakeEl() {
  const classes = new Set();
  return {
    textContent: '', innerHTML: '', value: '', disabled: false, style: {}, dataset: {},
    classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)),
                 contains: (c) => classes.has(c), toggle() {} },
    addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML() {},
    remove() {}, replaceWith() {}, setAttribute() {}, removeAttribute() {},
  };
}
const censorOn = (t) => censorText(t, true);
const BACK = { BACK_NOTES: {}, BACK_ASKS: {}, SITE_URL: 'https://swiftassociation.com', pageKept: () => ({}), bonusOpenEnded: () => false };

// settleBonusRound with the furniture around it stubbed, for one game's page.
function settle(over) {
  const els = {};
  const sounds = [];
  const stubs = {
    $: (id) => (els[id] ??= fakeEl()), escapeHtml, censor: censorOn,
    settings: { autoAdvance: false }, bonusLocked: false, bonusEndless: false, bonusDead: false,
    bonusRound: 1, BONUS_ROUNDS: 10, bonusScore: 0, bonusLog: [],
    ruthlessShown: 0, RUTHLESS_HANDOUT_WORDS: 5, nashvillePassed: false,
    signsTurned: false, redactPeeled: 0, onlyPlayed: null, trackSecs: 0, bonusPageStart: 0,
    SONG_ERA_AT_REVEAL: new Set(),
    stopBonusClock() {}, stopChainBeat() {}, bonusPageScore: () => 0,
    playSound: (s) => sounds.push(s), hideBonusDropdown() {}, foldBonusPageCharms() {}, paintSongEra() {},
    isRuthlessRun: () => false,
    resetLyricReveals() {}, countdownAdvance: () => '', turnSlip: () => '',
    verdictMarkup: (a, b, c) => a + b + c, verdictMark: () => '', bonusBannerText: () => '',
    bonusAnswerCard: () => '', bonusAnswerSaid: () => '', document: { body: fakeEl() }, bonusScoreText: () => '', paintBonusScore() {}, renderBonusPageRegister() {},
    shortAlbum: (a) => a, advanceFromBonusFeedback() {}, runBonusCountdown() {}, seatVerdict() {},
    holdRows() {}, fitRows() {}, strikeSlip() {},
    ...over,
  };
  const { settleBonusRound } = load(['settleBonusRound', 'pageKept'], stubs);
  return { settleBonusRound, stubs, els, sounds };
}

test('Sing It Back and Spot the Slip mask the word they write in when explicit words are censored', () => {
  const blank = settle({ bonusGame: { id: 'sing-it-back' },
    bonusPuzzle: { song: { title: 'champagne problems', album: 'evermore' }, answer: 'fucked' } });
  blank.settleBonusRound(false, '');
  assert.equal(blank.els.bonusBlank.textContent, censorOn('fucked'));

  const fix = settle({ bonusGame: { id: 'spot-the-slip' },
    bonusPuzzle: { song: { title: 'Lavender Haze', album: 'Midnights' }, realWord: 'shit', fakeWord: 'world', answer: 2 } });
  fix.settleBonusRound(false, '');
  assert.equal(fix.els.bonusBlank.textContent, censorOn('shit'));
});

test('the back cover keepsake masks a censored word in its listing notes', () => {
  const stubs = { ...BACK,
    bonusBackRun: { game: { id: 'sing-it-back', name: 'Sing It Back', kicker: '', tint: '#000000' },
      endless: false, remark: '', aside: '', score: '0', scoreSub: '/10', stamp: '', foot: '', label: '',
      tracks: [{ n: 1, ok: false, title: 'champagne problems', note: 'fucked' }] },
    window: { __devDate: '2026-12-16' }, pictureDate: () => '2026-12-16', pictureDay: () => '', pictureLook: () => ({}), bonusCover: () => '',
    censor: censorOn, pictureFile: () => '', timeInFile: String, settings: {},
  };
  const { buildBackMeta } = load(['buildBackMeta'], stubs);
  assert.equal(buildBackMeta().tracks[0].note, censorOn('fucked'));
});

test('the back cover listing masks a censored word on the page', () => {
  const els = {};
  const stubs = { ...BACK, clueRow: () => '', wireClueRow() {},
    $: (id) => (els[id] ??= fakeEl()), escapeHtml, censor: censorOn, settings: {},
    bonusGame: { id: 'sing-it-back', name: 'Sing It Back', kicker: '', tint: '#000000' },
    bonusEndless: false, bonusScore: 0, bonusRunStart: 0, bonusLog: [{ n: 1, ok: false, title: 'champagne problems', note: 'fucked' }],
    BONUS_ROUNDS: 10, chainRun: 0, ruthlessLensId: null,
    paintSongEra() {}, renderBonusPageRegister() {}, stopBonusClock() {}, stopBonusCountdown() {}, stopChainBeat() {},
    playRunFlourish() {}, foldAnyRunStickers() {}, bonusTimed: () => false, bonusSweeps: () => false,
    bonusMaxScore: () => 10, bonusHasEndless: () => false, roundHundredth: (n) => n,
    bonusNet: () => false, bestOfText: () => '',
    bonusRecord: () => ({ sweep: 0 }), endlessRecord: () => ({ plays: 0, best: 0 }),
    recordBonusRun: () => ({ best: 0, plays: 1, sweep: 0, isBest: true, isSweepBest: false }),
    foldBonusRunCharms() {}, disarmBonusQuit() {}, bonusBest: () => 0, paintBonusScore() {}, forgetPageUp() {}, bonusRemark: () => '',
    endlessRemark: () => '', fmtTimeFine: String, bonusCover: () => '', bonusCharmRow: () => '', endRow: () => '',
    shareGameButton: () => '', wireShareGame() {}, friendSaid: () => '',
    wireBonusCharmRow() {}, holdBonusFocus() {}, sayNext() {}, touchFirst: () => false, BG_TICK: '', BG_CROSS: '', BG_DASH: '', BG_ARROW_L: '', BG_ARROW_R: '',
    TITLE_IS_ANSWER: new Set(), inkPast: () => 0, pictureButtons: () => '', offerPicture() {}, holdEnding() {}, ENDING_STILL_MS: 0, fitTracks() {}, trackWatch: { disconnect() {}, observe() {} },
    document: { body: fakeEl() },
  };
  const { endBonusRun } = load(['endBonusRun', 'dotted'], stubs);
  endBonusRun();
  assert.doesNotMatch(els.bonusPlayBody.innerHTML, /fucked/);
  assert.match(els.bonusPlayBody.innerHTML, new RegExp(escapeHtml(censorOn('fucked')).replace(/\*/g, '\\*')));
});

test('Word Cloud does not read a censored word out in its accessible name', () => {
  const els = {};
  const stubs = {
    $: (id) => (els[id] ??= fakeEl()), escapeHtml, censor: censorOn, closeGlossNote() {}, paintSongEra() {},
    SONG_ERA_ON_PAGE: new Set(), isRuthlessRun: () => false, bonusLocked: true,
    bonusGame: { id: 'word-cloud' }, bonusPuzzle: { words: [{ word: 'shit', count: 3 }, { word: 'rain', count: 2 }] },
    bonusWritingLine: () => '', paintCloud() {}, updateBonusDropdown() {}, focusRoundInput() {},
  };
  const { renderBonusRound } = load(['renderBonusRound', 'wireBonusTitle'], stubs);
  renderBonusRound();
  assert.doesNotMatch(els.bonusPlayBody.innerHTML, /shit/);
});

test('a zine that cannot deal a single page is put back, never banked as a run', () => {
  for (const endless of [false, true]) {
    let ended = 0, left = null;
    const stubs = {
      bonusEnded: false, bonusDead: false, bonusEndless: endless, bonusRound: 0, BONUS_ROUNDS: 10, bonusLog: [], turnToEnding: (card, end) => end(),
      bonusRecentSongs: [], onlyDealt: new Set(), slipDealt: new Set(), bonusGame: { name: 'Nashville' },
      bonusDealCount: () => 0, buildBonusPuzzle: () => null, endlessReshuffle() {},
      endBonusRun: () => { ended++; }, leaveBonusGame: (to, opts) => { left = { to, opts }; },
      screens: { bonusplay: { classList: { contains: () => false } } }, console: { warn() {} },
      activeScreenName: () => 'bonus', notifyNote() {},
    };
    const { nextBonusRound } = load(['nextBonusRound', 'endOrAbandonBonusRun'], stubs);
    nextBonusRound({ entering: true });
    assert.equal(ended, 0, 'nothing is banked');
    assert.deepEqual(left, { to: 'bonus', opts: { flip: false } });
  }
  // Nashville's pool is null when its file did not load; the builder says so rather than throwing.
  assert.equal(B.buildNashvillePuzzle(null, () => 0), null);
});

test('a held Enter tie does not outlive its page', () => {
  const stubs = {
    bonusDead: false, bonusEndless: false, bonusRound: 3, BONUS_ROUNDS: 10, bonusEnterHeldFor: 'red',
    bonusRecentSongs: [], onlyDealt: new Set(), bonusGame: { id: 'name-that-song' },
    buildBonusPuzzle: () => ({ song: { title: 'Red' } }), bonusBansRepeats: () => true, bonusPagePoints: () => 1,
    stopChainBeat() {}, playSound() {}, pageTurnAnimated: () => false, $: () => fakeEl(),
    renderBonusPageRegister() {}, applyEra() {}, bonusPageEra: () => 'gold', renderBonusRound() {},
    showBonusClockReady() {}, startBonusClock() {}, focusBonusRoundInput() {}, seatBonusPage() {}, holdBonusFocus() {}, paintBonusScore() {},
    bonusRunStart: 1, sayBonusPage() {}, isRuthlessRun: () => false, document: { body: fakeEl() },
  };
  const { nextBonusRound } = load(['nextBonusRound'], stubs);
  nextBonusRound();
  assert.equal(stubs.bonusEnterHeldFor, '');
});

test('Sing It Back takes a root that changes for its inflection', () => {
  const vocab = new Set(['dance', 'dancing', 'dancin', 'worry', 'worried', 'story', 'stories', 'with', 'without']);
  for (const [typed, answer] of [['dance', 'dancing'], ['dancing', 'dance'], ['dance', "dancin'"],
    ['worry', 'worried'], ['stories', 'story']]) {
    assert.equal(B.judgeBlank(typed, { answer }, vocab), true, `${typed} for ${answer}`);
  }
  // Still not a different word that happens to start the same way.
  assert.equal(B.judgeBlank('with', { answer: 'without' }, vocab), false);
  assert.equal(B.judgeBlank('stay', { answer: 'staying' }, vocab), true);
});

test('a So Many Signs card turned over makes its sound with motion reduced', () => {
  const sounds = [];
  const card = fakeEl();
  const stubs = {
    bonusPuzzle: { second: { kind: 'T', ids: [] } }, signsTurned: false, bonusLocked: false,
    $: (id) => (id === 'bonusSignTurn' ? card : id === 'bonusSr' ? fakeEl() : null), document: { createElement: () => fakeEl() },
    signsRowHTML: () => '', signsSaid: () => '', prefersReducedMotion: () => true, motionReduced: () => true, pageTurnAnimated: () => true,
    playSound: (s) => sounds.push(s),
  };
  const { turnSignsOver } = load(['turnSignsOver'], stubs);
  turnSignsOver();
  assert.deepEqual(sounds, ['page']);
});

test('Word Cloud never deals two forms of one word on a page', () => {
  const wordIndex = B.buildWordIndex(released);
  const pairs = { 'Fearless': ['drive', 'driving'], 'Holy Ground': ['dance', 'dancin'],
    'The Black Dog': ['believe', 'believed'], 'How Did It End?': ['chance', 'chances'] };
  for (const [title, [a, b]] of Object.entries(pairs)) {
    const keys = B.cloudWords(song(title), wordIndex).map((e) => e.key);
    assert.ok(!(keys.includes(a) && keys.includes(b)), `${title} shows ${a} and ${b}`);
  }
});

test('Name That Song never deals a line that sings its title in another form', () => {
  const lineIndex = B.buildLineIndex(released);
  const bad = { 'But Daddy I Love Him': 'Even my daddy just loves him',
    "This Is Why We Can't Have Nice Things": "'Cause forgiveness is a nice thing to do" };
  for (const [title, line] of Object.entries(bad)) {
    for (let seed = 0; seed < 400; seed++) {
      const p = B.buildNamePuzzle([song(title)], lineIndex, mulberry32(seed), 1);
      assert.notEqual(p && p.line, line, title);
    }
  }
});

test("Aaron or Jack's miss on a called 'both' does not say 'the other one'", () => {
  const stubs = {
    bonusTimed: () => false, bonusGame: { id: 'aaron-or-jack' },
    bonusPuzzle: { by: 'aaron' }, whoPlayed: 'both', onlyPlayed: null, nashvillePassed: false,
    signsTurned: false,
  };
  const { bonusBannerText } = load(['bonusBannerText'], stubs);
  assert.equal(bonusBannerText(false, false), 'just one of them');
  stubs.whoPlayed = 'jack';
  assert.equal(bonusBannerText(false, false), 'the other one');
});

test('a Nashville pass and a settled Then What page take no second verdict chime', () => {
  const pass = settle({ bonusGame: { id: 'nashville' }, nashvillePassed: true,
    bonusPuzzle: { song: { title: 'Dark Blue Tennessee', album: null }, hers: true } });
  pass.settleBonusRound(false, '');
  assert.deepEqual(pass.sounds, []);

  const chain = settle({ bonusGame: { id: 'then-what' },
    bonusPuzzle: { song: { title: 'cardigan', album: 'folklore' } } });
  chain.settleBonusRound(true, '');
  assert.deepEqual(chain.sounds, []);

  const named = settle({ bonusGame: { id: 'name-that-song' },
    bonusPuzzle: { song: { title: 'cardigan', album: 'folklore' }, line: 'x' } });
  named.settleBonusRound(true, '');
  assert.deepEqual(named.sounds, ['correct']);
});
