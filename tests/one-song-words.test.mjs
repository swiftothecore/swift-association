// The 1 deals words that exactly one song sings. Its card promises one right answer a page, so
// every word on the list is held to that against the live catalogue, with the game's own matcher.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canonicalMatchText, wordRegex, siblingForm, compoundForm } from '../js/match.js';
import { versionFamilies } from '../js/util.js';
import { ONE_SONG_WORDS, CHALLENGE_BY_ID, CHALLENGE_SHELF, CHALLENGE_SEALS } from '../js/config.js';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const songs = read('../data/songs.json').flatMap((g) => g.songs.map((s) => ({
  title: s.title, album: g.album, lyrics: s.sections.flatMap((x) => x.lines).join('\n') })));
const dict = new Set(read('../data/words.json'));
const family = versionFamilies(songs);
const familyOf = (s) => family.get(s) || s;

test('the list has two hundred different words', () => {
  assert.equal(ONE_SONG_WORDS.length, 200);
  assert.equal(new Set(ONE_SONG_WORDS.map((w) => w.toLowerCase())).size, 200);
});

test('exactly one song sings each word, with word variants on or off, and no title holds it', () => {
  const bad = [];
  for (const w of ONE_SONG_WORDS) {
    for (const strict of [false, true]) {
      const rx = wordRegex(w, strict);
      const held = new Set(songs.filter((s) => rx.test(s.lyrics)).map(familyOf));
      if (held.size !== 1) bad.push(`${w} (${strict ? 'exact' : 'stem'}): ${[...held].map((s) => s.title).join(', ') || 'nobody'}`);
      const titled = songs.filter((s) => rx.test(s.title.replace(/\$/g, 's')));
      if (titled.length) bad.push(`${w} is in the title ${titled[0].title}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('no other song sings a near form that would be marked wrong', () => {
  // Every different word the released songs sing, with who sings it, so each listed word is
  // checked against the vocabulary once instead of against every lyric sheet.
  const singers = new Map();
  for (const s of songs) {
    if (s.album === 'Unreleased') continue;
    for (const t of new Set(canonicalMatchText(s.lyrics).toLowerCase().match(/\p{L}+/gu) || [])) {
      if (!singers.has(t)) singers.set(t, new Set());
      singers.get(t).add(familyOf(s));
    }
  }
  const near = [];
  for (const w of ONE_SONG_WORDS) {
    const rx = wordRegex(w, false);
    const own = familyOf(songs.find((s) => rx.test(s.lyrics)));
    const others = [...singers].filter(([, by]) => by.size > 1 || !by.has(own)).map(([t]) => t).join(' ');
    const form = siblingForm(w, others, rx) || compoundForm(w, others, rx, dict);
    if (form) near.push(`${w}: ${[...singers.get(form.replace(/'$/, ''))].map((s) => s.title).join(', ')} sings ${form}`);
  }
  assert.deepEqual(near, []);
});

test('the card is on the shelf with a dark side and a seal', () => {
  const c = CHALLENGE_BY_ID['the-1'];
  assert.equal(c.rule, 'onesong');
  assert.ok(CHALLENGE_SHELF.includes('the-1'));
  assert.equal(c.hard.dropdown, false);
  assert.ok(CHALLENGE_SEALS['the-1']);
  // The copy states the numbers, so it has to move with them.
  for (const side of [c, { ...c, ...c.hard }]) assert.equal(side.win, `Clear ${side.target} of 13 pages.`);
  assert.match(c.hard.desc, /twelve seconds/);
  assert.equal(c.hard.seconds, 12);
});
