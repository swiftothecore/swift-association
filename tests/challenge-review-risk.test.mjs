// The betting cards (Press Your Luck, Confidence Wager, Insurance): what their row over the word and
// their slips say, held to what the run then does. Each promise a slip prints is a sum, so the sums
// are checked against every way the rest of the run could go.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { CHALLENGE_BY_ID, PRESS_RIDE_STEP, TOTAL_ROUNDS } from '../js/config.js';
import { escapeHtml } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const text = (html) => html.replace(/<svg[^]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ').trim();
const side = (id, dark) => (dark ? { ...CHALLENGE_BY_ID[id], ...CHALLENGE_BY_ID[id].hard } : CHALLENGE_BY_ID[id]);

// A run of one of the cards, standing where `state` puts it, with the functions named lifted into it.
// The rule's own one-line questions are answered off the card, as the game answers them.
function run(id, dark, names, state = {}) {
  const c = side(id, dark), is = (rule) => () => c.rule === rule;
  const env = {
    currentChallenge: c, challengeDark: dark, TOTAL_ROUNDS, PRESS_RIDE_STEP, NO_STAKE: 'no stake', riskRuleActive: () => true,
    pressRuleActive: is('press'), wagerRuleActive: is('wager'), doubleRuleActive: is('doubleup'), insuranceRuleActive: is('insurance'),
    beadScoredRule: () => c.rule !== 'insurance', riskTarget: () => c.target, riskMaxStake: () => c.maxStake, riskStartTokens: () => c.tokens,
    pressMinRide: () => c.pressMinRide || 0,
    score: 0, beadPot: 0, beadRide: 0, beadRideBest: 0, beadRideBanked: 0, beadsBanked: 0, beadsWiped: 0, potsWiped: 0,
    round: 1, roundLocked: false, roundStake: 0, stakeChosen: true, betsMade: 0, betsWon: 0, roundResults: [], riskTrinket: [],
    riskSaved: [], riskSkull: [], roundInsured: false, insuranceTokens: 0, insuranceSpent: 0, insuranceDead: false,
    riskRowHeld: false, beadSwing: null, PRESS_TRINKET_RIDE: 3, plural, escapeHtml, ...state,
  };
  lift(APP, names, env);
  return env;
}

// The most a Press run can end on from here, trying every page's bank or ride.
function pressBest(env, floor, page = env.round + 1, score = env.score, pot = env.beadPot, ride = env.beadRide) {
  if (page > TOTAL_ROUNDS) return score + pot;
  const on = pressBest(env, floor, page + 1, score, pot + (ride + 1) * PRESS_RIDE_STEP, ride + 1);
  return pot > 0 && ride >= floor ? Math.max(on, pressBest(env, floor, page + 1, score + pot, PRESS_RIDE_STEP, 1)) : on;
}

test('the bank or ride slip only says a run is won, lost, or alive when it is', () => {
  const seen = new Set();
  for (const dark of [false, true]) {
    const { target, pressMinRide: floor = 0 } = side('press-your-luck', dark), env = run('press-your-luck', dark, ['pressStubs']);
    for (let round = Math.max(1, floor); round < TOTAL_ROUNDS; round++)
      for (let ride = Math.max(1, floor); ride <= Math.min(round, 6); ride++)
        for (let score = 0; score <= target + 1; score++) {
          const pot = (ride * (ride + 1)) / 2;
          Object.assign(env, { round, roundLocked: true, score, beadPot: pot, beadRide: ride });
          const [bank, on] = env.pressStubs(), left = TOTAL_ROUNDS - round;
          const banked = pressBest({ ...env, score: score + pot, beadPot: 0, beadRide: 0 }, floor), best = pressBest(env, floor);
          const at = `${dark ? 'dark' : 'base'} page ${round}, ${score} banked, ride ${ride}: ${bank.note}`;
          assert.equal(text(bank.sum), score + pot >= target ? `${score + pot} banked` : `${score + pot} of ${target} banked`, at);
          if (score >= target) assert.equal(bank.note, 'your win is already safe', at);
          else if (score + pot >= target) assert.equal(bank.note, "that's the win", at);
          else if (best < target) assert.equal(bank.note, `${target} is out of reach either way`, at);
          else if (banked < target) assert.match(bank.note, left === 1 ? /^page 13 can't win the other \d+$/ : new RegExp(`^the last ${left} pages can't win the other \\d+$`), at);
          else assert.match(bank.note, new RegExp(`^${target - score - pot} to go`), at);
          assert.match(on.sum, new RegExp(` ${pot + ride + 1}$`), at);
          seen.add(bank.note.replace(/\d+/g, 'n'));
        }
  }
  assert.ok(seen.has('n to go, and the new pot is shut for n pages'), [...seen].join(' | '));
});

test('the most a run can still reach is exact, on both bead cards', () => {
  for (const dark of [false, true]) {
    const floor = side('press-your-luck', dark).pressMinRide || 0, env = run('press-your-luck', dark, ['riskMostBeads']);
    for (let round = 1; round <= TOTAL_ROUNDS; round++)
      for (let ride = 0; ride <= Math.min(round, 5); ride++) {
        Object.assign(env, { round, roundLocked: true, score: 7, beadPot: (ride * (ride + 1)) / 2, beadRide: ride });
        assert.equal(env.riskMostBeads(), pressBest(env, floor), `page ${round}, ride ${ride}`);
      }
    const max = side('confidence-wager', dark).maxStake, bet = run('confidence-wager', dark, ['riskMostBeads']);
    for (let toCome = 0; toCome <= 5; toCome++)
      for (let score = 0; score <= 9; score++) {
        const best = (held, left) => !left ? held : Math.max(...Array.from({ length: Math.min(max, held) + 1 }, (_, s) => best(held + s + 1, left - 1)));
        Object.assign(bet, { round: TOTAL_ROUNDS - toCome, roundLocked: true, score });
        assert.equal(bet.riskMostBeads(), best(score, toCome), `${score} held, ${toCome} to come`);
      }
  }
  assert.equal(run('insurance', false, ['riskMostBeads']).riskMostBeads(), null);
});

test('the dark pot counts down to when it opens, and the last page never calls it shut', () => {
  const row = (state) => run('press-your-luck', true, ['potAside'], state).potAside();
  assert.equal(CHALLENGE_BY_ID['press-your-luck'].hard.pressMinRide, 2);
  assert.equal(row({ round: 1 }), 'opens in 2 pages');
  assert.equal(row({ round: 2, beadRide: 1, beadPot: 1 }), 'opens in 1 page');
  assert.equal(row({ round: 2, roundLocked: true, beadRide: 2, beadPot: 3 }), 'open');
  assert.equal(row({ round: 12 }), 'yours if page 13 lands');              // it would open on 13, which has no offer after it
  assert.equal(row({ round: 12, beadRide: 1, beadPot: 1 }), 'opens in 1 page');
  assert.equal(row({ round: 13, beadRide: 1, beadPot: 1 }), 'yours if this lands');
  assert.equal(row({ round: 13 }), 'last page');
  assert.equal(row({ round: 13, roundLocked: true, roundResults: Array(13).fill(true), beadRide: 2, beadPot: 3 }), 'paid out');
  const base = (state) => run('press-your-luck', false, ['potAside'], state).potAside();
  assert.equal(base({ round: 5, beadRide: 1, beadPot: 1 }), '');
  assert.equal(base({ round: 13, beadRide: 1, beadPot: 1 }), 'yours if this lands');
});

test("the dark target still asks for a ride of four, whatever the lock", () => {
  const { target } = side('press-your-luck', true);
  const cap = (deepest, pages = TOTAL_ROUNDS) => (pages <= 0 ? 0 : Math.max(...Array.from({ length: Math.min(deepest, pages) },
    (_, i) => ((i + 1) * (i + 2)) / 2 + cap(deepest, pages - i - 1))));
  assert.equal(cap(3), 25);
  assert.ok(cap(3) < target && cap(4) >= target);
  assert.equal(target, CHALLENGE_BY_ID['press-your-luck'].target + 10);
});

test('a stub pays what is printed on it', () => {
  for (const dark of [false, true]) for (const held of [1, 2, 7]) {
    const el = () => ({ style: {}, dataset: {}, appendChild() {}, querySelectorAll: () => [], innerHTML: '' });
    const panel = el();
    const env = run('confidence-wager', dark, ['showWagerStake', 'applyRiskScoring'], {
      score: held, $: el, document: { createElement: () => panel, querySelector: el }, riskTargetMet: () => false, touchFirst: () => true,
      wagerTease: () => ({ tier: 'rare', spread: 'spread', history: 'history' }), RISK_TICK: '', RISK_CROSS: '', performance: { now: () => 0 },
    });
    env.showWagerStake(() => {});
    const stubs = [...panel.innerHTML.matchAll(/data-stake="(\d)"[^]*?rs-win">\+(\d)<[^]*?rs-lose">(-?\d)</g)].map((m) => m.slice(1).map(Number));
    assert.equal(stubs.length, Math.min(env.riskMaxStake(), held) + 1);
    for (const [stake, wins, costs] of stubs) for (const right of [true, false]) {
      Object.assign(env, { roundStake: stake, score: held + (right ? 1 : 0), beadSwing: null });   // the page's own bead is in already
      env.applyRiskScoring(right);
      assert.equal(env.score - held, right ? wins : costs, `stake ${stake}, ${right ? 'right' : 'wrong'}`);
      assert.deepEqual(env.beadSwing, right || stake ? { n: right ? wins : costs, words: !stake ? 'no stake' : right ? 'bet won' : 'bet lost' } : null);
    }
    env.score = held;
    assert.match(text(panel.innerHTML), held < env.riskMaxStake() ? /you can only stake the beads you hold/ : /beads you win or lose/);
  }
});

test('with nothing to stake the slip turns the card over instead of asking', () => {
  const el = () => ({ style: {}, dataset: {}, appendChild() {}, querySelectorAll: () => [], innerHTML: '' });
  const panel = el();
  run('confidence-wager', false, ['showWagerStake'], { score: 0, $: el, document: { createElement: () => panel, querySelector: el },
    riskTargetMet: () => false, touchFirst: () => false, performance: { now: () => 0 },
    wagerTease: () => ({ tier: 'rare', spread: 'sung in only a few songs', history: 'you have missed it once' }) }).showWagerStake(() => {});
  assert.equal((panel.innerHTML.match(/<button/g) || []).length, 1);
  assert.match(panel.innerHTML, /data-stake="0"/);
  assert.equal(text(panel.innerHTML.replace(/<\/p>|<\/span>/g, ' ')).replace(/\s+/g, ' '),
    'nothing left to stake sung in only a few songs you have missed it once turn it over get it right, and you have a bead again');
});

test('past the target the slip names the most that can be bet and still win', () => {
  for (const dark of [false, true]) for (let over = 0; over <= 5; over++) {
    const env = run('confidence-wager', dark, ['wagerKeepLine'], { score: side('confidence-wager', dark).target + over });
    const cap = env.riskMaxStake(), said = env.wagerKeepLine(cap), most = said.match(/stake (\d+)/);
    const safe = most ? +most[1] : cap;
    assert.ok(env.score - safe >= env.riskTarget(), said);
    assert.ok(safe === cap || env.score - (safe + 1) < env.riskTarget(), said);
  }
});

// The answer moves the beads at once, and nothing on the page may say so until the verdict is up.
test('the row and the note under it stand still from the answer to the verdict', () => {
  for (const [id, state, right] of [['press-your-luck', { beadPot: 6, beadRide: 3, score: 1, round: 9 }, false],
    ['press-your-luck', { beadPot: 6, beadRide: 3, score: 1, round: 9 }, true],
    ['confidence-wager', { roundStake: 3, score: 5, round: 9 }, false], ['confidence-wager', { roundStake: 3, score: 5, round: 9 }, true],
    ['insurance', { insuranceTokens: 1, roundInsured: true, round: 9 }, false]]) {
    const banner = { className: '', dataset: {}, innerHTML: '', addEventListener() {}, classList: { add() {}, contains: () => false }, querySelector: () => null };
    const margin = { hidden: true, dataset: {}, innerHTML: '', querySelector: () => null };
    const env = run(id, false, ['renderRiskBanner', 'renderBeadMargin', 'settleRiskRow', 'riskProgressText', 'riskCountHTML', 'potAside',
      'knockTargetMet', 'insuranceRowHTML', 'riskMostBeads', 'applyRiskScoring'], { ...state, ensureChallBanner: () => banner, ensureChallMargin: () => margin,
      riskTargetMet: () => false, $: (n) => (n === 'challMargin' ? margin : banner), beadSwingHTML: ({ n, words }) => `${n} ${words}`,
      shieldMark: () => '', SHIELD_BROKEN: '', deadRunReason: () => '', insureChordable: () => false, performance: { now: () => 0 }, roundResults: Array(8).fill(true) });
    env.renderChallengeMargin = env.renderBeadMargin;
    env.renderRiskBanner();
    const before = banner.innerHTML;
    assert.ok(before);
    env.roundLocked = true;
    env.roundResults.push(right);
    if (right) env.score += 1;
    env.applyRiskScoring(right);
    env.renderRiskBanner();
    env.renderBeadMargin();
    assert.equal(banner.innerHTML, before, `${id}: the row gave the page away`);
    assert.equal(margin.innerHTML, '', `${id}: the note gave the page away`);
    env.settleRiskRow(right);
    assert.notEqual(banner.innerHTML, before, `${id}: the verdict settled nothing`);
    if (!right && id !== 'insurance') assert.match(banner.innerHTML, id === 'press-your-luck' ? /-6 pot wiped/ : /-3 bet lost/);
  }
});

test('a run left while its answer is being circled leaves nothing to say on the next one', () => {
  const reset = app.match(/\nfunction resetRunState\([^]*?\n}\n/)[0];
  assert.match(reset, /riskRowHeld = false;/);
  assert.match(reset, /beadSwing = null;/);
  assert.match(app.match(/\nfunction playVerdict\([^]*?\n}\n/)[0], /if \(riskRowHeld\) settleRiskRow\(correct\);/);
});

test('the last pot is paid a bead at a time, and a run closed part-way is owed only the rest', () => {
  for (const closeAfter of [0, 3, 99]) {
    const due = [];
    const env = run('press-your-luck', false, ['payLastPot', 'bankPot'], { round: 13, roundLocked: true, score: 10, beadPot: 10, beadRide: 4,
      motionReduced: () => false, animInstant: () => false, flashBeadDelta() {}, playSound() {}, renderRiskBanner() {},
      screens: { game: { classList: { contains: () => true } } }, setTimeout: (f) => due.push(f) });
    env.payLastPot();
    for (let i = 0; due.length && i < closeAfter; i++) {
      due.shift()();
      assert.equal(env.score + env.beadPot, 20);
      assert.equal(env.score, Math.min(20, 11 + i));
    }
    env.bankPot(true);                    // endChallenge's settle
    while (due.length) due.shift()();     // ...and any bead still on its way
    assert.deepEqual([env.score, env.beadPot], [20, 0]);
  }
});

test('Insurance is won and headed on pages survived, and its best is named for what it counts', () => {
  const tally = (results, dead) => { const t = run('insurance', false, ['challengeTally'], { roundResults: results, insuranceDead: dead }).challengeTally(CHALLENGE_BY_ID.insurance); return [t.got, t.unit]; };
  assert.deepEqual(tally([...Array(11).fill(true), false, false], false), [13, 'pages survived']);
  assert.deepEqual(tally([true, true, true, false], true), [3, 'pages survived']);
  const line = (spent, saved) => run('insurance', false, ['insuranceSurvivedLine'], { insuranceSpent: spent, riskSaved: Array(saved).fill(true) }).insuranceSurvivedLine();
  assert.equal(line(0, 0), 'every shield still in hand');
  assert.equal(line(1, 0), '1 shield spent, and not needed');
  assert.equal(line(1, 1), '1 miss taken by a shield');
  assert.equal(line(3, 2), '2 misses taken by shields · 1 shield not needed');
  assert.equal(line(3, 1), '1 miss taken by a shield · 2 shields not needed');
});

test("one side's best is said once, in its own unit, for the shelf, the results, and the strips to the other side", () => {
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const { sideBest, sideStanding } = lift(APP, ["sideBest", "sideUnit", "judgedBestUnit", "sideStanding"],
    { plural, TOTAL_ROUNDS: 13, surviveTarget: () => 31, RISK_RULES: new Set(["press", "wager", "insurance", "doubleup"]) });
  const said = (rule, n) => sideBest({ rule }, n);
  assert.deepEqual(["insurance", "press", "ink", "newsong", "survive", "chain", "vanishing"].map((r) => said(r, 11)),
    ["best 11 right answers", "best 11 beads", "best 11 characters", "found on page 11", "best 11/31", "best 11 songs", "best 11/13"]);
  assert.deepEqual([said("insurance", 1), said("wager", 1), said("chain", 1)], ["best 1 right answer", "best 1 bead", "best 1 song"]);
  assert.equal(sideStanding({ rule: "newsong" }, 4), "beaten · found on page 4");
  assert.equal(sideStanding({ rule: "ink" }, 0), "beaten already", "beaten before its unit changed, so no best on file");
});

test("Insurance's keepsake counts the pages survived, and is foiled only for a run answered right all through", () => {
  const card = (run) => {
    const { headline, perfect } = lift(APP, 'buildCardMeta', { window: {}, todayKey: () => '2026-12-25', fmtClock: () => '', tallyTime: () => null, roundResults: [],
      gameType: 'challenge', challengeCard: { name: 'Insurance', dark: false, bead: false, ink: null, secs: null, total: 13, ...run }, settings: {}, dailyResultIsSealed: () => false }).buildCardMeta();
    return [`${headline[0].v} ${headline[0].l}`, perfect];
  };
  assert.deepEqual(card({ won: true, score: 11, survived: 13 }), ['13/13 pages survived', false]);
  assert.deepEqual(card({ won: true, score: 13, survived: 13 }), ['13/13 pages survived', true]);
  assert.deepEqual(card({ won: false, score: 3, survived: 5 }), ['5/13 pages survived', false]);
  assert.deepEqual(card({ won: false, score: 7, survived: null }), ['7/13 pages cleared', false]);   // every other card counts its right answers
});

test("the Wager's one rare word a run comes on pages 4 to 12, and never on the dark side", () => {
  const roll = app.match(/wagerRarePage = (c\.rule === "wager"[^;]*);/)[1];
  const page = (c, r) => vm.runInNewContext(roll, { c, Math: { floor: Math.floor, random: () => r } });
  assert.equal(page(side('confidence-wager', false), 0), 4);
  assert.equal(page(side('confidence-wager', false), 0.999), 12);
  assert.equal(page(side('confidence-wager', true), 0.5), 0);
  assert.equal(page(side('press-your-luck', false), 0.5), 0);
  const songs = { one: 1, uno: 1, pair: 2, duo: 2, trio: 3 };
  const deal = (rolls, state = {}) => { const env = run('confidence-wager', false, ['pickWagerRareWord'], { Math: { ...Math, floor: Math.floor, random: () => rolls.shift() },
    oneSongChallengeWords: () => ['one', 'uno'], wordBuckets: { normalTail: ['pair', 'one', 'duo', 'trio'] }, usedWords: [], wordSpent: (w) => (state.spent || []).includes(w),
    validSongs: (w) => Array(songs[w]).fill({}), songCount: (l) => l.length }); return [env.pickWagerRareWord(), env.usedWords]; };
  assert.deepEqual(deal([0.4, 0.9]), ['uno', ['uno']]);
  assert.deepEqual(deal([0.6, 0]), ['pair', ['pair']]);
  assert.deepEqual(deal([0.6, 0.9]), ['duo', ['duo']]);
  assert.equal(deal([0.4, 0], { spent: ['one', 'uno'] })[0], 'pair');
  assert.equal(deal([0], { spent: Object.keys(songs) })[0], null);          // back to the ordinary draw
});

test('the slips answer to the keyboard, and not in their first moment', () => {
  const src = app.match(/const SLIP_DEAF_MS = \d+;\ndocument\.addEventListener\("keydown", (\(e\) => \{[^]*?\n\}), true\);/);
  assert.ok(src, 'the slips have no key handler');
  const press = (key, { stubs, focused = -1, at = 0, now = 1000, ...ev }) => {
    const took = [], buttons = stubs.map((data, i) => ({ dataset: data, click: () => took.push(['take', i]), focus: () => took.push(['on', i]) }));
    let stopped = false;
    vm.runInNewContext(`(${src[1]})(e)`, { SLIP_DEAF_MS: 400, settingsPauseActive: false, riskRuleActive: () => true, performance: { now: () => now },
      $: () => ({ dataset: { at }, querySelectorAll: () => buttons }), document: { activeElement: buttons[focused] || null },
      e: { key, target: {}, preventDefault() {}, stopImmediatePropagation() { stopped = true; }, ...ev } });
    return [took.join(), stopped];
  };
  const stakes = { stubs: ['0', '1', '2', '3'].map((stake) => ({ stake })) }, offer = { stubs: [{ i: '0', key: 'b' }, { i: '1', key: 'r' }] };
  assert.deepEqual(press('2', stakes), ['take,2', true]);
  assert.deepEqual(press('4', stakes), ['', false]);                        // no such stub
  assert.deepEqual(press('2', { ...stakes, now: 399 }), ['', true]);        // the tail of an answer: swallowed, and no bet
  assert.deepEqual(press('2', { ...stakes, repeat: true }), ['', true]);
  assert.deepEqual(press('2', { ...stakes, metaKey: true }), ['', false]);  // the browser's own
  assert.deepEqual(press('B', offer), ['take,0', true]);
  assert.deepEqual(press('r', offer), ['take,1', true]);
  assert.deepEqual(press('ArrowRight', offer), ['on,1', true]);
  assert.deepEqual(press('ArrowLeft', offer), ['on,0', true]);
  assert.deepEqual(press('ArrowRight', { ...offer, focused: 0 }), ['on,1', true]);
  assert.deepEqual(press('ArrowRight', stakes), ['on,0', true]);
  assert.deepEqual(press('Enter', stakes), ['', false]);                    // the stub it is on takes it by itself
  assert.deepEqual(press('Enter', { stubs: [{ stake: '0' }] }), ['take,0', true]);
  assert.deepEqual(press('Enter', { stubs: [{ stake: '0' }], target: { closest: (s) => /button/.test(s) } }), ['', false]);   // the quit button's own
});
