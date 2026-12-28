"use strict";
import { SOUND_BANK, SOUND_MB } from "./soundbank.js";

/* Swift to the Song Association - sound design.
 *
 * The palette is the desk: paper, pen, beads, a guitar, a music box. Each file in sounds/ holds
 * every variation of one sound, end to end; js/soundbank.js (generated) says where each one starts
 * and how loud it is played. Balance lives there and is baked from one set of recipes, so nothing
 * here or in app.js is ever used to level-match a sound.
 *
 *   the page    correct (two guitar notes up), hinted (one muted note), pearl (a word-perfect line),
 *               wrong (a frosted bead), patched (Insurance paid), bone (the miss that ends a run),
 *               strand (neighbour beads settling, on a streak), tickoff / strikeoff (lists, where
 *               answers come fast), page, hint, tick, scratch, close
 *   rewards     charm, mastery, polaroid, sticker, trinket
 *   the desk    dice, pot, bank, unfold (the crushed print), seal, cardslide + cardturn (the lineup)
 *   an ending   stamp (how the run went), bigstamp (something won for good)
 *
 * Three things keep a sound heard hundreds of times from wearing: a variation never plays twice
 * running, each play drifts a hair in pitch and level, and an answer landing on the heels of the
 * last one stands down a little.
 *
 * The module holds no game state. app.js flips sfx.setEnabled() whenever the sound setting changes
 * and calls sfx.play(name) at the moments that should sound; everything here stays inert while the
 * setting is off.
 *
 * Enabling the setting fetches every file, but decodes only the ones a page needs: decoded audio is
 * twenty times the size of the file, and a phone has better uses for thirty megabytes. The rest are
 * decoded when first asked for, or a moment before by sfx.warm().
 *
 * A player with the sound off never downloads any of it. Turning it on saves each file on the device
 * in SOUND_CACHE, which this module alone reads and writes: sw.js leaves sounds/ to the page and only
 * promises not to delete that cache with an old version. Each address carries a hash of its file, so
 * an update fetches the sounds that changed and no others. sfx.status() says how much of it is here.
 *
 * Browsers gate audio behind a user gesture. The AudioContext is created lazily; if it comes up
 * suspended (setting already on at page load, before any tap), a pointer/key listener resumes it on
 * the first gesture. A sound asked for while it sleeps waits for it to wake, and is let go if that
 * takes longer than its moment lasts: kept, everything a phone call had silenced went off at once.
 */

let ctx = null;        // lazy AudioContext
let master = null;     // one master gain over the whole palette
let enabled = false;
let primeBound = false;

const MASTER_LEVEL = 0.55;
const CORE = ["correct", "hinted", "wrong", "strand", "tickoff", "strikeoff", "page", "hint", "tick", "scratch", "close"];
const DRIFT_CENTS = 15;      // a sound with a note in it gets a third of this, so it stays in key
const DRIFT_DB = 1;
const FAST_MS = 1200;        // the same answer sound again inside this plays 4 dB under
const FAST = new Set(["correct", "hinted", "tickoff", "strikeoff"]);
const STALE_MS = 1000;       // a file that arrives this late has missed its moment
// An mp3 opens with 1105 samples of encoder silence. Most decoders drop it; one that does not hands
// back a longer buffer, and every variation in it sits that much further along.
const PRIMING = 1105 / 44100;

// The name is also in sw.js (activate), which has to leave it alone.
const SOUND_CACHE = "stta-sounds";
const NAMES = Object.keys(SOUND_BANK);
const urlOf = (name) => new URL(`../sounds/${name}.mp3?v=${SOUND_BANK[name].v}`, import.meta.url).href;
const saved = new Set();   // names on the device, there next time too
const held = new Set();    // names this visit has in memory, saved or not
let looked = false;        // whether the device has been checked yet
let filling = false;
let onStatus = () => {};

const bytes = {};      // name -> Promise<ArrayBuffer>, spent by the decode
const buffers = {};    // name -> Promise<AudioBuffer>
const bags = {};       // name -> variations still to be dealt
const dealt = {};      // name -> the variation last played
const lastAt = {};     // name -> when it was last asked for
const ringing = {};    // name -> Set of { src, out } still sounding or waiting to
const hushes = {};     // name -> how many times it has been hushed

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // On iOS, sit under whatever the player already has on rather than stopping it.
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch (_) { /* read-only somewhere */ }
  master = ctx.createGain();
  master.gain.value = MASTER_LEVEL;
  master.connect(ctx.destination);
  // A phone can take a context that was already running (a call, the lock screen), long after the
  // first tap spent the listeners below. They go back on, so the next tap brings the sound back.
  ctx.onstatechange = () => { if (!asleep(ctx)) wakeWaiting(); else if (enabled) bindPrime(); };
  return ctx;
}

