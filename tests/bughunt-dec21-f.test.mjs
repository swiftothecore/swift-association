// The challenges as they are played: the risk batch's readouts, the forks, the verdict's counts.
// Each test drives the function as the page does, with the module round it stubbed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const styles = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

test('a staked page flashes the whole swing the bead total makes', () => {
  const flashed = [];
  const env = {
    currentChallenge: { rule: 'wager' }, riskRuleActive: () => true, riskMaxStake: () => 3,
    score: 4, roundStake: 3, round: 1, riskTrinket: [], beadSwing: null, betsMade: 0, betsWon: 0, NO_STAKE: 'no stake',
    pressRuleActive: () => false, riskProgressText: () => '', flashBeadDelta: (n) => flashed.push(n),
  };
  const { applyRiskScoring, settleRiskRow } = lift(APP, ['applyRiskScoring', 'settleRiskRow'], env);
  const page = (correct) => { applyRiskScoring(correct); settleRiskRow(correct); };
  page(true);                           // 3 beads held, the page's own one already added
  assert.equal(env.score, 7);
  assert.deepEqual(flashed, [4]);
  page(false);
  assert.equal(env.score, 4);
  assert.deepEqual(flashed, [4, -3]);
});

test('the seal stands down under a fork or a bank offer on a phone, as it does under a curtain', () => {
  assert.match(styles, /#screen-game\[data-covered\] ~ \.challenge-tab \{ visibility: hidden; \}/);
  const over = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8').match(/const over = screens\.game\.querySelector\("([^"]+)"\);[\s\S]{0,240}?screens\.game\.toggleAttribute\("data-covered", !!over\)/);
  assert.ok(over);
  assert.match(over[1], /\.chall-curtain/);
  assert.match(over[1], /\.chall-path-overlay/);
});

test('a missed page whose rule leaves songs out counts the songs that fit, not the songs that sing', () => {
  const songs = Array.from({ length: 5 }, (_, i) => ({ title: `Song ${i}`, lyrics: 'watch', album: 'Red' }));
  const say = (valid, isTimeout) => {
    const fb = { innerHTML: '', querySelector: () => null };
    const env = {
      $: (id) => (id === 'feedback' ? fb : { value: '', addEventListener() {} }),
      currentWord: 'watch', currentSongs: valid, currentLyricSongs: songs, currentMode: { examples: 2 },
      settings: { showExamples: true }, currentChallenge: { rule: 'chain' }, roundNamed: [], hintTier: 0,
      multiRuleActive: () => false, bothRuleActive: () => false, tapGridActive: () => false, commonRuleActive: () => false,
      songsContainingWord: () => songs,
      waveVerdictActive: () => true, wordRegex: () => /watch/, soCloseLine: () => null, deepCutRevealSong: () => null,
      revealedHintSong: () => null, rankByProximity: (l) => l, isAlbumAnswer: () => true, oneVersionEach: (l) => l,
      songCount: (l) => l.length, countWord: (n) => ['no', 'one', 'two', 'three', 'four', 'five'][n], lyricCard: () => '',
      moreSongsBlock: () => '', isNotFound: () => false, escapeHtml: (t) => t, censor: (t) => t, resetLyricReveals() {},
      verdictMarkup: (head, help) => head + help, verdictMark: () => '', verdictWord: () => '', siblingClause: () => '',
      waveProof: () => '', pageWave: () => null, turnSlip: () => '', verdictNextLabel: () => '', fillCountDots() {}, playSound() {},
    };
    lift(APP, ['showWrongFeedback', 'pageLeavesSongsOut', 'halfWrittenTitle', 'huntedSongHere', 'newSongRuleActive'], env).showWrongFeedback(isTimeout ? null : { title: 'Tim McGraw', lyrics: '' }, isTimeout);
    return fb.innerHTML.replace(/<[^>]+>/g, '').trim();
  };
  assert.match(say(songs.slice(0, 1), false), /one song fits the page/);
  assert.match(say(songs.slice(0, 2), true), /two songs fit the page/);
  assert.match(say(songs, false), /five songs do/);
  assert.match(say(songs, true), /five songs sing it/);
});

test('the shield names its shortcut only where there is a key to hold', () => {
  const row = (coarse) => {
    const env = {
      window: { matchMedia: () => ({ matches: coarse }) }, INSURE_KEY_LABEL: 'ctrl + I',
      insuranceTokens: 2, riskStartTokens: () => 3, roundInsured: false, roundLocked: false, round: 1, riskSaved: [], riskSkull: [],
      plural: (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, shieldMark: (held) => (held ? '#' : '.'),
    };
    return lift(APP, ['insuranceRowHTML', 'insureChordable'], env).insuranceRowHTML();
  };
  for (const coarse of [false, true]) {
    assert.match(row(coarse), /aria-label="2 shields left">##\.</);
    assert.match(row(coarse), />shield this page/);
  }
  assert.match(row(false), /shield this page <span class="rss-key">ctrl \+ I</);
  assert.doesNotMatch(row(true), /ctrl \+ I/);
});

test("a Wildcard page that bars the word from the title says so in its rule marks", () => {
  const title = (id) => {
    const env = {
      devRuleTerms: null, gameType: 'challenge', currentChallenge: { rule: 'wildcard' }, roundWildcard: { id },
      currentMode: {}, settings: {}, effectiveNoTitle: () => false, ruleTermsFrom: (levers) => ({ title: !levers.noTitle }),
      ruleShapeFor: () => ({}), isWildcardRound: () => true,
    };
    return lift(APP, 'currentRuleTerms', env).currentRuleTerms().title;
  };
  assert.equal(title('notitle'), false);
  assert.equal(title('vowel+notitle'), false);
  assert.equal(title('titleword'), true);
  assert.equal(title('album'), true);
});

test('the explicit-words switch and the album palette reach the page being played', () => {
  const drawn = (key, roundLocked) => {
    const calls = [];
    let masked = false;
    const note = (name) => () => calls.push(name);
    const env = {
      screens: new Proxy({}, { get: (_, k) => ({ classList: { contains: () => k === 'game' } }) }),
      SETTINGS_DRAWN_IN: new Set(['censorExplicit', 'colorBlindAlbums']), settings: { censorExplicit: key === 'censorExplicit' },
      roundLocked, perkReveals: new Set(), tapGridActive: () => true, retintMultiBeads() {}, renderBracelet() {}, renderDayTape() {},
      renderChallengeProgress: note('banner'), renderTapGrid: note('tiles'), renderWhoseLine: note('line'),
      renderCommonUI: note('thread'), renderExcludedNote: note('excluded'), recensorPage: () => { masked = true; },
      $: (id) => ({ id, classList: { contains: () => false } }),
    };
    lift(APP, ['redrawUnderSettings', 'repaintLivePage'], env).redrawUnderSettings(key);
    return { calls, masked };
  };
  const all = ['banner', 'tiles', 'line', 'thread', 'excluded'];
  assert.deepEqual(drawn('censorExplicit', false).calls, all);
  assert.deepEqual(drawn('colorBlindAlbums', false).calls, all);
  assert.deepEqual(drawn('censorExplicit', true), { calls: [], masked: true });   // a verdict is masked, not dealt again
});

test('an endless Custom run says the page its lives ran out on, and is headed by its pages', () => {
  const said = (lives, roundResults = [true, true, false]) => {
    let head = null;
    const podium = { innerHTML: '', style: {} };
    const env = {
      $: (id) => (id === 'resultPodium' ? podium : { style: {}, addEventListener() {} }),
      customPreset: { id: 'a', name: 'Mine' }, currentMode: { lives }, customInfinite: () => true, devNoLog: true,
      roundResults, score: roundResults.filter(Boolean).length, escapeHtml: (t) => t, customLeverSummary: () => '', endRow: () => '',
      tallyTail: () => [], setFinalTally: (n, cells, unit) => { head = [n, unit, cells.filter(Boolean).map((c) => `${c.v} ${c.l}`).join()]; },
    };
    lift(APP, 'endCustom', env).endCustom();
    return [podium.innerHTML.match(/chall-result-status">([^<]*)/)[1], ...head];
  };
  for (const lives of [1, 3]) assert.deepEqual(said(lives), ['out of lives on page 3', 3, 'pages reached', '2 named']);
  assert.deepEqual(said(1, [false]), ['out of lives on page 1', 1, 'page reached', '0 named']);
});

test('a second Enter on the empty line of a turning page leaves the line open', () => {
  const press = (value) => {
    const input = { value, disabled: false };
    const env = { settingsPauseActive: false, roundLocked: false, roundClockPending: true, pendingRoundSubmission: null, activeIndex: -1, suggestionIndex: -1, $: () => input };
    lift(APP, 'submitAnswer', env).submitAnswer(null, false);
    return [input.disabled, env.pendingRoundSubmission && env.pendingRoundSubmission.value];
  };
  assert.deepEqual(press(''), [false, null]);
  assert.deepEqual(press('Love Story'), [true, 'Love Story']);   // a real early answer is still held
});

test("Enter on a button off the page is that button's, even over a briefing", () => {
  const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const from = source.indexOf('const onKey = (e) => {\n        if (e.key !== "Enter") return;');
  const body = source.slice(source.indexOf('=>', from) - 4, source.indexOf('\n      };', from) + 8);
  const press = (where) => {
    let started = 0;
    const button = { where };
    const onKey = new Function('$', 'screens', 'next', `return ${body}`)(
      () => ({ classList: { contains: () => false } }),
      { game: { contains: (el) => el.where === 'page' } }, () => started++);
    onKey({ key: 'Enter', repeat: false, target: { closest: () => (where ? button : null) }, preventDefault() {}, stopPropagation() {} });
    return started;
  };
  assert.equal(press('desk'), 0);
  assert.equal(press('page'), 1);   // what lies under the curtain still cannot be reached
  assert.equal(press(null), 1);
});

test('Common Thread reads a word\'s songs off the index, once per catalogue', () => {
  let read = 0;
  const song = (title, lyrics) => ({ title, get lyrics() { read++; return lyrics; } });
  const taylor = [song('A', 'a hazy day'), song('B', 'hazed over'), song('C', 'nothing here')];
  const env = {
    allSongs: taylor, threadSongs: new WeakMap(), addedLettersRegex: () => /haze/, oneVersionEach: (l) => l,
    releasedSongs: () => env.allSongs, songsContainingWord: () => env.allSongs.slice(0, 2),   // the index: lenient, so it holds "hazy" too
  };
  const { songsThreadingWord } = lift(APP, 'songsThreadingWord', env);
  assert.deepEqual(songsThreadingWord('haze').map((s) => s.title), ['B']);
  assert.equal(read, 2);             // only the songs the index names, never the whole catalogue
  songsThreadingWord('haze');
  assert.equal(read, 2);             // and not again on the next page
  env.allSongs = [song('Guest', 'haze'), song('Other', 'hazes')];
  assert.deepEqual(songsThreadingWord('haze').map((s) => s.title), ['Guest', 'Other']);
});
