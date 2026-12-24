import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import * as config from '../js/config.js';
import { byId } from '../js/lineupdeck.js';
import { poolForHand } from '../js/lineuphand.js';

const APP = '../../js/app.js';

test('a no-log lineup run writes nothing to the goal board, at the deal or at the end', () => {
  const writes = [];
  const env = {
    ...config, devNoLog: true, lineupKept: ['headliners'], lineupNamed: [], lineupDiff: 'medium',
    blendCorpus: {}, goalById: byId, lineupRunPool: () => 'normal',
    recordLineupStart: (ids) => writes.push(['start', ids]),
    recordLineupRun: (v) => { writes.push(['run', v]); return []; },
    judgeLineupHand: () => [{ card: byId.headliners, state: 'won' }],
    lineupCovered: () => [], lineupPages: () => [], lineupCtx: () => ({}),
    lineupCardRecord: () => ({ won: 0, held: 0 }), DECK: [],
  };
  lift(APP, ['beginLineupRun', 'endLineup'], env);
  env.beginLineupRun();
  env.endLineup();
  assert.deepEqual(writes, []);
  // The same run logged is on the board twice over, as before.
  env.devNoLog = false;
  env.beginLineupRun();
  env.endLineup();
  assert.deepEqual(writes.map((w) => w[0]), ['start', 'run']);
});

test('a card that died on a page whose verdict never drew is not announced on the next run', () => {
  const env = { ...config, lineupGone: [{ name: 'Headliners', why: 'too few pages left for six' }] };
  lift(APP, ['resetRunState'], env);
  env.resetRunState();
  assert.deepEqual(env.lineupGone, []);
});

test('the naming key names the words the reach was counted on, not a difficulty the hand moved off', () => {
  const box = { hidden: false, innerHTML: '' };
  const counted = [];
  const env = {
    ...config, lineupDiff: 'hard', lineupKept: ['sworn-in'], lineupNamed: [], goalById: byId,
    blendCorpus: {}, $: () => box, escapeHtml: (s) => String(s),
    diffLabel: (id) => config.MODES[id].label,
    namesWanted: () => 1, lineupNameable: () => ['Wicked'], lineupNameVeto: () => '',
    lineupReach: (pool) => { counted.push(pool); return { Wicked: 4 }; },
  };
  lift(APP, ['renderLineupNaming', 'lineupRunPool', 'handPoolCeiling', 'poolRank'], env);
  env.POOL_RANK = { easy: 0, normal: 1, all: 1, hard: 2, ultra: 3 };
  env.POOL_LABEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard', ultra: 'Ultra' };
  env.poolForHand = poolForHand;
  env.renderLineupNaming();
  // Sworn In is dealt on easy and normal words only, so a Hard hand holding it plays Normal's.
  assert.deepEqual(counted, ['normal']);
  assert.match(box.innerHTML, /turn up on at Normal's words/);
  // A hand that leaves the words alone still names its difficulty.
  env.lineupDiff = 'medium';
  env.renderLineupNaming();
  assert.match(box.innerHTML, /turn up on at Normal</);
});

test('the blend deals a word once, whatever case each catalogue spells it in', () => {
  let installed = null;
  const env = {
    ...config,
    buildBlendGrouped: () => ({ grouped: [], merged: [] }),
    installCorpus: (grouped, words) => { installed = words; return {}; },
    snapshotCorpus: () => ({}), applyCorpus: () => {}, activeCorpus: 'taylor',
  };
  lift(APP, ['buildBlend'], env);
  env.buildBlend([
    { name: 'Taylor Swift', albums: [], words: ['Friday', 'Monday', 'love'] },
    { name: 'Ariana Grande', albums: [], words: ['friday', 'monday', 'love', 'rain'] },
  ]);
  assert.deepEqual(installed, ['Friday', 'Monday', 'love', 'rain']);
});

test("the blend takes Taylor's title aliases with her songs, so a name every other mode accepts still lands", async () => {
  const util = await import('../js/util.js');
  let opts = null;
  const env = {
    ...config,
    buildBlendGrouped: (cats) => ({ merged: [], grouped: cats.flatMap((c) => c.albums.map((a) =>
      ({ album: c.name + ' · ' + a.album, artist: c.name, songs: a.songs }))) }),
    installCorpus: (grouped, words, o) => { opts = o; return {}; },
    snapshotCorpus: () => ({}), applyCorpus: () => {}, activeCorpus: 'taylor',
  };
  lift(APP, ['buildBlend'], env);
  const song = (title) => ({ title, sections: [{ label: 'Verse', lines: ['the stars were on the ceiling'] }] });
  env.buildBlend([
    { name: config.HOME_ARTIST, albums: [{ album: 'evermore', songs: [song('exile'), song('evermore')] }], words: ['stars'] },
    { name: 'Ariana Grande', albums: [{ album: 'Sweetener', songs: [song('breathin')] }], words: ['stars'] },
  ]);
  // Hers, for the songs the shelf holds, and none for a song it does not (Let's Go is unreleased).
  assert.deepEqual(Object.keys(opts.aliases).sort(), ['evermore', 'exile']);
  assert.deepEqual(opts.aliases.exile, config.TITLE_ALIASES.exile);

  // And installCorpus files a table it is handed under the song, the way it files hers on Taylor's.
  const corpus = { ...config, ...util, songsContainingWord: () => [{}], indexPlayableWords: () => {},
    snapshotCorpus: () => ({}), baseTitleOf: (t) => t };
  lift(APP, ['installCorpus', 'apostropheSpellings'], corpus);
  corpus.installCorpus([{ album: 'evermore', artist: config.HOME_ARTIST, songs: [song('exile')] }], ['stars'],
    { aliases: { exile: ['exile bon iver'] } });
  assert.equal(corpus.titleIndex.get(util.normalizeTitle('exile bon iver'))?.title, 'exile');
});

test("Off The Cuff's countdown holds full under the page turn, where the judge's stopwatch has not started", () => {
  const el = { dataset: { cuff: '10' }, textContent: '', classList: { toggle() {}, remove() {} } };
  const env = {
    gameType: 'lineup', roundLocked: false, roundClockPending: true,
    screens: { game: { classList: { contains: () => true } } },
    document: { querySelector: () => el },
    pausedStopwatchAt: null,
    roundStart: 0, performance: { now: () => 4000 },   // four seconds since advanceRound's stamp
  };
  lift(APP, ['paintLineupCuff'], env);
  env.paintLineupCuff();
  assert.equal(el.textContent, '10s');
  // Once the page is up and the clock running, it counts from the stopwatch the judge reads.
  env.roundClockPending = false;
  env.roundStart = 1500;
  env.paintLineupCuff();
  assert.equal(el.textContent, '8s');
});

test('a lineup panel redrawn while the blend builds still clears its building line when it lands', async () => {
  let land;
  const env = {
    blendCorpus: null, blendBuilding: null,
    fetchBlendCats: () => new Promise((resolve) => { land = resolve; }),
    paintedOnce: async () => {}, buildBlend: () => { env.blendCorpus = {}; },
  };
  lift(APP, ['warmBlendCorpus'], env);
  const heard = [];
  env.warmBlendCorpus(() => heard.push('first panel'));
  // A difficulty tab re-renders the panel, which asks again while the first build is running.
  env.warmBlendCorpus(() => heard.push('redrawn panel'));
  land([]);
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(heard, ['first panel', 'redrawn panel']);
  assert.equal(env.blendBuilding, null);
});
