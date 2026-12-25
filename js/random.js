// The randomiser's draw: pure, state-free weighting over a pool someone else assembled.
//
// This module deliberately knows nothing about how a run starts, what is unlocked, or what a
// guest catalogue is. It is handed a flat list of plain entries and a ledger of which tokens
// have been seen, and it returns one entry. Everything that needs live game state — the unlock
// predicates, the rosters, whether today's daily is spent — lives in app.js, which builds the
// pool and dispatches the winner. Keeping the split here is what makes the weighting testable
// from the dev console without starting a game.
//
// Pool entry shape: { cat, token, label, ...payload }
//   cat     — a RANDOM_CATEGORIES id; entries with an unknown cat, or one at weight 0, are ignored
//   token   — the RANDOM_KEY ledger token deciding whether this counts as already played.
//             NOT unique per entry: every difficulty of one album shares "album:midnights",
//             which is exactly the point (see RANDOM_CATEGORIES' note on granularity).
//   label   — how the draw describes itself to the player
//   lean    — optional: this entry's share against the others in its category (1 if absent).
//             It moves the category's share around inside the category and never changes its size.
//             It also decides the split alone: see weighPool on what being unplayed does then.
//   payload — whatever app.js needs to start it (mode, album, id, variant, dark…)

import { RANDOM_CATEGORIES, RANDOM_UNPLAYED_WEIGHT, RANDOM_GOAL_WEIGHT, RANDOM_LEVEL_LEAN, DIFFICULTY_LADDER } from "./config.js";

// A category at weight 0 is left out altogether, so nothing can land on it, not even by rounding.
const CAT_WEIGHT = new Map(RANDOM_CATEGORIES.filter((c) => c.weight > 0).map((c) => [c.id, c.weight]));

// How likely each difficulty is for a player whose level is `level` (a rung of the ladder). See
// RANDOM_LEVEL_LEAN.
export function levelLean(diff, level, lyricistPlayed = false) {
  const L = RANDOM_LEVEL_LEAN, at = DIFFICULTY_LADDER.indexOf(diff), home = Math.max(0, DIFFICULTY_LADDER.indexOf(level));
  if (at < 0) return lyricistPlayed ? L.lyricist.played : L.lyricist.unplayed;
  if (home === DIFFICULTY_LADDER.length - 1) return L.flat;
  const gap = at - home, far = (list, n) => list[Math.min(n, list.length) - 1];
  return gap === 0 ? L.home : gap > 0 ? far(L.up, gap) : far(L.down, -gap);
}

// One difficulty off a list, by that lean: the second half of a draw that landed on an album, a
// guest or an Infinite variant. Being unplayed plays no part, since those don't track it per difficulty.
export function drawDifficulty(list, level, lyricistPlayed = false, rng = Math.random) {
  const leans = list.map((d) => levelLean(d, level, lyricistPlayed));
  let roll = rng() * leans.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((roll -= leans[i]) <= 0) return list[i];
  return list[list.length - 1];
}

