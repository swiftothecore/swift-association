// Every guest song's title as an answer is keyed, sorted, with the ids of the guests who have it. Shared by the generator of
// js/guesttitles.js and the test that says when it needs running again.
import { readFileSync, readdirSync } from "node:fs";
export function guestTitlesOf(normalizeTitle) {
  const dir = new URL("../../data/guests/", import.meta.url);
  const byTitle = new Map();
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
    const { id, albums } = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
    for (const { title } of albums.flatMap((a) => a.songs)) {
      const key = normalizeTitle(title);
      if (key) byTitle.set(key, [...new Set([...(byTitle.get(key) || []), id])]);
    }
  }
  return [...byTitle].sort(([a], [b]) => (a < b ? -1 : 1));
}
