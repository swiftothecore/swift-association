/* Service worker for Swift to the Song Association (static, GitHub Pages).
 *
 * Strategy:
 *  - EVERYTHING PRECACHED → CACHE-FIRST, the page included, served straight from the versioned
 *    cache with no network round trip at all. This is the whole point of the worker: the
 *    notebook is ~1.3MB gzipped across forty-odd files, and paying for every byte of it on
 *    every single visit was the single biggest thing between opening the site and playing it.
 *    Root and known panel navigations are answered with the precached index.html; the searcher
 *    and the 404 page are precached under their own paths and answered the same way.
 *  - other same-origin (guest catalogues, anything not precached) → NETWORK-FIRST, cached as
 *    it goes, so it works offline from the second visit. An uncached navigation that is not the
 *    root or a known panel route falls back to the real 404 page, never the game shell.
 *  - cross-origin → CACHE-FIRST (kept as a safety net; the fonts are now self-hosted
 *    same-origin, so in practice nothing hits this branch).
 *
 * The page is served from the cache rather than the network ON PURPOSE, and it is the second
 * decision here worth understanding. Serving it network-first sounds strictly safer, and it is
 * not: it hands out the NEW markup to a page that is still controlled by the OLD worker, and so
 * still runs the OLD modules out of the old cache. One visit of new HTML against last deploy's
 * JavaScript is a mismatch that cannot happen at all when both come from the same cache. A
 * client is either wholly on one version or wholly on the next, never straddling two.
 *
 * What makes that safe is that the worker script is not subject to any of this. sw.js is never
 * served through the fetch handler below; the browser revalidates it out of band on navigation,
 * so a new worker is still found, installed and activated even though no navigation has touched
 * the network in weeks. The cost is a one-visit lag: the page you are looking at keeps the
 * worker it was bound to, and the new one takes over from the next navigation.
 *
 * BUMP `CACHE` ON EVERY DEPLOY THAT TOUCHES A PRECACHED FILE. This is not the old advice and
 * the difference matters: the worker used to fetch everything with `cache: "reload"`, so the
 * code on screen was always the code on the server and the version string only evicted dead
 * entries. Cache-first removes that safety net. The version string IS the deploy now, and a
 * push that edits js/app.js without bumping it ships nothing to anyone who has been here
 * before. Bumping costs a background re-download and nothing else, so when in doubt, bump.
 *
 * What still updates on its own: the browser revalidates sw.js itself on every navigation, so
 * a bumped worker installs without anyone clearing anything, and `skipWaiting` + `claim` below
 * hand the new cache to the next navigation. And because install fetches with `cache: "reload"`
 * (see below), a bump is guaranteed to precache what is actually on the server rather than
 * whatever GitHub Pages' max-age left sitting in the HTTP cache.
 *
 * Paths are relative so the worker works at the site root (swiftassociation.com)
 * and under any project subpath, without hardcoding the origin.
 */
const CACHE = "stta-v1135";
const GUEST_CACHE = "stta-guests";
// Filled by js/sound.js, and only for a player who turns the sound on. Named here so activate keeps it.
const SOUND_CACHE = "stta-sounds";
// The Mastery page's stamps. Each is asked for by its revision, so one saved here never goes stale.
const POSTAGE_CACHE = "stta-postage";
const postageRoot = new URL("postage/", self.registration.scope);
const guestRoot = new URL("data/guests/", self.registration.scope);
const isGuest = (url) => url.origin === guestRoot.origin &&
  url.pathname.startsWith(guestRoot.pathname) && /^[a-z0-9-]+\.json$/.test(url.pathname.slice(guestRoot.pathname.length));
// The game's panel routes. These are sections of index.html, and all the server has at one is a small
// page for link cards (.github/build/links.mjs), which sends a person back through a ?/slug marker. Once
// this worker is installed we can do better and answer with index.html directly, so a deep link
// (or an offline one) opens the notebook with no bounce at all. Same list as PANEL_ROUTES in
// js/config.js and ROUTES in 404.html: a slug added to one must be added to all three.
const ROUTES = ["records", "charms", "stats", "mastery", "challenges", "bonus", "guests", "songbook",
                "album-focus", "ruthless", "how-to-play", "glossary", "graveyard", "credits", "about"];
