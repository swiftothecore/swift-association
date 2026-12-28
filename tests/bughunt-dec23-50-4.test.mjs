// The Dec 23 bug hunt, area 4: guests, the bracelet and its card, the front page, the desk's
// daily objects and the shared helpers. Each test failed before its fix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';
import { censorText } from '../js/util.js';
import { DAILY_SECONDS, DAILY_SECONDS_FROM } from '../js/config.js';
import { ruleTermsFrom, ruleShapeFor, ruleMarkMarkup } from '../js/rulemarks.js';

const APP = '../../js/app.js';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// The line a screen reader is given as a page opens, and what it is told with the verdict (srTally).
function spokenProgress(run, tally = false) {
  const sr = { textContent: '' };
  const env = {
    $: (id) => (id === 'srStatus' ? sr : { classList: { toggle() {} } }),
    gameType: 'infinite', runBestPage: 0, runCarry: null, round: 1, roundResults: [], roundAlbums: [], lives: 3,
    customInfinite: () => false, surviveRuleActive: () => false, currentChallenge: null,
    BRACELET_ROW_CAP: 13, TOTAL_ROUNDS: 13, sessionRounds: () => 13, plural,
    braceletFilledCount: () => 0, srTally: '', currentMode: { label: 'Normal', seconds: 10 },
    ...run,
  };
  lift(APP, 'renderBracelet', env).renderBracelet();
  return tally ? env.srTally : sr.textContent;
}

test('an Infinite best of one page is read out as one page', () => {
  assert.match(spokenProgress({ runBestPage: 1 }), /Your best is 1 page\.$/);
  assert.match(spokenProgress({ runBestPage: 1, round: 2 }), /past your best of 1 page\.$/);
  assert.match(spokenProgress({ runBestPage: 24 }), /Your best is 24 pages\.$/);
});

test('a run played on lives says how many are left, and no other run does', () => {
  assert.match(spokenProgress({}), /Page 1\. Normal, 10 seconds a page\. 3 lives left\./);
  assert.match(spokenProgress({ round: 4, roundResults: [true, false, false], lives: 1 }), / 1 life left\./);
  assert.doesNotMatch(spokenProgress({ round: 4, roundResults: [false, false, true], lives: 1 }), /life/, 'only when the page before took one');
  assert.match(spokenProgress({ gameType: 'custom', customInfinite: () => true, lives: 12 }), / 12 lives left\./);
  assert.doesNotMatch(spokenProgress({ gameType: 'classic' }), /lives|life/);
  // At the verdict the note under it says what the miss cost (livesLeftNote), so the tally does not say it again.
  const missed = { round: 2, roundResults: [true, false], lives: 2 };
  assert.match(spokenProgress(missed, true), /^1 named so far\./);
  assert.doesNotMatch(spokenProgress(missed, true), /lives|life/);
  assert.match(spokenProgress({ ...missed, gameType: 'classic' }, true), /^1 correct so far\./);
});

test('the desk cassette masks a title when explicit words are censored', async () => {
  const node = () => ({
    textContent: '', style: { setProperty() {}, removeProperty() {} },
    setAttribute() {}, appendChild() {}, classList: { add() {} },
  });
  const title = node(), note = node();
  const svg = { ...node(), closest: () => null,
    querySelector: (q) => (q === '.cs-title' ? title : q === '.cs-note' ? note : node()) };
  const kept = { document: globalThis.document, window: globalThis.window, localStorage: globalThis.localStorage };
  const settings = { censorExplicit: true };
  globalThis.document = { querySelector: () => svg };
  globalThis.window = { addEventListener() {}, __devDate: '2027-01-01' };
  globalThis.localStorage = { getItem: () => JSON.stringify(settings), setItem() {}, removeItem() {} };
  try {
    const songs = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'))
      .flatMap((a) => a.songs.map((s, i) => ({ title: s.title, album: a.album, track: i + 1 })));
    const cassette = await import('../js/cassette.js');
    cassette.install(songs);
    const days = Array.from({ length: 3000 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));
    globalThis.window.__devDate = days.find((d) => cassette.pick(d).title === '"Slut!"');   // a day the tape comes up
    cassette.refresh();
    assert.equal(title.textContent, '"S**t!"');
    settings.censorExplicit = false;
    cassette.refresh();
    assert.equal(title.textContent, '"Slut!"');
  } finally { Object.assign(globalThis, kept); }
});

test('goddammit is masked like the goddamn it is a spelling of', () => {
  assert.equal(censorText('Goddammit, goddamn', true), 'G*******t, g*****n');
  assert.equal(censorText('Goddammit', false), 'Goddammit');
  assert.equal(censorText('dammit, damn', true), 'dammit, damn');   // the mild ones are left alone
});

