// Left over between the areas of the sweep.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lift } from './helpers/lift.mjs';
import { recordAlbumFocusRun, recordGuestRun } from '../js/storage.js';

test('an album or guest run the browser will not save still answers with its own best', () => {
  const was = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} };
  try {
    const album = recordAlbumFocusRun('Red', 9, 'easy');
    assert.deepEqual([album.best, album.diffs.easy, album.beaten], [9, 9, true]);
    const guest = recordGuestRun('olivia-rodrigo', 8, 'hard');
    assert.deepEqual([guest.best, guest.diffs.hard, guest.admitted], [8, 8, false]);
  } finally { globalThis.localStorage = was; }
});

test('the best line on the results page is the run just folded, not a second read of the board', () => {
  const el = { innerHTML: '' };
  const { renderBestLine } = lift('../../js/app.js', 'renderBestLine', {
    loadRecords: () => [], isInfiniteToken: () => false, TOTAL_ROUNDS: 13, modeLabel: () => 'Easy', escapeHtml: (t) => t,
    recordDateLabel: () => 'today',
  });
  renderBestLine(el, 'easy', { rec: { score: 8, date: '2026-12-19' } });
  assert.match(el.innerHTML, />8</);
  renderBestLine(el, 'easy');
  assert.match(el.innerHTML, /no games yet/);
});