const routeSlug = (url) => url.pathname.replace(/^\/+|\/+$/g, "");
const isRoute = (url) => ROUTES.includes(routeSlug(url));
const isAppShellRoute = (url) => routeSlug(url) === "" || isRoute(url);
// The searcher's spoken addresses. lyric/ and lyrics/ are redirect stubs that nothing precaches,
// so offline they fell through to the 404 page; the worker sends them where the stubs would.
const SEARCH_ALIASES = ["lyric", "lyrics"];
// The links the game copies (js/sentlinks.js, and the Daily's). The server has a small page at each for link
// cards, whose only script sends a person on to the address the game reads. Sent on from here, one opens
// offline too. 404.html makes the same hops, for a slash on the end.
const SENT_AS = { dare: "challenge", play: "bonus", word: "sent", album: "album", guest: "guest" };
const sentTo = (url) => {
  const slug = routeSlug(url), [, kind, id] = /^(dare|play|word|album|guest)\/([a-z0-9-]+)$/.exec(slug) || [];
  if (kind || slug === "infinite" || slug === "same") return `/?${kind ? `${SENT_AS[kind]}=${id}` : slug}${url.search.replace("?", "&")}`;
  return slug === "daily" ? "/" + url.search : null;
};
// And the searcher's, /search/gold, one for each word she sings, in search/cards.js's spelling. The searcher reads the word off
// the address itself, so the saved copy of it is the answer there: the same version as its modules, and no hop.
const isWordSearch = (url) => /^search\/[a-z0-9][a-z0-9_~-]*$/.test(routeSlug(url));
const ASSETS = [
  "./",
  "index.html",
  "404.html",
  "ink.css",
  // Keep the revision query exact: Cache.match() includes the query string, and
  // index.html deliberately requests this URL to break the browser HTTP cache.
  "styles.css?v=86",
  // Self-hosted fonts (latin subset). Precached so first offline load has the
  // real faces; declared via @font-face in styles.css / search.css.
  "fonts/caveat-latin.woff2",
  "fonts/courierprime-400-latin.woff2",
  "fonts/courierprime-700-latin.woff2",
  "fonts/courierprime-italic-latin.woff2",
  // The Stats nemesis clipping's masthead and headline faces.
  "fonts/unifrakturcook-700-latin.woff2",
  "fonts/playfairdisplay-700-latin.woff2",
  "js/app.js",
  "js/offline.js",
  "js/scrollbar.js",
  "js/version.js",   // The ~ version tag.
  "js/cta.js",   // Shared start-button contents and decorative finish layers.
  "js/anniversarycta.js",   // The dated start-button finishes: the records', the guests' and the 13th's.
  "js/dicetrinkets.js",     // The object each record, guest and Christmas put on the dice stamp.
  // Imported at module evaluation time by both app.js and search/search.js.
  // Missing it makes either surface fail on its first offline reload.
  "js/credential-guard.js",
  "js/util.js",
  "js/gueststamp.js",
  "js/config.js",
  "js/dailydays.js",   // The Daily's printed words.
  "js/match.js",
  "js/curious.js",
  "js/charmfeats.js",
  "js/stickerfeats.js",
  "js/guestsongs.js",   // the Songbook's Guests tab, asked for when the book is opened
  "js/guesttitles.js",   // loaded by js/app.js at the first key on one of Taylor's pages
  // Structured, state-free result-card context selection.
  "js/lyric-reveal.mjs",
  // The drawn verdict marks and the song waveform under a verdict (pure; app.js imports both
  // at load, so an uncached copy breaks a cold offline start).
  "js/verdictmark.js",
  "js/songwave.js",
  // The dots after a missed page's "twenty-one songs do" (pure; imported at load).
  "js/countdots.js",
  "js/scarf.js",
  // The handwriting's per-letter left sidebearings (imported at load; see js/inkedge.js).
  "js/inkedge.js",
  // Bonus-game puzzle builders (pure; see js/bonus.js).
  "js/bonus.js",
  // The four rule marks (pure; see js/rulemarks.js). app.js imports it at load, so an
  // uncached copy breaks a cold offline start rather than only the marks.
  "js/rulemarks.js",
  // Form 13, the Custom Change page: its drawings and the hand that fills in its bubbles and
  // hearts (pure; app.js imports both at load).
  "js/form13.js",
  "js/penfill.js",
  // The Mastery passport and stamp cards, and the five linocut skill marks (pure; app.js
  // imports both at load).
  "js/passport.js",
  "js/rewardboard.js",
  "js/engrave.js",
  "js/postagelist.js",
  "js/pinwire.js",
  "js/postmark.js",
  "js/skillmarks.js",
  // The randomiser's weighting (pure; see js/random.js). app.js imports it at load, so an
  // uncached copy would break a cold offline start rather than just the button.
  "js/random.js",
  "js/bracelet.js",
  "js/wordbeads.js",
  "js/trinketart.js",       // The drawings behind trinkets.js, printed.
  "js/trinkets.js",
  "js/tapeprints.js",
  "js/hearthands.js",
  "js/pictureframe.js",
  "js/braceletcard.js",
  "js/coverpicture.js",
  "js/pictureparts.js",
  "js/setlistcard.js",
  "js/quiltcard.js",
  "js/homecard.js",
  "js/scarfcard.js",
  "js/songswipe.js",
  "js/ruthlesscard.js",
  "js/trackcard.js",
  "js/backcard.js",
  "js/cluecard.js",
  "js/clipcard.js",
  "js/passcard.js",
  "js/sealcard.js",
  "js/charmcard.js",
  "js/shelfcard.js",
  "js/wallcard.js",
  "js/guestlistcard.js",
  // The bonus shelf's torn-paper zine covers (pure; see js/zine.js). app.js imports it at
  // load, so a stale copy of one and a fresh copy of the other is a broken shelf.
  "js/zine.js",
  // The Ruthless metronome and the pictures on the dice's note (pure; app.js imports both at load).
  "js/metronome.js",
  "js/drawnote.js",
  "js/dealcard.js",
  "js/signs.js",
  // Track by Track's twelve album sleeves (pure; see js/sleeves.js). They are drawn with the
  // workshop exported from js/zine.js, so the two are one deploy: a stale copy of either is a
  // board pasted up by different hands from the shelf beside it.
  "js/sleeves.js",
  // The lawn under Home Turf's album picker (pure; see js/turf.js).
  "js/turf.js",
  // Album Focus's quilt, a patch for each album (pure; see js/quilt.js). app.js imports it at load.
  "js/quilt.js",
  "js/seticons.js",   // The drawings beside the settings.
  "js/pens.js",
  "js/about.js",   // What the game is, in words.
  // Word Cloud's ink-mask packing (pure; see js/cloud.js). app.js imports it at load.
  "js/cloud.js",
  // The lineup's goal deck: what the cards say, what a hand of them costs, the line art on
  // the face, and the pure judge that says whether a card is still alive. app.js imports
  // them all at load, so an uncached copy breaks a cold offline start, not just the felt.
  "js/lineupdeck.js",
  "js/lineuphand.js",
  "js/lineupcards.js",
  "js/lineupgoals.js",
  "js/storage.js",
  "js/sound.js",
  "js/soundbank.js",
  // Share/copy plumbing: imported by both the game and the searcher.
  "js/share.js",
  "js/sentlinks.js",
  "js/tradetag.js",
  // The desk calendar draws every date itself; index.html only holds its blank
  // card. Precached so a fresh offline install can't render a dateless pad.
  "js/calendar.js",
  "js/season.js",   // Which season it is, shared by the desk calendar and the Seasons start button.
  // The cassette's label is a song the date picks, so index.html only holds the
  // shell and the blank card. Precached for the same reason as the calendar.
  "js/cassette.js",
  // The desk beads spell a song the date picks, the same way.
  "js/beads.js",
  // The lyric of the day: the game's slip and the searcher's tag are both drawn by this one
  // module from this one file (app.js imports it once the corpus is in; search.js at load).
  "js/lyricday.js",
  "data/lyric-days.json",
  "js/floss.js",
  // The polaroids: their names, which app.js imports at load, so an uncached copy breaks a cold
  // offline start; and their pictures and the desk's birthday prints, which it imports only when
  // one is about to be shown (loadPolaroidArt, loadDayPrints). Those two are kept here anyway,
  // so a notebook that went offline before it ever opened the drawer still has them.
  "js/polaroidlist.js",
  "js/polaroids.js",
  "js/dayprints.js",
  "js/deskprint.js",
  "js/snowcap.js",
  "js/snowlines.js",
  "js/snowfall.js",
  "js/crumple.js",
  "js/stickers.js",
  "js/erastickers.js",
  // The stickers stuck to the closed notebook cover. Pairs with js/stickers.js above,
  // and it is wanted earlier than either:
  // the cover is the first thing drawn on a cold start, so a missing half of this pair
  // breaks the load screen itself.
  "js/stickercover.js",
  "js/deskmemory.js",
  "js/stickerselection.js",
  // The generated tab icon, drawn in the Album Focus ink. Wanted on a cold start for the same
  // reason as the cover: applySettings swaps the <link> on the first paint, and without this the
  // tab would sit on the static gold tile until the network came back.
  "js/favicon.js",
  "data/songs.json",
  "data/producers.json",
  "data/slips.json",
  "data/signs.json",
  "data/writers.json",
  "data/nashville.json",
  "data/words.json",
  // Taylor's liner-note secret messages: lazy-loaded when a message-in-a-bottle egg
  // is first caught (see loadSecretMessages in js/app.js).
  "data/secret-messages.json",
  // Swift to the Lyric searcher: precached (incl. the "search/" navigate path) so it
  // works offline on a fresh install, not just after a runtime-cached visit.
  "search/",
  "search/index.html",
  "search/search.css",
  "search/search.js",
  "search/wordpicture.js",
  "search/cards.js",
  "search/snow.js",
  "search/snowlines.js",
  "search/manifest.webmanifest",
  "icons/favicon.svg",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-512-maskable.png",
  "icons/apple-touch-icon.png",
  // Swift to the Lyric PWA / Apple-touch assets.
  "icons/favicon-search.svg",
  "icons/favicon-404.svg",
  "icons/icon-search-192.png",
  "icons/icon-search-512.png",
  "icons/icon-search-512-maskable.png",
  "icons/apple-touch-icon-search.png",
  // NOT precached, deliberately: icons/og-image-search.png. Only an app drawing a link's card asks for it.
  //
  // NOT precached, deliberately: sounds/*.mp3. The sound ships off, and the set weighs more than
  // the page's own code; js/sound.js saves it on the device when a player turns the sound on.
  //
  // NOT precached, deliberately: postage/*.svg. The Mastery page's stamps are 3.6MB, and most visits never
  // open that page. Each is saved the first time it is shown (POSTAGE_CACHE), and works offline from then on.
  //
  // NOT precached, deliberately: data/guests/*.json. songs.json alone is ~1MB, and a player who
  // never opens the guest shelf should never pay for a catalogue they haven't asked for. The
  // network-first branch below still caches a guest file the first time the shelf fetches it,
  // so it works offline from then on. Keep new guests out of this list.
];

