import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { normalizeTitle } from '../js/util.js';
import { VAULT_TRACKS } from '../js/config.js';

// Every catalogue the game can play: Taylor's and each guest's, read as the loader reads them.
const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const guestDir = new URL('../data/guests/', import.meta.url);
const catalogues = [
  ['songs.json', read('../data/songs.json')],
  ...fs.readdirSync(guestDir).filter((f) => f.endsWith('.json')).sort()
    .map((f) => [`guests/${f}`, read(`../data/guests/${f}`).albums]),
];
const songsOf = (albums) => albums.flatMap(({ album, songs }) => songs.map((s) => ({ ...s, album })));

// Zero-width spaces, joiners and byte-order marks come in with lyrics copied off the web. They
// print as nothing, so a line carrying one looks right on the page and is not the same string.
const INVISIBLE = /[​-‍⁠﻿]/;

test('no lyric line or section label carries invisible characters or stray spacing', () => {
  const faults = [];
  for (const [file, albums] of catalogues) {
    for (const song of songsOf(albums)) {
      for (const section of song.sections) {
        if (INVISIBLE.test(section.label)) faults.push(`${file} ${song.title}: label ${JSON.stringify(section.label)}`);
        for (const line of section.lines) {
          if (INVISIBLE.test(line)) faults.push(`${file} ${song.title}: invisible character in ${JSON.stringify(line)}`);
          if (line !== line.trim()) faults.push(`${file} ${song.title}: edge space in ${JSON.stringify(line)}`);
          if (/\S {2,}\S/.test(line)) faults.push(`${file} ${song.title}: run of spaces in ${JSON.stringify(line)}`);
          if (/\s,/.test(line)) faults.push(`${file} ${song.title}: space before a comma in ${JSON.stringify(line)}`);
        }
      }
    }
  }
  assert.deepEqual(faults, []);
});

test('every section is labelled and no lyric line is a section header left in by the scrape', () => {
  const faults = [];
  for (const [file, albums] of catalogues) {
    for (const song of songsOf(albums)) {
      for (const section of song.sections) {
        if (typeof section.label !== 'string' || !section.label.trim()) {
          faults.push(`${file} ${song.title}: unlabelled section opening ${JSON.stringify(section.lines[0])}`);
        }
        if (!Array.isArray(section.lines) || !section.lines.length) {
          faults.push(`${file} ${song.title}: empty section ${JSON.stringify(section.label)}`);
        }
        for (const line of section.lines || []) {
          if (/^\s*\[[^\]]*\]\s*$/.test(line.replace(INVISIBLE, ''))) {
            faults.push(`${file} ${song.title}: header line ${JSON.stringify(line)}`);
          }
        }
      }
    }
  }
  assert.deepEqual(faults, []);
});

test('Keep Driving opens on its first verse, not on a "[Verse 1]" line', () => {
  const harry = songsOf(read('../data/guests/harry-styles.json').albums);
  const song = harry.find(({ title }) => title === 'Keep Driving');
  assert.equal(song.sections[0].label, 'Verse 1');
  assert.equal(song.sections[0].lines[0], 'Black-and-white film camera');
});

test('every title can be named: its key is never empty and is unique in its catalogue', () => {
  const faults = [];
  for (const [file, albums] of catalogues) {
    const seen = new Map();
    for (const song of songsOf(albums)) {
      const key = normalizeTitle(song.title);
      if (!key) faults.push(`${file} ${JSON.stringify(song.title)} folds to an empty key`);
      else if (seen.has(key)) faults.push(`${file} ${JSON.stringify(song.title)} folds onto ${JSON.stringify(seen.get(key))}`);
      else seen.set(key, song.title);
    }
  }
  assert.deepEqual(faults, []);
});

test('a punctuation-only title keys as itself, and a blank answer stays blank', () => {
  assert.equal(normalizeTitle('!!!!!!!'), '!!!!!!!');
  assert.equal(normalizeTitle('   '), '');
  assert.equal(normalizeTitle(''), '');
  // Ordinary titles are untouched by the fallback.
  assert.equal(normalizeTitle('I Heart ?'), 'i heart');
  assert.equal(normalizeTitle('Wi$h Li$t'), 'wish list');
});

test('every title can be typed on a keyboard, by its own spelling or by an alias', () => {
  // normalizeTitle already folds accents, stars, curly quotes and dashes away; what is left over
  // that is not plain printable ASCII is a character nobody's keyboard has, like the arrowhead
  // a lyrics site prints in place of "<".
  const typeable = (key) => /^[\x20-\x7e]*$/.test(key);
  const faults = [];
  for (const [file, albums] of catalogues) {
    for (const song of songsOf(albums)) {
      const keys = [song.title, ...(song.aliases || [])].map(normalizeTitle);
      if (!keys.some(typeable)) faults.push(`${file} ${JSON.stringify(song.title)}`);
    }
  }
  assert.deepEqual(faults, []);
  const olivia = songsOf(read('../data/guests/olivia-rodrigo.json').albums);
  const heart = olivia.find(({ title }) => normalizeTitle(title).startsWith('u and me ='));
  assert.ok(heart.aliases.map(normalizeTitle).includes(normalizeTitle('u + me = <3')));
});

test('the vault flag in songs.json names exactly the From The Vault tracks VAULT_TRACKS lists', () => {
  // The Vault door sticker reads the flag; the vault charms read the set. "If This Was A Movie"
  // was flagged with Fearless's vault block it sits after, and earned the sticker, though it is
  // a 2010 bonus track and no From The Vault song.
  const flagged = songsOf(read('../data/songs.json')).filter((s) => s.vault).map((s) => s.title).sort();
  assert.deepEqual(flagged, [...VAULT_TRACKS].sort());
  assert.equal(flagged.includes('If This Was A Movie'), false);
});
