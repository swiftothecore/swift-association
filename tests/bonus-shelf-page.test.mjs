import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../js/config.js';
import { sleeveName } from '../js/sleeves.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const app = read('js/app.js'), css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, ''), html = read('index.html');
const game = (id) => C.BONUS_GAMES.find((g) => g.id === id);

// The shelf's record wording, over whatever boards a test puts on the notebook.
function shelf(board = {}, tracks = {}) {
  const env = {
    ...C, sleeveName, bonusGame: null, chainClockSecs: 0,
    bonusRecord: (id) => ({ best: 0, plays: 0, last: 0, sweep: 0, swept: false, ...board[id] }),
    loadTracks: () => tracks,
    // one-liners, which lift() cannot cut out of the file
    bonusTimed: (g) => !!g.timed,
    bonusNet: (g) => g.id === 'nashville', bestOfText: (g, best) => (g.id === 'nashville' ? `${best}` : `${best} / ${env.bonusMaxScore(g)}`),
    bonusMaxScore: (g) => C.BONUS_ROUNDS * (g.points || 1), endlessRecord: (g) => env.bonusRecord(`${g.id}#endless`),
  };
  return lift(APP, ['zinePlayed', 'bonusRunLength', 'bonusRecordRows', 'bonusBestText', 'zineTileLines', 'bonusRecordSpoken',
    'bonusShelfLabel', 'trackRecordRows', 'trackTimed', 'trackFastest', 'bonusSeconds', 'bonusBest', 'fmtTimeFine'], env);
}

test('an unplayed zine says what a run is, off the clock that run really has', () => {
  const s = shelf();
  assert.deepEqual(s.bonusRecordRows(game('then-what')), [['10 pages', `${C.BONUS_CHAIN_SECONDS} seconds each`]]);
  assert.deepEqual(s.bonusRecordRows(game('nashville')), [['10 pages', `${C.BONUS_NASHVILLE_SECONDS} seconds each`]]);
  assert.deepEqual(s.bonusRecordRows(game('spot-the-slip')), [['10 pages', `${C.BONUS_SLIP_SECONDS} seconds each`]]);
  assert.deepEqual(s.bonusRecordRows(game('track-by-track')), [['one album', 'one clock']]);
  for (const g of C.BONUS_GAMES) assert.deepEqual(s.zineTileLines(g), ['unplayed'], g.id);
  assert.equal(s.bonusRecordSpoken(game('redacted')), 'Unplayed.');
});

test('an album written out in an old save with no time kept is never the best one', () => {
  const rows = (tracks) => shelf({}, tracks).bonusRecordRows(game('track-by-track'));
  assert.deepEqual(rows({ Fearless: { plays: 1 }, Red: { plays: 2, best: 61.2 }, Lover: { plays: 1, best: 80 } }), [['best 1:01.20', 'Red'], ['played 4']]);
  assert.deepEqual(rows({ Fearless: { plays: 1 } }), [['played 1']]);
});

test('a record is two rows on the open leaf and never more than two lines on the shelf', () => {
  const s = shelf({
    'sing-it-back': { best: 10, plays: 7, sweep: 99.42, swept: true }, 'sing-it-back#endless': { best: 19, plays: 4 },
    redacted: { best: 53, plays: 9, swept: true }, 'redacted#endless': { best: 25, plays: 2 },
    'only-here': { best: 31, plays: 3 }, 'word-cloud#endless': { best: 5, plays: 2 },
    'aaron-or-jack': { best: 9, plays: 1 }, nashville: { best: -3, plays: 2 },
    'then-what': { best: 40, plays: 6, swept: true }, 'then-what#endless': { best: 22, plays: 2 },
  }, { 'The Tortured Poets Department': { best: 98.21, plays: 9 }, 1989: { best: 122.9, plays: 3 } });
  assert.deepEqual(s.bonusRecordRows(game('sing-it-back')), [['best 10 / 10', 'swept 1:39.42'], ['endless 19', 'played 7']]);
  assert.deepEqual(s.zineTileLines(game('sing-it-back')), ['swept 1:39.42', 'endless 19']);
  // Swept with no time kept: said on both, and the best stays, since there is more of it to win.
  assert.deepEqual(s.bonusRecordRows(game('redacted')), [['best 53 / 60', 'swept'], ['endless 25', 'played 9']]);
  assert.deepEqual(s.zineTileLines(game('redacted')), ['best 53 / 60', 'swept']);
  // At full marks the sweep and the best are one fact, which leaves room for the other board.
  assert.deepEqual(s.zineTileLines(game('then-what')), ['swept 40 / 40', 'endless 22']);
  assert.deepEqual(s.zineTileLines(game('only-here')), ['best 31 / 50', 'played 3']);
  assert.deepEqual(s.zineTileLines(game('aaron-or-jack')), ['best 9 / 10', 'played 1']);
  // A score that can end below zero is not out of ten.
  assert.deepEqual(s.zineTileLines(game('nashville')), ['best -3', 'played 2']);
  assert.equal(s.bonusRecordSpoken(game('nashville')), 'Best -3, played 2.');
  // Only ever played endless: the ten-page side is still explained, and the shelf still has two lines.
  assert.deepEqual(s.bonusRecordRows(game('word-cloud')), [['10 pages', `${C.BONUS_CLOUD_SECONDS} seconds each`], ['endless 5']]);
  assert.deepEqual(s.zineTileLines(game('word-cloud')), ['endless 5']);
  // The time first and the album's short name, which is the pair that fits.
  assert.deepEqual(s.zineTileLines(game('track-by-track')), ['best 1:38.21', 'Tortured Poets']);
  assert.deepEqual(s.bonusRecordRows(game('track-by-track')), [['best 1:38.21', 'Tortured Poets'], ['played 12']]);
  assert.equal(s.bonusRecordSpoken(game('redacted')), 'Best 53 of 60, swept, endless 25, played 9.');
  assert.equal(s.bonusRecordSpoken(game('word-cloud')), 'Endless 5.');
});