/* The desk's wood, drawn three ways (styles.css). A screen wears one of them, so none is on the list
   above: the page asks for its own once this worker has it (the foot of index.html and of
   search/index.html), and it is kept from then on like any file on the list. Another one, for a phone
   turned on its side or a shared picture's desk, is kept the first time it is wanted. */
const WOODS = ["textures/oak-figure.svg", "textures/oak-phone.webp", "textures/oak-tablet.webp"];

/* Both lists as absolute URLs, for the cache-first branch below to test a request against.
   Resolved against the worker's own location so the relative paths keep working under a project
   subpath. The href includes the query string, which is what makes "styles.css?v=86" match the
   exact URL index.html asks for and nothing else. */
const PRECACHED = new Set([...ASSETS, ...WOODS].map((path) => new URL(path, self.location).href));

/* Precache every asset, bypassing the HTTP cache on the way.
   cache.addAll() would be shorter, but it fetches through the browser's HTTP cache, and GitHub
   Pages serves these files with a max-age. A worker installing inside that window would happily
   precache the copies the previous deploy left behind and then serve them cache-first forever,
   which is the exact failure this whole strategy has to be immune to. Fetching each file with
   `cache: "reload"` guarantees the precache holds what is really on the server.
   Atomic like addAll: a single missing or non-ok file rejects the install and leaves the old
   worker (and its complete cache) in charge, rather than claiming clients with half a site.
   What a failed install did fetch stays in this version's cache, and the next attempt carries on
   from there: on a phone whose signal drops, starting over each time could mean never finishing.
   DONE is written when the whole list is in, so an install over a finished cache (sw.js changed and
   CACHE not bumped) still fetches every file again. */
