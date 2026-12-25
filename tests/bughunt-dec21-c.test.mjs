import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift } from './helpers/lift.mjs';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

test('a shelf run the browser refuses to save still reads its own best back', async () => {
  const stored = new Map([['swiftSongAssociation.bonus', JSON.stringify({ nashville: { best: 3, plays: 4, last: 1 } })]]);
  const was = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (k) => stored.get(k) ?? null,
    setItem: () => { throw new Error('QuotaExceededError'); },
  } });
  try {
    const { recordBonusRun, recordRuthlessRun, recordTrackRun } = await import('../js/storage.js');
    const fresh = recordBonusRun('name-that-song', 7, 10);
    assert.deepEqual([fresh.best, fresh.plays, fresh.isBest], [7, 1, true]);
    const old = recordBonusRun('nashville', 5, 10);
    assert.deepEqual([old.best, old.plays], [5, 5]);
    const lens = recordRuthlessRun('chorus', 90.5, 2);
    assert.deepEqual([lens.best, lens.bestGaveUp, lens.plays], [90.5, 2, 1]);
    const track = recordTrackRun('Red', 61.2);
    assert.deepEqual([track.best, track.plays], [61.2, 1]);
  } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: was }); }
});

test('switching the explicit words or the album palette reaches a shelf page', () => {
  const done = [];
  let on = 'bonusplay';
  const env = {
    screens: new Proxy({}, { get: (_, name) => ({ dataset: { songEra: 'page' }, classList: { contains: () => name === on } }) }),
    SETTINGS_DRAWN_IN: new Set(['colorBlindAlbums', 'censorExplicit']), isTrackRun: () => false, bonusEnded: true,
    bonusBackRun: { relist: () => done.push('back cover') }, ruthlessCard: { relist: () => done.push('ruthless card') },
    paintSongEra: (when) => done.push(when),
  };
  const { redrawUnderSettings } = lift('../../js/app.js', 'redrawUnderSettings', env);
  redrawUnderSettings('censorExplicit');
  on = 'results';
  redrawUnderSettings('censorExplicit');
  assert.deepEqual(done, ['back cover', 'ruthless card']);
  on = 'bonusplay'; env.bonusEnded = false;
  redrawUnderSettings('colorBlindAlbums');
  assert.deepEqual(done.slice(2), ['page']);
});

test('a second cut typed out in full is right on a page whose line it sings', async () => {
  const { ruthlessBar, sungKey } = await import('../js/bonus.js');
  const bookings = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'))
    .flatMap((a) => a.songs.map((song) => ({ ...song, album: a.album })));
  const find = (title) => bookings.find((song) => song.title === title);
  const song = find('State Of Grace'), cut = find('State Of Grace (Acoustic Version)');
  const sung = new Set(cut.sections.flatMap((sec) => sec.lines.map(sungKey)));
  const lines = song.sections.flatMap((sec) => sec.lines);
  const env = { ruthlessBar, sungKey, baseTitleOf: (t) => t.replace(/\s*\([^()]*\)\s*$/, ''),
    bonusGame: { id: 'name-that-song' }, bonusPuzzle: { song, line: lines.find((l) => sung.has(sungKey(l))) } };
  const { secondCutCounts } = lift('../../js/app.js', 'secondCutCounts', env);
  assert.equal(secondCutCounts(cut), true);
  assert.equal(secondCutCounts(find('Karma (Remix)')), false, 'another song');
  env.bonusPuzzle = { song, line: 'a line that cut never sings' };
  assert.equal(secondCutCounts(cut), false);
  env.bonusGame = { id: 'running-order' };
  assert.equal(secondCutCounts(cut), false, 'one pressing, one number');
  assert.match(app, /also\.includes\(song\.title\) \|\| secondCutCounts\(song\)/);
});

test('a turned shelf page takes the keyboard only when nothing else has it', () => {
  const body = {}, page = { focused: 0, focus() { this.focused++; } };
  const env = { document: { activeElement: body, body }, settingsPauseActive: false, $: (id) => (id === 'bonusPlayBody' ? page : null),
    screens: { bonusplay: { classList: { contains: () => true } } } };
  const { holdBonusFocus } = lift('../../js/app.js', 'holdBonusFocus', env);
  holdBonusFocus();
  assert.equal(page.focused, 1);
  env.document.activeElement = { id: 'bonusInput' };
  holdBonusFocus();
  env.document.activeElement = body; env.settingsPauseActive = true;
  holdBonusFocus();
  assert.equal(page.focused, 1);
  assert.match(app, /focusBonusRoundInput\(\);\n    holdBonusFocus\(\);/);
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /<div id="bonusPlayBody" tabindex="-1">/);
});

test('a taped or missing word is kept on one row with its punctuation', () => {
  assert.match(css, /\.bg-tok, \.bg-word-plain:has\(> \.bg-blank\) \{ white-space: nowrap; \}/);
});

test('a long word typed into the gap folds inside the page', () => {
  assert.match(css, /\.bg-blank \{ white-space: normal; max-width: 100%; overflow-wrap: anywhere; \}/);
  assert.match(css.match(/\n {2}\.bg-detail \{[^}]*\}/)[0], /overflow-wrap: anywhere/);
});