test('the shelf label counts what is here, then what is played, then what is swept', () => {
  assert.equal(shelf().bonusShelfLabel(), `${C.BONUS_GAMES.length} on the shelf · the first six are taps`);
  // The word "six" is the roster's order: Sing It Back is the first zine that asks for a word.
  assert.equal(C.BONUS_GAMES.findIndex((g) => g.id === 'sing-it-back'), 6);
  assert.equal(shelf({ redacted: { best: 4, plays: 1 }, 'nashville#endless': { best: 3, plays: 1 } }).bonusShelfLabel(), '1 of 14 played');
  const all = Object.fromEntries(C.BONUS_GAMES.map((g) => [g.id, { best: 1, plays: 1 }])), tracks = { Red: { best: 90, plays: 1 } };
  assert.equal(shelf(all, tracks).bonusShelfLabel(), '14 of 14 played');
  all.redacted.swept = true;
  assert.equal(shelf(all, tracks).bonusShelfLabel(), '1 of 13 swept');
});

test('every zine is described at one length, and the four that end Endless their own way say so', () => {
  for (const g of C.BONUS_GAMES) assert.ok(g.blurb.length >= 121 && g.blurb.length <= 133, `${g.id}: ${g.blurb.length}`);
  assert.deepEqual(C.BONUS_GAMES.filter((g) => g.endlessTip).map((g) => g.id).sort(), ['nashville', 'only-here', 'redacted', 'then-what']);
});

test('a pick out of sight is brought back into view, and one in sight is left alone', () => {
  const pick = (top, playBottom, reduced = false) => {
    const moves = [];
    const open = { offsetWidth: 1, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ top }), scrollIntoView: (o) => moves.push(o) };
    const env = {
      BONUS_GAMES: C.BONUS_GAMES, document: { activeElement: null }, window: { innerHeight: 844 }, renderBonusPage() {},
      motionReduced: () => reduced, animInstant: () => false, localStorage: { setItem() { throw new Error('full'); } },
      $: (id) => (id === 'bonusBody' ? { querySelector: () => open } : { getBoundingClientRect: () => ({ bottom: playBottom }) }),
    };
    lift(APP, 'selectBonusGame', env).selectBonusGame('redacted');
    assert.equal(env.bonusPick, 'redacted', 'a browser that will not store it still opens it');
    return moves;
  };
  assert.deepEqual(pick(-640, -300), [{ block: 'start', behavior: 'smooth' }]);
  assert.deepEqual(pick(-640, -300, true), [{ block: 'start', behavior: 'auto' }]);
  assert.deepEqual(pick(500, 900), [{ block: 'start', behavior: 'smooth' }]);
  assert.deepEqual(pick(230, 480), []);
});