const DONE = "precache-complete";
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(async (c) => {
        const whole = await c.match(DONE);
        const have = new Set(whole ? [] : (await c.keys()).map((req) => req.url));
        await Promise.all(
          ASSETS.filter((path) => !have.has(new URL(path, self.location).href)).map((path) =>
            fetch(new Request(path, { cache: "reload" })).then((res) => {
              if (!res.ok) throw new Error(`precache failed: ${path} (${res.status})`);
              return c.put(path, res);
            })
          )
        );
        await c.put(DONE, new Response("1"));
      })
      .then(() => self.skipWaiting())
  );
});

// Downloaded guest catalogues survive a notebook update. Only their successful responses
// cross versions; the app shell and all of its modules stay in one atomic precache.
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const guests = await caches.open(GUEST_CACHE);
    const old = (await caches.keys()).filter((key) => key.startsWith("stta-") && key !== CACHE && key !== GUEST_CACHE && key !== SOUND_CACHE && key !== POSTAGE_CACHE);
    for (const key of old.reverse()) {
      const cache = await caches.open(key);
      for (const req of await cache.keys()) {
        if (!isGuest(new URL(req.url)) || await guests.match(req)) continue;
        const res = await cache.match(req);
        if (res?.ok) await guests.put(req, res);
      }
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Settings and dev tools ask the controlling worker about the copy actually on disk.
self.addEventListener("message", (e) => {
  if (!e.ports?.[0]) return;
  // The ~ version tag only wants the name, so it skips the walk over every asset below.
  if (e.data?.type === "version") return e.ports[0].postMessage({ version: CACHE });
  if (e.data?.type !== "offline-status") return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const saved = await Promise.all(ASSETS.map((path) => cache.match(path)));
    const guests = await caches.open(GUEST_CACHE);
    e.ports[0].postMessage({ version: CACHE, ready: saved.every((res) => res?.ok),
      guests: (await guests.keys()).map((req) => req.url) });
  })());
});

