import test from 'node:test';
import assert from 'node:assert/strict';
import { byId } from '../js/lineupdeck.js';
import { validateHand } from '../js/lineuphand.js';
import { judge, WON, DEAD } from '../js/lineupgoals.js';
import { GUESTS, HOME_ARTIST } from '../js/config.js';

const shelf = [HOME_ARTIST, ...GUESTS.map((g) => g.name)];
const notebook = { shelf, home: HOME_ARTIST, admitted: [] };
const ok = (ids) => validateHand(ids, byId, { budgetOn: false, ctx: notebook }).ok;

// Every run of thirteen answered pages over a few artists, pruned the moment any card dies. Shared
// songs are left out, as the felt's other derived conflicts leave them out: a player cannot steer
// a page onto one. Guests are interchangeable here, so a new one is always the next unused name.
function winnable(ids, ctx) {
  const cards = ids.map((id) => byId[id]);
  const artists = [ctx.home, ...shelf.slice(1, 5)];
  const page = (a) => ({ artists: [a], ms: 1000, dropdown: false, sung: true, hinted: false });
  const walk = (run) => {
    if (cards.some((c) => judge(c, run, ctx) === DEAD)) return false;
    if (run.length === 13) return cards.every((c) => judge(c, run, ctx) === WON);
    const used = new Set(run.map((p) => p.artists[0]));
    const next = artists.filter((a, i) => i < 2 || used.has(a) || artists.slice(1, i).every((b) => used.has(b)));
    return next.some((a) => walk([...run, page(a)]));
  };
  return walk([]);
}

test('Closed Shelf and The Last Great are never held together, since no run can win both', () => {
  const ctx = { pages: 13, shelf, home: HOME_ARTIST, named: [], admitted: [] };
  assert.equal(winnable(['closed-shelf', 'the-last-great'], ctx), false);
  assert.equal(winnable(['closed-shelf', 'one-and-done', 'two-of-us'], ctx), false);
  assert.equal(ok(['closed-shelf', 'the-last-great']), false);
});

test('the felt refuses the hands that one card spacing or pacing the others makes unwinnable', () => {
  for (const hand of [
    ['closed-shelf', 'the-last-great'],
    // Sworn In's seven under One And Done must take every odd page, page one included.
    ['closed-shelf', 'one-and-done', 'sworn-in'],
    ['one-and-done', 'sworn-in', 'opening-act'],
    ['one-and-done', 'homecoming', 'opening-act'],
    // Two guests taking turns, and the first of them shut after page one.
    ['closed-shelf', 'one-and-done', 'two-of-us'],
    // Six artists at a pace of two take eleven pages, and a five-page streak three more.
    ['long-story-short', 'the-last-great', 'headliners'],
  ]) assert.equal(ok(hand), false, hand.join(', '));
});

test('the hands beside them that a run can still win stay on the felt', () => {
  for (const hand of [
    ['closed-shelf', 'one-and-done'],
    ['closed-shelf', 'one-and-done', 'three-chairs'],
    ['one-and-done', 'sworn-in'],
    ['one-and-done', 'sworn-in', 'headliners'],
    ['sworn-in', 'opening-act'],
    ['sworn-in', 'the-last-great', 'headliners'],
    ['long-story-short', 'the-last-great'],
    ['long-story-short', 'headliners'],
  ]) assert.equal(ok(hand), true, hand.join(', '));
});
