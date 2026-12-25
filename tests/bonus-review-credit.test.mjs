import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../js/config.js';
import { escapeHtml } from '../js/util.js';
import { loadBonus, bonusRecord, recordBonusRun } from '../js/storage.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js', KEY = 'swiftSongAssociation.bonus', AJ = 'aaron-or-jack', PEN = 'who-held-the-pen';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const css = read('styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const writers = JSON.parse(read('data/writers.json')), producers = JSON.parse(read('data/producers.json'));
const rows = (doc, albums) => doc.albums.filter((a) => !albums || albums.includes(a.album)).flatMap((a) => a.songs);

// A notebook holding this bonus board, and what is on file in it when the test is done with it.
function notebook(board, fn) {
  const stored = new Map(board ? [[KEY, JSON.stringify(board)]] : []), was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (k) => stored.get(k) ?? null, setItem: (k, v) => stored.set(k, v), removeItem: (k) => stored.delete(k) } });
  try { return fn(() => JSON.parse(stored.get(KEY) || 'null')); }
  finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; }
}
const turned = (entry) => notebook({ [AJ]: entry }, () => bonusRecord(AJ));

test("an old Aaron or Jack best is read as pages out of ten", () => {
  // A sweep is ten, whatever its deal paid, and its time and its count are left alone.
  assert.deepEqual(turned({ best: 12, bestOf: 12, plays: 6, last: 10, sweep: 48.3, swept: true }), { best: 10, plays: 6, last: 10, sweep: 48.3, swept: true });
  assert.equal(turned({ best: 23, bestOf: 23, plays: 1, swept: true }).best, 10);
  assert.equal(turned({ best: 14, bestOf: 14, plays: 1, sweep: 60 }).best, 10);
  // Swept once on a plain deal, then outscored by a run that dropped a page.
  assert.equal(turned({ best: 13, bestOf: 14, plays: 9, swept: true }).best, 10);
  // Anything else is the most pages that run can have got right.
  for (const [best, bestOf, right] of [[11, 14, 9], [10, 14, 8], [11, 12, 9], [10, 12, 8], [9, 12, 9], [9, 10, 9], [7, 10, 7], [6, 12, 6], [18, 20, 9], [14, 20, 7], [18, 23, 9], [21, 23, 9]])
    assert.equal(turned({ best, bestOf, plays: 2 }).best, right, `${best} / ${bestOf}`);
  // No deal kept beside it: a page was missed, and that is all there is to know.
  assert.equal(turned({ best: 16, plays: 1 }).best, 9);
});

test('no run of either old scale is given fewer pages than it got, or a sweep it did not have', () => {
  for (const [one, both] of [[1, 3], [2, 5]]) for (let joint = 0; joint <= 4; joint++)
    for (let j = 0; j <= joint; j++) for (let s = 0; s <= 10 - joint; s++) {
      const best = j * both + s * one, bestOf = joint * both + (10 - joint) * one, perfect = j + s === 10;
      const now = turned({ best, bestOf, plays: 1, ...(perfect ? { swept: true } : {}) }).best;
      assert.ok(now >= j + s && (perfect ? now === 10 : now <= 9), `${best} / ${bestOf} with ${j + s} right came out as ${now}`);
    }
});

