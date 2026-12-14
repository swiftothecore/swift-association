// Cover choices occupy stable sticker anchors. Removing one leaves its spot empty;
// adding another fills that spot, without moving the stickers still on the cover.
import { STICKERS } from "./stickers.js";
import { COVER_STICKER_LIMIT } from "./config.js";

// THE ANCHORS ARE THE FIRST `limit` STICKERS' SPOTS, and only those. The cover's packer places
// every sticker in roster order, and the field holds about fifteen at the 64px floor, so every
// spot past the fifteenth is squeezed into whatever kraft is left: at a 1024x768 window the late
// ones came out 34 to 59px, and a player whose sticker was one of them got a speck. A sticker
// whose own spot is not an anchor takes the first free anchor instead, so it is stuck on at a
// real size. Assignment runs in EARN ORDER, which is what keeps the never-moves promise: where a
// sticker goes depends only on the stickers earned before it, never on one earned later.
export function coverStickerSlots(earned, preference, limit = COVER_STICKER_LIMIT, roster = STICKERS) {
  const known = new Set(roster.map((s) => s.id));
  const anchorIds = roster.slice(0, limit).map((s) => s.id);
  const isAnchor = new Set(anchorIds);
  const mine = roster.filter((s) => earned[s.id]);
  mine.sort((a, b) => String(earned[a.id]).localeCompare(String(earned[b.id]))
    || roster.indexOf(a) - roster.indexOf(b));
  // Until the sixteenth unlock, there is no selection UI and the original earn order wins.
  const custom = mine.length > COVER_STICKER_LIMIT && Array.isArray(preference);
  const slots = [], anchors = new Set(), occupants = new Set();
  const freeAnchor = () => anchorIds.find((a) => !anchors.has(a));
  const take = (anchor, id) => {
    slots.push({ anchor, id });
    anchors.add(anchor);
    if (id) occupants.add(id);
  };
  if (custom) {
    // A saved choice on an anchor that is no longer one (chosen before the anchors were the
    // first fifteen spots) moves to the first free anchor, after every valid choice has kept its own.
    const moved = [];
    for (const entry of preference) {
      if (slots.length + moved.length >= limit) break;
      if (!entry || !known.has(entry.anchor) || anchors.has(entry.anchor)) continue;
      const id = known.has(entry.id) && earned[entry.id] && !occupants.has(entry.id) ? entry.id : null;
      if (isAnchor.has(entry.anchor)) take(entry.anchor, id);
      else if (id) { moved.push(id); occupants.add(id); }
    }
    for (const id of moved) { const a = freeAnchor(); if (a) take(a, id); }
  } else {
    for (const s of mine.slice(0, limit)) take(isAnchor.has(s.id) && !anchors.has(s.id) ? s.id : freeAnchor(), s.id);
  }
  // Keep empty anchors, including when every sticker is taken off. New art fills the
  // first vacancy rather than re-running the cover's packer with a different roster.
  for (const a of anchorIds) {
    if (slots.length >= limit) break;
    if (!anchors.has(a)) take(a, null);
  }
  return slots;
}

export function toggleCoverSticker(earned, preference, id) {
  const slots = coverStickerSlots(earned, preference);
  if (!earned[id] || !STICKERS.some((s) => s.id === id)) return slots;
  const present = slots.find((s) => s.id === id);
  if (present) present.id = null;
  else {
    const empty = slots.find((s) => !s.id);
    if (empty) empty.id = id;
  }
  return slots;
}
