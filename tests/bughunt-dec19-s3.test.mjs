import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/bonus.js';
import * as M from '../js/match.js';
import { mulberry32 } from '../js/util.js';
import { lift } from './helpers/lift.mjs';

const grouped = JSON.parse(readFileSync(new URL('../data/songs.json', import.meta.url), 'utf8'));
const released = grouped.flatMap((g) => g.songs.map((s) => ({
  ...s, album: g.album, lyrics: (s.sections || []).flatMap((x) => x.lines || []).join('\n'),
}))).filter((s) => s.album !== 'Unreleased');
const song = (title) => released.find((s) => s.title === title);
const escapeHtml = (s) => String(s);

// "the 1" is sung "the one" and the bracketed half of Mary's Song is all filler, so neither was
// seen by the bar that keeps a verse from printing its own title.
test('Redacted never prints a title in plain sight, spelled out or in brackets', () => {
  const ctx = B.buildWordFreq(released), lineIndex = B.buildLineIndex(released);
  const rng = mulberry32(3);
  for (const [title, sung] of [['the 1', /been the one/i], ["Mary's Song (Oh My My My)", /oh,? my,? my,? my/i]]) {
    let dealt = 0;
    for (let n = 0; n < 600; n++) {
      const p = B.buildRedactedPuzzle([song(title)], ctx, lineIndex, rng);
      if (!p) continue;
      dealt++;
      const plain = p.rows.map((r) => r.map((t) => (t.hide ? '#' : t.pre + t.core + t.post)).join(' ')).join(' / ');
      assert.doesNotMatch(plain, sung, title);
    }
    assert.ok(dealt > 500, `${title} still deals (${dealt})`);
  }
});

test('Only Here counts a contraction apart from the word it spells without its apostrophe', () => {
  const idx = B.buildWordIndex(released);
  const bases = new Set(released.map((s) => s.title));
  const owners = (word) => {
    const rx = new RegExp(`(?<![\\p{L}'’])${word.replace("'", "['’]")}(?![\\p{L}]|['’]\\p{L})`, 'iu');
    return new Set(released.filter((s) => rx.test(s.lyrics)).map((s) => {
      const base = s.title.replace(/\s*\([^()]*\)\s*$/, '').trim();
      return bases.has(base) ? base : s.title;
    })).size;
  };
  for (const word of ['its', 'lets', 'hell', "he'll", "we'll"])
    assert.equal(idx.get(word)?.size, owners(word), word);
  assert.ok(!B.lineSingsWord("And we'll be fine", 'well'));
  assert.ok(B.lineSingsWord("And we’ll be fine", "we'll"));
  // Still one stem between them, so the pair never shares a hand.
  const rng = mulberry32(5);
  for (let n = 0; n < 1500; n++) {
    const p = B.buildOnlyHerePuzzle(released, idx, rng, 50, null, { tight: n % 2 });
    const bare = p.hand.map((c) => c.word.toLowerCase().replace(/[^\p{L}]/gu, ''));
    assert.equal(new Set(bare).size, bare.length);
    for (const c of p.hand) assert.equal(c.count, idx.get(c.key).size);
  }
});

test("Only Here's panel quotes a line that sings the card", () => {
  const panel = { dataset: {}, innerHTML: '', querySelector: () => null };
  const white = song('White Horse');
  const env = {
    escapeHtml, bonusPuzzle: { song: { ...white, sections: null }, hand: [{ word: 'you', key: 'you', count: 200 }] },
    $: (id) => (id === 'bonusOnlyFocus' ? panel : { querySelectorAll: () => [] }),
    censor: (s) => s, countWord: String, fillOnlyDots() {}, onlyLine: B.onlyLine, onlyRuns: B.onlyRuns,
    extractLineWithWord: M.extractLineWithWord, highlightWord: M.highlightWord,
  };
  lift('../../js/app.js', 'focusOnlyCard', env).focusOnlyCard(0);
  const line = /bg-only-line">(.*)<\/p>/.exec(panel.innerHTML)[1].replace(/<[^>]*>/g, '');
  assert.ok(B.lineSingsWord(line, 'you'), line);
});