// Asleep for any reason. Safari has a state of its own, "interrupted", for a context a phone call
// or the lock screen took: it is not "suspended", and nothing woke it, so the sound never came back.
const asleep = (c) => c.state !== "running" && c.state !== "closed";

// Resume a suspended context on the player's next gesture (autoplay policy). A finger going down
// is not a gesture the policy accepts, only the same finger coming up, so both ends of a tap are
// heard and the listeners stay until the context is really running.
const PRIME_EVENTS = ["pointerdown", "pointerup", "touchend", "keydown"];
function bindPrime() {
  if (primeBound) return;
  primeBound = true;
  const done = () => { primeBound = false; PRIME_EVENTS.forEach((t) => window.removeEventListener(t, prime)); };
  const prime = () => {
    const c = ensureCtx();
    if (!c || !asleep(c)) { done(); return; }
    c.resume().then(() => { if (!asleep(c)) done(); }).catch(() => {});
  };
  PRIME_EVENTS.forEach((t) => window.addEventListener(t, prime, { passive: true }));
}

// Sounds asked for while the context sleeps, each { due, start }, with `due` on the page's own clock.
let waiting = [];
function wakeWaiting() {
  const now = performance.now(), due = waiting;
  waiting = [];
  for (const s of due) if (now - s.due <= STALE_MS) s.start();
}

// The saved copy, or the network and then a saved copy. Storage can be missing, full or refused
// (private windows), and none of that may cost the player the sound itself.
async function readSound(name) {
  const url = urlOf(name);
  let cache = null;
  try {
    cache = await caches.open(SOUND_CACHE);
    const hit = await cache.match(url);
    if (hit) { saved.add(name); return await hit.arrayBuffer(); }
  } catch (_) { /* no storage: play from the network */ }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`sound fetch ${res.status}`);
  const copy = cache && res.clone(), data = await res.arrayBuffer();
  if (cache) cache.put(url, copy).then(() => { saved.add(name); onStatus(); }, () => {});
  return data;
}
// What an earlier visit saved. has() first, so a player with the sound off is not given an empty cache.
async function lookOnDevice() {
  try {
    if (await caches.has(SOUND_CACHE)) {
      const kept = new Set((await (await caches.open(SOUND_CACHE)).keys()).map((req) => req.url));
      NAMES.forEach((n) => { if (kept.has(urlOf(n))) saved.add(n); });
    }
  } catch (_) { /* no storage, so nothing is saved */ }
  looked = true;
  onStatus();
}
// Copies of sounds that have since changed or gone. Only once the new ones are in.
async function dropOldCopies() {
  try {
    const cache = await caches.open(SOUND_CACHE), wanted = new Set(NAMES.map(urlOf));
    for (const req of await cache.keys()) if (!wanted.has(req.url)) await cache.delete(req);
  } catch (_) { /* nothing to tidy */ }
}
// Everything the palette still lacks, the page's own sounds first.
async function fill() {
  if (filling) return;
  filling = true;
  onStatus();
  await Promise.allSettled(CORE.map(loadBuffer));
  if (enabled) {
    const rest = await Promise.allSettled(NAMES.map((n) => buffers[n] || loadBytes(n)));
    if (rest.every((r) => r.status === "fulfilled")) await dropOldCopies();
  }
  filling = false;
  onStatus();
}

function loadBytes(name) {
  if (!bytes[name]) {
    bytes[name] = readSound(name);
    bytes[name].then(() => { held.add(name); onStatus(); }, () => {});
    bytes[name].catch(() => { delete bytes[name]; });   // a failed fetch retries on the next play
  }
  return bytes[name];
}
function loadBuffer(name) {
  if (buffers[name]) return buffers[name];
  const c = ensureCtx();
  if (!c) return Promise.reject(new Error("no AudioContext"));
  buffers[name] = loadBytes(name).then((data) => c.decodeAudioData(data));
  // The decode spends the bytes whether or not it works, so a retry has to fetch again.
  buffers[name].then(() => { delete bytes[name]; }, () => {
    delete buffers[name]; delete bytes[name]; held.delete(name);
    // Nor may a saved copy that will not decode be the one every later visit is handed.
    if (saved.delete(name)) caches.open(SOUND_CACHE).then((cache) => cache.delete(urlOf(name))).catch(() => {});
  });
  return buffers[name];
}