// Weigh every entry in the pool. Returns [{ entry, weight }] plus the running total, so the
// draw and the dev-tools report read the same numbers rather than computing them twice.
//
// An entry's weight is its category's share divided between that category's entries, times the
// unplayed multiplier, times the goal multiplier. Dividing by the category size first is what
// stops 32 challenges from outvoting two Infinite variants; multiplying after is what makes a
// barely-touched shelf swell against an exhausted one, because a category's total is the sum of
// its entries'.
//
// A category whose entries carry a `lean` (Classic) takes the unplayed multiplier as a whole,
// averaged over its entries. The shelf swells exactly as it would have, but the split inside it is
// the lean's: per entry, four times over for unplayed would put the rung above a player's level
// at three times the level itself, and hand Ultra back to somebody who has only met Easy.
//
// `goal` is the pinned charm's destinations, as { tokens: Set, weight }, or null for no lean. It
// stays a bag of tokens rather than a charm, because this module knows nothing about charms and
// should not learn: app.js resolves the pin to pool entries and hands over what came back.
export function weighPool(pool, seen = {}, unplayedWeight = RANDOM_UNPLAYED_WEIGHT, goal = null) {
  const goalTokens = goal && goal.tokens ? goal.tokens : null;
  const goalWeight = goal && goal.weight > 0 ? goal.weight : RANDOM_GOAL_WEIGHT;
  const newness = (e) => (seen[e.token] ? 1 : unplayedWeight);
  const sized = new Map(), swell = new Map();
  for (const e of pool) {
    if (!e || !CAT_WEIGHT.has(e.cat)) continue;
    sized.set(e.cat, (sized.get(e.cat) || 0) + (e.lean ?? 1));
    if (e.lean != null) {
      const s = swell.get(e.cat) || { sum: 0, n: 0 };
      s.sum += newness(e); s.n += 1; swell.set(e.cat, s);
    }
  }
  const weighted = [];
  let total = 0;
  for (const entry of pool) {
    if (!entry || !CAT_WEIGHT.has(entry.cat)) continue;
    const base = CAT_WEIGHT.get(entry.cat) * (entry.lean ?? 1) / sized.get(entry.cat);
    const shelf = entry.lean != null && swell.get(entry.cat);
    const weight = base
      * (shelf ? shelf.sum / shelf.n : newness(entry))
      * (goalTokens && goalTokens.has(entry.token) ? goalWeight : 1);
    weighted.push({ entry, weight });
    total += weight;
  }
  return { weighted, total };
}

// Draw one entry. `rng` is injectable so the dev tools can roll a reproducible sequence and so
// the distribution can be sampled without touching Math.random's real stream.
// Returns null for an empty pool, which is a real state on a fresh notebook that has somehow
// locked itself out of everything, and must not throw.
export function drawRandom(pool, seen = {}, rng = Math.random, unplayedWeight = RANDOM_UNPLAYED_WEIGHT, goal = null) {
  const { weighted, total } = weighPool(pool, seen, unplayedWeight, goal);
  if (!weighted.length || total <= 0) return null;
  let roll = rng() * total;
  for (const w of weighted) {
    roll -= w.weight;
    if (roll <= 0) return w.entry;
  }
  // Floating-point shortfall only — the loop above consumes the whole total in exact maths.
  return weighted[weighted.length - 1].entry;
}

// Per-category breakdown for the dev tools: how big each shelf is, how much of it is still
// unplayed, how many of its entries the pinned goal points at, and what share of the draw it
// actually commands once both leans are applied. The share is the number worth reading — the
// configured weight is only its starting point.
export function poolSummary(pool, seen = {}, unplayedWeight = RANDOM_UNPLAYED_WEIGHT, goal = null) {
  const { weighted, total } = weighPool(pool, seen, unplayedWeight, goal);
  const goalTokens = goal && goal.tokens ? goal.tokens : null;
  const rows = new Map();
  for (const w of weighted) {
    const row = rows.get(w.entry.cat) || { cat: w.entry.cat, entries: 0, unplayed: 0, goal: 0, weight: 0 };
    row.entries += 1;
    if (!seen[w.entry.token]) row.unplayed += 1;
    if (goalTokens && goalTokens.has(w.entry.token)) row.goal += 1;
    row.weight += w.weight;
    rows.set(w.entry.cat, row);
  }
  const out = [];
  for (const c of RANDOM_CATEGORIES) {
    const row = rows.get(c.id);
    if (!row) { out.push({ cat: c.id, entries: 0, unplayed: 0, goal: 0, share: "0.0%" }); continue; }
    out.push({
      cat: row.cat,
      entries: row.entries,
      unplayed: row.unplayed,
      goal: row.goal,
      share: (total > 0 ? (row.weight / total) * 100 : 0).toFixed(1) + "%",
    });
  }
  return { total: weighted.length, categories: out };
}
