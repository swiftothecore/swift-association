import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/bonus.js';
import { mulberry32 } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const songs = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'))
  .flatMap((a) => a.songs.map((s) => ({ ...s, album: a.album,
    lyrics: s.sections.flatMap((x) => x.lines || []).join('\n') })));
const ctx = B.buildWordFreq(songs);

test('Sing It Back never blanks a word the song sings another way under different ad-libs', () => {
  const nice = songs.find((s) => s.title === "This Is Why We Can't Have Nice Things");
  let dealt = 0;
  for (let seed = 0; seed < 400; seed++) {
    const p = B.buildBlankPuzzle([nice], ctx, mulberry32(seed), 5);
    if (!p) continue;
    dealt++;
    assert.ok(!(p.answer === 'honey' && /^This is why/.test(p.line)),
      `"${p.line}" is also sung ending on "darlin'"`);
  }
  assert.ok(dealt > 50, 'the song still deals');
});

test('a three-letter stem answers its own inflection, as a longer one does', () => {
  const ok = (typed, answer) => B.judgeBlank(typed, { answer }, ctx.freq);
  assert.equal(ok('stay', 'staying'), true);   // the rule as it already stood
  for (const [typed, answer] of [['day', 'days'], ['eye', 'eyes'], ['try', "tryin'"], ['cry', 'crying'],
    ['say', 'saying'], ['ask', 'asked'], ['end', 'ending'], ['lie', 'lies'], ['use', 'used'], ['cry', 'cried']])
    assert.equal(ok(typed, answer), true, `${typed} for ${answer}`);
  for (const [typed, answer] of [['beg', 'begin'], ['cab', 'cabin'], ['see', 'seed'], ['new', 'news'],
    ['car', 'card'], ['win', 'wind'], ['the', 'then'], ['the', 'thing'], ['men', 'mend'], ['pin', 'pining']])
    assert.equal(ok(typed, answer), false, `${typed} for ${answer}`);
});

test('Track by Track takes a title ending in "One" with its space missed', () => {
  const index = B.buildTrackIndex(songs);
  for (const [album, title, typed] of [['Red', 'The Lucky One', 'the luckyone'], ['Red', 'The Lucky One', 'theluckyone'],
    ['Speak Now', 'Foolish One', 'foolishone'], ['Red', 'The Last Time', 'the lasttime']]) {
    const cands = B.trackCandidates(B.buildAlbumSheet(album, index));
    assert.equal(B.judgeTrack(typed, cands, title).correct, true, typed);
  }
});

test('a strip peeled on an endless Redacted run is not read out with a price', () => {
  const peel = (bonusEndless) => {
    const sr = { textContent: '' };
    const strip = { dataset: {}, classList: { contains: () => false, add() {} }, removeAttribute() {},
      querySelector: (sel) => (sel === '.bg-tape-word' ? { textContent: 'affair' } : null) };
    lift(APP, ['peelTape', 'liftTape', 'chargeWorth', 'chargeClock'], { bonusEndless, bonusLocked: false, redactPeeled: 0, redactWorth: 6, REDACT_MIN_POINTS: 1,
      bonusClockDeadline: 0, $: (id) => (id === 'bonusSr' ? sr : null) }).peelTape(strip);
    return sr.textContent;
  };
  assert.equal(peel(false), 'affair. Worth 5.');
  assert.equal(peel(true), 'affair.');
});

test('Escape on a bonus page keeps the card the arrows had moved to', () => {
  const cards = ['the 1', 'The Albatross', 'The Alchemy'].map((title) => ({ title, album: 'x' }));
  let named = null;
  const env = {
    settingsPauseActive: false, bonusLocked: false, bonusEnterHeldFor: '', bonusDdSteered: false, bonusDdPick: 0,
    bonusDdItems: cards.slice(), bonusDdIndex: 0, bonusGame: { id: 'name-that-song' },
    bonusPuzzle: { song: { title: 'Mine', album: 'y' } }, $: () => ({ value: 'the', setAttribute() {}, removeAttribute() {}, classList: { remove() {}, add() {} } }),
    normalizeTitle: (s) => s, resolveTypedTitle: () => null, typedTitleSong: () => null, enterTieOf: () => null,
    bonusRankMatches: () => cards.slice(), renderBonusDropdown() {}, secondCutCounts: () => false, otherCut: () => false, bonusTimed: () => false,
    censor: (s) => s, escapeHtml: (s) => s, settleBonusRound: (ok, detail) => { named = detail; },
  };
  const { bonusDropdownKey, judgeName } = lift(APP, ['bonusDropdownKey', 'hideBonusDropdown', 'judgeName'], env);
  const key = (k) => bonusDropdownKey({ key: k, preventDefault() {} });
  key('ArrowDown'); key('ArrowDown'); key('Escape');
  judgeName();
  assert.match(named, /The Alchemy/);
});