/* Cache-first against THIS version's cache.
   `key` is what to look up (a request, or a path when the URL asked for is not the file that
   answers it, as with a panel route answered by index.html). Scoped with caches.open(CACHE)
   rather than the unscoped caches.match(), which searches every cache in creation order: the
   previous version's is still on disk until activate finishes deleting it, and an unscoped
   match can quietly answer an early fetch out of it.
   The network fallback covers the gap between a worker claiming a client and its install
   finishing, and any entry evicted by storage pressure; it refills the cache as it goes. */
const cacheFirst = (key, req = key) =>
  caches.open(CACHE).then((c) =>
    c.match(key).then(
      (hit) =>
        hit ||
        fetch(req, { cache: "reload" }).then((res) => {
          if (res.ok) c.put(key, res.clone());
          return res;
        })
    )
  );

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // The visitor counter's script goes straight to the network, never into the cache: a cached
  // copy would outlive Umami's own updates, and offline there is nothing for it to count.
  if (url.origin === "https://cloud.umami.is") return;
  // The worker's own script is how the page asks which version is live (js/version.js, the dev
  // panel). Cached by the network-first branch below, it answered that question offline with
  // the last copy seen, so the tag read "latest" with no network at all.
  if (url.origin === location.origin && url.pathname.endsWith("/sw.js")) return;
  // js/sound.js keeps its own copies, in a cache that outlives versions. Answered here, every one
  // would be stored a second time in this version's cache.
  if (url.origin === location.origin && url.pathname.startsWith(new URL("sounds/", self.registration.scope).pathname)) return;
  // Anything on the ASSETS list, same-origin. Navigations are NOT excluded: the searcher and the
  // 404 page are on the list under their own paths and are answered from the cache like
  // everything else, so a page and the modules it loads always come from one version. Fonts land
  // here too, which is what they always wanted: a .woff2 is immutable, and a round trip for one
  // means a flash of the fallback face.
  const isPrecachedAsset = url.origin === location.origin && PRECACHED.has(url.href);

  if (url.origin === location.origin && req.mode === "navigate" && isAppShellRoute(url)) {
    // The notebook itself, for its root and its known panel URLs. A panel route is a section of
    // index.html rather than a file, so there is nothing at that path to ask for: the precached
    // shell is the answer, and the route only decides which panel app.js opens.
    e.respondWith(cacheFirst("index.html", new Request("index.html")));
  } else if (url.origin === location.origin && req.mode === "navigate" && sentTo(url)) {
    e.respondWith(Response.redirect(new URL(sentTo(url), url.origin).href, 301));
  } else if (url.origin === location.origin && req.mode === "navigate" && isWordSearch(url) && url.pathname.endsWith("/")) {
    // The searcher's files are found from its folder, and a slash on the end would put the page one folder down.
    e.respondWith(Response.redirect(new URL(url.pathname.replace(/\/+$/, "") + url.search, url.origin).href, 301));
  } else if (url.origin === location.origin && req.mode === "navigate" &&
      (url.pathname === "/search" || SEARCH_ALIASES.includes(routeSlug(url)))) {
    // The bare path has to become /search/ before the shell answers it: the searcher's assets
    // are relative to its folder, so served at /search they resolve from the root and miss.
    // GitHub Pages makes the same redirect; answering from the cache here used to skip it.
    // /lyric and /lyrics go the same way, carrying their query; the browser keeps the hash.
    e.respondWith(Response.redirect(new URL("/search/" + url.search, url.origin).href, 301));
  } else if (url.origin === location.origin && req.mode === "navigate" &&
      (["search", "search/index.html"].includes(routeSlug(url)) || isWordSearch(url))) {
    // A saved search carries query parameters; its document is still the same offline shell.
    e.respondWith(cacheFirst("search/index.html", new Request("search/index.html")));
  } else if (url.origin === location.origin && isGuest(url)) {
    e.respondWith((async () => {
      const cache = await caches.open(GUEST_CACHE), saved = await cache.match(req);
      const fresh = fetch(req, { cache: "reload" }).catch(() => Response.error());
      // Stored on the side, and not waited for: the page gives up on a line that has gone silent, and
      // holding the file back here until its last byte would make every slow line look like one.
      // Storage can be full. Keep online play available.
      e.waitUntil(fresh.then((res) => res.ok && cache.put(req, res.clone())).catch(() => {}));
      // With a copy already saved, the line gets four seconds to bring the whole file, not just the start
      // of one, then the copy opens. The download carries on behind it, and replaces the copy if it lands.
      const whole = saved && fresh.then((res) => (res.ok ? res.clone().blob().then(() => res) : res)).catch(() => Response.error());
      const res = await (saved ? Promise.race([whole, new Promise((r) => setTimeout(r, 4000, saved))]) : fresh);
      return res.ok ? res : saved || res;
    })());
  } else if (url.origin === location.origin && url.pathname.startsWith(postageRoot.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(POSTAGE_CACHE), saved = await cache.match(req);
      if (saved) return saved;
      const res = await fetch(req);
      // Storage can be full, and a stamp that can't be saved is still a stamp. The one it replaces goes.
      if (res.ok) { const copy = res.clone(); e.waitUntil(cache.delete(req, { ignoreSearch: true }).then(() => cache.put(req, copy)).catch(() => {})); }
      return res;
    })());
  } else if (isPrecachedAsset) {
    // The fast path, and the reason this worker exists. Everything in ASSETS was fetched fresh
    // at install time and is keyed to this CACHE version, so there is nothing to revalidate:
    // hand it straight over. No network, no round trip, no waiting on GitHub Pages before the
    // notebook can be drawn. Freshness is the version string's job, not this branch's.
    e.respondWith(cacheFirst(req));
  } else if (url.origin === location.origin) {
    // Everything not precached: guest catalogues, and any HTML page that fetches itself. Network
    // first, then fall back to the exact cached request. An uncached navigation that is not the
    // root or a known panel route gets the real 404 page, never the game shell.
    // `cache: "reload"` makes the SW's own fetch BYPASS the browser HTTP cache: without it,
    // GitHub Pages' max-age means fetch() can return a stale file and "network-first" silently
    // behaves like "HTTP-cache-first" after a deploy.
    e.respondWith(
      fetch(req, { cache: "reload" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((hit) => hit || (req.mode === "navigate" ? caches.match("404.html") : Response.error()))
        )
    );
  } else {
    // cross-origin (fonts): cache-first, revalidate in the background
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req)
            .then((res) => {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
              return res;
            })
            .catch(() => hit)
      )
    );
  }
});