test('it is turned over once, and a board that never needed it is left as it is', () => {
  notebook({ [AJ]: { best: 10, bestOf: 14, plays: 4, last: 6 }, [`${AJ}#endless`]: { best: 25, plays: 3 }, 'then-what': { best: 33, plays: 2 } }, (file) => {
    assert.equal(bonusRecord(AJ).best, 8);
    // Nine beats it, which nine could not have done against the ten it was stored as.
    const run = recordBonusRun(AJ, 9, 10);
    assert.deepEqual([run.best, run.isBest, run.plays], [9, true, 5]);
    assert.deepEqual(file(), { [AJ]: { best: 9, plays: 5, last: 9 }, [`${AJ}#endless`]: { best: 25, plays: 3 }, 'then-what': { best: 33, plays: 2 } });
    assert.equal(bonusRecord(AJ).best, 9);
    const swept = recordBonusRun(AJ, 10, 10, false, 51.4, true);
    assert.deepEqual([swept.best, swept.isBest, swept.sweep, swept.swept], [10, true, 51.4, true]);
    assert.equal(bonusRecord(AJ).best, 10);
  });
  notebook(null, () => { assert.deepEqual(loadBonus(), {}); assert.equal(bonusRecord(AJ).best, 0); });
  notebook({ nashville: { best: 12, plays: 1 } }, () => assert.deepEqual(loadBonus(), { nashville: { best: 12, plays: 1 } }));
  for (let best = 0; best <= 9; best++) assert.equal(turned({ best, plays: 1 }).best, best);
  // Nothing right off a generous deal: the old top must not be left to be read against the next best.
  notebook({ [AJ]: { best: 0, bestOf: 12, plays: 1, last: 0 } }, () => assert.equal('bestOf' in loadBonus()[AJ], false));
});

test('every Aaron or Jack page is worth one, and the run is out of ten', () => {
  const game = C.BONUS_GAMES.find((g) => g.id === AJ);
  assert.equal(game.points, undefined);
  const env = { bonusGame: game, bonusEndless: false, bonusTimed: () => false, isFixRun: () => false, nashvillePassed: false, slipFixing: false };
  const { bonusPageScore } = lift(APP, 'bonusPageScore', env);
  for (const by of ['aaron', 'jack', 'both']) { env.bonusPuzzle = { by }; assert.deepEqual([bonusPageScore(true), bonusPageScore(false)], [1, 0], by); }
  const { bonusScoreText } = lift(APP, 'bonusScoreText', { ...env, bonusScore: 3 });
  assert.equal(bonusScoreText(), '3 correct');
});

test('Extra Credit wants a sweep with one of their joint songs in it', () => {
  const earned = (notes, ok = true) => { const got = []; const bonusLog = notes.map((note, i) => ({ n: i + 1, ok: ok || i > 0, note }));
    lift(APP, 'foldBonusRunCharms', { ...C, bonusGame: { id: AJ }, bonusEndless: false, bonusLog, bonusScore: 10, isRuthlessRun: () => false,
      foldShelfLedgerCharms() {}, unlock: (id) => got.push(id) }).foldBonusRunCharms(ok, ok ? 10 : 9); return got.includes('sweep-aaron-or-jack-with-a-joint-production'); };
  const plain = ['jack', ...Array(9).fill('aaron')], joint = ['both', ...Array(9).fill('jack')];
  assert.equal(earned(joint), true);
  assert.equal(earned(plain), false);
  assert.equal(earned(joint, false), false);
  assert.ok(rows(producers, C.PRODUCER_ALBUMS).some((s) => s.by === 'both'), 'a joint song can still be dealt');
});

test('a credit is names with commas between, and says who a pen name is', () => {
  const { creditLine } = lift(APP, 'creditLine', { escapeHtml });
  assert.equal(creditLine(['Taylor Swift', 'Liz Rose']), '<span class="bg-name"><b>Taylor Swift,</b></span> <span class="bg-name"><b>Liz Rose</b></span>');
  assert.equal(creditLine(['William Bowery', 'Justin Vernon'], writers.aka),
    '<span class="bg-name"><b>William Bowery</b> (Joe Alwyn),</span> <span class="bg-name"><b>Justin Vernon</b></span>');
  assert.equal(creditLine(['Louis Bell (vocal production)']), '<span class="bg-name"><b>Louis Bell</b> (vocal production)</span>');
  assert.equal(creditLine(['A <b>']), '<span class="bg-name"><b>A &lt;b&gt;</b></span>');
  // What each game hands it, off the real files.
  const grouped = producers.albums.map((a) => ({ album: a.album, songs: a.songs }));
  const map = lift(APP, 'installProducerCredits', {}).installProducerCredits(producers, grouped);
  assert.equal(map.get('Fortnight').credit, 'Jack Antonoff, Taylor Swift, Louis Bell (vocal production)');
  for (const s of rows(producers)) assert.deepEqual(map.get(s.title).credit.split(', '), s.credit.split('; '), s.title);
});