test('the way out of a shelf page is a row, so its arrow never stacks on the word', () => {
  assert.match(css, /:is\(#bonusQuitBtn:not\(\.armed\), #bonusHomeBtn\):not\(\[hidden\]\) \{ display: inline-flex;/);
});

test('voiding the charms over a shelf ending takes them off the row under it', () => {
  let redrawn = 0;
  const env = { screens: new Proxy({}, { get: (_, name) => ({ classList: { contains: () => name === 'bonusplay' } }) }),
    bonusEnded: true, loadAchievements: () => ({}), refreshBonusCharmRow: () => { redrawn++; } };
  const { performDanger } = lift('../../js/app.js', 'performDanger', env);
  performDanger('ach');
  assert.equal(redrawn, 1);
  env.bonusEnded = false;
  performDanger('ach');
  assert.equal(redrawn, 1, 'a page still being played has no row');
});

// Pull one document keydown listener out of app.js by a phrase inside it.
function keydownListener(phrase, env) {
  const at = app.indexOf(phrase);
  assert.ok(at > 0, phrase);
  const start = app.lastIndexOf('document.addEventListener("keydown", (e) => {', at);
  const body = app.slice(app.indexOf('(e) => {', start), app.indexOf('\n  });\n', start) + 4);
  return new Function(...Object.keys(env), `return (${body});`)(...Object.values(env));
}

test('Escape that closes Settings over a verdict does not hold the countdown too', () => {
  let open = true, held = 0;
  const modal = (id) => ({ classList: { contains: () => id === 'settingsModal' && open } });
  const env = { $: modal, closeSettings: () => { open = false; }, closeCustomModal() {}, closeKeepsakes() {} };
  const close = keydownListener('? closeSettings', env);
  const hold = keydownListener('pauseAutoAdvanceForReading();\n  });', {
    $: modal, screens: { game: { classList: { contains: () => false } }, bonusplay: { classList: { contains: () => true } } },
    roundLocked: false, countdownId: null, bonusLocked: true, bonusEnded: false, bonusCdId: 1,
    pauseAutoAdvanceForReading: () => { held++; } });
  const press = () => { const e = { key: 'Escape', defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }; close(e); hold(e); };
  press();
  assert.deepEqual([open, held], [false, 0]);
  press();
  assert.equal(held, 1, 'a press of its own still holds the page');
  assert.match(app, /glossNoteFor\) \{ e\.preventDefault\(\); closeGlossNote\(true\); return; \}/);
});

test('the missed word on a shelf reveal is written in the red pen that brightens at night', () => {
  for (const sel of ['.bg-struck .vmark-strike', '.bg-blank.is-answer'])
    assert.match(css.match(new RegExp(`\\n {2}${sel.replaceAll('.', '\\.')} \\{[^}]*\\}`))[0], /color: var\(--red-pen\)/);
});

test('a zine with nothing to deal says so on the shelf and is not marked as played', () => {
  const deal = (puzzle, screen) => {
    const marked = [], notes = [];
    const env = {
      bonusDead: false, bonusEndless: false, bonusRound: 0, BONUS_ROUNDS: 10, bonusLog: [], bonusRecentSongs: [],
      onlyDealt: new Set(), slipDealt: new Set(), bonusGame: { id: 'correct-the-slip', base: 'spot-the-slip', name: 'Correct the Slip' },
      buildBonusPuzzle: () => puzzle, isRuthlessRun: () => false, bonusBansRepeats: () => true, activeScreenName: () => screen,
      notePlayed: (cat, key) => marked.push(`${cat}:${key}`), countRun: (cat, key) => marked.push(`count ${cat}:${key}`),
      notifyNote: (label, msg) => notes.push(msg), console: { warn() {} },
    };
    lift('../../js/app.js', ['nextBonusRound', 'endOrAbandonBonusRun'], env).nextBonusRound({ entering: true });
    return { marked, notes: notes.length };
  };
  assert.deepEqual(deal(null, 'bonus'), { marked: [], notes: 1 });
  assert.deepEqual(deal(null, 'start'), { marked: [], notes: 0 }, 'the dice just draw again');
  assert.deepEqual(deal({ song: { title: 'Red' } }, 'bonus'),
    { marked: ['bonus:spot-the-slip', 'count bonus:correct-the-slip'], notes: 0 });
});

test('a word sung with its own echo is never a card or a cloud word', async () => {
  const { buildOnlyHerePuzzle, buildWordIndex, cloudWords } = await import('../js/bonus.js');
  const songs = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8')).flatMap((a) =>
    a.songs.map((song) => ({ ...song, album: a.album, lyrics: song.sections.flatMap((sec) => sec.lines).join('\n') })));
  const index = buildWordIndex(songs);
  const ready = songs.find((song) => song.title === '...Ready For It?'), girl = songs.find((song) => song.title === 'How You Get The Girl');
  for (const song of [ready, girl]) {
    assert.match(song.lyrics, /vendetta-ta|insane-ane/i);
    for (let i = 0; i < 150; i++) {
      const page = buildOnlyHerePuzzle([song], index, Math.random, 5, null, { tight: i % 2 === 1 });
      assert.ok(page.hand.every((card) => !/vendetta-ta|i-island|insane-ane/i.test(card.word)));
    }
    assert.ok(cloudWords(song, index, 25).every((w) => !/vendetta-ta|i-island|insane-ane/i.test(w.word)));
  }
  // Real compounds still deal.
  assert.ok(cloudWords(songs.find((song) => song.title === 'Superstar'), index, 25).some((w) => w.word === 'wide-eyed'));
});

test('an endless run handed its songs back never opens on the one just answered', () => {
  const env = { bonusRecentSongs: ['Mine', 'Ours', 'Red'], onlyDealt: new Set(['rain']), isSlipGame: () => false };
  lift('../../js/app.js', 'endlessReshuffle', env).endlessReshuffle();
  assert.deepEqual(env.bonusRecentSongs, ['Red']);
  assert.equal(env.onlyDealt.size, 0);
});