// Each term is one box beside its own mark, so a line that wraps breaks between terms.
test("a Custom mode's levers are the same marked terms a difficulty's are, in the same order", () => {
  const row = { innerHTML: '' };
  const mode = { rounds: 13, seconds: 12, dropdown: true, pool: 'normal', noTitle: true, hintBudget: 3 };
  const env = {
    $: (id) => (id === 'customStartSummary' ? row : { addEventListener() {} }),
    document: { activeElement: null }, settings: {}, ruleTermsFrom, ruleShapeFor, ruleMarkMarkup,
    customDraftPreset: () => ({ name: 'Mine', filed: true, mode: {} }), normalizeCustomMode: () => mode,
    CUSTOM_DEFAULT_MODE: { pool: 'normal' }, TYPE_GLYPHS: { custom: '' }, escapeHtml: (s) => s,
    POOL_WORDS: { easy: 'common words', normal: 'normal words' },
  };
  const { renderCustomRow, modeTermList, customLeverSummary } =
    lift(APP, ['renderCustomRow', 'customLeverSummary', 'customTermList', 'modeTermList', 'modeRuleTerms', 'termPairsHTML'], env);
  const terms = () => {
    renderCustomRow();
    const levers = row.innerHTML.split('custom-active-levers">')[1].replace(/<svg.*?<\/svg>/g, '').replace(/<span class="sr-only">,<\/span>/g, '');
    return [...levers.matchAll(/<span class="chall-term">(.*?)<\/span>(?= |<)/g)].map((m) => m[1].replace(/<[^>]*>/g, ''));
  };
  assert.deepEqual(terms(), ['13 pages', '12s', 'suggestions', '3 hints', 'normal words', 'not in the title', 'title or lyric']);
  assert.deepEqual(modeTermList(mode).map((t) => t.text), ['12s', 'suggestions', 'normal words', 'not in the title', 'title or lyric']);
  assert.equal(customLeverSummary(mode), '13 pages · 12s · suggestions · 3 hints · normal words · not in the title · title or lyric');
  env.settings.enableHints = false;   // switched off everywhere, so the card stops promising them
  assert.ok(!terms().some((t) => /hint/.test(t)));
});

test("a reopened Daily's results wear the Daily's line in the masthead, not the front page's pick", () => {
  const tagline = { innerHTML: 'endless pages · 5 seconds each', classList: { toggle() {} } };
  const idle = { classList: { contains: () => false } };
  const env = {
    $: (id) => (id === 'tagline' ? tagline : { style: {}, querySelector: () => null }), plural, escapeHtml: (s) => s,
    gameType: 'infinite', currentMode: { seconds: 5, label: 'Ultra' }, MODES: { medium: { seconds: 10, label: 'Normal' } },
    DAILY_SECONDS, DAILY_SECONDS_FROM,
    screens: { ruthless: idle }, bonusGame: null, challengeDark: false, dailyRunDate: null,
    TOTAL_ROUNDS: 13, todayKey: () => '2026-12-23', settings: {}, devNoLog: true,
    dailyResultIsSealed: () => false, dailyAlbumShort: () => '',
  };
  const { showDailyResult } = lift(APP, ['showDailyResult', 'dailyMode', 'updateTagline', 'longDailyDay'], env);
  const line = () => tagline.innerHTML.replace(/<[^>]*>/g, '').replace(/\u00a0/g, ' ');
  showDailyResult({ score: 9 }, '2026-12-23');
  assert.equal(line(), "today's daily · 13 pages · 10 seconds each");
  showDailyResult({ score: 9 }, '2026-12-21');   // from the Stats calendar
  assert.equal(line(), "December 21's daily · 13 pages · 10 seconds each");
  // The clock belongs to the day, so the first fifteen-second daily says so and the days before it don't.
  showDailyResult({ score: 9 }, '2026-12-24');
  assert.equal(line(), "December 24's daily · 13 pages · 15 seconds each");
  assert.equal(env.MODES.medium.seconds, 10, 'Normal keeps its own clock');
});

test('an encore says the best on the page it opens on, as a fresh run does on page one', () => {
  const encore = { runCarry: { from: 13 }, round: 14 };
  assert.match(spokenProgress({ ...encore, runBestPage: 24 }), /Your best is 24 pages\.$/);
  assert.match(spokenProgress({ ...encore, runBestPage: 5 }), /You are past your best of 5 pages\.$/);
  assert.doesNotMatch(spokenProgress({ ...encore, round: 15, runBestPage: 24 }), /best/);
});

// Rendered, 1989's name went from 2.4:1 to 20.9:1; this pins the rule, and that it outranks both
// the day's and the night's album tint.
test("High contrast prints a dated note's album name in the page's own ink", () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const at = css.indexOf(':root body[data-contrast="high"] .an-name { color: var(--ink); }');
  assert.ok(at > css.indexOf(':root[data-theme="dark"] .an-name {'));
});
