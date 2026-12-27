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

test('the front page writes a best without a loose dot, and an empty board as no games yet', () => {
  const el = { innerHTML: '' };
  let board = [{ score: 8, date: '2026-12-19' }], played = 0;
  const { renderBestLine } = lift('../../js/app.js', 'renderBestLine', {
    loadRecords: () => board, loadStats: () => ({ played }), isInfiniteToken: () => false, TOTAL_ROUNDS: 13, recordDateLabel: () => 'today', paceTimeHTML: () => '0:40',
  });
  const read = () => { renderBestLine(el, 'easy'); return el.innerHTML.replace(/<[^>]+>/g, ''); };
  assert.equal(read(), '8 / 13today');
  board = [{ score: 8, time: 40, date: '2026-12-19' }];
  assert.equal(read(), '8 / 13in 0:40 · today');
  board = [];
  assert.match(read(), /no games yet/);
  played = 1;
  assert.match(read(), /no best yet/, 'a game that named nothing is a game all the same');
});
