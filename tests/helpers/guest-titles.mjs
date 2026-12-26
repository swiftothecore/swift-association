// Every guest song's title as an answer is keyed, sorted. Shared by the generator of
// js/guesttitles.js and the test that says when it needs running again.
import { readFileSync, readdirSync } from "node:fs";
export function guestTitlesOf(normalizeTitle) {
  const dir = new URL("../../data/guests/", import.meta.url);
  const keys = readdirSync(dir).filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")).albums.flatMap((a) => a.songs.map((s) => normalizeTitle(s.title))));
  return [...new Set(keys)].filter(Boolean).sort();
}