test('a sweep is not timed while Settings, opened during the first page turn, is still up', () => {
  let now = 1000;
  const env = {
    performance: { now: () => now }, bonusDead: false, bonusEndless: false, bonusRound: 0, BONUS_ROUNDS: 10,
    bonusGame: { id: 'name-that-song' }, bonusEnded: false, bonusRunStart: 0, bonusPageStart: 0, bonusLocked: true,
    settingsPauseActive: false, settingsDeferredBonusClock: false,
    buildBonusPuzzle: () => ({ song: { title: 'Mine' } }), bonusBansRepeats: () => true, bonusRecentSongs: [],
    bonusTimed: () => false, bonusSeconds: () => 15, setInterval: () => 1,
    flipAwayToScreen: (_, begin) => { env.settingsPauseActive = true; now += 400; begin(); },
  };
  const { nextBonusRound, startBonusClock } = lift(APP, ['nextBonusRound', 'startBonusClock'], env);
  nextBonusRound({ entering: true });
  now += 60000;                       // a minute in Settings
  env.settingsPauseActive = false;
  startBonusClock();                  // what closing it does (resumeBonusFromSettings)
  assert.equal(env.bonusPageStart, now, 'the page starts fresh');
  assert.equal(env.bonusRunStart, now, 'and so does the run');
});

test('the album palette switched over an answered shelf page recolours its dots and its card', () => {
  const card = { style: { set: {}, setProperty(k, v) { this.set[k] = v; } } };
  let drawn = 0, removed = 0;
  const label = { querySelector: () => ({ remove: () => removed++ }) };
  const env = {
    screens: { bonusplay: { classList: { contains: () => true }, dataset: {} } }, bonusEnded: false,
    SETTINGS_DRAWN_IN: new Set(['colorBlindAlbums']), isTrackRun: () => false, retintMultiBeads() {},
    bonusPuzzle: { song: { album: 'Lover' }, hand: [{ key: 'a' }, { key: 'b' }] },
    albumColor: () => '#123456', fillOnlyDots: (_, c) => { assert.equal(c.key, 'b'); drawn++; },
    $: (id) => (id === 'bonusOnlyFocus' ? { dataset: { at: '1' }, querySelector: () => label }
      : { querySelectorAll: () => [card] }),
  };
  for (const name of ['game', 'results', 'records', 'songbook', 'achievements', 'mastery', 'albumfocus', 'albumdetail',
    'tracks', 'start', 'ruthless', 'glossary']) env.screens[name] = { classList: { contains: () => false } };
  let fns;
  try { fns = lift(APP, ['redrawUnderSettings', 'retintBonusReveal'], env); }
  catch { fns = lift(APP, 'redrawUnderSettings', env); }
  fns.redrawUnderSettings('colorBlindAlbums');
  assert.deepEqual([removed, drawn], [1, 1]);
  assert.equal(card.style.set['--album-color'], '#123456');
});

test('a track written in is said, with the number of the next one', () => {
  const sr = { textContent: '' };
  const env = {
    settingsPauseActive: false, bonusLocked: false, trackAt: 0, trackWritten: [null, null, null], ruthlessStart: 1, trackWrong: 0,
    trackSheet: { album: 'Red', slots: [{ n: 1, title: 'State Of Grace' }, { n: 2, title: 'Red' }, { n: 3, title: 'Treacherous' }] },
    trackDone: () => false, judgeTrack: (raw, _, want) => ({ correct: raw === want }), censor: (s) => s, motionReduced: () => true,
    $: (id) => (id === 'bonusSr' ? sr : id === 'bonusInput' ? { value: 'State Of Grace', focus() {} }
      : { querySelector: () => null }),
  };
  lift(APP, ['submitTrack', 'skipToNextBlank'], env).submitTrack();
  assert.equal(sr.textContent, 'State Of Grace, written in. Track 2 next.');
});

test('the second row of a So Many Signs page is read out when it is turned over', () => {
  const sr = { textContent: '' };
  const env = { bonusLocked: false, signsTurned: false, bonusPuzzle: { second: { kind: 'T', ids: [0, 1] } },
    signsData: { names: ['rain cloud', 'kiss print'], marks: ['', ''] },
    $: (id) => (id === 'bonusSr' ? sr : null) };
  let fns;
  try { fns = lift(APP, ['turnSignsOver', 'signsSaid'], env); } catch { fns = lift(APP, 'turnSignsOver', env); }
  fns.turnSignsOver();
  assert.equal(sr.textContent, 'Pictures: rain cloud, kiss print.');
});