test('Track by Track takes either half of Come Back...Be Here', () => {
  const cands = B.trackCandidates(B.buildAlbumSheet('Red', B.buildTrackIndex(released)));
  for (const typed of ['be here', 'back be here', 'come back be', 'come back be here', 'come back'])
    assert.equal(B.judgeTrack(typed, cands, 'Come Back...Be Here').correct, true, typed);
});

// A pass is neither right nor wrong: no row of it wears the missed page's class, and the PNG does
// not write it in the red pen.
test("a passed Nashville page is not inked as a miss on the back cover", async () => {
  const body = { innerHTML: '', querySelectorAll: () => [] };
  const el = () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {} });
  const page = (n, over) => ({ n, title: `Page ${n}`, note: 'hers', ok: false, passed: false, half: false, ...over });
  const env = {
    escapeHtml, censor: (s) => s, performance, BONUS_ROUNDS: 10, ruthlessLensId: null, bonusEndless: false,
    bonusScore: 1, bonusRunStart: 1, whoCeiling: 0,
    bonusGame: { id: 'nashville', name: 'Nashville', kicker: 'k', tint: '#a8642c' },
    bonusLog: [page(1, { ok: true }), page(2, { passed: true, note: 'passed' }), page(3)],
    bonusTimed: () => false, bonusSweeps: () => false, bonusDealMax: () => false, bonusHasEndless: () => false,
    bonusMaxScore: () => 10, bonusRecord: () => ({}), endlessRecord: () => ({}),
    recordBonusRun: () => ({ best: 1, plays: 2 }),
    $: (id) => (id === 'bonusPlayBody' ? body : el()),
  };
  lift('../../js/app.js', 'endBonusRun', env).endBonusRun();
  const classes = [...body.innerHTML.matchAll(/<li class="bg-track ([^"]*)"/g)].map((m) => m[1].trim());
  assert.equal(classes[0], 'ok');
  assert.equal(classes[2], 'no');
  assert.ok(!classes[1].split(' ').includes('no'), classes[1]);

  const { track } = lift('../../js/backcard.js', 'track', {
    fitText: (s) => s, measureText: () => 40, esc: String, COL_W: 250, RED: 'RED',
    TICK: '', CROSS: '', DASH: '', HALF: '',
  });
  const v = { ink: 'INK', inkSoft: 'SOFT' };
  assert.ok(!track(page(2, { passed: true, note: 'passed' }), 0, 20, v).includes('RED'));
  assert.ok(track(page(3), 0, 20, v).includes('RED'));
});

/* The window, a page turn that pins it (beginPageTurn) and the landing that focuses the new
   screen, in miniature: a scroll event comes a frame after the scroll, as it does in a browser. */