test('the shelf is one Tab stop the arrows walk, and Enter on the open zine plays it', () => {
  assert.match(app, /x === g \? ' aria-current="true"' : ' tabindex="-1"'/);
  assert.match(app, /held\?\.matches\?\.\(onBonus \? "\.zine-tile" : "\.mx-tape"\)/);
  assert.match(app, /held\.matches\('[^']*\.zine-tile\[aria-current="true"\]'\)/);
  assert.match(html, /<p id="bonusSay" class="sr-only" aria-live="polite">/);
});

test('a press that moves nothing leaves a keyboard on the shelf', () => {
  const walk = (key, repeat, at) => {
    const tiles = ['a', 'b'].map((id, i) => ({ matches: (q) => q === '.zine-tile' || i === at, clicked: 0, blurred: 0, classList: { contains: () => false },
      blur() { this.blurred++; }, click() { this.clicked++; } }));
    const env = {
      screens: { stats: { classList: { contains: () => false } }, bonus: { classList: { contains: () => true } }, challenges: {} },
      browseKeyIsFree: () => true, document: { activeElement: tiles[at], body: {}, querySelector: () => null },
      $: () => ({ querySelectorAll: () => tiles }), sayBonusPick() { throw new Error('focus already says it'); },
    };
    lift(APP, 'handleBrowseArrow', env).handleBrowseArrow({ key, repeat, preventDefault() {} });
    return [tiles[at].blurred, tiles[1 - at].clicked];
  };
  assert.deepEqual(walk('ArrowRight', false, 0), [0, 1]);
  assert.deepEqual(walk('ArrowRight', true, 0), [0, 0]);
  assert.deepEqual(walk('ArrowLeft', false, 0), [0, 0]);
  assert.deepEqual(walk('ArrowRight', false, 1), [0, 0]);
});

test('the arrows name the zine lying open, which is the one Enter plays', () => {
  const said = { textContent: '' };
  const env = { BONUS_GAMES: C.BONUS_GAMES, bonusPicked: () => C.BONUS_GAMES[0],
    bonusRecordSpoken: (g) => `Record of ${g.id}.`, $: () => said };
  lift(APP, 'sayBonusPick', env).sayBonusPick();
  assert.equal(said.textContent, 'Spot the Slip, 1 of 14. Record of spot-the-slip.');
});

test('the charms link counts the open ones, and owns up to the secrets only when those are won', () => {
  const link = (won, earnedSecrets = 0) => {
    const ACHIEVEMENTS = [1, 2, 3].map((n) => ({ id: `open${n}` })).concat([1, 2].map((n) => ({ id: `sec${n}`, secret: true })));
    const earnedAchievements = Object.fromEntries([...ACHIEVEMENTS.slice(0, won), ...ACHIEVEMENTS.slice(3, 3 + earnedSecrets)].map((a) => [a.id, '2026-12-24']));
    const env = { ACHIEVEMENTS, earnedAchievements, achGroupOf: () => 'bonus', achMasked: (a) => !!a.secret,
      achSealedInTheme: () => ACHIEVEMENTS.filter((a) => a.secret && !earnedAchievements[a.id]).length };
    return lift(APP, ['charmsLinkWords', 'bonusCharmsLink'], env).bonusCharmsLink().replace(/<[^>]+>/g, '');
  };
  assert.equal(link(0), '3 charms to win here');
  assert.equal(link(2, 1), '2 of 3 charms won');
  assert.equal(link(3), '3 charms won · 2 still sealed');
  assert.equal(link(3, 2), 'all 5 charms won');
});

test('a sweep time from before the flag was kept still counts as a sweep', async () => {
  const { bonusRecord } = await import('../js/storage.js');
  assert.equal(bonusRecord('x', { x: { plays: 2, best: 10, sweep: 71.2 } }).swept, true);
  assert.equal(bonusRecord('x', { x: { plays: 2, best: 10 } }).swept, false);
});

test('a phone on its side keeps the drawer and the sound switch in Settings', () => {
  const q = '(min-width: 561px) and (max-width: 1000px) and (max-height: 480px) and (pointer: coarse)';
  const at = css.indexOf(`@media ${q} {`);
  assert.ok(at > 0);
  assert.match(css.slice(at, css.indexOf('\n}\n', at)), /\.sound-gear, \.night-gear, \.keepsakes-gear[^{]*\{ display: none; \}/);
  assert.ok(app.includes(`matchMedia("(max-width: 560px), ${q}")`), 'phoneDesk asks the stylesheet\'s question');
});

test('a notebook that played Correct the Slip loses its two boards and its charm, and nothing else', async () => {
  const kept = {};
  globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: (k) => { delete kept[k]; } };
  try {
    const { loadBonus, loadAchievements } = await import('../js/storage.js');
    kept[C.BONUS_KEY] = JSON.stringify({ 'spot-the-slip': { best: 9, plays: 2 }, 'spot-the-slip#endless': { best: 4, plays: 1 },
      'correct-the-slip': { best: 17, plays: 3 }, 'correct-the-slip#endless': { best: 6, plays: 1 } });
    assert.deepEqual(loadBonus(), { 'spot-the-slip': { best: 9, plays: 2 }, 'spot-the-slip#endless': { best: 4, plays: 1 } });
    kept[C.ACH_KEY] = JSON.stringify({ 'sweep-spot-the-slip': 1, 'sweep-correct-the-slip': 1 });
    assert.deepEqual(Object.keys(loadAchievements()), ['sweep-spot-the-slip']);
  } finally { delete globalThis.localStorage; }
});
