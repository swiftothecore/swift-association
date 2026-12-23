import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/bonus.js';
import { mulberry32 } from '../js/util.js';

const songs = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'))
  .flatMap((a) => a.songs.map((s) => ({ ...s, album: a.album,
    lyrics: s.sections.flatMap((x) => x.lines || []).join('\n') })));
const byTitle = (title) => songs.find((s) => s.title === title);
const ctx = B.buildWordFreq(songs);

test('Then What never offers the line that follows the same line sung with an "and" on it', () => {
  // [song, the line on the page, what the song sings next where that line carries another lead-in]
  const traps = [
    ['the 1', "We were something, don't you think so?", 'Roaring twenties, tossing pennies in the pool'],
    ['the 1', "But we were something, don't you think so?", 'Rosé flowing with your chosen family'],
    ['False God', 'But we might just get away with it', 'The altar is my hips'],
    ['I Almost Do', 'And I almost do', 'I bet you think I either moved on or hate you'],
    ['Robin', 'And you have no idea', 'Strings tied to levers'],
  ];
  let asked = 0;
  for (const [title, anchor, trap] of traps) {
    for (let seed = 0; seed < 250; seed++) {
      const p = B.buildChainPuzzle([byTitle(title)], mulberry32(seed), 6, null, { cross: seed % 2 === 1 });
      if (!p) continue;
      p.picks.forEach((pick, i) => {
        if ((i ? p.picks[i - 1].answer.text : p.anchor.text) !== anchor) return;
        asked++;
        assert.ok(!pick.cards.some((c) => !c.right && c.text === trap), `${title}: "${trap}" also follows "${anchor}"`);
      });
    }
  }
  assert.ok(asked > 100, `those lines are still asked about (${asked})`);
});

test('Then What never offers the right line again with only its lead-in changed', () => {
  for (let seed = 0; seed < 400; seed++) {
    const p = B.buildChainPuzzle([byTitle('I Bet You Think About Me')], mulberry32(seed), 6, null, { cross: true });
    for (const pick of p ? p.picks : []) {
      const bare = (t) => t.toLowerCase().replace(/[^a-z ]/g, '').replace(/^(and |yeah )+/, '');
      for (const c of pick.cards.filter((x) => !x.right)) assert.notEqual(bare(c.text), bare(pick.answer.text));
    }
  }
});

test('Sing It Back never blanks a word the song sings another way under a different lead-in', () => {
  let dealt = 0;
  for (let seed = 0; seed < 300; seed++) {
    const p = B.buildBlankPuzzle([byTitle('Tell Me Why')], ctx, mulberry32(seed), 5);
    if (!p) continue;
    dealt++;
    assert.ok(!['attitude', 'reasons'].includes(p.answer), `"${p.line}" is sung both ways`);
  }
  assert.ok(dealt > 50, 'the song still deals');
});

const blank = (typed, answer) => B.judgeBlank(typed, { answer }, ctx.freq);

test('a number written in figures answers the word on Sing It Back', () => {
  for (const [typed, answer] of [['13', 'thirteen'], ['17', 'seventeen'], ['50', 'fifty'], ['1000', 'thousand'],
    ['1,000', 'thousand'], ['100', 'hundred'], ['3', 'three'], ['20', 'Twenty']])
    assert.equal(blank(typed, answer), true, `${typed} for ${answer}`);
  for (const [typed, answer] of [['16', 'seventeen'], ['5', 'fifteen'], ['99', 'ninety'], ['2', 'thousand']])
    assert.equal(blank(typed, answer), false, `${typed} for ${answer}`);
});

test('an accent left off is not a different word on Sing It Back', () => {
  assert.equal(blank('rose', 'Rosé'), true);
  assert.equal(blank('cafe', 'café'), true);
  assert.equal(B.blankExact('rose', { answer: 'Rosé' }), true, 'nor a slip of the pen');
  assert.equal(blank('nose', 'Rosé'), false);
});

test('a word the lyric sheet spells another way is still the word on Sing It Back', () => {
  for (const [typed, answer] of [['grey', 'gray'], ['gray', 'grey'], ['whiskey', 'Whisky'], ['ok', 'okay'],
    ['cancelled', 'canceled'], ['around', "'round"], ['about', "'Bout"], ["'cause", 'Because'], ['till', 'until'],
    ['should have', "Should've"], ['shoulda', "should've"]])
    assert.equal(blank(typed, answer), true, `${typed} for ${answer}`);
  for (const [typed, answer] of [['green', 'gray'], ['would have', "should've"], ['though', 'through'],
    ['found', 'around'], ['night', 'right']])
    assert.equal(blank(typed, answer), false, `${typed} for ${answer}`);
});
