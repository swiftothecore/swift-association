// The graveyard: the map of plots, the cards, and the way between them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lift, liftSource } from './helpers/lift.mjs';
import { escapeHtml } from '../js/util.js';
import { GRAVEYARD } from '../js/config.js';

const APP = '../../js/app.js';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { graveLife, graveLasted } = lift(APP, ['graveLife', 'graveLasted'], { escapeHtml });
const words = (html) => html.replace(/<[^>]+>/g, '').replace(/&ndash;/g, '-');

test('every plot has a drawing and two dates that can be counted between, oldest death first', () => {
  const html = read('index.html');
  let last = 0;
  for (const g of GRAVEYARD) {
    for (const d of [g.born, g.died]) assert.match(d, /^\d{1,2} [A-Z][a-z]+ \d{4}$/, g.id);
    assert.ok(Date.parse(g.died) > Date.parse(g.born), g.id);
    assert.ok(Date.parse(g.died) >= last, g.id); last = Date.parse(g.died);
    assert.ok(html.includes(`<symbol id="grave-${g.icon}"`), g.id);
  }
});

test('the dates say a shared month and year once', () => {
  const life = (born, died) => words(graveLife({ born, died }));
  assert.equal(life('13 June 2026', '17 June 2026'), '13-17 June 2026');
  assert.equal(life('22 June 2026', '13 July 2026'), '22 June - 13 July 2026');
  assert.equal(life('4 July 2026', '4 July 2027'), '4 July 2026 - 4 July 2027');
  assert.equal(life('30 December 2026', '2 January 2027'), '30 December 2026 - 2 January 2027');
});

test('how long each one lasted is in days, then weeks from a fortnight', () => {
  const lasted = (born, died) => graveLasted({ born, died });
  assert.equal(lasted('1 August 2026', '4 August 2026'), '3 days');
  assert.equal(lasted('1 August 2026', '2 August 2026'), '1 day');
  assert.equal(lasted('31 July 2026', '14 August 2026'), '2 weeks');
  assert.equal(lasted('14 June 2026', '4 October 2026'), '16 weeks', 'and the clocks going back lose nothing');
});

// A history that behaves: entries, a place in them, and popstate handed to the page's own opener.
function page() {
  const entries = [{ panel: 'graveyard' }]; let at = 0;
  const row = { focused: 0, getBoundingClientRect: () => ({ top: 10, bottom: 60 }), focus() { this.focused++; } };
  const view = { focus() {} }, card = { getBoundingClientRect: () => ({ top: env.cardTop }) };
  const env = {
    cardTop: 180, scrolls: [], turns: [], GRAVEYARD, GRAVEYARD_MAP: -1, graveyardIndex: -1, graveMapScrollY: 0, graveyardBackTarget: 'howto',
    routing: false, steppingBack: false, setTimeout() {}, currentRouteSlug: () => 'graveyard', doorScrollY: {},
    screens: { graveyard: { classList: { contains: () => true } } }, renderGraveyard() {}, holdTurnedCard: () => view.focus(),
    backToPlace: (to) => env.turns.push(to),
    $: () => ({ querySelector: (s) => (s.includes('data-grave-open') ? row : card) }),
    window: { scrollY: 420, innerHeight: 800, scrollTo: ({ top }) => env.scrolls.push(top) },
    history: {
      get state() { return entries[at]; }, scrollRestoration: 'auto',
      replaceState: (s) => { entries[at] = s; },
      back: () => { at--; env.steppingBack = false; env.openGraveyardRoute(); },
    },
    pushRoute: (slug, over) => { entries.length = at + 1; entries.push({ panel: slug, ...over }); at++; },
  };
  env.BOARD_PAGES = { get graveyard() {
    return env.graveyardIndex === -1 ? undefined : { slug: 'graveyard', entry: () => ({ page: GRAVEYARD[env.graveyardIndex].id, top: env.graveMapScrollY }) };
  } };
  lift(APP, ['stepIn', 'keepStep', 'steppedBackOver', 'showPlot', 'turnGraveyard', 'openPlot', 'showGraveMap', 'closeGraveyard', 'openGraveyardRoute'], env);
  return { env, entries, row, forward: () => { at++; env.openGraveyardRoute(); } };
}

test('a plot is one step over the map, and back is the map where it was left', () => {
  const { env, entries, row, forward } = page();
  env.openPlot(8);
  assert.equal(entries.length, 2);
  env.turnGraveyard(1); env.turnGraveyard(1);
  assert.equal(entries.length, 2, 'leafing takes no more steps');
  assert.equal(entries[1].page, GRAVEYARD[10].id, 'and the step names the plot that is open');
  env.history.back();
  assert.equal(env.graveyardIndex, -1);
  assert.deepEqual([env.scrolls.at(-1), row.focused], [420, 1]);
  forward();
  assert.equal(env.graveyardIndex, 10, 'forward opens it again');
});

test('the way back at the top is the map off a plot, and out of the page off the map', () => {
  const { env } = page();
  env.openPlot(3);
  env.closeGraveyard();
  assert.deepEqual([env.graveyardIndex, env.turns], [-1, []]);
  env.closeGraveyard();
  assert.deepEqual(env.turns, ['howto']);
});

test('a plot put up on a scrolled page is brought to its top', () => {
  const { env } = page();
  env.openPlot(3);
  assert.deepEqual(env.scrolls, []);
  env.cardTop = -268;
  env.turnGraveyard(1);
  assert.deepEqual(env.scrolls, [420 - 268 - 12]);
});

test('a held arrow key turns one card', () => {
  let press; const turned = [];
  const { turnByArrows } = lift(APP, 'turnByArrows', { document: { addEventListener: (_, f) => { press = f; }, querySelector: () => null } });
  turnByArrows({ classList: { contains: () => true } }, (n) => turned.push(n));
  const key = (repeat) => press({ key: 'ArrowRight', repeat, target: {}, preventDefault() {} });
  key(false); key(true); key(true);
  assert.deepEqual(turned, [1]);
});

test('a card says its name, that it was removed, and its place, and the name is a heading', () => {
  const g = GRAVEYARD[8], env = { GRAVEYARD, graveyardIndex: 8, escapeHtml, charmHistoryArrow: () => '', graveIcon: () => '',
    graveName: (x, t, attrs) => `<${t}${attrs}>${x.name}</${t}>`, graveLife, graveLasted, graveProse: escapeHtml };
  const html = lift(APP, "graveyardCardMarkup", env).graveyardCardMarkup();
  assert.ok(html.includes(`role="group" aria-label="${g.name}, removed. Plot 9 of ${GRAVEYARD.length}."`));
  assert.match(html, /role="heading" aria-level="3"/);
  assert.ok(html.indexOf('data-grave-next') < html.indexOf('data-grave-view'), 'the arrows are at the head, where they never move');
});

test('pointing at a row and tabbing to it are marked alike', () => {
  const css = read('styles.css');
  assert.match(css, /\.grave-plot:is\(:hover, :focus-visible\) \.grave-name::before/);
  assert.doesNotMatch(css, /\.grave-plot:hover \{/);
  assert.doesNotMatch(liftSource(APP, 'graveyardMapMarkup'), /worth reading/);
});
