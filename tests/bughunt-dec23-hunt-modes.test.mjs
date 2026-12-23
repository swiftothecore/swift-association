import assert from 'node:assert/strict';
import test from 'node:test';

import { lift } from './helpers/lift.mjs';
import { ALBUM_FOCUS_TARGET, GUESTS, GUEST_TARGET, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS } from '../js/config.js';

const APP = '../../js/app.js';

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
    escapeHtml: String, ...extra,
  };
  lift(APP, end, env)[end]();
  return parts.resultPodium.innerHTML;
}

test('a run that falls short on an album or a guest already won does not say it is still to be won', () => {
  const album = { focusAlbum: 'Red' }, guest = { guestRunId: GUESTS[0].id };
  assert.match(shelfResult('endAlbumFocus', 5, { beaten: true, diffs: {} }, album), /not this time: score 9\/13/);
  assert.match(shelfResult('endGuest', 5, { admitted: true, diffs: {} }, guest), /not this time: every one/);
  assert.match(shelfResult('endAlbumFocus', 5, { beaten: false, diffs: {} }, album), /not yet: score 9\/13/);
  assert.match(shelfResult('endGuest', 5, { admitted: false, diffs: {} }, guest), /not yet: every one/);
});
