import test from 'node:test';
import assert from 'node:assert/strict';
import { judge } from '../js/lineupgoals.js';
import { byId } from '../js/lineupdeck.js';

// Homecoming asks for seven on one guest AND nothing wrong all run, so reaching seven must not
// tick it while a later miss can still break it.
test('Homecoming stays open after seven on one guest until the run is clean to the end', () => {
  const ctx = { shelf: ['Taylor Swift', 'Olivia Rodrigo', 'Wicked'], home: 'Taylor Swift' };
  const p = (a) => ({ artists: a ? [a] : [], ms: 3000 });
  const seven = Array(7).fill(p('Olivia Rodrigo')).concat([p('Taylor Swift')]);
  const card = byId['homecoming'];
  assert.equal(judge(card, seven, ctx), 'alive');
  assert.equal(judge(card, seven.concat([p(null)]), ctx), 'dead');
  assert.equal(judge(card, seven.concat(Array(5).fill(p('Taylor Swift'))), ctx), 'won');
});
