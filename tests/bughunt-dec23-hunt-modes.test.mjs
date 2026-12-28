import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import * as match from '../js/match.js';
import * as util from '../js/util.js';
import { lift } from './helpers/lift.mjs';
import { ALBUM_FOCUS_TARGET, CUSTOM_KEY, GUESTS, GUEST_TARGET, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS } from '../js/config.js';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');

// The results sheet an Album Focus or guest run ends on, for a run that scored `score` over a
// board that already held `rec`.
function shelfResult(end, score, rec, extra) {
  const parts = {};
  const env = {
    ALBUM_FOCUS_TARGET, GUESTS, GUEST_TARGET, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS,
    $: (id) => (parts[id] ??= { style: {}, addEventListener() {} }),
    document: { querySelector: () => ({}) },
    focusDifficulty: 'ultra', currentMode: { ...MODES.ultra }, score, hintsUsed: 0, devNoLog: true,
    roundResults: [], roundBeadTints: [],
    loadAlbumFocus: () => ({}), albumFocusRecord: () => rec, guestRecord: () => rec,
    escapeHtml: String, clauseSpans: String, quiltEntry: () => ({}), ...extra,
  };
  lift(APP, [end, 'runEndHTML', 'metaClauses'], env)[end]();
  return parts.resultPodium.innerHTML;
}

test('a run that falls short on an album or a guest already won does not say it is still to be won', () => {
  const album = { focusAlbum: 'Red' }, guest = { guestRunId: GUESTS[0].id };
  assert.match(shelfResult('endAlbumFocus', 5, { beaten: true, diffs: {} }, album), /not this time</);
  assert.doesNotMatch(shelfResult('endAlbumFocus', 5, { beaten: true, diffs: {} }, album), /not yet|to sew it in/);
  assert.match(shelfResult('endGuest', 5, { admitted: true, diffs: {} }, guest), /not this time</);
  assert.doesNotMatch(shelfResult('endGuest', 5, { admitted: true, diffs: {} }, guest), /not yet|gets you in/);
  assert.match(shelfResult('endAlbumFocus', 5, { beaten: false, diffs: {} }, album), new RegExp(`not yet<[^]*get ${ALBUM_FOCUS_TARGET} right to sew it in`));
  assert.match(shelfResult('endGuest', 5, { admitted: false, diffs: {} }, guest), new RegExp(`not yet<[^]*all ${TOTAL_ROUNDS} gets you in`));
});

test('Choose Your Path does not offer Pocket Hints to a player who has hints switched off', () => {
  const list = source.slice(source.indexOf('const PATH_BANK_CAP ='), source.indexOf('const PERK_BY_ID ='));
  const PERKS = new Function(`${list} return PERKS;`)();
  const offered = (enableHints) => {
    const env = { PERKS, PERK_BY_ID: Object.fromEntries(PERKS.map((p) => [p.id, p])), perksTaken: [], settings: { enableHints } };
    const { pathOfferPool } = lift(APP, ['pathOfferPool', 'hintsAllowed'], env);
    // What the pick would do for them: the ladder the perk opens, asked of the game's own gate.
    Object.assign(env, { currentMode: { ...MODES.medium }, perkHints: true, hintBudgetLeft: 4, gameType: 'challenge',
      roundLocked: false, lyricModeNow: () => false, modeOffersHints: () => env.perkHints });
    return { pocket: pathOfferPool().some((p) => p.id === 'pocket'), works: env.hintsAllowed(), n: pathOfferPool().length };
  };
  assert.deepEqual(offered(true), { pocket: true, works: true, n: PERKS.length });
  assert.deepEqual(offered(false), { pocket: false, works: false, n: PERKS.length - 1 });
});

test('the Custom row on the front page follows a form filled in from another tab', () => {
  let stored = '12s', row = '12s', tagline = '12s';
  const typing = { matches: () => true };
  const env = {
    CUSTOM_KEY, gameType: 'custom', document: { activeElement: null },
    $: () => ({ classList: { contains: () => false } }),
    screens: { start: { classList: { contains: () => true } } },
    renderCustomRow: () => { row = stored; }, updateTagline: () => { tagline = stored; },
  };
  const { customChangedElsewhere } = lift(APP, ['customChangedElsewhere', 'syncCustomUI'], env);
  assert.match(source, /^import \{[^}]*\bCUSTOM_KEY\b[^}]*\} from "\.\/config\.js";/m);
  assert.match(source, /addEventListener\("storage", \(e\) => customChangedElsewhere\(e\.key\)\)/);
  assert.match(source, /\bTRACKS_KEY, CUSTOM_KEY, KEEPSAKES_KEY\b/, 'and the key is imported');
  stored = 'no timer';
  customChangedElsewhere('swiftSongAssociation.history');
  assert.equal(row, '12s', 'another key is not the form');
  env.document.activeElement = typing;
  customChangedElsewhere(CUSTOM_KEY);
  assert.equal(row, '12s', 'a number being typed here is not pulled away');
  env.document.activeElement = null;
  customChangedElsewhere(CUSTOM_KEY);
  assert.deepEqual([row, tagline], ['no timer', 'no timer']);
});

test('initials two songs share name the one on the album, where Album Focus takes no other', () => {
  const songs = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url)))
    .flatMap(({ album, songs: list }) => list.map((s) => ({ title: s.title, album, _norm: util.normalizeTitle(s.title) })));
  const env = { ...util, ...match, allSongs: songs, titleIndex: new Map(songs.map((s) => [s._norm, s])),
    spacelessIndex: new Map(), gameType: 'album', focusAlbum: null, bonusGame: null, baseTitleOf: (t) => t };
  for (const s of songs) { s._acronym = util.titleAcronym(s.title); s._family = s; }
  const { typedTitleSong } = lift(APP, ['typedTitleSong', 'acronymSong', 'acronymSongs'], env);
  const named = (over) => { Object.assign(env, { gameType: 'album', bonusGame: null }, over); return typedTitleSong('tbd')?.title; };
  assert.equal(named({ focusAlbum: 'Fearless' }), 'The Best Day');
  assert.equal(named({ focusAlbum: 'The Tortured Poets Department' }), 'The Black Dog');
  assert.equal(named({ focusAlbum: 'Red' }), undefined, 'neither is on this album, so it is still a clash');
  assert.equal(named({ gameType: 'classic', focusAlbum: null }), undefined);
  assert.equal(named({ focusAlbum: 'Fearless', bonusGame: { id: 'x' } }), undefined, 'a shelf game opened off the results');
});