test('the four pen names a page can print belong to the people the page says', () => {
  const dealt = [...rows(writers, C.PEN_ALBUMS), ...rows(writers).filter((s) => C.PEN_GUESTS.includes(s.title))];
  const met = [...new Set(dealt.flatMap((s) => s.writers))].filter((w) => writers.aka[w]).sort();
  assert.deepEqual(met.map((w) => [w, writers.aka[w]]), [['Annie Clark', 'St. Vincent'], ['Austin Post', 'Post Malone'],
    ['Mark Anthony Spears', 'Sounwave'], ['William Bowery', 'Joe Alwyn']]);
  const all = new Set(rows(writers).flatMap((s) => s.writers));
  for (const [name, known] of Object.entries(writers.aka)) assert.ok(all.has(name) && !all.has(known), name);
});

test('the names stay with the verdict on the two credit games, ahead of the way on', () => {
  const parts = (id, detail, correct = true) => { const env = { $: () => ({ classList: { add() {}, remove() {} }, querySelectorAll: () => [], addEventListener() {}, dataset: {}, style: {} }),
    bonusGame: { id }, bonusPuzzle: { by: 'jack', song: { title: 'august', album: 'folklore' }, album: 'folklore', hand: [], also: [] }, bonusLog: [], bonusScore: 0, bonusRound: 1, BONUS_ROUNDS: 10,
    bonusEndless: false, settings: {}, SONG_ERA_AT_REVEAL: new Set(), nashvillePassed: false, slipFixing: false, isFixRun: () => false, isSlipGame: () => false, isRuthlessRun: () => false,
    ruthlessLensId: null, bonusAnswerCard: () => '', bonusAnswerSaid: () => '', bonusBannerText: () => 'said', escapeHtml, verdictMark: () => '', bonusPageScore: () => 1, verdictMarkup: (...a) => { env.got = a; return ''; } };
    lift(APP, 'settleBonusRound', env).settleBonusRound(correct, detail); return env.got; };
  for (const id of [AJ, PEN]) for (const right of [true, false]) {
    const [head, body] = parts(id, 'NAMES', right);
    // A screen reader runs one line into the next, so a stop stands between the verdict and the names, and after them.
    assert.equal(head.replace(/<[^>]+>/g, ''), 'said. NAMES.', id);
    assert.match(head, /said<\/div><span class="sr-only">\. <\/span><p class="bg-detail">NAMES<span class="sr-only">\.<\/span><\/p>$/, id);
    assert.doesNotMatch(body, /NAMES/, id);
  }
  // Two rules find the names by that stop: the room over them after a miss, and their row under the way on when the phone is on its side.
  assert.match(css, /\.bg-feedback\.no \.sr-only \+ \.bg-detail \{ margin-top: 5px; \}/);
  assert.match(css, /\.bg-feedback\.show > :not\(\.banner, \.feedback-advance, \.sr-only\) \{ flex: 0 0 100%; order: 1; \}/);
  const [head, body] = parts('running-order', 'NAMES');
  assert.doesNotMatch(head, /NAMES/); assert.match(body, /NAMES/);
});