function desk(start) {
  const queue = [];
  const env = { activePageTurn: null, explicitScreenReveal: null, screens: new Proxy({}, { get: () => ({ focus() {} }) }),
    ROUTE_SLUGS: { albumfocus: 'album-focus', guests: 'guests' }, document: { querySelector: () => null },
    $: () => ({ querySelector: () => null }), STUDIO_ALBUMS: ['Red'], LINEUP_PASS: { id: 'lineup' }, LINEUP_OPEN: true,
    stepIn() {}, steppedBackOver: () => false };   // the history step is its own test, in guest-shelf-page
  const window = env.window = {
    scrollY: start,
    scrollTo({ top }) {
      window.scrollY = top;
      queue.push(() => env.activePageTurn?.hold());
    },
  };
  env.requestAnimationFrame = (fn) => queue.push(fn);
  const flip = (name) => {
    const at = window.scrollY, after = [];
    env.activePageTurn = {
      hold() { if (window.scrollY !== at) window.scrollTo({ top: at }); },
      whenDone: (fn) => after.push(fn),
      finish() { env.activePageTurn = null; env.focusScreen(name); after.forEach((fn) => fn()); },
    };
  };
  env.flipAwayToScreen = env.flipInToScreen = flip;
  const names = ['focusScreen', 'selectAlbum', 'closeAlbumDetail', 'openInkTray', 'closeInkTray',
    'selectGuest', 'closeGuestDetail', 'openLineupBoard', 'closeLineupBoard'];
  if (/^function placeWindowAfterTurn\(/m.test(readFileSync(new URL('../js/app.js', import.meta.url), 'utf8')))
    names.push('placeWindowAfterTurn');
  lift('../../js/app.js', names, env);
  env.land = () => {
    for (let n = 0; n < 5; n++) queue.splice(0).forEach((fn) => fn());
    env.activePageTurn.finish();
    queue.splice(0).forEach((fn) => fn());
  };
  return env;
}
test('a menu opened off a scrolled board opens at its top, and the way back finds the board where it was', () => {
  for (const [open, arg, close] of [['selectAlbum', 'Red', 'closeAlbumDetail'], ['openInkTray', undefined, 'closeInkTray'],
    ['selectGuest', 'sabrina', 'closeGuestDetail'], ['openLineupBoard', undefined, 'closeLineupBoard']]) {
    const env = desk(640);
    env[open](arg);
    env.land();
    assert.equal(env.window.scrollY, 0, open);
    env[close]();
    env.land();
    assert.equal(env.window.scrollY, 640, close);
  }
});

test('a Track by Track sheet opens at its top, however far down the picker the sleeve was', () => {
  let landed = null;
  const env = {
    trackAlbum: 'Red', trackSheet: null, buildAlbumSheet: () => ({ slots: [{ title: 'Red' }] }),
    trackCandidates: () => [], document: {}, window: { scrollY: 420, scrollTo({ top }) { this.scrollY = top; } },
    flipAwayToScreen: (_, done) => { landed = done; },
  };
  lift('../../js/app.js', 'beginTrackSheet', env).beginTrackSheet();
  landed();
  assert.equal(env.window.scrollY, 0);
  assert.equal(env.bonusLocked, false);
});

// A press from the keyboard on a control the press redraws: focus goes to the new one.
test('the pickers hand a keyboard its control back when they redraw', async () => {
  const doc = { activeElement: null };
  const host = (attr, values) => {
    const root = { buttons: [], set innerHTML(_) {
      if (root.buttons.includes(doc.activeElement)) doc.activeElement = null;   // the old nodes are gone
      root.buttons = values.map((value) => {
        const b = { attr, value, dataset: { diff: value, inkPick: value }, addEventListener: (_t, fn) => { b.press = fn; },
          hasAttribute: (n) => n === attr, getAttribute: () => value, focus: () => { doc.activeElement = b; } };
        return b;
      });
    },
    querySelectorAll: (sel) => (sel.includes(attr) ? root.buttons : []),
    querySelector: (sel) => root.buttons.find((b) => sel === `[${attr}="${b.value}"]`) || null };
    return root;
  };
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const keep = /^function redrawForKeyboard\(/m.test(app) ? ['redrawForKeyboard'] : [];
  const diffs = ['medium', 'hard'];
  const guest = { name: 'Guest', ink: { ticks: [] } };
  for (const [fn, id, attr, values, arg] of [
    ['renderAlbumDetail', 'albumDetailBody', 'data-diff', diffs, 'Red'],
    ['renderLineupDetail', 'guestDetailBody', 'data-diff', diffs, undefined],
    ['renderGuestDetail', 'guestDetailBody', 'data-diff', diffs, 'g'],
    ['renderInkTrayPage', 'inkTrayBody', 'data-ink-pick', ['', 'red'], undefined],
  ]) {
    doc.activeElement = null;
    const root = host(attr, values);
    const env = { document: doc, CSS: { escape: String }, $: (n) => (n === id ? root : null), escapeHtml, settings: {},
      albumFocusRecord: () => ({ diffs: {} }), guestRecord: () => ({ diffs: {} }), lineupShelf: () => [],
      GUESTS: [{ id: 'g', ...guest }], guestSelected: 'g', blendCorpus: {}, LINEUP_LEAN: {}, STUDIO_ALBUMS: [], MAST_INKS: {},
      normalizeGuestPalette: () => ({}), guestCounts: () => ({}), loadGuest: async () => ({ albums: [] }) };
    await lift('../../js/app.js', [fn, ...keep], env)[fn](arg);
    await new Promise((r) => setTimeout(r, 5));
    const pressed = root.buttons[1];
    pressed.focus();
    pressed.press({ detail: 0, currentTarget: pressed });
    await new Promise((r) => setTimeout(r, 5));
    assert.notEqual(root.buttons[1], pressed, `${fn} redrew`);
    assert.equal(doc.activeElement, root.buttons[1], fn);
  }
});

test('the Challenges shelf hands a keyboard its tape and its pin back, and leaves a pointer alone', () => {
  const doc = { activeElement: null };
  let nodes = {};
  const make = (attr, value) => {
    const b = { dataset: { tape: value, pin: value, id: value }, addEventListener: (_t, fn) => { b.press = fn; },
      hasAttribute: (n) => n === attr, getAttribute: () => value, focus: () => { doc.activeElement = b; },
      getBoundingClientRect: () => ({ top: 0 }), classList: { contains: () => false } };
    return b;
  };
  const root = {
    set innerHTML(_) {
      if (Object.values(nodes).flat().includes(doc.activeElement)) doc.activeElement = null;
      nodes = { '.mx-tape': [make('data-tape', '1'), make('data-tape', '2')], '.mx-track-pin': [make('data-pin', 'a')] };
    },
    querySelectorAll: (sel) => nodes[sel] || [],
    querySelector: (sel) => Object.values(nodes).flat().find((b) => ['data-tape', 'data-pin']
      .some((n) => b.hasAttribute(n) && sel === `[${n}="${b.getAttribute()}"]`)) || null,
  };
  const CHALLENGES = [{ id: 'a', name: 'A', tapes: 1 }, { id: 'b', name: 'B', tapes: 2 }];
  const env = { document: doc, CSS: { escape: String }, $: (id) => (id === 'challengesBody' ? root : null), escapeHtml, CHALLENGES,
    CHALLENGE_BY_ID: Object.fromEntries(CHALLENGES.map((c) => [c.id, c])), byShelf: (l) => l.slice(), TAPE_WORD: {},
    loadChallengeTokens: () => ({ balance: 0 }), challengeRecord: () => ({}), challengeUnlocked: () => true,
    challSelectedId: 'a', challTape: null, challTapePicks: {}, CHALLENGE_PIN_LIMIT: 3, toggleChallengePin: () => true,
    DARK_SIDE_IDS: [], window: { scrollBy() {} } };
  const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const keep = /^function redrawForKeyboard\(/m.test(app) ? ['redrawForKeyboard'] : [];
  lift('../../js/app.js', ['renderChallengesPage', ...keep], env).renderChallengesPage();
  for (const [sel, i] of [['.mx-track-pin', 0], ['.mx-tape', 1]]) {
    const pressed = nodes[sel][i];
    pressed.focus();
    pressed.press({ detail: 0, currentTarget: pressed });
    assert.notEqual(nodes[sel][i], pressed, `${sel} redrew`);
    assert.equal(doc.activeElement, nodes[sel][i], sel);
  }
  const clicked = nodes['.mx-tape'][0];
  clicked.focus();
  clicked.press({ detail: 1, currentTarget: clicked });
  assert.equal(doc.activeElement, null, 'a click leaves Enter free to play the selected track');
});
