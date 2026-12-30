// Dev cheats panel: loaded only behind the ?dev flag (see devActive in app.js).
// Deliberately un-notebook (dark, monospace, fixed corner) so it can never be
// confused with the game UI. Receives a curated `api` from app.js's buildDevApi.
// Pure config data (achievement/icon tables for the charm gallery, and the polaroid and
// sticker sets for theirs) is imported directly rather than routed through the api.

import { ACHIEVEMENTS, ACH_ICONS, ACH_GROUPS, ACH_GROUP_OF, ACH_GROUP_COLORS,
         CHALLENGES, CHALLENGE_SEALS, WAX_SEEDS, WAX_AUTO_IDS, reseedSeal, waxPourFaults,
         byShelf, auditChallengeShelf } from "./config.js";
import { POLAROIDS } from "./polaroids.js";
import { STICKERS } from "./stickers.js";
// The version the worker that loaded this page reports, asked once at boot (the ~ tag's answer).
import { running } from "./version.js";

function auditAchievementIdSources(config, app) {
  const failures = [];
  const captures = (source, pattern, group = 1) => [...source.matchAll(pattern)].map((match) => match[group]);
  const duplicates = (values) => {
    const counts = new Map();
    values.forEach((value) => counts.set(value, (counts.get(value) || 0) + 1));
    return [...counts].filter(([, count]) => count > 1).map(([value]) => value).sort();
  };
  const sliceBetween = (source, start, end, label) => {
    const from = source.indexOf(start);
    const to = source.indexOf(end, from + start.length);
    if (from < 0 || to < 0) {
      failures.push(`Could not find ${label}`);
      return "";
    }
    return source.slice(from, to);
  };
  const literalArray = (name) => {
    const match = app.match(new RegExp(`const\\s+${name}\\s*=\\s*\\[([\\s\\S]*?)\\];`));
    if (!match) {
      failures.push(`Could not find ${name} in js/app.js`);
      return [];
    }
    return captures(match[1], /["']([a-z0-9-]+)["']/g);
  };

  const achievementBlock = sliceBetween(
    config,
    "export const ACHIEVEMENTS = [",
    "export const ACH_BY_ID =",
    "the ACHIEVEMENTS table in js/config.js",
  );
  const achievementIds = captures(achievementBlock, /\bid\s*:\s*["']([a-z0-9-]+)["']/g);
  const achievementSet = new Set(achievementIds);
  const duplicateIds = duplicates(achievementIds);
  if (duplicateIds.length) failures.push(`Duplicate achievement ids: ${duplicateIds.join(", ")}`);

  const groupBlock = sliceBetween(
    config,
    "export const ACH_GROUP_OF = {",
    "export const PEN_SVG",   // the next export: comments are stripped from the live site
    "the ACH_GROUP_OF table in js/config.js",
  );
  const groupIds = captures(groupBlock, /["']([a-z0-9-]+)["']\s*:/g);
  groupIds.forEach((id) => {
    if (!achievementSet.has(id)) failures.push(`ACH_GROUP_OF has unknown achievement id: ${id}`);
  });

  const appRefs = [];
  captures(app, /\bunlock\(\s*["']([a-z0-9-]+)["']\s*\)/g)
    .forEach((id) => appRefs.push({ id, source: "unlock()" }));
  ["HIDDEN_ACH_IDS", "META_ACH"].forEach((name) => {
    literalArray(name).forEach((id) => appRefs.push({ id, source: name }));
  });
  captures(app, /ACH_BY_ID\[\s*["']([a-z0-9-]+)["']\s*\]/g)
    .forEach((id) => appRefs.push({ id, source: "ACH_BY_ID[]" }));
  captures(app, /\ba\.id\s*(?:===|!==)\s*["']([a-z0-9-]+)["']/g)
    .forEach((id) => appRefs.push({ id, source: "achievement id comparison" }));
  const sweepMatch = app.match(/const\s+sweepCharm\s*=\s*\{([\s\S]*?)\}\[bonusGame\.id\]/);
  if (!sweepMatch) {
    failures.push("Could not find the sweepCharm map in js/app.js");
  } else {
    captures(sweepMatch[1], /:\s*["']([a-z0-9-]+)["']/g)
      .forEach((id) => appRefs.push({ id, source: "sweepCharm" }));
  }
  appRefs.forEach(({ id, source }) => {
    if (!achievementSet.has(id)) failures.push(`js/app.js ${source} has unknown achievement id: ${id}`);
  });

  const migrationMatch = config.match(/export const ACH_ID_MIGRATIONS\s*=\s*\{([\s\S]*?)\};/);
  let migrationCount = 0;
  if (migrationMatch) {
    const migrationKeys = captures(migrationMatch[1], /["']?([a-z0-9-]+)["']?\s*:/g);
    const migrationValues = captures(migrationMatch[1], /:\s*["']([a-z0-9-]+)["']/g);
    migrationCount = migrationKeys.length;
    const duplicateKeys = duplicates(migrationKeys);
    const duplicateTargets = duplicates(migrationValues);
    if (duplicateKeys.length) failures.push(`Duplicate ACH_ID_MIGRATIONS keys: ${duplicateKeys.join(", ")}`);
    if (duplicateTargets.length) failures.push(`Duplicate ACH_ID_MIGRATIONS values: ${duplicateTargets.join(", ")}`);
    migrationKeys.forEach((id) => {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) failures.push(`Unknown migration key format: ${id}`);
      if (achievementSet.has(id)) failures.push(`ACH_ID_MIGRATIONS key is still a current id: ${id}`);
    });
    /* A target is either a live id or ANOTHER MIGRATION KEY: the second case being a
       charm renamed twice, where the old row hops to the intermediate id and a later row
       carries it the rest of the way. storage.js walks the map in insertion order, so a
       chain resolves as long as each new row is APPENDED after the one it continues. */
    const migrationKeySet = new Set(migrationKeys);
    // A row may also land on a cut charm: the table is append-only, and storage strips those ids.
    const retiredMatch = config.match(/export const RETIRED_ACH_IDS\s*=\s*\[([\s\S]*?)\];/);
    const retiredSet = new Set(retiredMatch ? captures(retiredMatch[1], /["']([a-z0-9-]+)["']/g) : []);
    migrationValues.forEach((id) => {
      if (!achievementSet.has(id) && !migrationKeySet.has(id) && !retiredSet.has(id))
        failures.push(`ACH_ID_MIGRATIONS has unknown target id: ${id}`);
    });
  }

  return {
    failures,
    summary: `${achievementIds.length} achievements, ${appRefs.length} app references, ` +
      `${groupIds.length} group keys, ${migrationCount} migrations`,
  };
}

export function initDev(api) {
  injectStyles();

  // ---- helpers ---------------------------------------------------------------
  const mk = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    for (const kid of kids) e.append(kid && kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  };
  const btn = (label, fn, cls = "") => mk("button", { class: "dv-btn " + cls, onclick: fn }, label);
  const select = (items, getVal, getLabel) => {
    const s = mk("select", { class: "dv-sel" });
    for (const it of items) s.append(mk("option", { value: getVal(it) }, getLabel(it)));
    return s;
  };
  const num = (val, w = 46) => mk("input", { type: "number", class: "dv-num", value: String(val), style: `width:${w}px` });
  const row = (...kids) => mk("div", { class: "dv-row" }, ...kids);
  const section = (title, ...kids) => mk("div", { class: "dv-sec", "data-sec": title }, mk("div", { class: "dv-sec-t" }, title), ...kids);

  // ---- panel shell -----------------------------------------------------------
  const body = mk("div", { class: "dv-body" });
  const readout = mk("div", { class: "dv-readout" }, "—");
  const head = mk("div", { class: "dv-head" },
    mk("span", { class: "dv-title" }, "🔧 dev cheats"),
    readout,
    mk("button", { class: "dv-collapse", onclick: () => panel.classList.toggle("dv-min") }, "▾"));
  const panel = mk("div", { id: "dev-panel" }, head, body);
  // Honour a persisted "hidden" preference: backtick-hiding sticks across reloads
  // (the panel is still armed/loaded, just collapsed away until backtick brings it back).
  const HIDE_KEY = "swiftSongAssociation.devHidden";
  if (localStorage.getItem(HIDE_KEY) === "1") panel.classList.add("dv-hidden");
  document.body.append(panel);

  // ---- Inspect ---------------------------------------------------------------
  const answerBox = mk("pre", { class: "dv-pre", style: "display:none" });
  let revealOpen = false;
  // Which of the three readouts the shared box is showing. It has to be state, not just
  // whatever the last click drew: the live tick below repaints the box every 600ms, so a
  // renderer that only ran on click would flash and be overwritten before it could be read.
  let revealView = "answers";
  const showReveal = (view) => {
    // Re-clicking the open view closes the drawer; clicking a different one switches to it.
    revealOpen = !(revealOpen && revealView === view);
    revealView = view;
    answerBox.style.display = revealOpen ? "" : "none";
    renderRevealBox();
  };
  body.append(section("inspect",
    row(btn("reveal answers", () => showReveal("answers")),
        btn("short lines", () => showReveal("shortLines")),
        btn("word forms", () => showReveal("forms")),
        btn("log state", () => console.log("[dev] state", api.getState()))),
    answerBox));

  // ---- Achievement ids ------------------------------------------------------
  const achAuditOut = mk("pre", { class: "dv-pre" }, "checking achievement ids...");
  const runAchievementAudit = async () => {
    achAuditOut.textContent = "checking achievement ids...";
    try {
      const [configResponse, appResponse] = await Promise.all([
        fetch(new URL("./config.js", import.meta.url), { cache: "no-store" }),
        fetch(new URL("./app.js", import.meta.url), { cache: "no-store" }),
      ]);
      if (!configResponse.ok || !appResponse.ok) throw new Error("source fetch failed");
      const report = auditAchievementIdSources(await configResponse.text(), await appResponse.text());
      achAuditOut.textContent = report.failures.length
        ? `ID drift found (${report.failures.length})\n${report.failures.map((failure) => `• ${failure}`).join("\n")}`
        : `✓ no ID drift or unresolved ids\n${report.summary}`;
    } catch (error) {
      achAuditOut.textContent = `achievement id audit could not run: ${error.message}`;
    }
  };
  body.append(section("achievement ids",
    row(btn("rerun audit", runAchievementAudit)),
    achAuditOut));
  runAchievementAudit();

  // ---- Challenge shelf ------------------------------------------------------
  // CHALLENGE_SHELF is hand-authored, so the failure mode is drift: a new challenge
  // added to CHALLENGES and never placed here (it silently falls to the end of its
  // tier, which looks fine and is wrong), or a shelved one leaving a stale id behind.
  // Printing the order as well as the faults means the ramp can be eyeballed without
  // opening config, which is the whole point of it being a designed order.
  const shelfOut = mk("pre", { class: "dv-pre" }, "-");
  const TIER_NAME = { 0: "unrated", 1: "easy", 2: "tricky", 3: "tough", 4: "brutal" };
  const runShelfAudit = () => {
    const { missing, unknown } = auditChallengeShelf();
    const lines = [];
    if (missing.length) lines.push(`NOT PLACED on the shelf (${missing.length}), sorting to the end of their tier:`,
      ...missing.map((id) => `  • ${id}`));
    if (unknown.length) lines.push(`STALE shelf entries with no challenge (${unknown.length}):`,
      ...unknown.map((id) => `  • ${id}`));
    if (!missing.length && !unknown.length) lines.push("\u2713 shelf and roster agree");
    for (const tier of [1, 2, 3, 4, 0]) {
      const inTier = byShelf(CHALLENGES.filter((c) => (c.tapes || 0) === tier));
      if (!inTier.length) continue;
      lines.push("", `${TIER_NAME[tier]} · ${inTier.length}`);
      inTier.forEach((c, i) => lines.push(`  ${String(i + 1).padStart(2)}. ${c.name}`));
    }
    shelfOut.textContent = lines.join("\n");
  };
  body.append(section("challenge shelf",
    row(btn("recheck order", runShelfAudit)),
    shelfOut));
  runShelfAudit();
  function renderRevealBox() {
    if (!revealOpen) return;
    if (revealView === "shortLines") renderShortLines();
    else if (revealView === "forms") renderWordForms();
    else renderReveal();
  }
  function renderReveal() {
    const st = api.getState();
    if (!st.valid.length) { answerBox.textContent = `"${st.word || "—"}": no valid songs (or no page open)`; return; }
    answerBox.textContent = `"${st.word}" → ${st.valid.length} song(s)\n` +
      st.valid.map((v) => `• ${v.title}${v.album ? "  [" + v.album + "]" : ""}\n    “${v.line}”`).join("\n");
  }
  // Sub-floor lines of this round's valid songs: ✓ ones the whole-line exception accepts,
  // ✗ ones a guard rejects (with the reason). Shares the reveal box, so it also spoils
  // the answers: same drawer, same warning.
  function renderShortLines() {
    const rows = api.shortLines();
    const st = api.getState();
    if (!rows.length) { answerBox.textContent = `"${st.word || "—"}": no sub-floor lines in this page's songs`; return; }
    answerBox.textContent = `"${st.word}": ${rows.filter((r) => r.accepted).length}/${rows.length} short lines accepted\n` +
      rows.map((r) => `${r.accepted ? "✓" : "✗"} “${r.line}”  · ${r.title}${r.why ? "  (" + r.why + ")" : ""}`).join("\n");
  }
  // Which tokens the lenient matcher actually credits to this page's word, in the same
  // three tiers the wrong-answer reveal sorts its cards by. The headline is the ratio:
  // songs holding the word itself vs songs that only hold a form of it. A word whose
  // ratio is lopsided is a page that can be won without ever meeting the prompt.
  function renderWordForms() {
    const f = api.forms();
    if (!f) { answerBox.textContent = "no word on the page"; return; }
    const tier = (label, list) => `${label}: ${list.length ? list.join(", ") : "—"}`;
    answerBox.textContent =
      `"${f.word}" → ${f.songs} song(s), ${f.holdingTheWord} holding the word itself\n` +
      [tier("exact", f.exact), tier("plural", f.plural), tier("other forms", f.other)].join("\n");
  }

  // ---- Round control ---------------------------------------------------------
  const wordInput = mk("input", { class: "dv-text", list: "dv-words", placeholder: "force word…", style: "width:120px" });
  const wordList = mk("datalist", { id: "dv-words" });
  api.words().forEach((w) => wordList.append(mk("option", { value: w })));
  const jumpN = num(1);
  const scoreN = num(0);
  body.append(section("page",
    row(btn("✓ correct", () => api.answer("correct")),
        btn("✗ wrong", () => api.answer("wrong")),
        btn("⏱ timeout", () => api.answer("timeout")),
        btn("↪ advance", () => api.advance())),
    row(wordInput, wordList, btn("set word", () => { if (wordInput.value.trim()) api.setWord(wordInput.value.trim()); })),
    row("jump→", jumpN, btn("go", () => api.jumpToRound(+jumpN.value)),
        "score=", scoreN, btn("set", () => api.setScore(+scoreN.value)),
        btn("end now", () => api.endNow(), "warn"))));

  // ---- The streak mark -------------------------------------------------------
  // Its whole design lives in the tiers and the cap, and both sit far up a streak nobody
  // reaches by playing: gold is 25 correct in a row. "set" moves the count without throwing
  // anything, so the penciled numeral can be judged apart from the burst.
  const markN = num(13);
  body.append(section("streak mark",
    row("streak=", markN, btn("set", () => toast(`streak ${api.streak.set(+markN.value)}`)),
        btn("throw", () => toast(`threw ${api.streak.burst()}`)),
        btn("drop", () => toast(`dropped ${api.streak.drop()}`))),
    row(btn("2 · pencil", () => { api.streak.set(2); api.streak.burst(); }),
        btn("8 · graphite", () => { api.streak.set(8); api.streak.burst(); }),
        btn("13 · era pen", () => { api.streak.set(13); api.streak.burst(); }),
        btn("31 · gold", () => { api.streak.set(31); api.streak.burst(); }))));

  // ---- Best-line pace ---------------------------------------------------------
  // The ink a perfect run's time is written in. Gold on Normal is a 39s run, so the rungs are
  // forced here onto the start screen's best line to judge them; "real" reads the record back.
  body.append(section("best-line pace",
    row(btn("pencil", () => api.pace.preview("pencil")), btn("graphite", () => api.pace.preview("graphite")),
        btn("era pen", () => api.pace.preview("pen")), btn("gold", () => api.pace.preview("gold"))),
    row(btn("this mode's rung", () => { readout.textContent = JSON.stringify(api.pace.tier()); }),
        btn("real", () => { api.pace.clear(); toast("pace follows the record again"); }, "warn"))));

  // ---- Run-story stamp -------------------------------------------------------
  // A story is rare by design, so the panel presses one rather than waiting for one. The
  // readout is every clause the tests read, because a stamp that did not appear is
  // otherwise indistinguishable from a stamp that is not implemented.
  const storyOut = mk("span", { class: "dv-note" }, "—");
  const readStory = () => {
    const s = api.story.state();
    storyOut.textContent =
      `earned ${s.earned || "none"}${s.forced ? ` · forced ${s.forced}` : ""}` +
      `${s.sealedDaily ? " · sealed daily suppresses it" : ""} · ` +
      `${s.pages}/${s.of} pages${s.allCorrect ? " all correct" : ""} · ` +
      `${s.hints} hints · ${s.timeouts} timeouts · ${s.rejects} rejected · ` +
      `closing run ${s.closingRun}${s.hadMiss ? " after a miss" : " (no miss yet)"} · ` +
      `${s.lyricLines} sung${s.sungOnly ? " (lines only)" : ""}` +
      `${s.sung.length ? ": " + s.sung.map((p) => p.tier + (p.late ? " late" : "")).join(", ") : ""}`;
  };
  const storyRow = row();
  api.story.ids().forEach((id) => storyRow.append(btn(id, () => { api.story.press(id); readStory(); })));
  storyRow.append(btn("clear", () => { api.story.clear(); readStory(); }), btn("read", readStory));
  body.append(section("run-story stamp", storyRow, row(storyOut)));

  // ---- Revenge note ----------------------------------------------------------
  // The "finally." scribble is gated on three things the page cannot show you: the run's
  // nemesis SNAPSHOT (not the live tally), the once-a-run latch, and whether this game type
  // will fold the catalogue at all. The readout prints all three, so a note that did not
  // appear has a reason rather than a shrug. "arm this page" is the one-click demo: it points
  // the snapshot at the word in front of you, leaving the lifetime tally untouched.
  const revOutNote = mk("span", { class: "dv-note" }, "—");
  const readRevenge = () => {
    const s = api.revenge.state();
    revOutNote.textContent =
      `nemesis ${s.nemesis ? `"${s.nemesis}" ×${s.misses}` : "none"} · ` +
      `page ${s.pageWord ? `"${s.pageWord}"` : "no word"} · ` +
      `${s.noted ? "already noted this run" : "unspent"} · ` +
      `${s.gameType}${s.foldsCatalogue ? " folds" : " is sandboxed (no note)"}`;
  };
  body.append(section("revenge note",
    row(btn("arm this page", () => { toast(String(JSON.stringify(api.revenge.arm()))); readRevenge(); }),
        btn("habit ×2", () => toast(JSON.stringify(api.revenge.habit(2)))),
        btn("habit ×4", () => toast(JSON.stringify(api.revenge.habit(4)))),
        btn("un-note", () => { api.revenge.rearm(); readRevenge(); }),
        btn("clear", () => { api.revenge.clear(); readRevenge(); }),
        btn("read", readRevenge)),
    row(revOutNote)));

  // ---- Answer reveal ---------------------------------------------------------
  // The verdict's cards and repeatable batches under them. "Widest page" deals enough songs to
  // exercise several presses; the readout distinguishes the pool, loaded rows and remainder.
  const revOut = mk("span", { class: "dv-note" }, "—");
  const readReveal = () => {
    const s = api.reveal.state();
    revOut.textContent = !s.word ? "no live page"
      : `"${s.word}" · ${s.valid} valid · ${s.cards} card${s.cards === 1 ? "" : "s"} · ` +
        (s.expandable
          ? `${s.rendered}/${s.extra} extras loaded · batch ${s.batch} · ${s.remaining} remaining`
          : `no expansion${s.refusedBy ? ` · ${s.refusedBy}` : ""}`);
  };
  // The first-find ribbon hangs out of the card of a song named for the first time ever. Forcing
  // it puts it on every correct card from the next page on; "first find?" reads the page just
  // answered and says why it did or didn't qualify.
  const ffOut = mk("span", { class: "dv-note" }, "—");
  const ffBtn = btn(`force first find: ${api.reveal.firstFind.state().forced ? "on" : "off"}`, () => {
    const on = api.reveal.firstFind.force();
    ffBtn.textContent = `force first find: ${on ? "on" : "off"}`;
    ffBtn.classList.toggle("on", on);
  });
  // Its counterpart on a missed page: the cards of songs you've never found wear the ribbon
  // hollow. Forcing it hollows every one of them, found or not.
  const hollowBtn = btn(`force hollow ribbon: ${api.reveal.firstFind.hollow() ? "on" : "off"}`, () => {
    const on = api.reveal.firstFind.forceHollow();
    hollowBtn.textContent = `force hollow ribbon: ${on ? "on" : "off"}`;
    hollowBtn.classList.toggle("on", on);
  });
  body.append(section("answer reveal",
    row(btn("widest page", () => { api.reveal.widest(); readReveal(); }),
        btn("read", readReveal), revOut),
    row(ffBtn, btn("first find?", () => {
      const s = api.reveal.firstFind.state();
      ffOut.textContent = s.title ? `${s.title}: ${s.why}` : s.why;
    }), ffOut),
    row(hollowBtn)));

  // ---- Typed answers ---------------------------------------------------------
  // The typo allowance is a fairness lever on the modes that make you type the whole
  // title, so it wants judging by feel: play a stretch with it off, a stretch with it on.
  // The box beside it resolves a string without spending a page, and says which allowance
  // took it (exact / spaces / typo): the interesting reads are the ones that resolve to
  // a song you did not mean.
  const typoBtn = btn(`typo forgiveness: ${api.typos.state() ? "on" : "off"}`, () => {
    const on = api.typos.set();
    typoBtn.textContent = `typo forgiveness: ${on ? "on" : "off"}`;
    typoBtn.classList.toggle("on", on);
  });
  typoBtn.classList.toggle("on", api.typos.state());
  const tryInput = mk("input", { class: "dv-text", placeholder: "type a title…", style: "width:150px" });
  const tryOut = mk("span", { class: "dv-note" }, "—");
  const runTry = () => {
    const r = api.typos.try(tryInput.value);
    tryOut.textContent = !r.key ? "—"
      : r.song ? `${r.song}  (${r.via})`
      : `no song${r.forgiving ? "" : " (forgiveness off)"}`;
  };
  tryInput.addEventListener("keydown", (e) => { if (e.key === "Enter") runTry(); });
  // The other half of the same question, from the list's side: which songs the dropdown is
  // withholding on this page, until their title is begun, because the prompt word is in it.
  const giveOut = mk("span", { class: "dv-note" }, "—");
  const readGive = () => {
    const held = api.giveaways.on();
    giveOut.textContent = !api.giveaways.state() ? "showing everything"
      : held.length ? `until begun, withholding ${held.length}: ${held.slice(0, 3).join(", ")}${held.length > 3 ? "…" : ""}`
      : "nothing to withhold";
  };
  const giveBtn = btn(`hide title giveaways: ${api.giveaways.state() ? "on" : "off"}`, () => {
    const on = api.giveaways.set();
    giveBtn.textContent = `hide title giveaways: ${on ? "on" : "off"}`;
    giveBtn.classList.toggle("on", on);
    readGive();
  });
  giveBtn.classList.toggle("on", api.giveaways.state());
  readGive();
  // The suggestions lever, which is three-valued now that Hard's list is late. The state line
  // answers "why is nothing listed", not enough typed, or nothing starting that way, and the
  // box under it ranks a string through the live page without spending the clock on it.
  const sugOut = mk("span", { class: "dv-note" }, "—");
  const readSug = () => {
    const s = api.suggest.state();
    sugOut.textContent = !s.lever ? "no suggestions on this page"
      : !s.late ? `as you type · ${s.listed} listed`
      : `late · ${s.typed}/${s.min} chars typed · first word only · ${s.listed} listed`;
  };
  const sugInput = mk("input", { class: "dv-text", placeholder: "part of a title…", style: "width:150px" });
  const sugListOut = mk("span", { class: "dv-note" }, "—");
  const runSug = () => {
    const hits = api.suggest.try(sugInput.value);
    sugListOut.textContent = hits.length ? hits.join(", ") : "nothing would list";
  };
  sugInput.addEventListener("keydown", (e) => { if (e.key === "Enter") runSug(); });
  readSug();
  body.append(section("typed answers",
    row(typoBtn, `min title ${api.typos.minLen()} chars`),
    row(tryInput, btn("resolve", runTry), tryOut),
    row(giveBtn, btn("read", readGive), giveOut),
    row(btn("read suggestions", readSug), sugOut),
    row(sugInput, btn("rank", runSug), sugListOut)));

  // ---- Simulate --------------------------------------------------------------
  const simN = num(13);
  const simType = select(["classic", "infinite", "daily"], (x) => x, (x) => x);
  const simMode = select(api.MODE_ORDER, (x) => x, (x) => x);
  // A simulated run answers with titles, so By Heart is the one skill it never pays. Ticked,
  // every correct page also stands in a sung line, which is what makes the fold pay all five
  // skills at once, the only way to reach that charm without typing thirteen lyrics by hand.
  const simLyrics = mk("input", { type: "checkbox" });
  // Which pages to drop, by page number. The count field fills from the front, so this is the
  // only way to deal a run whose miss PATTERN is the point: "1,13" is Bookends.
  const simMiss = mk("input", { type: "text", class: "dv-num", value: "1,13", style: "width:66px" });
  const missList = () => simMiss.value.split(/[^0-9]+/).filter(Boolean).map(Number);
  body.append(section("simulate full game",
    row("correct=", simN, "/13"),
    row(simType, simMode, btn("run", () => api.simulate(+simN.value, { type: simType.value, mode: simMode.value, lyrics: simLyrics.checked }))),
    row(mk("label", { class: "dv-check" }, simLyrics, " answer in lyric lines")),
    row(btn("auto-win 13/13", () => api.simulate(13, { type: "classic", mode: simMode.value, lyrics: simLyrics.checked })),
        btn("auto-lose 0/13", () => api.simulate(0, { type: "classic", mode: simMode.value }))),
    row("miss pages", simMiss,
        btn("run", () => api.simulate(0, { type: simType.value, mode: simMode.value, lyrics: simLyrics.checked, misses: missList() })))));

  // ---- Start games -----------------------------------------------------------
  const startMode = select(api.MODE_ORDER, (x) => x, (x) => x);
  const infVar = select(["3lives", "sudden"], (x) => x, (x) => x);
  body.append(section("start game",
    row(startMode, btn("start classic", () => api.start(startMode.value))),
    row(infVar, btn("start infinite", () => api.startInfinite(infVar.value)),
        btn("start daily", () => api.startDaily()))));

  // ---- The final tally -------------------------------------------------------
  // The headline's shapes, dealt onto the results page one at a time, and the alignment
  // audit that goes with them. The whole results column is meant to sit on the paper's centre
  // rather than the content box's, and a pixel or two out is the sort of thing that is felt
  // long before it is seen, so the audit prints where each part's box and its actual ink land.
  const tallyCase = select(api.results.cases(), (x) => x, (x) => x);
  const centreOut = mk("pre", { class: "dv-pre", style: "display:none" });
  const pad = (t, w) => (t + "            ").slice(0, w);
  body.append(section("final tally",
    row(tallyCase, btn("deal tally", () => { readout.textContent = api.results.tally(tallyCase.value); })),
    row(btn("check centring", () => {
      const m = api.results.centre();
      centreOut.style.display = "";
      centreOut.textContent = typeof m === "string" ? m
        : "px from the paper's centre · box, then ink\n" + Object.entries(m)
          .map(([k, v]) => `${pad(k, 13)}${String(v.box).padStart(7)}${v.ink === "—" ? "" : String(v.ink).padStart(8)}`)
          .join("\n");
    })),
    centreOut,
    // The lines-by-heart slip arrives folded to one line; fill it with real lines to see the
    // fold, the pick (a whole verse beats any single line) and the opened page order.
    row(btn("keepsake slip", () => { readout.textContent = api.results.keepsake(6, true).join(" · "); }),
        btn("no verse", () => { readout.textContent = api.results.keepsake(5, false).join(" · "); }),
        btn("one line", () => { readout.textContent = api.results.keepsake(1, false).join(" · "); }))));

  // ---- Ruthless board --------------------------------------------------------
  // The lens sheet is drawn from the records, and its two states read quite differently: a lens
  // with a time carries it in the margin and a note saying how it was got, an unplayed one says
  // play over its song count. Getting a real time on the board means playing ten pages at a word a second, so seed
  // them instead: `fill` for the whole sheet, the row below for one lens at a chosen time.
  const rlLens = select(api.ruthless.board().map((r) => r.lens), (x) => x, (x) => x);
  const rlSecs = num(180);
  body.append(section("ruthless board",
    row(btn("fill board", () => { readout.textContent = api.ruthless.fill(); }),
        btn("clear board", () => { readout.textContent = api.ruthless.reset(); }, "warn")),
    row(rlLens, "best=", rlSecs, "s",
        btn("seed", () => { api.ruthless.seed(rlLens.value, +rlSecs.value); readout.textContent = `${rlLens.value}: best ${rlSecs.value}s`; }),
        btn("seed + gave up 1", () => { api.ruthless.seed(rlLens.value, +rlSecs.value, 1); readout.textContent = `${rlLens.value}: best ${rlSecs.value}s, 1 given up`; }))));

  // ---- Ruthless runs ---------------------------------------------------------
  // Playing a lens honestly is ten pages at a word a second, so the two ways to reach one
  // quickly live here: `play` opens a real run on the chosen lens (the picker is no longer the
  // only door, which matters when the picker is the thing under test), and `finish` fabricates a
  // settled one and jumps to the results: the only sane way to look at the strand's album
  // tints, its metronome trinkets and the page listing more than once an afternoon.
  const rlRunLens = select(api.ruthless.board().map((r) => r.lens), (x) => x, (x) => x);
  const rlNamed = num(8);
  const rlSnaps = num(3);
  body.append(section("ruthless runs",
    row(rlRunLens, btn("play lens", () => { readout.textContent = api.ruthless.play(rlRunLens.value); })),
    row("named=", rlNamed, "on sight=", rlSnaps,
        btn("finish a run", () => { readout.textContent = api.ruthless.finish(+rlNamed.value, +rlSnaps.value, rlRunLens.value); })),
    row(btn("drip 10", () => { readout.textContent = JSON.stringify(api.ruthless.drip(10)); }),
        btn("name it", () => { readout.textContent = api.ruthless.name(); }),
        btn("give up", () => { readout.textContent = JSON.stringify(api.ruthless.giveup()); }, "warn"))));

  // ---- Challenges ------------------------------------------------------------
  // Dark sides open only after the base challenge is beaten. This unlocks every one through
  // the real gate (base marked defeated + unlocked, dark progress left untouched) so they can
  // be played from the Challenges screen; then reports the count in the readout.
  // Challenge returns need seven completed runs, which is not something anyone is going to sit
  // through for a card check. `ready` parks the selected challenge at the eligibility edge;
  // `giveBack` exercises the actual relock + refund mutation. `punches` sets any count in
  // between, which `ready` and `clear` cannot: the return stub spends most of its life part
  // filled, and each punch count is its own thing to look at.
  const returnSel = select(api.challenge.list(), (x) => x, (x) => x);
  // Its own picker: one node appended to two rows only ever lands in the second.
  const playSel = select(api.challenge.list(), (x) => x, (x) => x);
  const returnRunsNum = num(4);
  body.append(section("challenges",
    row(btn("open shelf", () => api.challenge.open()),
        btn("unlock all", () => { readout.textContent = `${api.challenge.unlockAll()} challenges unlocked`; }),
        btn("tokens 9", () => { readout.textContent = `${api.challenge.tokens(9)} tokens`; })),
    row(playSel, btn("start", () => api.challenge.start(playSel.value)),
        btn("start dark", () => api.challenge.dark.start(playSel.value)),
        btn("dark diff", () => { console.log("[dev] dark diff", playSel.value, api.challenge.dark.diff(playSel.value)); toast("dark diff in console"); }),
        btn("flip switch-up page", () => { readout.textContent = `wants a ${api.challenge.switchup.flip()}`; })),
    // The margin line only says anything interesting at the end of its own countdown, and
    // reaching that honestly is eleven pages of deliberately playing badly. `brink` parks the
    // live run on its last affordable miss; `doom` steps past it, which is the lost note and
    // the whole reason the counter exists. Null in the readout means this rule is in
    // MARGIN_BLIND and draws no margin at all, which is worth being able to check.
    row("margin", btn("state", () => { readout.textContent = JSON.stringify(api.challenge.margin.state()); }),
        btn("burn 1", () => { readout.textContent = JSON.stringify(api.challenge.margin.spend(1)); }),
        btn("to the brink", () => { readout.textContent = JSON.stringify(api.challenge.margin.brink()); }),
        btn("doom the run", () => { readout.textContent = JSON.stringify(api.challenge.margin.doom()); }, "warn")),
    row(btn("unlock all dark sides", () => { const n = api.challenge.dark.unlockAll(); readout.textContent = `${n} dark sides unlocked: open Challenges`; }),
        btn("defeat all dark sides", () => { const n = api.challenge.dark.defeat(); readout.textContent = `${n} dark sides marked defeated`; }),
        btn("perfect all", () => { const n = api.challenge.dark.perfect(); readout.textContent = `${n} challenges perfected: jet seals and ticks across the roster`; }),
        btn("unperfect all", () => { api.challenge.dark.perfect(null, false); readout.textContent = "jet taken off every card"; }),
        btn("relock dark progress", () => { api.challenge.dark.reset(); readout.textContent = "dark progress cleared"; }, "warn")),
    row(returnSel, btn("ready return", () => {
          api.challenge.returns.ready(returnSel.value);
          readout.textContent = `${returnSel.value}: return eligible · open its card`;
        }),
        btn("return now", () => { readout.textContent = api.challenge.returns.giveBack(returnSel.value)
          ? `${returnSel.value}: returned to shelf` : `${returnSel.value}: not eligible`; }),
        btn("state", () => { readout.textContent = JSON.stringify(api.challenge.returns.state(returnSel.value)); }),
        btn("clear return runs", () => { api.challenge.returns.reset(); readout.textContent = "return runs cleared"; }, "warn")),
    row("tally marks", returnRunsNum, btn("set", () => {
          const n = api.challenge.returns.completed(returnSel.value, +returnRunsNum.value);
          readout.textContent = `${returnSel.value}: ${n} completed runs · open its card`;
        })),
    // Flourish charms hide behind ??? until their challenge is defeated, so checking how one
    // reads as a revealed target otherwise means actually beating the challenge first.
    row(btn("defeat all (reveal flourishes)", () => { const n = api.challenge.defeat();
          readout.textContent = `${n} challenges marked defeated: open Achievements`; }),
        btn("clear defeats", () => { api.challenge.undefeat(); readout.textContent = "defeats cleared: flourishes masked again"; }, "warn"))));

  // ---- Album Focus -----------------------------------------------------------
  // Two halves, and the difference between them matters. The BOARD row forges the quilt
  // outright, which is what the drawing needs: the border fills in a strip per album, so there
  // are thirteen of them between an empty board and a full one and no reasonable way to see
  // them by playing. The RUN rows win albums properly, through the real
  // endAlbumFocus: the only path that fires the charms, drops the ink in the tray and gilds
  // the star. "win all twelve" flicks twelve results screens past on its way to the shuffle.
  const afAlbumSel = select(api.STUDIO_ALBUMS, (x) => x, (x) => x);
  const afDiffSel = select(api.ALBUM_FOCUS_DIFFS, (x) => x, (x) => x);
  const afHints = mk("input", { type: "checkbox" });
  const albumBeatenNum = num(5);
  const afOpts = () => ({ diff: afDiffSel.value, hints: afHints.checked ? 1 : 0 });
  body.append(section("album focus",
    row(afAlbumSel, afDiffSel, btn("play", () => api.album.play(afAlbumSel.value, afDiffSel.value))),
    row(btn("perfect it 13/13", () => {
          api.album.win(afAlbumSel.value, afOpts());
          readout.textContent = `${afAlbumSel.value}: perfected`;
        }),
        btn("beat it 9/13", () => {
          api.album.win(afAlbumSel.value, { ...afOpts(), score: 9 });
          readout.textContent = `${afAlbumSel.value}: beaten`;
        }),
        btn("lose it 0/13", () => {
          api.album.win(afAlbumSel.value, { ...afOpts(), score: 0 });
          readout.textContent = `${afAlbumSel.value}: lost`;
        })),
    // A hinted run still scores and still sets a best, but the board refuses to call it
    // beaten. That refusal is a whole branch of the results card nobody would otherwise see.
    row(mk("label", { class: "dv-check" }, afHints, " take a hint (board won't mark it beaten)")),
    row(btn("win all twelve", () => {
          api.album.winAll(afOpts());
          readout.textContent = "twelve albums perfected: check the ink tray for the shuffle";
        })),
    row("albums beaten", albumBeatenNum, btn("set", () => {
          api.albumBoard.beaten(+albumBeatenNum.value);
          readout.textContent = `album board: ${albumBeatenNum.value} beaten · open Album Focus`;
        }),
        btn("clear board", () => { api.albumBoard.clear(); readout.textContent = "album board cleared"; }, "warn")),
    // Every patch at every stage over the live board. The rows above can only ever show the board in
    // ONE state, and the whole drawing is how a patch gets sewn.
    row(btn("patches", () => { readout.textContent = [].concat(api.album.pictures() || []).join(" · "); })),
    row(btn("reset board", () => { api.album.reset(); readout.textContent = "album focus board reset"; }, "warn"))));

  // ---- Word / Era / Mode -----------------------------------------------------
  const eraSel = select(api.ERAS, (x) => x, (x) => x);
  const modeSel = select(api.MODE_ORDER, (x) => x, (x) => x);
  body.append(section("era / mode",
    row(eraSel, btn("apply era", () => api.setEra(eraSel.value)),
        modeSel, btn("set mode", () => api.setMode(modeSel.value)))));

  // ---- Appearance / accessibility -------------------------------------------
  // These are visual QA controls, not a replacement Settings surface: the point is to
  // switch the real persisted settings while checking a screen without navigating away.
  const themeSel = select(["light", "system", "dark"], (x) => x, (x) => x);
  const motionSel = select(["auto", "on", "off"], (x) => x, (x) => x);
  body.append(section("appearance",
    row(themeSel, btn("set theme", () => { readout.textContent = `theme: ${api.theme.set(themeSel.value)}`; }),
        btn("cycle", () => { readout.textContent = `theme: ${api.theme.cycle()}`; })),
    row("motion", motionSel, btn("set", () => { readout.textContent = `motion: ${api.accessibility.motion(motionSel.value).motion}`; }),
        btn("toggle flash", () => { const s = api.accessibility.flash(); readout.textContent = `flashing: ${s.flashing ? "reduced" : "full"}`; }))));


  // ---- The page turn -----------------------------------------------------------
  // Catch the next flip sheet, freeze it a third of the way through its turn and hold it
  // there, then audit every id reference it carries. A flip sheet is a CLONE, so a gradient,
  // label, control, or fragment link has to resolve to the node that travelled with the sheet
  // (renameFlipIds in app.js), or to something outside it that is genuinely shared, like the
  // rule-mark symbols. Neither used to be true: the ids were stripped off the clone, the
  // bracelet's bead sheen and drop shadow resolved to nothing, and gloss beads went flat for
  // the half second of the turn. A fault that is over before you can look at it needs a hold
  // to see at all, so this is the tool for that whole class of them.
  // Its own output line, not the shared readout: the readout is a live status strip the app
  // rewrites on every state change, so an audit posted there is gone by the next page.
  const flipAuditOut = mk("pre", { class: "dv-pre" }, "—");
  let heldSheet = null;
  let holdArmed = null;
  let holdBaseline = null;
  const flipTokens = ["--ink-accent", "--highlighter", "--word-swipe", "--bead", "--page-wash"];
  const idRefAttrs = new Set(["aria-labelledby", "aria-describedby", "aria-controls", "aria-owns",
    "aria-activedescendant", "aria-details", "aria-errormessage", "aria-flowto", "for", "headers",
    "list", "form", "itemref", "popovertarget", "commandfor"]);
  const auditSheetRefs = (sheet) => {
    const refs = new Set();
    [sheet, ...sheet.querySelectorAll("*")].forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        for (const hit of attr.value.matchAll(/url\(\s*['"]?#([^'")\s]+)/g)) refs.add(hit[1]);
        if ((attr.localName === "href" || attr.name === "xlink:href") && attr.value.startsWith("#"))
          refs.add(attr.value.slice(1));
        if (idRefAttrs.has(attr.name))
          attr.value.split(/\s+/).filter(Boolean).forEach((id) => refs.add(id));
      });
    });
    const localIds = new Set([sheet, ...sheet.querySelectorAll("[id]")].map((el) => el.id).filter(Boolean));
    const renamed = new Map([sheet, ...sheet.querySelectorAll("[data-flip-id]")]
      .map((el) => [el.dataset.flipId, el.id]));
    // An external reference is fine only when the sheet has no renamed counterpart for it.
    // Otherwise resolving to the live page's old id would hide a missed rewrite.
    const dangling = [...refs].filter((id) => {
      if (localIds.has(id)) return false;
      if (renamed.has(id)) return true;
      return !document.getElementById(id);
    });
    return { checked: refs.size, dangling };
  };
  const releaseSheet = () => {
    if (heldSheet) {
      const sheet = heldSheet;
      heldSheet = null;
      sheet.removeAttribute("data-dev-hold");
      sheet.dispatchEvent(new Event("pageturn:release"));
    }
    if (holdArmed) { holdArmed.disconnect(); holdArmed = null; }
    holdBaseline = null;
  };
  const holdNextTurn = () => {
    releaseSheet();
    const source = document.querySelector(".screen.active");
    const app = document.querySelector(".app");
    const sourceStyle = source ? getComputedStyle(source) : null;
    holdBaseline = {
      scrollHeight: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
      appHeight: app ? app.getBoundingClientRect().height : 0,
      palette: sourceStyle ? flipTokens.map((token) => sourceStyle.getPropertyValue(token).trim()) : [],
    };
    holdArmed = new MutationObserver((records) => {
      const candidates = [];
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches && node.matches(".page-flip-sheet:not(.flip-static)")) candidates.push(node);
        if (node.querySelectorAll) candidates.push(...node.querySelectorAll(".page-flip-sheet:not(.flip-static)"));
      }));
      const node = candidates[0];
      if (heldSheet || !node) return;
      heldSheet = node;
      heldSheet.setAttribute("data-dev-hold", "");
      holdArmed.disconnect();
      holdArmed = null;
      // A negative delay seeks into the animation; pausing then pins it there.
      [node, ...node.querySelectorAll(".flip-shade")].forEach((el) => {
        el.style.animationDelay = "-0.16s";
        el.style.animationPlayState = "paused";
      });
      const report = auditSheetRefs(node);
      const ids = new Map();
      document.querySelectorAll("[id]").forEach((el) => ids.set(el.id, (ids.get(el.id) || 0) + 1));
      const duplicates = [...ids].filter(([, count]) => count > 1).map(([id]) => id);
      const appNow = document.querySelector(".app");
      const geometryStable = !!holdBaseline &&
        document.documentElement.scrollHeight === holdBaseline.scrollHeight &&
        document.documentElement.scrollWidth === holdBaseline.scrollWidth &&
        (!appNow || Math.abs(appNow.getBoundingClientRect().height - holdBaseline.appHeight) < 0.5);
      const palette = flipTokens.map((token) => getComputedStyle(node).getPropertyValue(token).trim());
      // A reverse turn animates a clone of the destination, not the page that was active when
      // the audit was armed. Its correct palette is therefore the newly active original's;
      // every outgoing/top-edge sheet is expected to keep the armed source palette.
      const original = node.classList.contains("page-flip-sheet--in") && node.dataset.flipId
        ? document.getElementById(node.dataset.flipId) : null;
      const expectedPalette = original
        ? flipTokens.map((token) => getComputedStyle(original).getPropertyValue(token).trim())
        : (holdBaseline && holdBaseline.palette);
      const paletteStable = !!expectedPalette && palette.every((value, i) => value === expectedPalette[i]);
      const dest = document.querySelector(".screen.active");
      const layer = node.closest(".page-flip-layer");
      const lines = [
        "sheet held",
        report.dangling.length
          ? `${report.dangling.length} dangling of ${report.checked}: ${report.dangling.join(", ")}`
          : `all ${report.checked} id references resolve`,
        `duplicate ids: ${duplicates.length}${duplicates.length ? " (" + duplicates.join(", ") + ")" : ""}`,
        `clone hidden/inert: ${node.getAttribute("aria-hidden") === "true" && node.hasAttribute("inert") ? "yes" : "NO"}`,
        `palette frozen: ${paletteStable ? "yes" : "NO"}`,
        `geometry stable: ${geometryStable ? "yes" : "NO"}`,
        `fixed clipped layer: ${layer && getComputedStyle(layer).position === "fixed" && getComputedStyle(layer).overflow === "clip" ? "yes" : "NO"}`,
        `destination held: ${dest && (dest.hasAttribute("inert") || dest.getAttribute("aria-busy") === "true") ? "yes" : "NO"}`,
      ];
      flipAuditOut.textContent = lines.join("\n");
    });
    holdArmed.observe(document.body, { childList: true, subtree: true });
    flipAuditOut.textContent = "armed: turn a page";
  };
  body.append(section("page turn",
    row(btn("hold next turn", holdNextTurn), btn("release", () => {
      releaseSheet();
      flipAuditOut.textContent = "—";
    })),
    flipAuditOut));

  // ---- Address-bar routes ----------------------------------------------------
  // Opening a panel from here checks the pushState half. The copy button is the one that
  // matters: paste the link into a fresh tab and you are testing 404.html's bounce (or the
  // service worker's route branch), which is where a half-added slug actually breaks.
  const routeSel = select(api.route.slugs(), (x) => x, (x) => "/" + x);
  body.append(section("routes",
    row(routeSel, btn("open", () => { readout.textContent = api.route.open(routeSel.value); }),
        btn("copy link", () => {
          const url = api.route.link(routeSel.value);
          readout.textContent = url;
          if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast("link copied"), () => toast("link in the readout"));
          else toast("link in the readout");
        })),
    row(btn("what's in the bar?", () => { readout.textContent = "url: /" + (api.route.get() || ""); }),
        btn("clear url", () => { api.route.clear(); toast("url back to the front page"); }))));

  // ---- Onboarding / first-run ------------------------------------------------
  const obAlbumSel = select(["", ...api.STUDIO_ALBUMS], (x) => x, (x) => x || "no favourite");
  // Each guided beat is placement-sensitive (it must dodge the word and the input), so give
  // every one its own button: checking them across viewport widths is the whole point.
  const beatSel = select(api.GUIDE_BEAT_IDS, (x) => x, (x) => x.replace("guide", "").toLowerCase() + " beat");
  const howToSel = select([...Array(api.onboarding.howToCards()).keys()], (x) => String(x), (x) => `card ${x + 1}`);
  const glossSel = select(["", ...api.onboarding.glossaryTerms()], (x) => x, (x) => x || "top of page");
  body.append(section("onboarding",
    row(btn("replay first-run", () => api.onboarding.replay()),
        btn("step up to Easy (on results)", () => api.onboarding.stepUp("relaxed")),
        btn("step up to Normal (on results)", () => api.onboarding.stepUp("easy"))),
    row(btn("era prompt", () => api.onboarding.eraPrompt()),
        btn("mark done", () => { api.onboarding.markDone(); toast("first-run marked done"); })),
    row(btn("first desk on", () => { api.onboarding.firstDesk(true); toast("front page stripped"); }),
        btn("first desk off", () => { api.onboarding.firstDesk(false); toast("front page restored"); })),
    row(btn("replay guided game", () => { api.onboarding.guideReplay(); toast("guided-game beats re-armed"); }),
        btn("replay word-forms note", () => { api.onboarding.formsReplay(); toast("word-forms note re-armed"); })),
    row(beatSel, btn("show beat", () => {
      toast(api.onboarding.guideBeat(beatSel.value) ? beatSel.value + " shown" : "can't anchor: need an open page");
    })),
    // The era is also the colour of the bookmark ribbon, and the ribbon is only on screen while
    // the notebook is shut, so the cover has to be put back to judge the pick against it.
    row(obAlbumSel, btn("set era", () => { api.onboarding.setEra(obAlbumSel.value); toast("era → " + (obAlbumSel.value || "none")); }),
        btn("show cover", () => { api.stickers.cover(); toast("notebook shut: ribbon on the cover"); })),
    // How to play opens on card one for players, so proofreading the last card would otherwise
    // cost three clicks every time. Jump straight to any of them.
    row(howToSel, btn("open how to play", () => api.onboarding.howTo(Number(howToSel.value)))),
    // The glossary hides terms the player hasn't met. "gate report" prints that decision for every
    // term, which is the only way to catch an entry whose gate can never fire.
    row(glossSel, btn("open glossary", () => api.onboarding.glossary(glossSel.value)),
        btn("gate report", () => {
          const g = api.onboarding.glossaryGates();
          const hidden = g.filter((x) => !x.met);
          readout.textContent = `glossary: ${g.length - hidden.length}/${g.length} shown` +
            (hidden.length ? ` · hidden: ${hidden.map((x) => x.term + " (" + x.gate + ")").join(", ")}` : "");
        })),
    // The persistent testing flag (same switch as ?intro=0 / ?intro=1 on the URL): stop every
    // one-time greeting getting in the way of a session, or hand them all back.
    row(btn("silence intros (persists)", () => { api.onboarding.quiet(true); toast("first impressions silenced"); }),
        btn("restore intros", () => { api.onboarding.quiet(false); toast("first impressions restored: reload"); })),
    row(btn("reset", () => { api.onboarding.reset(); toast("onboarding reset"); }, "warn"))));

  // ---- Service worker / precache ----------------------------------------------
  // Every precached file is served cache-first, which makes the CACHE version string in sw.js
  // the deploy: edit a precached file without bumping it and the change reaches nobody who has
  // opened the site before. Nothing on the page looks wrong when that happens, which is exactly
  // why this section exists. "check" reads the version this page is running and the version
  // sw.js is actually serving, and says which of the two states you are in.
  const swReport = async () => {
    if (!("serviceWorker" in navigator)) return "no service worker in this browser";
    const held = (await caches.keys()).filter((k) => /^stta-v\d+$/.test(k));   // not the guest cache, which outlives versions
    let served = "?";
    try {
      const text = await (await fetch("sw.js", { cache: "reload" })).text();
      served = (text.match(/const CACHE = "([^"]+)"/) || [])[1] || "unparseable";
    } catch { served = "unreachable (offline)"; }
    // What this page is RUNNING is the cache its modules came out of, which is the version the
    // worker that controlled it at boot reports. The oldest cache on disk is not that: once a new
    // worker has activated it has deleted the old cache and claimed the page, so disk and sw.js
    // agree while the modules on screen are still the old ones, and this said "up to date".
    const ran = await running;
    const mine = ran || "none";
    const count = held.includes(mine) ? (await (await caches.open(mine)).keys()).length : 0;
    const verdict = !ran
      ? "page not controlled when it loaded (first visit, or a hard reload)"
      : mine === served ? "up to date"
      : `STALE: reload once to take ${served}`;
    return `running ${mine} (${count} files) · sw.js serves ${served} · ${verdict}` +
      (held.length && !(held.length === 1 && held[0] === mine) ? ` · on disk ${held.join(", ")}` : "");
  };
  // Its own output box rather than the shared header readout: the panel tick repaints that
  // every 600ms, and this report is several lines of the kind you want to sit and read.
  const swBox = mk("pre", { class: "dv-pre" }, "not checked yet");
  body.append(section("service worker",
    row(btn("check", async () => { swBox.textContent = "checking…"; swBox.textContent = await swReport(); })),
    // update() re-fetches sw.js and installs it if the bytes changed, without waiting for the
    // browser's own revalidation window. The wipe is the bigger hammer for a precache that has
    // genuinely gone wrong: it throws away every cache and every registration and starts over.
    row(btn("update now", async () => {
          const reg = await navigator.serviceWorker.getRegistration();
          if (!reg) return toast("no worker registered");
          await reg.update();
          swBox.textContent = await swReport();
          toast("checked for a new worker");
        }),
        btn("wipe + reload", async () => {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map((r) => r.unregister()));
          await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
          location.reload();
        }, "warn")),
    // The desk memory (js/deskmemory.js) is the other thing that decides what the first frame
    // shows: last visit's finished desk, laid back before the modules run. "desk memory" says
    // what is held and whether this load laid it; "forget" makes the next load start bare.
    row(btn("desk memory", () => {
          const boot = window.__deskBoot;
          const raw = boot && localStorage.getItem(boot.KEY);
          if (!raw) { swBox.textContent = "desk memory: nothing held"; return; }
          const m = JSON.parse(raw);
          const parts = (m.parts || []).filter(Boolean).map((p) => p.sel + (p.html ? ` ${(p.html.length / 1024).toFixed(1)}k` : p.src ? " picture" : ""));
          swBox.textContent = `desk memory: ${(raw.length / 1024).toFixed(0)}k, written ${m.day} at ${m.view}\n` +
            `this load: ${boot.memo ? (boot.memo.day === boot.day ? "laid all of it" : "laid the lasting parts (another day)") : "laid nothing (none, or another size or theme)"}\n` +
            `${(m.snow || []).length} snow pictures · ${parts.join(" · ")}`;
        }),
        btn("forget", () => { localStorage.removeItem(window.__deskBoot?.KEY || "swiftSongAssociation.deskMemory"); toast("desk memory forgotten: the next load starts bare"); })),
    swBox));

  // ---- Flip profiler ----------------------------------------------------------
  // How much a page turn actually costs, in dropped frames, measured on whatever machine and
  // window size you are really using. Built because the page turn into a long page felt slow
  // and every remote way of measuring it lied: a setTimeout drift probe reports a page pegged
  // at 100% when the only thing wrong is that the tab is in the background, and the layout
  // benchmarks that replaced it went to noise in the same conditions. rAF is the only honest
  // clock here, and it only tells the truth in a window that is genuinely on screen, which is
  // what the gate below is for. Numbers from this section are trustworthy or absent, never
  // approximate.
  const FLIP_TARGETS = [
    ["achievementsBtn", "achievementsBackBtn", "charms"],
    ["challengesBtn", "challengesBackBtn", "challenges"],
    ["masteryBtn", "masteryBackBtn", "mastery"],
    ["bonusBtn", "bonusBackBtn", "bonus"],
    ["recordsBtn", "recordsBackBtn", "records"],
    ["statsBtn", "statsBackBtn", "stats"],
  ];
  const flipSleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /* Collect frame timestamps for `ms`, with a WALL-CLOCK stop as well as the frame one. The
     frame stop alone is a trap in exactly the case this tool exists to detect: when frames are
     being handed out once every few seconds, the rAF that would close a 600ms window does not
     arrive for several seconds, and the panel sits there apparently thinking. The timeout hands
     back whatever did arrive, which is all the gate needs to say no. */
  const flipFrames = (ms) => new Promise((res) => {
    const t = [];
    const stop = performance.now() + ms;
    let done = false;
    const finish = () => { if (!done) { done = true; res(t); } };
    setTimeout(finish, ms + 400);
    (function f(n) {
      if (done) return;
      t.push(n);
      if (n < stop) requestAnimationFrame(f); else finish();
    })(performance.now());
  });
  const flipGaps = (t) => { const g = []; for (let i = 1; i < t.length; i++) g.push(t[i] - t[i - 1]); return g; };
  const flipMedian = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

  /* The gate. One frame budget measured at rest, which doubles as the refresh rate (so a 120Hz
     screen is judged against 8.3ms rather than a hardcoded 16.7) and as the proof that frames
     are being presented at all. A window that is minimised, fully covered by another window, or
     on a background desktop keeps reporting visibilityState "visible" while Chrome quietly drops
     to a frame every second or three, and every number taken in that state is fiction. */
  async function flipBudget() {
    const g = flipGaps(await flipFrames(600));
    if (g.length < 12) {
      return { ok: false, why: `only ${g.length} frames in 600ms: the window is not being drawn.` };
    }
    const budget = flipMedian(g);
    if (budget > 24) {
      return { ok: false, why: `idle frames are ${budget.toFixed(1)}ms apart: the window is being throttled.` };
    }
    return { ok: true, budget, idleDropped: g.filter((x) => x > budget * 1.6).length };
  }

  async function profileOneFlip(openId, backId, budget) {
    await flipSleep(600);
    const t0 = performance.now();
    const pending = flipFrames(1300);
    document.getElementById(openId)?.click();
    const t = await pending;
    const g = [];
    for (let i = 1; i < t.length; i++) g.push({ at: Math.round(t[i - 1] - t0), ms: t[i] - t[i - 1] });
    const bad = g.filter((x) => x.ms > budget * 1.6);
    const screen = document.querySelector(".screen.active");
    const worst = bad.slice().sort((a, b) => b.ms - a.ms)[0];
    const out = {
      dropped: bad.length,
      lost: Math.round(bad.reduce((a, x) => a + x.ms - budget, 0)),
      worst: worst ? `${Math.round(worst.ms)}ms @${worst.at}ms` : "-",
      nodes: screen ? screen.getElementsByTagName("*").length : 0,
      docH: document.documentElement.scrollHeight,
    };
    document.getElementById(backId)?.click();
    await flipSleep(1200);
    return out;
  }

  /* What the run was measured UNDER. Every one of these has already been the answer to "why
     does that number look nothing like mine": a profile taken in a narrow pane against an empty
     notebook, or against a stylesheet the service worker was still serving from its own cache,
     is not comparable to one taken on a real desk, and nothing in a table of milliseconds says
     so. Printed at the top of every run so a pasted result carries its own conditions. */
  async function flipConditions() {
    // The tile rule can only be read off a real .ach, and there is no .ach on the page until the
    // collection has been drawn once, so stand one up, read it, and take it away again.
    const probe = mk("div", { class: "ach", style: "position:absolute;left:-9999px;top:0" });
    document.body.append(probe);
    const cv = getComputedStyle(probe).contentVisibility || "(unsupported)";
    const intrinsic = getComputedStyle(probe).containIntrinsicSize || "-";
    probe.remove();
    const held = (await caches.keys()).filter((k) => /^stta-v\d+$/.test(k));   // not the guest cache, which outlives versions
    const sheet = [...document.querySelectorAll('link[rel="stylesheet"]')]
      .map((l) => l.getAttribute("href")).find((h) => h && h.includes("styles.css")) || "-";
    const dpr = window.devicePixelRatio || 1;
    return [
      `window ${window.innerWidth}x${window.innerHeight} @${dpr}x` +
        ` (${(window.innerWidth * window.innerHeight * dpr * dpr / 1e6).toFixed(1)}Mpx to raster per frame)`,
      `tiles  content-visibility:${cv} contain-intrinsic-size:${intrinsic}`,
      `served ${sheet} · worker ${held[0] || "none"}${navigator.serviceWorker.controller ? "" : " (page not controlled)"}`,
    ];
  }

  const flipBox = mk("pre", { class: "dv-pre" }, "not run yet");
  const flipSel = select([["", "every page"], ...FLIP_TARGETS.map((t) => [t[0], t[2]])],
    (x) => x[0], (x) => x[1]);
  const flipRuns = select([1, 3, 5], (x) => String(x), (x) => `${x} run${x > 1 ? "s" : ""} each`);
  flipRuns.value = "3";
  const flipMode = select([["", "as it ships"], ["ab", "A/B the height growth"]], (x) => x[0], (x) => x[1]);

  /* The A/B arm. settleHeight grows `.app` by TRANSITIONING its height when the destination is
     taller than the page being left, and height is a layout property: every frame of that 0.42s
     relayouts and REPAINTS the notebook. Suppressing the transition leaves the growth itself
     alone and collapses it to one step, so the pair isolates the animation rather than the
     resize. Worth having as a button rather than a one-off: the same measurement taken in a
     small window says the animation is nearly free, because the repaint it forces is nearly
     free there, and the honest answer only appears at the size the page is really read at.
     Blunt on purpose, `.app` runs no other transition during a turn. */
  const HEIGHT_GROWTH_OFF = ".app{transition:none !important}";
  function suppress(css) {
    const el = mk("style", {}, css);
    document.head.append(el);
    return () => el.remove();
  }
  const flipBtn = btn("profile", async () => {
    flipBtn.disabled = true;
    try {
      flipBox.textContent = "measuring the frame budget…";
      const gate = await flipBudget();
      if (!gate.ok) {
        // Refusing is the feature. A number from a throttled window looks exactly like a real
        // one and is worth less than nothing, because it gets acted on.
        flipBox.textContent = `CANNOT MEASURE: ${gate.why}\n` +
          `Bring the window fully to the front (not covered, not on another desktop) and run it again.`;
        return;
      }
      const start = document.querySelector(".screen.active");
      if (start && start.id !== "screen-start") {
        flipBox.textContent = "Go back to the front page first: the profiler turns pages from there.";
        return;
      }
      const targets = flipSel.value ? FLIP_TARGETS.filter((t) => t[0] === flipSel.value) : FLIP_TARGETS;
      const runs = Number(flipRuns.value) || 3;
      const hz = Math.round(1000 / gate.budget);
      const lines = [
        ...(await flipConditions()),
        `budget ${gate.budget.toFixed(1)}ms/frame (~${hz}Hz), ${gate.idleDropped} dropped at rest`,
        "",
        "page          nodes   docH   lost ms       late    worst frame",
      ];
      let n = 0;
      for (const [openId, backId, label] of targets) {
        n += 1;
        if (!document.getElementById(openId)) { lines.push(`${label.padEnd(13)} (button not on this page)`); continue; }
        const arm = async (note) => {
          const got = [];
          for (let i = 0; i < runs; i++) {
            // Each run is a real page turn plus the settle either side, so a full sweep is the
            // better part of a minute. Say where it is rather than looking hung.
            flipBox.textContent = lines.join("\n") +
              `\n\nturning to ${label}${note}… (page ${n}/${targets.length}, run ${i + 1}/${runs})`;
            got.push(await profileOneFlip(openId, backId, gate.budget));
          }
          return got;
        };
        const got = await arm("");
        const last = got[got.length - 1];
        // The late COUNT next to the lost TOTAL is what separates a turn with two big stalls in
        // it from one that is merely late on every frame it draws; they feel different and they
        // have different causes, and the total alone cannot tell them apart.
        lines.push(
          label.padEnd(13) +
          String(last.nodes).padStart(6) +
          String(last.docH).padStart(7) + "   " +
          got.map((r) => String(r.lost)).join("/").padEnd(13) +
          got.map((r) => String(r.dropped)).join("/").padEnd(8) +
          got.map((r) => r.worst)[0]
        );
        flipBox.textContent = lines.join("\n");
        if (flipMode.value === "ab") {
          const release = suppress(HEIGHT_GROWTH_OFF);
          let off;
          try { off = await arm(" without height growth"); } finally { release(); }
          lines.push(
            "  no growth".padEnd(26) + "   " +
            off.map((r) => String(r.lost)).join("/").padEnd(13) +
            off.map((r) => String(r.dropped)).join("/").padEnd(8) +
            off.map((r) => r.worst)[0]
          );
          flipBox.textContent = lines.join("\n");
        }
      }
      lines.push("", "lost ms = time beyond budget across the turn; late = how many frames were late. One figure per run.");
      if (flipMode.value === "ab") {
        lines.push("\"no growth\" = the same turn with settleHeight's height transition suppressed.");
      }
      flipBox.textContent = lines.join("\n");
    } finally { flipBtn.disabled = false; }
  });
  body.append(section("flip profiler",
    row(flipSel, flipRuns),
    row(flipMode, flipBtn),
    flipBox));

  // ---- The typing hint's fade -------------------------------------------------
  // The instruction under the answer line teaches, then abbreviates, then retires, segment by
  // segment, over dozens of pages. That is far too slow to watch, so age it by hand: pick a
  // tier and, optionally, one segment. Applies to the open round immediately.
  const thTierSel = select(["full", "short", "off"], (x) => x, (x) => x + " form");
  const thSegSel = select(["", ...api.typingHint.ids()], (x) => x, (x) => x || "every segment");
  // ---- Rule marks --------------------------------------------------------------
  // Cycles one slot at a time through plain → struck → absent, because absent is a real state
  // of the strip (it is how Lyricist says a title is not a thing this page has) and no
  // difficulty setting will show it to you next to the other three.
  const termCycle = (key) => btn(key, () => {
    const now = api.terms.state()[key];
    api.terms.set({ [key]: now === true ? false : now === false ? null : true });
    toast(`${key} → ${JSON.stringify(api.terms.state()[key])}`);
  });
  body.append(section("rule marks",
    row(termCycle("suggest"), termCycle("title"), termCycle("clock"), termCycle("sung")),
    row(btn("show terms", () => { readout.textContent = JSON.stringify(api.terms.state()); }),
        btn("back to the real page", () => { api.terms.clear(); toast("terms follow the page again"); }, "warn"))));

  body.append(section("typing hint",
    row(thTierSel, thSegSel, btn("age to", () => {
      api.typingHint.age(thTierSel.value, thSegSel.value || null);
      toast(`${thSegSel.value || "all segments"} → ${thTierSel.value}`);
    })),
    row(btn("show pages seen", () => { readout.textContent = JSON.stringify(api.typingHint.state()); }),
        btn("reset (teach again)", () => { api.typingHint.reset(); toast("typing hint reset"); }, "warn"))));

  // ---- Timer -----------------------------------------------------------------
  // The button reads the clock rather than remembering its own last press: a page turned while
  // frozen starts a clock of its own, and "unfreeze" then wound it back to the old page's.
  const freezeBtn = btn("freeze", () => {
    if (api.timer.frozen()) api.timer.unfreeze(); else api.timer.freeze();
    showFrozen();
  });
  const showFrozen = () => {
    const on = api.timer.frozen();
    freezeBtn.textContent = on ? "unfreeze" : "freeze";
    freezeBtn.classList.toggle("on", on);
  };
  body.append(section("timer",
    row(freezeBtn, btn("+5s", () => api.timer.add(5)), btn("−5s", () => api.timer.add(-5)),
        btn("set 3s", () => api.timer.set(3)), btn("buzzer", () => api.timer.buzzer()), btn("disable", () => { api.timer.disable(); showFrozen(); }, "warn"))));

  // ---- Sound -------------------------------------------------------------------
  // Audition buttons force each effect past the sound setting (api.sound.play).
  // "countdown" plays the last-three-seconds ladder as a sequence, which is the only
  // way to judge it: the "tick" button next to it is one third of the cue. "strike" is the
  // same idea for the pen scratch; it spends a real life so the sound is heard under the
  // mark it belongs to, which the bare "scratch" button can't show. "flourish" is the third:
  // the closing sound only reads correctly in the gap after a verdict chime, and "+ charm"
  // adds the unlock chime behind it, the way a run that ends holding new charms sounds.
  body.append(section("sound",
    row(...api.sound.names().map((n) => btn("🔊 " + n, () => api.sound.play(n))),
        btn("all", () => api.sound.all()),
        btn("countdown", () => api.sound.countdown()),
        btn("strike", () => toast("strike: " + api.sound.strike())),
        btn("flourish", () => api.sound.flourish()),
        btn("flourish + charm", () => api.sound.flourish(true)),
        btn("state", () => toast("audio: " + api.sound.state())),
        // The real setting, not a forced play: the boombox sticker wants a run played with it on.
        btn("sound on/off", () => toast("sound " + (api.sound.enable() ? "on" : "off"))))));

  // ---- Date ------------------------------------------------------------------
  // Pretend it's another day. One override behind every dated surface at once: the
  // daily gate and seed, the anniversary slip, the game's day tape and the desk
  // calendar, so they can never disagree. Session-only: reload and it's really today
  // again. "jump" lists every day the calendar marks (releases, her birthday, the
  // lyric days), which is the fast way to check a mark landed on the right square.
  const showDate = (d) => { dateInput.value = d; toast("date → " + d); };
  // Applies as soon as the picker commits a date (change, not keystroke), so choosing
  // a date just works; "set" stays for typing straight into the field.
  const dateInput = mk("input", { type: "date", class: "dv-text", style: "width:124px",
    onchange: () => showDate(api.date.set(dateInput.value)) });
  const markSel = select(api.date.marked(), (m) => m.key, (m) => m.label);
  let beadStep = -1, lyricStep = -1;
  body.append(section("date",
    row(dateInput, btn("set", () => showDate(api.date.set(dateInput.value))),
        btn("-1 day", () => showDate(api.date.shift(-1))),
        btn("+1 day", () => showDate(api.date.shift(1))),
        btn("live", () => { const d = api.date.clear(); dateInput.value = ""; toast("date → live (" + d + ")"); })),
    row(markSel, btn("jump", () => showDate(api.date.set(markSel.value)))),
    // The calendar's season rotation. "hemisphere" reports what the timezone
    // guessed (the list behind it is hand-kept, so seeing the guess matters),
    // and the two forces are session-only like the date override above.
    row(btn("hemisphere", () => toast("seasons: " + api.date.hemisphere())),
        btn("north", () => toast("seasons: " + api.date.hemisphere("north"))),
        btn("south", () => toast("seasons: " + api.date.hemisphere("south"))),
        btn("by zone", () => toast("seasons: " + api.date.hemisphere("auto")))),
    // The desk beads (js/beads.js) follow the date above. "beads" says what today spilled and
    // why; "next spill" steps through every title they can spell, 7, 8 and 9 beads alike,
    // which is the quickest way to look over the centring and the two flexed layouts.
    row(btn("beads", () => {
      const s = window.deskBeads?.shown();
      toast(s ? `beads: ${s.title} (${s.beads.length})${s.why ? " for " + s.why : ""}, dealt ${s.deal}` : "beads: not spilled");
    }), btn("next spill", () => {
      const all = window.deskBeads?.titles() || [];
      if (!all.length) return toast("beads: no titles");
      beadStep = (beadStep + 1) % all.length;
      const s = window.deskBeads.spell(all[beadStep].title);
      toast(`beads ${beadStep + 1}/${all.length}: ${s.title} (${s.beads.length}), dealt ${s.deal}`);
    })),
    // The lyric of the day's slip (js/lyricday.js) follows the date too. "lyric" says what today
    // dealt and why (the shuffle, an album's birthday, a song's day); "next line" lays every line
    // on the slip in turn, which is the quick way to look over its wrapping. The slip only shows
    // on a desk 1460px or wider. The searcher's tag deals from the same file on the real date.
    row(btn("lyric", () => {
      const s = window.deskLyric?.shown();
      toast(s ? `lyric ${s.index + 1}: ${s.pick.title}, "${s.pick.word}", dealt by ${s.why}` : "lyric: not laid");
    }), btn("next line", () => {
      const n = window.deskLyric?.count();
      if (!n) return toast("lyric: not loaded");
      lyricStep = (lyricStep + 1) % n;
      window.deskLyric.show(lyricStep);
      const s = window.deskLyric.shown();
      toast(`lyric ${lyricStep + 1}/${n}: ${s.pick.title}`);
    }))));

  // ---- Daily -----------------------------------------------------------------
  // "preview album pool" dumps an anniversary daily to the console without playing it: the
  // pool behind the words and the 13 the seed really draws. It follows the date override,
  // so set a release date above to read that album; "all albums" ignores the day and dumps
  // every studio album's anniversary, which is the view that lets them be compared. "5 years"
  // replays the same anniversary across five of them and counts the words each year hands
  // back from the last, which is the one thing playing today can never show you.
  const stCur = num(5), stBest = num(9);
  const reopenDate = mk("input", { type: "date", class: "dv-text", style: "width:124px" });
  body.append(section("daily",
    row(btn("reset today (replay)", () => { api.daily.resetToday(); toast("today's daily cleared"); }),
        btn("clear in-progress", () => { api.daily.clearProgress(); toast(api.daily.hasProgress() ? "still in progress" : "in-progress cleared"); })),
    row("streak cur", stCur, "best", stBest, btn("set", () => { api.daily.setStreak(+stCur.value, +stBest.value); toast("streak set"); })),
    // Backfills n real saved days (fakeStrand), then jumps straight to one of them:
    // the fast path for checking the Stats calendar's archive view and its ‹ › month nav,
    // and Stats' raffle strip: 45 runs past its ticket cap ("+n more") and every sixth day
    // is a 13, so the gold perfect-day tickets show too. "punch again" replays the landing on
    // the open result's 7-day pass.
    row(btn("fake 45-day strand", () => { api.daily.fakeStrand(45); toast("45 fake days saved: open Stats → All for the raffle strip and calendar"); }),
        "reopen", reopenDate,
        btn("reopen", () => toast(api.daily.reopen(reopenDate.value))),
        btn("punch again", () => toast(api.daily.punch()))),
    // The daily ticket's strand at the three counts that decide the drawing: one bead, a
    // full cord at the seven-bead cap, and one past it. setStreak alone cannot show any
    // of them, because a bead is a saved day and not a number.
    row("ticket strand", btn("1", () => { api.daily.fakeStrand(1); toast("1 day"); }),
        btn("7 · at the cap", () => { api.daily.fakeStrand(7); toast("7 days"); }),
        btn("31 · over", () => { api.daily.fakeStrand(31); toast("31 days"); })),
    row(btn("preview album pool", () => {
          const r = api.daily.preview();
          api.daily.dump(r.date);
          toast(r.pool ? `${r.album}: pool ${r.size}${r.thin ? " (thin)" : ""}: see console` : "no album pool that day");
        }),
        btn("all albums", () => toast(api.daily.dump())),
        btn("5 years", () => {
          const y = api.daily.years();
          if (!y.years) { toast("no album pool that day"); return; }
          console.group(`${y.album}: same anniversary, ${y.years.length} years (exp ${y.exp})`);
          for (const r of y.years) console.log(`${r.year}  repeats ${r.repeats === null ? "—" : r.repeats + "/13"}   ${r.words.join(", ")}`);
          console.log(`${y.distinct}/${y.of} distinct words overall`);
          console.groupEnd();
          toast(`${y.album}: ${y.distinct}/${y.of} distinct: see console`);
        }),
        // A century of anniversary dailies, every page re-judged: the "3 album songs answer
        // every page" promise checked from outside the pool that makes it.
        btn("100 years", () => {
          const a = api.daily.audit(100);
          console.log("anniversary audit", a);
          toast(a.below.length || a.noPool.length
            ? `${a.below.length} pages under ${a.need}, ${a.noPool.length} days unpooled: see console`
            : `${a.pages} pages, every one ${a.need}+ (fewest ${a.fewest}): see console`);
        }))));

  // ---- Dated marginalia / sharing ------------------------------------------
  body.append(section("marginalia / share",
    row(btn("next sacred 13", () => { const n = api.thirteen.next(); if (n) { api.thirteen.preview(n.date); showDate(n.date); } }),
        btn("milestones", () => { console.table(api.milestone.dates()); toast("milestones in console"); }),
        btn("13 dates", () => { console.table(api.thirteen.dates()); toast("sacred dates in console"); }),
        btn("13th button", () => { const r = api.thirteen.button(); showDate(r.date); toast(`${r.date}: ${r.finish}`); }),
        btn("birthday button", () => { const r = api.milestone.birthdayButton(); showDate(r.date); toast(`${r.date}: ${r.finish}, age ${r.age}`); }),
        btn("christmas button", () => { const r = api.milestone.christmasButton(); showDate(r.date); toast(`${r.date}: ${r.finish}`); }),
        btn("new year buttons", () => { const r = api.milestone.newYearButton(); showDate(r.date); toast(`${r.date}: ${r.finish}`); })),
    row(btn("share payload", () => {
          const p = api.share.payload();
          console.log("[dev] the tag would copy:\n" + [p.text, p.url].filter(Boolean).join("\n"));
          toast("share payload in console");
        }),
        btn("turn the tag", () => toast(api.share.turn())),
        btn("each nudge", () => toast(api.share.nudge())),
        btn("a friend's challenge", () => toast(api.share.sent())),
        btn("a friend's bonus game", () => toast(api.share.sent("bonus=redacted&8")))),
    row(btn("card meta", () => { console.log("[dev] bracelet card", api.card.meta()); toast("card meta in console"); }),
        btn("open card SVG", () => api.card.open())),
    // The strand's own gallery: a bead's finish carries meaning now (matte for a hint, pearl
    // for a word-perfect line, frosted for a miss, a bone bead for an Insurance death), and
    // waiting for a run to deal all of them is not a way to check they still read apart.
    row(btn("bracelet preview", () => api.bracelet.preview()),
        btn("close preview", () => api.bracelet.close()))));

  /* ---- Catalogue charms ------------------------------------------------------
     The batch that waits on one particular word being dealt, which normal play will not do on
     request. Arming sets the live page's word and writes a working answer into the box without
     sending it, so the charm is still earned by pressing Enter like anyone else. The note line
     carries whatever a single page cannot cover: a run-long condition, a page number, a day of
     the week, or a warning that this one is an egg and will spend the page. */
  const catRecipes = api.catalogue.recipes();
  const catSel = select(catRecipes, (r) => r.id, (r) => r.name + (r.egg ? " (egg: burns the page)" : ""));
  const catOut = mk("pre", { class: "dv-pre" }, "arm a page, then press Enter in the box");
  body.append(section("catalogue charms",
    row(catSel, btn("arm page", () => {
      const r = api.catalogue.arm(catSel.value);
      if (!r) { catOut.textContent = "needs a live, unlocked page: start a run first"; return; }
      catOut.textContent = `“${r.word}” → ${r.answer}` + (r.egg ? " · wrong on purpose" : "") + (r.more ? ` · ${r.more}` : "");
      toast("page armed");
    })),
    catOut));

  /* ---- The Stats stamps ------------------------------------------------------
     The quickest answer on the stopwatch stamp is a lifetime minimum, so a single bad reading
     (a 0.0s) stays on it for good. Set it to try the red tick round the dial, or forget it. */
  const quickN = num(1.5);
  body.append(section("stats stamps",
    row("quickest", quickN, btn("set", () => { api.stamps.quickest(+quickN.value); toast("quickest set"); }),
        btn("forget quickest", () => { api.stamps.quickest(null); toast("quickest forgotten"); }, "warn"))));

  // ---- Seeding ---------------------------------------------------------------
  const achSel = select(api.ACHIEVEMENTS, (a) => a.id, (a) => a.name + (a.secret ? " (hidden)" : ""));
  const histN = num(25);
  const nameInput = mk("input", { class: "dv-text", placeholder: "name", style: "width:96px" });
  body.append(section("seed data",
    row(btn("fake records", () => { api.seed.records(); toast("records seeded"); }),
        btn("seed history", () => { api.seed.history(+histN.value); toast("history seeded"); }), histN),
    row(btn("seed infinite", () => { api.seed.infinite(); toast("infinite runs seeded"); })),
    row(btn("seed tally", () => { api.seed.tally(); toast("tally seeded"); }),
        btn("unlock all ach", () => { api.seed.unlockAch(); toast("all achievements unlocked"); }),
        btn("lock all", () => { api.seed.lockAch(); toast("achievements cleared"); }, "warn")),
    row(achSel, btn("fire", () => api.seed.fireAch(achSel.value)),
        btn("remove", () => { api.seed.removeAch(achSel.value); toast("achievement removed"); }, "warn")),
    // Stocks the results band's charm half: fire enough at once to push it past its cap.
    row(btn("fire 8 (recap band)", () => toast(api.seed.fireBatch(8) + " charms fired: now end a game")),
        btn("fire 2", () => toast(api.seed.fireBatch(2) + " charms fired"))),
    row(nameInput, btn("set name", () => { if (nameInput.value.trim()) { api.seed.setName(nameInput.value.trim()); toast("name set"); } })),
    // Puts a cross on every best tile and history row of the records page; clicking one
    // deletes that record outright, no confirm, so trim seeded or test runs one at a time.
    row(mk("label", { class: "dv-check" },
      mk("input", { type: "checkbox", onchange: (e) => {
        api.recordErase.set(e.target.checked);
        toast(e.target.checked ? "✕ on records: click one to delete it" : "record crosses off");
      } }), " ✕ on records (delete)"))));

  // ---- Skills & Mastery ------------------------------------------------------
  const mSkillSel = select(api.SKILL_IDS, (x) => x, (x) => x);
  const mLabelSel = select(["", ...api.mastery.labels()], (x) => x, (x) => x || "default");
  const mLvlN = num(10);
  const mFracN = num(0.5);
  const mMastN = num(5);
  const mGrantN = num(500, 56);
  const mDaysN = num(9);
  body.append(section("mastery",
    row(btn("grant xp (all)", () => { api.mastery.grant(+mGrantN.value); toast("granted " + mGrantN.value + " xp"); }), mGrantN),
    row(mSkillSel, "lvl", mLvlN, btn("set skill", () => { api.mastery.setSkillLevel(mSkillSel.value, +mLvlN.value); toast("skill set"); }),
        btn("max all", () => { api.mastery.maxSkills(); toast("skills maxed"); })),
    row("frac", mFracN, btn("set skill frac", () => { api.mastery.setSkillFrac(mSkillSel.value, +mLvlN.value, +mFracN.value); toast("skill frac set"); })),
    row("mastery lvl", mMastN, btn("set", () => { api.mastery.setMasteryLevel(+mMastN.value); toast("mastery set"); }),
        btn("unlock rewards", () => { api.mastery.unlockRewards(); toast("rewards unlocked"); }),
        btn("lock rewards", () => { api.mastery.lockRewards(); toast("rewards locked"); })),
    // Random trinket strands. The seed moves once a run, so without these the only way to see
    // a second strand is to finish a first one; "reshuffle" deals a new one mid-run and
    // "peek" prints the 13 trinkets it would hang without needing a bracelet on screen.
    row(btn("trinkets: random", () => { api.mastery.trinket("random"); toast("random strand on"); }),
        btn("trinkets: star", () => { api.mastery.trinket(""); toast("back to the star"); }),
        btn("reshuffle", () => toast("seed " + api.mastery.reshuffle())),
        btn("peek strand", () => toast(api.mastery.strand().join(" · ")))),
    // The start button's words (level 12). The reward board previews them all, but only the
    // real button shows a label at full size in its actual slot, and only these buttons get
    // there without unlocking the tier first. "default" puts the ✎ glyph back.
    row("start words", mLabelSel,
        btn("set", () => { api.mastery.label(mLabelSel.value); toast("button says: " + (mLabelSel.value || "Start writing")); }),
        btn("default", () => { api.mastery.label(""); toast("back to Start writing"); })),
    // Snow day goes over the start button all December unless the Mastery card's switch is off.
    // These force the month either way for the session; "by date" hands it back.
    row("december snow", btn("december", () => toast("button wears " + api.mastery.snowDay(true))),
        btn("not december", () => toast("button wears " + api.mastery.snowDay(false))),
        btn("by date", () => toast("button wears " + api.mastery.snowDay(null)))),
    // Every setter above stamps its unlocks with today, so a dev-built passport wears one date
    // on every stamp. This spreads the reached levels back over a climb, `days` apart.
    row("backdate stamps", mDaysN, "days apart",
        btn("backdate", () => { const d = api.mastery.backdate(+mDaysN.value); toast(Object.keys(d).length + " stamps back-dated"); })),
    // The level-13 finale: the passport's gold-leaf bar only ever renders at the cap, which is
    // the one state a testing session can't reach honestly. Each button also sets the motion
    // setting that decides whether the leaf's sheen travels, so both renders are one press apart.
    row("finale", btn("full", () => toast(api.mastery.finale("full"))),
        btn("reduce motion", () => toast(api.mastery.finale("reduce")))),
    row(btn("open page", () => api.mastery.open()),
        btn("reset mastery", () => { api.mastery.reset(); toast("mastery reset"); }, "warn"))));

  // ---- Collections and alternate shelves ------------------------------------
  const foundN = num(2);
  const polaroidSel = select(api.keepsakes.list(), (p) => p.id, (p) => p.name);
  const stickerSel = select(api.stickers.list(), (s) => s.id, (s) => s.name);
  const albumSel = select(api.STUDIO_ALBUMS, (x) => x, (x) => x);
  const shelfStateSel = select(["fresh", "played", "beaten", "perfect"], (x) => x, (x) => x);
  const shelfDiffSel = select(api.MODE_ORDER, (x) => x, (x) => x);
  const guestSel = select(api.guest.list(), (g) => g.id, (g) => g.name);
  const guestStateSel = select(["fresh", "played", "admitted"], (x) => x, (x) => x);
  body.append(section("collections / shelves",
    row(polaroidSel, btn("develop", () => { api.keepsakes.develop(polaroidSel.value); toast("polaroid developed"); }),
        btn("developing", () => { api.keepsakes.earn(polaroidSel.value); toast("polaroid developing"); }),
        btn("open keepsakes", () => api.keepsakes.open())),
    row(btn("all developed", () => { api.keepsakes.all(); toast("all polaroids developed"); }),
        btn("clear keepsakes", () => { api.keepsakes.reset(); toast("keepsakes cleared"); }, "warn")),
    // The print on the desk. "shut the ball" rewinds it, so the ease and the opening replay.
    row("desk print", btn("five polaroids", () => toast(api.keepsakes.deskFive())),
        btn("open it", () => api.keepsakes.deskOpen()),
        btn("shut the ball", () => toast(api.keepsakes.deskReset()), "warn")),
    // The results screen's "also found" line, which otherwise only appears on a run that
    // happened to turn something up. The count is per shelf, so 2 draws four objects and 4
    // draws eight, which is where "and 5 more" starts.
    row("found recap", foundN, btn("show on results", () => toast(api.keepsakes.recap(+foundN.value)))),
    // Stickers share the keepsakes drawer but not the polaroid grid. "unlock" is the real path,
    // toast and chime included; the other two write the store, for flipping the whole shelf
    // between the black silhouettes and the finished set.
    row(stickerSel, btn("unlock", () => { api.stickers.earn(stickerSel.value); toast("sticker: " + stickerSel.value); }),
        btn("relock", () => { api.stickers.remove(stickerSel.value); toast("relocked " + stickerSel.value); }),
        btn("open drawer", () => api.stickers.open())),
    row(btn("all stickers", () => { api.stickers.all(); toast("all stickers stuck down: holographic"); }),
        btn("catch the light", () => toast(api.stickers.sweep())),
        btn("clear stickers", () => { api.stickers.reset(); toast("stickers cleared"); }, "warn")),
    // The shelf catalogues the set; the cover is where it lives, and where a placement can
    // actually be judged. Same door the drawer offers, so the corner tag and the page turn
    // out are both in the test. Only works from the front page, which is also the rule the
    // player's button follows.
    row(btn("look at the cover", () => toast(api.stickers.cover())),
        btn("cover selection", () => { console.log("[dev] cover selection", api.stickers.coverSelection()); toast(api.stickers.coverSelection().available ? "Settings controls available; slots in console" : "controls appear after 15 unlocks"); }),
        btn("coincidences", () => { console.log("[dev] sticker coincidences", api.stickers.coincidences()); toast("triggers and missing songs in console"); })),
    // The notebook that would not open: the cover shut with the load-failure tag on the strap.
    row(btn("load error: offline", () => toast(api.loadError("offline"))),
        btn("load error: missing", () => toast(api.loadError("missing"))),
        btn("load error: broken", () => toast(api.loadError("broken")))),
    // The session ledger is memory-only and dies on reload, so these are the only way to see the
    // three "in one session" stickers without playing until every record has turned up.
    row("session", btn("name one per album", () => toast("albums: " + api.stickers.fill().length)),
        btn("peek ledger", () => { console.log("[dev] session", api.stickers.session()); toast("ledger in console"); }),
        btn("forget", () => { api.stickers.forget(); toast("ledger cleared"); }, "warn")),
    // Band-aid wants a loss already in the log for the kind you are about to win. "wounds" lists
    // every kind currently owing one, which is otherwise invisible.
    row("band-aid", btn("log a loss (this kind)", () => toast(api.stickers.seedLoss())),
        btn("wounds", () => { const w = api.stickers.wounds(); console.log("[dev] wounds", w); toast(w.length + " kind(s) owed"); })),
    // The three page-shaped ones. "lonely words" is the Solitaire audit (the list is derived, never
    // written down); "verse for this page" hands back a block that would earn the poet bust.
    row("pages", btn("lonely words", () => { const w = api.stickers.lonely(); console.log("[dev] lonely", w); toast(w.join(" · ") || "none"); }),
        btn("vault tracks", () => { const v = api.stickers.vault(); console.log("[dev] vault", v); toast(v.length + " vault tracks"); }),
        btn("verse for this page", () => { const v = api.stickers.verse(); console.log("[dev] verse", v); toast(v ? v.song : "no four-line section here"); })),
    // The guest souvenirs. Their ids are derived from GUESTS, so a guest shipped before its
    // sticker is drawn earns nothing and says nothing; "audit" is what makes that visible.
    row("guest shelf", btn("audit", () => {
          const g = api.stickers.guests(); console.log("[dev] guest stickers", g);
          const gap = g.filter((x) => !x.drawn).map((x) => x.guest);
          toast(gap.length ? "no sticker drawn: " + gap.join(", ") : "every guest has a sticker");
        }, (api.stickers.guests().some((x) => !x.drawn) ? "warn" : "")),
        // Each guest wears its own wash; a missing or half-written one plays on the wrong colours.
        btn("washes", () => {
          const e = api.guest.eras(); console.log("[dev] guest washes", e);
          const off = [...e.bad, ...e.partial];
          toast(off.length ? "wash rules missing: " + off.join(", ") : "every guest wash is ruled four ways");
        })),
    row(albumSel, shelfDiffSel, btn("play album", () => api.album.play(albumSel.value, shelfDiffSel.value)),
        btn("open albums", () => api.album.open())),
    row(shelfStateSel, btn("fill albums", () => { api.album.fill(shelfStateSel.value, shelfDiffSel.value); toast("album board filled"); }),
        btn("clear albums", () => { api.album.reset(); toast("album board cleared"); }, "warn")),
    row(guestSel, btn("play guest", () => api.guest.play(guestSel.value, shelfDiffSel.value)),
        btn("open guests", () => api.guest.open()),
        btn("inspect", () => api.guest.inspect(guestSel.value).then((r) => { console.log("[dev] guest", r); toast("guest report in console"); }))),
    row(guestStateSel, btn("fill guests", () => { api.guest.fill(guestStateSel.value, shelfDiffSel.value); toast("guest board filled"); }),
        btn("find half", () => api.guest.songs(guestSel.value, 0.5)), btn("find all", () => api.guest.songs(guestSel.value, 1)),
        btn("clear guests", () => { api.guest.reset(); toast("guest board cleared"); }, "warn")),
    // The guest birthdays in the margin. Same shape as the souvenir audit above and for the
    // same reason: a guest shipped without its day is invisible on screen; the shelf gains a
    // hanger, the slip simply never mentions it, and nothing looks wrong on any day of the year.
    row("birthdays", btn("audit", () => {
          const m = api.guestday.missing(); console.log("[dev] guest days", m, api.guestday.dates());
          const bad = [...m.noDay.map((n) => n + ": no day"), ...m.noPass.map((n) => n + ": no pass")];
          toast(bad.length ? bad.join(", ") : "every guest has a birthday");
        }, (() => { const m = api.guestday.missing(); return m.noDay.length || m.noPass.length ? "warn" : ""; })()),
        // The next guest day on or after the day the page is showing, and the Start writing
        // finish it forces there.
        btn("jump to next", () => { const r = api.guestday.button(); showDate(r.date); toast(`${r.date}: ${r.guest}, ${r.finish}`); }))));

  // ---- Custom mode / breadth -------------------------------------------------
  // The calendar row is the one that can't be waited out: a seven-day streak is a real week and
  // all twelve months is a real year, so the seeder is the only way those charms get tested.
  const daysN = num(7);
  const streakN = num(50);
  body.append(section("custom / breadth",
    row(btn("open custom", () => api.custom.open()), btn("play active", () => api.custom.play()),
        btn("new dev preset", () => { const p = api.custom.seed(); toast(`preset: ${p.name}`); }),
        btn("reset custom", () => { api.custom.reset(); toast("custom reset"); }, "warn")),
    row(btn("active preset", () => { console.log("[dev] custom", api.custom.active()); toast("active preset in console"); }),
        btn("explore all", () => { const r = api.breadth.exploreAll(); toast(`${r.seen.length}/${r.seen.length + r.missing.length} explored`); }),
        btn("week all", () => { api.breadth.weekAll(); toast("all weekdays marked"); }),
        btn("reset breadth", () => { api.breadth.reset(); toast("breadth reset"); }, "warn")),
    row("seed last", daysN, "days",
        btn("seed", () => { const r = api.breadth.seedDays(+daysN.value); toast(`${r.days} days · streak ${r.streak} · ${r.months.length}/12 months`); }),
        btn("dates", () => { console.log("[dev] dates", api.breadth.dates()); toast("date ledger in console"); })),
    row("cross-game streak", streakN,
        btn("set", () => toast(`streak = ${api.metrics.setStreak(+streakN.value)}`)),
        btn("metrics", () => { console.log("[dev] metrics", api.metrics.all()); toast("metrics in console"); })),
    row("mug taps",
        btn("+100", () => toast(`mug taps = ${api.metrics.setMug(api.metrics.mug() + 100)}`)),
        btn("999", () => toast(`mug taps = ${api.metrics.setMug(999)}`)),
        btn("1000", () => toast(`mug taps = ${api.metrics.setMug(1000)}`)),
        btn("reset mug", () => toast(`mug taps = ${api.metrics.setMug(0)}`), "warn")),
    row("coffee raft",
        btn("reshuffle", () => toast(`${api.mug.raft()} bubbles dealt`)),
        btn("pop one", () => api.mug.pop()),
        btn("clumps", () => { console.log("[dev] raft clumps", api.mug.clumps()); toast("raft clumps in console"); })),
    row("page marks",
        btn("poke all", () => toast(`${api.metrics.allMarks()} marks poked`)),
        btn("poked", () => { const m = api.metrics.marks(); console.log("[dev] marks poked", m); toast(`${m.length}/${api.metrics.markKinds().length} poked`); }),
        btn("clear marks", () => { api.metrics.clearMarks(); toast("page marks cleared"); }, "warn"))));

  // ---- Bonus games / random goals -------------------------------------------
  const bonusSel = select(api.bonus.list(), (g) => g.id, (g) => g.name);
  const bonusN = num(10);
  const endlessN = num(30);
  body.append(section("bonus / random",
    row(bonusSel, btn("play", () => api.bonus.play(bonusSel.value)), btn("open shelf", () => api.bonus.open()),
        btn("fill sleeve", () => toast(api.bonus.fill(10)))),
    // The endless side. "play endless" is refused on a game that hasn't got one, which is the
    // answer worth having: the flag is on the roster, and this row is where you find out
    // whether the game you are looking at carries it. `deep` fabricates a run that deep and
    // lands on its back cover, which is the only way to see a truncated listing.
    row("endless", btn("play endless", () => toast(api.bonus.play(bonusSel.value, true))),
        endlessN, btn("deep run", () => toast(api.bonus.endless(+endlessN.value))),
        btn("board", () => { console.table(api.bonus.endlessBoard()); toast("endless board in console"); })),
    row("sample", bonusN, btn("show", () => { console.table(api.bonus.sample(bonusSel.value, +bonusN.value)); toast("bonus sample in console"); }),
        btn("audit", () => { console.log("[dev] bonus audit", api.bonus.audit(bonusSel.value, 200)); toast("audit in console"); }),
        btn("covers", () => toast(api.bonus.covers()))),
    row(btn("random sample", () => { console.log("[dev] random", api.random.sample(1000)); toast("random sample in console"); }),
        btn("dice card", () => api.random.card()),
        btn("reset random", () => toast(api.random.reset()), "warn"),
        btn("goal sample", () => { console.log("[dev] goals", api.goal.sample(1000)); toast("goal sample in console"); }),
        // The goal plate takes its colour from the pinned charm's theme, so the only way to
        // see the band in anything but today's draw is to keep re-drawing it. (For a specific
        // one, including an earned charm to check the stamp, the console has goal.pin(id).)
        btn("redraw goal", () => { const id = api.goal.repin(); toast(id ? `goal: ${id}` : "nothing left to pin"); }),
        btn("clear goal", () => toast(api.goal.clear()), "warn")),
    row(btn("novelty report", () => { console.log("[dev] novelty", api.novelty.coverage()); toast("novelty in console"); }),
        btn("forget words", () => { api.novelty.forget(); toast("word coverage cleared"); }, "warn"))));

  // ---- Visual eggs -----------------------------------------------------------
  const penSel = select(["", "quill", "fountain", "glitter"], (x) => x, (x) => x || "no pen");
  // Seasonal-layer toggles bypass the calendar/clock gate but still respect
  // reduce-motion, so they exercise the real effect rather than a special case.
  const snowBtn = btn("snow", () => snowBtn.classList.toggle("on", api.eggs.snow()));
  const leafBtn = btn("leaves", () => leafBtn.classList.toggle("on", api.eggs.leaves()));
  body.append(section("eggs",
    row(btn("sparkle", () => api.eggs.sparkle())),
    row(btn("star shower", () => api.eggs.starShower()), btn("blue wash", () => api.eggs.blueWash()),
        btn("secret 13", () => api.eggs.secret13())),
    row(btn("yes whale", () => api.eggs.whale()),
        btn("bottle left", () => api.eggs.bottle("left")),
        btn("bottle right", () => api.eggs.bottle("right"))),
    row(snowBtn, leafBtn),
    row(penSel, btn("set pen", () => api.eggs.pen(penSel.value)))));

  // ---- Charm icon gallery ------------------------------------------------------
  // Every achievement charm at real render size on real paper, grouped like the
  // collection page, with duplicate-key flagging. QA tool for the icon set.
  body.append(section("icons",
    row(btn("charm gallery", openGallery), btn("seal gallery", openSeals)),
    row(btn("polaroid gallery", openPolaroids), btn("sticker gallery", openStickers)),
    row(btn("one of every toast", () => api.seed.toasts()))));   // shown, never earned

  function openGallery() {
    const old = document.getElementById("dv-gallery");
    if (old) { old.remove(); return; }

    const counts = {};
    ACHIEVEMENTS.forEach((a) => { counts[a.icon] = (counts[a.icon] || 0) + 1; });
    const dupes = Object.values(counts).filter((n) => n > 1).length;

    const grid = mk("div", { class: "dvg-body" });
    for (const g of [...ACH_GROUPS, { id: "__all", label: "" }]) {
      if (g.id === "__all") break;
      const members = ACHIEVEMENTS.filter((a) => (ACH_GROUP_OF[a.id] || "core") === g.id);
      if (!members.length) continue;
      const head = mk("div", { class: "dvg-group" },
        mk("span", { class: "dvg-dot", style: `background:${ACH_GROUP_COLORS[g.id]}` }),
        `${g.label} · ${members.length}`);
      const cells = mk("div", { class: "dvg-grid" });
      for (const a of members) {
        // group colour rides in on --bead so each charm's highlighter swipe is tinted
        // like the real earned charm (charmMarkup does the same in-game).
        cells.append(mk("div", { class: "dvg-cell" + (counts[a.icon] > 1 ? " dup" : ""), "data-tip": a.desc, style: `--bead:${ACH_GROUP_COLORS[g.id]}` },
          mk("span", { class: "charm", html: ACH_ICONS[a.icon] || "<b>?</b>" }),
          mk("span", { class: "dvg-nm" }, a.name + (a.secret ? " ✦" : "")),
          mk("span", { class: "dvg-key" }, a.icon + (counts[a.icon] > 1 ? ` ×${counts[a.icon]}` : ""))));
      }
      grid.append(head, cells);
    }

    const sizes = [26, 30, 38, 60].map((px) =>
      btn(px + "px", (e) => {
        overlay.style.setProperty("--dvg-size", px + "px");
        overlay.querySelectorAll(".dvg-size .dv-btn").forEach((b) => b.classList.toggle("on", b === e.target));
      }, px === 30 ? "on" : ""));
    // earned ⇄ locked preview: the penned charms read very differently with the
    // highlighter swipe on (earned) vs off + pencil-grey (locked), so let QA flip.
    const stateBtn = btn("earned", (e) => {
      const locked = overlay.classList.toggle("dvg-locked");
      e.target.textContent = locked ? "locked" : "earned";
    });
    const overlay = mk("div", { id: "dv-gallery", style: "--dvg-size:30px" },
      mk("div", { class: "dvg-bar" },
        mk("span", { class: "dvg-title" }, `charm gallery · ${ACHIEVEMENTS.length} charms · ${dupes ? dupes + " duped keys" : "all unique"}`),
        mk("span", { class: "dvg-size" }, ...sizes),
        stateBtn,
        btn("✕ close", () => overlay.remove())),
      grid);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.append(overlay);
  }

  // ---- Challenge seal gallery --------------------------------------------------
  // The charm gallery's opposite number: every challenge's wax seal at real render size on
  // real paper, grouped by tape tier. Each seal's wax is poured from the `wax` seed on its
  // motif entry, so this is also the audition bench: ← → re-pour one seal live, and "copy
  // seeds" hands back a paste-ready list of whatever you settled on, to lock into config.js.
  const SEAL_TIERS = { 1: "easy", 2: "tricky", 3: "tough", 4: "brutal", 0: "unrated" };
  function openSeals() {
    const old = document.getElementById("dv-seals");
    if (old) { old.remove(); return; }

    const seeds = { ...WAX_SEEDS };
    let state = "red";   // red (unbeaten) → aged (defeated) → dark (dark side beaten)

    const dress = (id) => {
      const svg = seeds[id] === WAX_SEEDS[id] ? CHALLENGE_SEALS[id] : reseedSeal(id, seeds[id]);
      const tinted = state === "aged" ? api.seals.aged(svg) : state === "dark" ? api.seals.dark(svg) : svg;
      return api.seals.markup(tinted);   // re-scope ids, or these fight the play page's stamp
    };
    // A pour is a pure function of its seed, so two seals sharing one would be the same
    // outline twice, the one thing this whole scheme exists to avoid. Flag it like the charm
    // gallery flags a duplicated icon key, and re-check every cell after any change.
    const dupes = () => {
      const seen = {};
      Object.values(seeds).forEach((s) => { seen[s] = (seen[s] || 0) + 1; });
      return seen;
    };
    // An auto seed is derived from the challenge id because the motif entry has no `wax`,
    // which means nobody has ever looked at that pour. Shown as "auto" rather than a number:
    // the number is noise until you decide to keep it, and then it gets written into config.
    const autoIds = new Set(WAX_AUTO_IDS);
    const seedLabel = (id) =>
      (seeds[id] === WAX_SEEDS[id] && autoIds.has(id)) ? "auto" : "wax " + seeds[id];

    const paint = (id) => {
      const cell = grid.querySelector(`[data-seal="${id}"]`);
      if (!cell) return;
      cell.querySelector(".dvs-stamp").innerHTML = dress(id);
      const sd = cell.querySelector(".dvs-seed");
      sd.textContent = seedLabel(id);
      sd.classList.toggle("moved", seeds[id] !== WAX_SEEDS[id]);
      sd.classList.toggle("auto", seeds[id] === WAX_SEEDS[id] && autoIds.has(id));
      // The generator's one known fault, so a new challenge's pour gets vetted without a
      // fresh eyeball pass over all 33. Advisory: a flagged seal still renders.
      const f = waxPourFaults(seeds[id]);
      cell.classList.toggle("fault", f.kinked);
      if (f.kinked) cell.setAttribute("title", `kinked (${f.kink}): corners with straight edge between, worth re-pouring`);
      else cell.removeAttribute("title");
    };
    const markDupes = () => {
      const seen = dupes();
      grid.querySelectorAll("[data-seal]").forEach((c) => {
        c.classList.toggle("dup", seen[seeds[c.dataset.seal]] > 1);
      });
    };
    const bump = (id, by) => { seeds[id] = Math.max(1, seeds[id] + by); paint(id); markDupes(); };

    const grid = mk("div", { class: "dvg-body" });
    for (const tier of [1, 2, 3, 4, 0]) {
      const inTier = byShelf(CHALLENGES.filter((c) => (c.tapes || 0) === tier && CHALLENGE_SEALS[c.id]));
      if (!inTier.length) continue;
      grid.append(mk("div", { class: "dvg-group" }, `${SEAL_TIERS[tier]} · ${inTier.length}`));
      const cells = mk("div", { class: "dvs-grid" });
      for (const c of inTier) {
        cells.append(mk("div", { class: "dvg-cell", "data-seal": c.id },
          mk("span", { class: "dvs-stamp", html: dress(c.id) }),
          mk("span", { class: "dvg-nm" }, c.name),
          mk("span", { class: "dvs-row" },
            btn("‹", () => bump(c.id, -1), "dvs-mini"),
            mk("span", { class: "dvs-seed" }, seedLabel(c.id)),
            btn("›", () => bump(c.id, 1), "dvs-mini"))));
      }
      grid.append(cells);
    }

    // 38/46 are the in-run corner stamp, 53 the challenge detail; 88 is for judging shape.
    const sizes = [38, 46, 53, 88].map((px) =>
      btn(px + "px", (e) => {
        overlay.style.setProperty("--dvs-size", px + "px");
        overlay.querySelectorAll(".dvs-size .dv-btn").forEach((b) => b.classList.toggle("on", b === e.target));
      }, px === 53 ? "on" : ""));

    const stateBtn = btn("red · unbeaten", (e) => {
      state = state === "red" ? "aged" : state === "aged" ? "dark" : "red";
      e.target.textContent = state === "red" ? "red · unbeaten" : state === "aged" ? "taupe · defeated" : "black · dark side";
      Object.keys(seeds).forEach(paint);
    });
    // Only the seeds that differ from config are worth pasting back: those are the decisions.
    // Falls back to the whole set when nothing has been re-poured.
    const copyBtn = btn("copy seeds", () => {
      const moved = Object.keys(seeds).filter((id) => seeds[id] !== WAX_SEEDS[id]);
      const list = moved.length ? moved : Object.keys(seeds);
      const txt = list.map((id) => `"${id}": { wax: ${seeds[id]}, ...`).join("\n");
      console.log(`[dev] ${moved.length ? "re-poured" : "all"} seal seeds: lock these into WAX_SEAL_MOTIFS\n` + txt);
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast(`${list.length} seed(s) copied`), () => toast("seeds in console"));
      else toast("seeds in console");
    });
    const resetBtn = btn("revert", () => { Object.assign(seeds, WAX_SEEDS); Object.keys(seeds).forEach(paint); markDupes(); });

    const nAuto = WAX_AUTO_IDS.length;
    const nFault = Object.keys(seeds).filter((id) => waxPourFaults(seeds[id]).kinked).length;
    const title = `seal gallery · ${Object.keys(WAX_SEEDS).length} seals` +
      (nAuto ? ` · ${nAuto} auto` : " · all locked") + (nFault ? ` · ${nFault} flagged` : "");

    const overlay = mk("div", { id: "dv-seals", style: "--dvs-size:53px" },
      mk("div", { class: "dvg-bar" },
        mk("span", { class: "dvg-title" }, title),
        mk("span", { class: "dvs-size" }, ...sizes),
        stateBtn, copyBtn, resetBtn,
        btn("✕ close", () => overlay.remove())),
      grid);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.append(overlay);
    Object.keys(seeds).forEach(paint);   // applies the fault flags the initial build skipped
    markDupes();
  }

  // ---- Keepsake polaroid gallery -----------------------------------------------
  // The whole photo set on one wall, in the frame the drawer draws, at whichever develop state
  // you want to judge it in. Nothing is granted and nothing is written: the state is faked per
  // render, so a fresh print and one halfway out of the murk can both be looked at without
  // earning a keepsake or sitting out its thirteen minutes.
  // The audit is duplicate SVG ids across the hand-written art. Every render is re-scoped by
  // polaroidArt, so a shared id no longer bleeds one photo's fill into another, but two photos
  // naming the same gradient is still a slip worth renaming in js/polaroids.js.
  const POL_VIEWS = [
    { label: "developed", state: "developed", frac: 1 },
    { label: "developing · fresh", state: "developing", frac: 0 },
    { label: "developing · half", state: "developing", frac: 0.5 },
  ];
  const svgIds = (art) => [...String(art).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);

  function openPolaroids() {
    const old = document.getElementById("dv-pol");
    if (old) { old.remove(); return; }

    const seen = {};
    POLAROIDS.forEach((p) => svgIds(p.art).forEach((id) => { seen[id] = (seen[id] || 0) + 1; }));
    const shared = (p) => svgIds(p.art).filter((id) => seen[id] > 1);
    const nShared = POLAROIDS.filter((p) => shared(p).length).length;

    let view = 0;
    const grid = mk("div", { class: "dvp-grid" });
    POLAROIDS.forEach((p, i) => {
      const dup = shared(p);
      // A photo with no `sub` loses its second caption line the moment it develops, and one
      // with no `how` has nothing to print on its unlock toast. Neither throws, so flag both.
      const gaps = [dup.length ? "shared id: " + dup.join(", ") : "", p.sub ? "" : "no sub line",
                    p.how ? "" : "no how"].filter(Boolean);
      grid.append(mk("div", { class: "dvg-cell dvp-cell" + (dup.length ? " dup" : "") + (gaps.length ? " gap" : ""),
                              "data-pol": p.id, title: gaps.length ? gaps.join(" · ") : p.how || "" },
        mk("span", { class: "dvp-frame", html: api.keepsakes.markup(p.id, "developed", 1) }),
        mk("span", { class: "dvg-key" }, `${i + 1}. ${p.id}`)));
    });

    const paint = () => {
      const v = POL_VIEWS[view];
      grid.querySelectorAll("[data-pol]").forEach((c) => {
        c.querySelector(".dvp-frame").innerHTML = api.keepsakes.markup(c.dataset.pol, v.state, v.frac);
      });
    };
    // 112 is the phone wall's column, 150 the drawer's own, and the two larger steps are for
    // judging the drawing rather than the tile.
    const sizes = [112, 150, 200, 260].map((px) =>
      btn(px + "px", (e) => {
        overlay.style.setProperty("--dvp-w", px + "px");
        overlay.querySelectorAll(".dvp-size .dv-btn").forEach((b) => b.classList.toggle("on", b === e.target));
      }, px === 150 ? "on" : ""));
    const stateBtn = btn(POL_VIEWS[0].label, (e) => {
      view = (view + 1) % POL_VIEWS.length;
      e.target.textContent = POL_VIEWS[view].label;
      paint();
    });

    const title = `polaroid gallery · ${POLAROIDS.length} photos · ` +
      (nShared ? `${nShared} sharing an svg id` : "all svg ids unique");
    const overlay = mk("div", { id: "dv-pol", style: "--dvp-w:150px" },
      mk("div", { class: "dvg-bar" },
        mk("span", { class: "dvg-title" }, title),
        mk("span", { class: "dvp-size" }, ...sizes),
        stateBtn,
        btn("✕ close", () => overlay.remove())),
      mk("div", { class: "dvg-body" }, grid));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.append(overlay);
  }

  // ---- Sticker gallery ----------------------------------------------------------
  // Every die-cut sticker as the shelf prints it, earned or as the locked silhouette, with the
  // whole set flipped between the two at once, which is the only way to check that a shape
  // still ASKS its question with the colour taken away, since the silhouette is the puzzle.
  // Deliberately in ARRAY ORDER rather than grouped by era: STICKERS is append-only because the
  // closed cover deals its placement off that order, so the index is the thing worth seeing.
  // The size steps stop at 64px because the shelf's floor is 64px; below it the crowded
  // stickers stop being their object, and this bench must not be where that gets forgotten.
  // The one thing here that is NOT the shelf: a locked cell keeps its caption. On the shelf that
  // would be handing over the answer; on a bench you have to know which shape you are judging.
  function openStickers() {
    const old = document.getElementById("dv-stick");
    if (old) { old.remove(); return; }

    let locked = false;
    const grid = mk("div", { class: "dvk-grid" });
    STICKERS.forEach((st, i) => {
      // No `hint` is a legitimate choice (the drawing and the source already say it), so this
      // is a mark rather than a fault: it is what the Mastery 9 vault will have to stay silent
      // about, and worth seeing beside the picture that has to carry the question alone.
      grid.append(mk("div", { class: "dvg-cell dvk-cell" + (st.hint ? "" : " nohint"), "data-stick": st.id,
                              title: `${st.how}${st.hint ? "\nhint: " + st.hint : "\n(no vault hint)"}` },
        mk("span", { class: "dvk-art", html: api.stickers.markup(st.id, false) }),
        mk("span", { class: "dvg-nm" }, st.name),
        mk("span", { class: "dvg-key" }, `${i + 1}. ${st.era}`)));
    });

    const paint = () => {
      grid.querySelectorAll("[data-stick]").forEach((c) => {
        c.querySelector(".dvk-art").innerHTML = api.stickers.markup(c.dataset.stick, locked);
      });
    };
    const sizes = [64, 84, 110, 160].map((px) =>
      btn(px + "px", (e) => {
        overlay.style.setProperty("--dvk-w", px + "px");
        overlay.querySelectorAll(".dvk-size .dv-btn").forEach((b) => b.classList.toggle("on", b === e.target));
      }, px === 84 ? "on" : ""));
    const stateBtn = btn("earned", (e) => {
      locked = !locked;
      e.target.textContent = locked ? "locked · silhouette" : "earned";
      paint();
    });

    const noHint = STICKERS.filter((st) => !st.hint).length;
    const title = `sticker gallery · ${STICKERS.length} stickers · ${noHint} without a vault hint`;
    const overlay = mk("div", { id: "dv-stick", style: "--dvk-w:84px" },
      mk("div", { class: "dvg-bar" },
        mk("span", { class: "dvg-title" }, title),
        mk("span", { class: "dvk-size" }, ...sizes),
        stateBtn,
        btn("✕ close", () => overlay.remove())),
      mk("div", { class: "dvg-body" }, grid));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.append(overlay);
  }

  // ---- Reset (danger) --------------------------------------------------------
  body.append(section("reset",
    row(btn("records", () => { api.reset.records(); toast("records reset"); }, "warn"),
        btn("stats", () => { api.reset.stats(); toast("stats reset"); }, "warn"),
        btn("ach", () => { api.reset.ach(); toast("achievements reset"); }, "warn"),
        btn("tally", () => { api.reset.tally(); toast("tally reset"); }, "warn"),
        btn("daily", () => { api.reset.daily(); toast("daily reset"); }, "warn")),
    // The whole notebook as it stood when the last run began, so this takes back records,
    // history, stats, boards, charms and XP in one go. Reloads, because the app holds most of
    // those in memory.
    row(btn("undo last run + reload", () => {
      const p = api.lastRun.peek();
      if (!p) { toast("no run journalled this session"); return; }
      if (!p.changed.length) { toast(`${p.label} changed nothing`); return; }
      if (!confirm(`Undo ${p.label} (started ${new Date(p.at).toLocaleTimeString()})?\n\nRestores: ${p.changed.join(", ")}`)) return;
      api.lastRun.undo();
      api.reload();
    }, "warn")),
    row(btn("WIPE ALL + reload", () => { if (confirm("Wipe ALL app data?")) { api.reset.all(); api.reload(); } }, "danger"))));

  // ---- Footer ----------------------------------------------------------------
  const noLog = mk("input", { type: "checkbox", id: "dv-nolog", onchange: (e) => { api.setNoLog(e.target.checked); toast(e.target.checked ? "test runs won't be logged" : "logging on"); } });
  body.append(section("",
    row(mk("label", { class: "dv-check" }, noLog, " don't log runs"),
        btn("→ start", () => api.goStart()), btn("reload", () => api.reload()))));

  // ---- Groups + filter ---------------------------------------------------------
  // The sections above are built in the order they were written; this table alone decides
  // where each one shows. A new feature's controls join an existing group here. A preview
  // that only forces one rare visual goes in "previews", and comes out once the feature has
  // shipped and been looked at. A title missing from the table lands in "unsorted" with a
  // console warning, so nothing new can quietly push the play controls down again.
  const DEV_GROUPS = [
    ["play", true, ["start game", "page", "simulate full game", "inspect", "timer", "era / mode", "date", "reset"]],
    ["modes", true, ["daily", "challenges", "album focus", "ruthless runs", "bonus / random", "custom / breadth"]],
    ["progress", true, ["seed data", "mastery", "collections / shelves"]],
    ["notebook", true, ["appearance", "sound", "routes", "onboarding", "service worker"]],
    ["audits", false, ["achievement ids", "challenge shelf", "icons", "page turn", "flip profiler", "final tally"]],
    ["previews", false, ["run-story stamp", "revenge note", "streak mark", "best-line pace", "answer reveal",
      "typed answers", "rule marks", "typing hint", "marginalia / share", "ruthless board",
      "catalogue charms", "stats stamps", "eggs"]],
  ];
  const FOLD_KEY = "swiftSongAssociation.devFolded";
  let folded = {};
  try { folded = JSON.parse(localStorage.getItem(FOLD_KEY)) || {}; } catch (e) { folded = {}; }
  const secs = new Map([...body.querySelectorAll(":scope > .dv-sec")].map((el) => [el.dataset.sec, el]));
  const quick = secs.get("");
  const placed = new Set([""]);
  const groupEls = [];
  const buildGroup = (name, openByDefault, titles) => {
    const kids = titles.map((t) => secs.get(t)).filter(Boolean);
    titles.forEach((t) => placed.add(t));
    if (!kids.length) return;
    const grp = mk("div", { class: "dv-grp" });
    const isFolded = () => (name in folded ? folded[name] : !openByDefault);
    grp.classList.toggle("dv-folded", isFolded());
    grp.append(mk("button", { class: "dv-grp-t", onclick: () => {
      folded[name] = !isFolded();
      grp.classList.toggle("dv-folded", folded[name]);
      try { localStorage.setItem(FOLD_KEY, JSON.stringify(folded)); } catch (e) { /* ignore */ }
    } }, mk("span", { class: "dv-grp-arrow" }, "▾"), ` ${name} `, mk("span", { class: "dv-grp-n" }, String(kids.length))),
    mk("div", { class: "dv-grp-body" }, ...kids));
    groupEls.push(grp);
  };
  DEV_GROUPS.forEach(([name, open, titles]) => buildGroup(name, open, titles));
  const stray = [...secs.keys()].filter((t) => !placed.has(t));
  if (stray.length) {
    console.warn("[dev] sections missing from DEV_GROUPS:", stray);
    buildGroup("unsorted", true, stray);
  }
  // Matches a section's title and its button labels, not its selects, whose option lists
  // (every song, every charm) would match almost anything.
  const filter = mk("input", { type: "search", class: "dv-filter", placeholder: "filter sections + buttons" });
  const applyFilter = () => {
    const q = filter.value.trim().toLowerCase();
    body.classList.toggle("dv-filtering", !!q);
    for (const grp of groupEls) {
      let hits = 0;
      for (const sec of grp.querySelectorAll(".dv-sec")) {
        const hay = [sec.dataset.sec, ...[...sec.querySelectorAll("button")].map((b) => b.textContent)].join(" ").toLowerCase();
        const hit = !q || hay.includes(q);
        sec.classList.toggle("dv-miss", !hit);
        if (hit) hits++;
      }
      grp.classList.toggle("dv-miss", !hits);
    }
  };
  filter.addEventListener("input", applyFilter);
  filter.addEventListener("keydown", (e) => { if (e.key === "Escape") { filter.value = ""; applyFilter(); } });
  body.replaceChildren(filter, ...(quick ? [quick] : []), ...groupEls);

  // ---- live readout + toast --------------------------------------------------
  // Half the tools above answer in this same strip. Painting the status over them every 600ms
  // wiped an answer before it could be read, so one that landed since the last tick is left up
  // for a few seconds (wrapped, since a report is longer than the strip) and the status waits.
  let statusLine = readout.textContent, answerLine = null, answerUntil = 0;
  function tick() {
    showFrozen();
    const shown = readout.textContent;
    if (shown !== statusLine && shown !== answerLine) { answerLine = shown; answerUntil = Date.now() + 8000; }
    const answering = shown === answerLine && Date.now() < answerUntil;
    readout.classList.toggle("dv-answer", answering);
    if (answering) { renderRevealBox(); return; }
    answerLine = null;
    const s = api.getState();
    statusLine = `${s.screen} · r${s.round}/${s.total} · ${s.score}pt · ${s.mode}/${s.gameType} · ${s.era || "—"}` +
      (s.word ? ` · “${s.word}”` : "") + (s.devDate ? ` · date:${s.devDate}` : "") + (s.devNoLog ? " · NOLOG" : "");
    readout.textContent = statusLine;
    renderRevealBox();
  }
  tick();
  setInterval(tick, 600);

  let toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = mk("div", { class: "dv-toast" }); panel.append(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove("show"), 1600);
  }

  // Backtick toggles the whole panel and remembers the choice across reloads
  // (still armed, just hidden until the next backtick).
  document.addEventListener("keydown", (e) => {
    if (e.key === "`" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      const hidden = panel.classList.toggle("dv-hidden");
      try { localStorage.setItem(HIDE_KEY, hidden ? "1" : "0"); } catch (e2) { /* ignore */ }
    }
  });
  window.__dev = api;
  console.log("%c[dev] cheats armed: backtick (`) toggles the panel · window.__dev for the API", "color:#7cd");
}

function injectStyles() {
  if (document.getElementById("dev-styles")) return;
  const css = `
  #dev-panel { position: fixed; right: 10px; bottom: 10px; width: 312px; max-height: 86vh;
    display: flex; flex-direction: column; background: #14161b; color: #cdd3dc;
    font: 11px/1.4 ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    border: 1px solid #2c313c; border-radius: 8px; box-shadow: 0 8px 30px rgba(0,0,0,.5);
    z-index: 2147483000; overflow: hidden; }
  #dev-panel.dv-hidden { display: none; }
  .dv-head { display: flex; align-items: center; gap: 8px; padding: 7px 9px; background: #1b1e26;
    border-bottom: 1px solid #2c313c; cursor: default; }
  .dv-title { color: #7cd; font-weight: 700; white-space: nowrap; }
  .dv-readout { flex: 1; color: #8a93a3; font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .dv-readout.dv-answer { white-space: normal; overflow-wrap: anywhere; max-height: 30vh; overflow-y: auto; color: #cdd3dc; }
  .dv-collapse { background: none; border: none; color: #8a93a3; cursor: pointer; font-size: 13px; padding: 0 2px; }
  #dev-panel.dv-min .dv-body { display: none; }
  #dev-panel.dv-min .dv-collapse { transform: rotate(-90deg); }
  .dv-body { overflow-y: auto; padding: 4px 9px 9px; }
  .dv-sec { padding: 7px 0 2px; border-top: 1px solid #232833; margin-top: 5px; }
  .dv-sec:first-child { border-top: none; margin-top: 0; }
  .dv-sec-t { color: #5f6b7d; text-transform: uppercase; letter-spacing: .06em; font-size: 9px; margin-bottom: 5px; }
  .dv-sec-t:empty { display: none; }
  .dv-filter { box-sizing: border-box; width: 100%; margin: 4px 0 2px; padding: 4px 7px; background: #0e1014;
    color: #cdd3dc; border: 1px solid #2c313c; border-radius: 4px; font: inherit; }
  .dv-grp { border-top: 1px solid #2c313c; margin-top: 6px; }
  .dv-grp-t { all: unset; box-sizing: border-box; display: block; width: 100%; cursor: pointer; padding: 6px 0 3px;
    color: #9fb0c6; text-transform: uppercase; letter-spacing: .08em; font-size: 10px; }
  .dv-grp-t:hover { color: #dde6f2; }
  .dv-grp-arrow { display: inline-block; transition: transform .12s; }
  .dv-grp-n { color: #4f5a6a; }
  .dv-grp-body > .dv-sec:first-child { border-top: none; margin-top: 0; }
  .dv-grp.dv-folded .dv-grp-body { display: none; }
  .dv-grp.dv-folded .dv-grp-arrow { transform: rotate(-90deg); }
  .dv-filtering .dv-grp.dv-folded .dv-grp-body { display: block; }
  .dv-filtering .dv-miss { display: none; }
  .dv-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 4px; }
  .dv-btn { background: #262c38; color: #d6dce6; border: 1px solid #38404f; border-radius: 5px;
    padding: 3px 7px; cursor: pointer; font: inherit; }
  .dv-btn:hover { background: #2f3747; border-color: #4a5468; }
  .dv-btn.on { background: #1d4e54; border-color: #2f7d86; color: #9fe9f0; }
  .dv-btn.warn { border-color: #5a4324; color: #e6c189; }
  .dv-btn.warn:hover { background: #3a2c16; }
  .dv-btn.danger { background: #4a1f24; border-color: #7d3138; color: #f0a9af; width: 100%; }
  .dv-btn.danger:hover { background: #5e272d; }
  .dv-sel, .dv-text, .dv-num { background: #0f1115; color: #cdd3dc; border: 1px solid #38404f;
    border-radius: 5px; padding: 2px 4px; font: inherit; }
  .dv-num { text-align: center; }
  .dv-check { display: inline-flex; align-items: center; gap: 3px; color: #9aa3b3; }
  .dv-note { color: #8a93a3; }
  .dv-pre { background: #0f1115; border: 1px solid #2c313c; border-radius: 5px; padding: 6px;
    margin: 2px 0 0; max-height: 160px; overflow: auto; white-space: pre-wrap; color: #aeb6c4; font-size: 10px; }
  .dv-toast { position: absolute; left: 9px; bottom: 9px; right: 9px; background: #1d4e54; color: #d6f6fa;
    padding: 5px 8px; border-radius: 5px; opacity: 0; transition: opacity .15s; pointer-events: none; text-align: center; }
  .dv-toast.show { opacity: 1; }
  #dv-gallery { position: fixed; inset: 0; z-index: 2147482999; background: rgba(12,10,8,.55);
    display: flex; flex-direction: column; align-items: center; padding: 24px; overflow-y: auto; }
  .dvg-bar { display: flex; align-items: center; gap: 10px; width: min(920px, 100%);
    background: #14161b; color: #cdd3dc; border: 1px solid #2c313c; border-radius: 8px 8px 0 0;
    padding: 8px 12px; font: 11px ui-monospace, Menlo, monospace; position: sticky; top: 0; }
  .dvg-title { color: #7cd; font-weight: 700; flex: 1; }
  .dvg-size { display: flex; gap: 4px; }
  .dvg-body { width: min(920px, 100%); background: var(--paper, #f6efdd); border-radius: 0 0 8px 8px;
    padding: 14px 18px 22px; box-shadow: 0 12px 40px rgba(0,0,0,.5); }
  .dvg-group { font: 10px ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: .08em;
    color: var(--ink-soft, #6b6156); margin: 14px 0 6px; display: flex; align-items: center; gap: 6px; }
  .dvg-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
  .dvg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
  .dvg-cell { display: flex; flex-direction: column; align-items: center; gap: 3px; text-align: center;
    padding: 8px 4px 6px; border-radius: 6px; border: 1px dashed transparent; }
  .dvg-cell.dup { border-color: #b23a3a; background: rgba(178,58,58,.07); }
  /* pen is ink; the group colour (--bead, set on each cell) only tints the swipe.
     Paint rules come from the shared .charm block in styles.css — nothing to
     duplicate here. The svg needs display:block so cells size cleanly. */
  .dvg-cell .charm { width: var(--dvg-size); height: var(--dvg-size); }
  .dvg-cell .charm svg { display: block; }
  /* locked-state preview: pencil-grey pen, swipe dropped */
  #dv-gallery.dvg-locked .charm { color: var(--ink-soft, #8a7f70); }
  #dv-gallery.dvg-locked .charm::before { display: none; }
  #dv-seals { position: fixed; inset: 0; z-index: 2147482999; background: rgba(12,10,8,.55);
    display: flex; flex-direction: column; align-items: center; padding: 24px; overflow-y: auto; }
  .dvs-size { display: flex; gap: 4px; }
  .dvs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; }
  .dvs-stamp { width: var(--dvs-size); height: var(--dvs-size); }
  .dvs-stamp svg { display: block; width: 100%; height: 100%; }
  .dvs-row { display: flex; align-items: center; gap: 2px; }
  .dvs-seed { font: 8px ui-monospace, Menlo, monospace; color: var(--ink-soft, #8a7f70); min-width: 44px; }
  .dvs-seed.moved { color: #1d7d8a; font-weight: 700; }   /* re-poured, not yet locked in config */
  .dvs-seed.auto { color: #7a6f60; font-style: italic; }   /* derived from the id, never reviewed */
  .dvg-cell.dup .dvs-seed { color: #b23a3a; font-weight: 700; }   /* seed shared — identical outline */
  /* the known generator fault (curvature kinked into corners) — advisory, hover for the score */
  .dvg-cell.fault { border-color: #c08a2e; background: rgba(192,138,46,.09); }
  .dv-btn.dvs-mini { padding: 0 4px; line-height: 14px; min-width: 0; }
  /* Polaroid gallery — the keepsake wall's own prints, so the frame, develop and caption block
     are the real ones from styles.css and only the grid is dev's. */
  #dv-pol { position: fixed; inset: 0; z-index: 2147482999; background: rgba(12,10,8,.55);
    display: flex; flex-direction: column; align-items: center; padding: 24px; overflow-y: auto; }
  .dvp-size { display: flex; gap: 4px; }
  .dvp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(var(--dvp-w), 1fr));
    gap: 22px 20px; align-items: start; }
  .dvp-cell { padding: 4px 0 2px; }
  .dvp-frame { display: block; width: 100%; }
  /* The real develop is a live 13-minute fade, so a "half developed" bench would quietly clear
     itself while you were looking at it. Frozen here: the gallery shows the state you picked. */
  .dvp-frame :is(.pol-develop, .pol-murk) { animation-play-state: paused; }
  .dvg-cell.gap { border-color: #c08a2e; background: rgba(192,138,46,.09); }   /* missing caption/how */
  /* Sticker gallery — same deal: .sticker and its two die-cut filters do the drawing, and the
     smallest step is the shelf's 64px floor rather than a doodle-sized preview. */
  #dv-stick { position: fixed; inset: 0; z-index: 2147482999; background: rgba(12,10,8,.55);
    display: flex; flex-direction: column; align-items: center; padding: 24px; overflow-y: auto; }
  .dvk-size { display: flex; gap: 4px; }
  .dvk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(var(--dvk-w) + 34px), 1fr));
    gap: 18px 12px; align-items: start; justify-items: center; }
  .dvk-cell { gap: 6px; padding: 6px 2px 4px; }
  .dvk-art { display: block; width: var(--dvk-w); }
  .dvg-cell.nohint .dvg-key { font-style: italic; opacity: .75; }   /* no Mastery 9 whisper */
  .dvg-nm { font: 9px/1.2 ui-monospace, Menlo, monospace; color: var(--ink, #2b2722); }
  .dvg-key { font: 8px ui-monospace, Menlo, monospace; color: var(--ink-soft, #8a7f70); }
  .dvg-cell.dup .dvg-key { color: #b23a3a; font-weight: 700; }
  `;
  const tag = document.createElement("style");
  tag.id = "dev-styles";
  tag.textContent = css;
  document.head.append(tag);
}