test('the clock keeps to gold where the record is held back, and is shuffled elsewhere', () => {
  const env = { bonusRecentEras: [], ERAS: ['red', 'lover', 'midnights', 'evermore'], SONG_ERA_ON_PAGE: new Set(), ALBUM_ERA: {}, bonusPuzzle: {}, isRuthlessRun: () => false, isSlipGame: () => false };
  const { bonusPageEra } = lift(APP, 'bonusPageEra', env);
  for (const id of [AJ, PEN]) { env.bonusGame = { id }; for (let i = 0; i < 20; i++) assert.equal(bonusPageEra(), 'gold', id); }
  env.bonusGame = { id: 'name-that-song' };
  assert.notEqual(bonusPageEra(), 'gold');
});

test('the verdicts say the answer, in few enough letters for one row of a phone', () => {
  const env = { bonusTimed: () => false, isFixRun: () => false, $: () => null, slipFixing: false, nashvillePassed: false };
  const { bonusBannerText } = lift(APP, 'bonusBannerText', env), said = (id, by, ok, late, played) => { Object.assign(env, { bonusGame: { id }, bonusPuzzle: { by, song: {} }, whoPlayed: played }); return bonusBannerText(ok, late); };
  assert.deepEqual(['solo', 'one', 'room'].map((by) => said(PEN, by, true)), ['all hers, every word', 'her and one other', 'a whole room of them']);
  assert.deepEqual(['solo', 'one', 'room'].map((by) => said(PEN, by, false)), ['she wrote that one alone', 'she wrote it with one other', 'three names or more']);
  assert.equal(said(AJ, 'both', true), 'both of them');
  assert.equal(said(AJ, 'both', false, false, 'jack'), 'it was the two of them');
  assert.equal(said(PEN, 'room', false, true), 'the page ran out');
});

test('each card is read out as its printed word and then its count, under the title as it is printed', () => {
  const page = (id, song) => { const body = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null, dataset: {}, style: {}, classList: { add() {}, remove() {} } };
    const env = { ...C, $: () => body, escapeHtml, censor: (t) => t, bonusGame: { id }, bonusPuzzle: { song }, penHandMarkup: (n) => `[${n}]`,
      isFixRun: () => false, isSlipGame: () => false, isRuthlessRun: () => false, isTrackRun: () => false, bonusTimed: () => false };
    try { lift(APP, 'renderBonusRound', env).renderBonusRound(); } catch (e) { if (!body.innerHTML) throw e; }
    return body.innerHTML; };
  const cards = (html) => [...html.matchAll(/<button[^>]*aria-label="([^"]*)".*?<\/button>/g)].map((m) => [m[1], m[0].replace(/<[^>]+>/g, '|').split('|').filter((x) => x.trim() && !x.startsWith('['))]);
  const pen = page(PEN, { title: 'thanK you aIMee', album: 'Red' }), who = page(AJ, { title: 'thanK you aIMee', album: 'Midnights' });
  assert.deepEqual(cards(pen), [['Alone: one name, only hers', ['alone', '1 name']], ['And one: two names, hers and one other', ['and one', '2 names']],
    ['A room: three names or more, hers included', ['a room', '3+ names']]]);
  assert.deepEqual(cards(who), [['Aaron Dessner', ['Aaron']], ['Both: Aaron Dessner and Jack Antonoff', ['both']], ['Jack Antonoff', ['Jack']]]);
  for (const [label, [word]] of [...cards(pen), ...cards(who)]) assert.ok(label.toLowerCase().startsWith(word.toLowerCase()), label);
  assert.match(pen, /<p class="bg-ask">how many names are on it\?<\/p>/);
  for (const html of [pen, who]) assert.match(html, /<h3 class="bg-sheet-title">thanK you aIMee<\/h3>/);
});

test("the album's line is open before the answer is in, so nothing under it moves", () => {
  assert.match(css, /:is\(#bonusWhoMeta, #bonusPenMeta, #bonusNashMeta\) \{ height: 1lh; \}/);
  for (const id of ['bonusWhoMeta', 'bonusPenMeta', 'bonusNashMeta']) assert.ok(read('js/app.js').includes(`id="${id}"></div>`), id);
});
