// The guests' song lists as the Songbook wants them: titles by record, each record with one ink.
// Shared by the generator of js/guestsongs.js (scripts/guests/bake-songs.mjs) and the test that
// says when it needs running again.
import { readFileSync } from "node:fs";
const spread = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b); };
// A record strung in two colours is one band here, so it takes the livelier of them. Two grays take the first.
const oneInk = (ink) => !Array.isArray(ink) ? ink : spread(ink[1]) > spread(ink[0]) + 20 ? ink[1] : ink[0];
export function guestSongsOf(guests) {
  return Object.fromEntries(guests.map((g) => {
    const cat = JSON.parse(readFileSync(new URL("../../" + g.file, import.meta.url), "utf8"));
    // Colored by voice (Wicked), a catalogue has no color for a record, and the pass's own ticks stand in, as on the pass's page.
    const inks = cat.palette?.axis === "voice" ? {} : cat.palette?.colors || {};
    return [g.id, cat.albums.map((a, i) => [a.album, oneInk(inks[a.album] || g.ink.ticks[i] || g.ink.accent), a.songs.map((s) => s.title)])];
  }));
}
