"use strict";
import { SOUND_BANK } from "./soundbank.js";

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
 * Browsers gate audio behind a user gesture. The AudioContext is created lazily; if it comes up
 * suspended (setting already on at page load, before any tap), a pointer/key listener resumes it on
 * the first gesture. A sound scheduled while suspended is not lost: the context clock is paused, so
 * it plays the instant the primer wakes it.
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
  const done = () => PRIME_EVENTS.forEach((t) => window.removeEventListener(t, prime));
  const prime = () => {
    const c = ensureCtx();
    if (!c || !asleep(c)) { done(); return; }
    c.resume().then(() => { if (!asleep(c)) done(); }).catch(() => {});
  };
  PRIME_EVENTS.forEach((t) => window.addEventListener(t, prime, { passive: true }));
}

function loadBytes(name) {
  if (!bytes[name]) {
    bytes[name] = fetch(new URL(`../sounds/${name}.mp3`, import.meta.url)).then((res) => {
      if (!res.ok) throw new Error(`sound fetch ${res.status}`);
      return res.arrayBuffer();
    });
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
  buffers[name].then(() => { delete bytes[name]; }, () => { delete buffers[name]; delete bytes[name]; });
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
  names: Object.keys(SOUND_BANK),
  // Gate follows settings.sound (applySettings). Arming also binds the gesture primer, fetches the
  // palette and decodes the page's own sounds, so the first real verdict is instant.
  setEnabled(on) {
    const was = enabled;
    enabled = !!on;
    if (!enabled) { if (was) sfx.hush(...sfx.names); return; }
    bindPrime();
    if (was || !ensureCtx()) return;
    Promise.allSettled(CORE.map(loadBuffer))
      .then(() => sfx.names.forEach((n) => { if (!buffers[n]) loadBytes(n).catch(() => {}); }));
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
    const asked = performance.now(), wasAsleep = asleep(c), gen = hushes[name] || 0;
    if (wasAsleep) c.resume().catch(() => {});
    if (FAST.has(name) && asked - (lastAt[name] ?? -Infinity) < FAST_MS) level *= fromDb(-4);
    lastAt[name] = asked;
    loadBuffer(name).then((buf) => {
      if ((!enabled && !force) || gen !== (hushes[name] || 0)) return;
      const wait = delay - (performance.now() - asked);
      if (wait < -STALE_MS && !wasAsleep) return;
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
    }).catch(() => {});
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
