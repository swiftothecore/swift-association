import test from 'node:test';
import assert from 'node:assert/strict';
import * as util from '../js/util.js';
import { lift } from './helpers/lift.mjs';

test('title-shape hints count hyphens and slashes without losing ellipsis boundaries', () => {
  for (const [title, words] of [['Anti-Hero', 2], ['Up/Down', 2], ['Come Back...Be Here', 4], ['Come Back…Be Here', 4]]) {
    const { hintTitleShape } = lift('../../js/app.js', ['hintTitleShape', 'titleWordCount'], { ...util, mainTitle: (t) => t, roundHintSong: { title } });
    assert.equal(hintTitleShape().words, words, title);
  }
});
