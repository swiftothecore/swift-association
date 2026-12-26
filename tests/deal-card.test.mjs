import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as config from '../js/config.js';
import { RUTHLESS_LENSES } from '../js/bonus.js';
import { dealBody, bonusDealTerms, ruthlessDealTerms, dealGoal, dealInk } from '../js/dealcard.js';
import { lift } from './helpers/lift.mjs';

// The card the dice deal: read first, started by its stamp, and free to turn down.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const APP = new URL('../js/app.js', import.meta.url);

const everything = [
  ...config.MODE_ORDER.map((mode) => ({ cat: 'difficulty', mode })),
  ...['3lives', 'sudden'].map((variant) => ({ cat: 'infinite', variant })),
  { cat: 'album', album: 'Red' }, { cat: 'guest', guest: 'x' }, { cat: 'daily' },
  ...config.BONUS_GAMES.filter((g) => g.ready).map((g) => ({ cat: 'bonus', bonus: g.id, album: g.timed ? 'Red' : undefined })),
  ...RUTHLESS_LENSES.map((l) => ({ cat: 'ruthless', lens: l.id })),
];

test('everything the dice can deal has a rule and an ink of its own', () => {
  for (const e of everything) {
    const g = config.BONUS_GAMES.find((x) => x.id === e.bonus);
    const body = dealBody(e, { blurb: g?.blurb });
    assert.ok(body && !/undefined/.test(body), JSON.stringify(e));
    assert.ok(!/—/.test(body));
    assert.ok(!/turn the corner|pick a record/i.test(body), 'the card talks about the shelf: ' + body);
    assert.match(dealInk(e, { album: '#111111', guest: '#222222', tint: g?.tint }), /^#[\da-f]{6}$/i, JSON.stringify(e));
  }
});

test('the terms and the goal are the ones the run is played on', () => {
  const g = (id) => config.BONUS_GAMES.find((x) => x.id === id);
  assert.deepEqual(bonusDealTerms(g('redacted'), { pages: 10, seconds: 25 }),
    ['10 pages', '25s a page', 'type the title, with suggestions', 'up to 6 points a page']);
  assert.ok(bonusDealTerms(g('track-by-track'), { pages: 10, seconds: 15 }).every((t) => !/10 pages|15s/.test(t)), 'it has no pages');
  assert.ok(ruthlessDealTerms({ pages: 10, penalty: 85 }).includes('giving up a page adds 85s'));
  assert.equal(dealGoal({ best: 0, unit: ' of 13', first: 'x' }), 'Your best is 0 of 13.', 'a run that scored nothing was still a run');
  assert.equal(dealGoal({ first: 'Score out of 13' }), 'Score out of 13');
});

test('the pen loop goes round the whole of a time, and round one figure of a score', () => {
  const env = { escapeHtml: String, briefWas: String, briefLoopSVG: () => '', BRIEF_GOAL: new RegExp(read('js/app.js').match(/const BRIEF_GOAL = \/(.*?)\/;/)[1]) };
  lift(APP, 'briefWinHTML', env);
  const ringed = (text) => env.briefWinHTML(text).match(/brief-goal-ink">([^<]*)</)?.[1];
  assert.equal(ringed('Your best is 3:24.10 so far.'), '3:24.10');
  assert.equal(ringed('Clear 9 of 13 pages.'), '9');
  assert.equal(ringed('Score out of 13'), '13');
});

function table(pool) {
  const env = {
    screens: { deal: { classList: { contains: () => env.up } } }, up: false, dealt: null, dealPassed: new Set(),
    buildRandomPool: () => pool, loadRandomSeen: () => ({}), goalLean: () => null, RANDOM_UNPLAYED_WEIGHT: 3, resolveRandomDifficulty() {},
    drawRandom: (from) => from[0] || null, dealFamily: (cat) => (cat === 'dark' ? 'challenge' : cat), notes: [],
    notifyNote: (...n) => env.notes.push(n), openDeal: (e) => { env.dealt = e; env.up = true; },
  };
  lift(APP, 'dealRandom', env);
  return env;
}

test('rolling again is something else: another shelf, and never a card already turned over', () => {
  const pool = ['challenge:a', 'challenge:b', 'dark:a', 'album:Red'].map((token) => ({ token, cat: token.split(':')[0] }));
  const env = table(pool), dealt = [];
  for (let i = 0; i < 4; i++) { env.dealRandom(); dealt.push(env.dealt.token); }
  assert.deepEqual(dealt, ['challenge:a', 'album:Red', 'challenge:b', 'dark:a']);
  env.dealRandom();   // all four passed: they go round again and the dice never come up empty
  assert.equal(env.dealt.token, 'challenge:a');
  assert.deepEqual(env.notes, []);
  // A fresh visit from the front page starts with nothing passed.
  env.up = false; env.dealRandom();
  assert.deepEqual([...env.dealPassed], ['challenge:a']);
  const empty = table([]); empty.dealRandom();
  assert.equal(empty.dealt, null);   // the six difficulties are always in the pool, so there is nothing to say
});

test('a challenge the dice explained does not explain itself again, but still names what it alone knows', () => {
  const run = (c, briefed) => {
    const env = { gameType: 'challenge', currentChallenge: c, round: 1, challengeBriefed: briefed, challengeTargetSong: { title: 'Clean' }, roundWildcard: {},
      challengeIntroHTML: () => 'intro', switchPageCardHTML: () => 'page', wildcardPageCardHTML: () => 'page', tourPageCardHTML: () => 'page' };
    lift(APP, 'roundCurtainHTML', env);
    return env.roundCurtainHTML();
  };
  assert.equal(run({ rule: 'vanishing' }, false), 'intro');
  assert.equal(run({ rule: 'vanishing' }, true), null);
  assert.equal(run({ rule: 'newsong' }, true), 'intro');
  assert.equal(run({ rule: 'album5', album: 'Red' }, true), 'intro');
  assert.equal(run({ rule: 'album5' }, true), null);
  for (const rule of ['switchup', 'wildcard', 'setlist']) {
    assert.deepEqual(run({ rule }, true), ['page']);
    assert.deepEqual(run({ rule }, false), ['intro', 'page']);
  }
});

test("the Daily's card counts the streak it would carry on", () => {
  const env = { ...config, streak: 0, todayKey: () => '2026-12-25', effectiveDailyStreak: () => ({ current: env.streak, best: 9 }),
    dealModeTerms: () => [], dailyMode: () => ({}), dailyPageNext: () => 0, dealGoal };
  lift('../../js/app.js', 'dealFacts', env);
  assert.equal(env.dealFacts({ cat: 'daily' }).goal, 'Score out of 13');
  env.streak = 3;
  assert.equal(env.dealFacts({ cat: 'daily' }).goal, 'Make it 4 days in a row.');
});