// Every variation once in a shuffled order, then again in another, and never the same one across the join.
function deal(name) {
  const n = SOUND_BANK[name].at.length;
  if (n === 1) return 0;
  if (!bags[name] || !bags[name].length) {
    const bag = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag[n - 1] === dealt[name]) bag.reverse();
    bags[name] = bag;
  }
  return (dealt[name] = bags[name].pop());
}

const drift = (span) => (Math.random() * 2 - 1) * span;
const fromDb = (d) => 10 ** (d / 20);

export const sfx = {
  names: NAMES,
  // Gate follows settings.sound (applySettings). Arming also binds the gesture primer, fetches the
  // palette and decodes the page's own sounds, so the first real verdict is instant.
  setEnabled(on) {
    const was = enabled;
    enabled = !!on;
    if (!enabled) { if (was) sfx.hush(...sfx.names); return; }
    bindPrime();
    if (was || !ensureCtx()) return;
    fill();
  },
  // `unavailable` is the one state with nothing to offer: offline, without the page's own sounds.
  status() {
    const offline = navigator.onLine === false;
    return { saved: saved.size, total: NAMES.length, mb: SOUND_MB, filling, offline,
      unavailable: looked && offline && !CORE.every((n) => saved.has(n) || held.has(n)) };
  },
  // Called whenever status() may have changed; the first call comes once the device is checked.
  watch(fn) {
    onStatus = fn;
    window.addEventListener("offline", () => onStatus());
    window.addEventListener("online", () => { if (enabled) fill(); onStatus(); });
    lookOnDevice();
  },
  // Decode something rare a moment before it is needed.
  warm(...names) { if (enabled) names.forEach((n) => loadBuffer(n).catch(() => {})); },
  // force: play past the setting (the dev panel's audition buttons).
  // level: for a sound deliberately played at more than one weight (the countdown's rising ladder,
  //        the strand growing with a streak). Never for level-matching.
  // delay: ms from now, kept on the audio clock.
  // Returns whether the sound was scheduled.
  play(name, { force = false, level = 1, delay = 0 } = {}) {
    if (!enabled && !force) return false;
    const spec = SOUND_BANK[name];
    if (!spec) return false;
    const c = ensureCtx();
    if (!c) return false;
    const asked = performance.now(), gen = hushes[name] || 0;
    if (asleep(c)) c.resume().then(() => { if (!asleep(c)) wakeWaiting(); }).catch(() => {});
    if (FAST.has(name) && asked - (lastAt[name] ?? -Infinity) < FAST_MS) level *= fromDb(-4);
    lastAt[name] = asked;
    const start = (buf) => {
      if ((!enabled && !force) || gen !== (hushes[name] || 0)) return;
      const wait = delay - (performance.now() - asked);
      if (wait < -STALE_MS) return;
      if (asleep(c)) { waiting.push({ due: asked + delay, start: () => start(buf) }); return; }
      const [from, len] = spec.at[deal(name)];
      const shift = buf.duration > spec.dur + PRIMING * 0.8 ? PRIMING : 0;
      const src = c.createBufferSource(), out = c.createGain();
      src.buffer = buf;
      src.playbackRate.value = 2 ** (drift(spec.tuned ? DRIFT_CENTS / 3 : DRIFT_CENTS) / 1200);
      out.gain.value = spec.gain * level * fromDb(drift(DRIFT_DB));
      src.connect(out); out.connect(master);
      const live = ringing[name] || (ringing[name] = new Set()), note = { src, out };
      live.add(note);
      src.onended = () => { live.delete(note); out.disconnect(); };
      src.start(c.currentTime + Math.max(0, wait) / 1000, from + shift, len + 0.03);
    };
    loadBuffer(name).then(start).catch(() => {});
    return true;
  },
  // The moment being heard was skipped: fade what is sounding, and drop what was still to come.
  hush(...names) {
    for (const n of names) {
      hushes[n] = (hushes[n] || 0) + 1;
      for (const { src, out } of ringing[n] || []) {
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
        src.stop(ctx.currentTime + 0.25);
      }
    }
  },
  // Introspection for the dev panel: "uncreated" until the first play/prime.
  state: () => (ctx ? ctx.state : "uncreated"),
};
