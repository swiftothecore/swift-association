import test from 'node:test';
import assert from 'node:assert/strict';
import { wordRegex, siblingForm } from '../js/match.js';

// A false friend's g-dropped spelling is the other word's family as much as its -ing is:
// "carin'" is care, as "starin'" is stare.
test('a g-dropped false friend does not answer the prompt word', () => {
  assert.equal(wordRegex('car', false).test("Not carin' where you are tonight"), false);
  assert.equal(wordRegex('car', false).test('in the car'), true);
  assert.equal(wordRegex('scar', false).test("scarin' me"), false);
});

// The booklet spells a g-dropped form with its apostrophe, roots ending in "in" included.
test('a g-dropped sibling keeps its apostrophe when the root ends in "in"', () => {
  const own = wordRegex('begin', true);
  assert.equal(siblingForm('begin', "it's just the beginnin'", own), "beginnin'");
  assert.equal(siblingForm('scream', "I'm screamin'", wordRegex('scream', true)), "screamin'");
});

// "Barry" is a name, not bar doubled, the same route let→letter is already refused by.
test('Barry does not answer bar', () => {
  assert.equal(wordRegex('bar', false).test('I get my Barry on'), false);
  assert.equal(wordRegex('bar', false).test('at the bar'), true);
});
