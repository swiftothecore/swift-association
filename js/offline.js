// Installation and offline storage are independent of live game state.
let installPrompt = null;
let refreshSettings = () => {};
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  refreshSettings();
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  refreshSettings();
  keepStorage();
});
// A phone short of room clears whole sites away, the ones it was not asked to keep first. A notebook on
// the home screen asks. Only there: the browsers that grant it do so silently, and the one that
// puts the question to the player has been told by then that they mean to keep it.
function keepStorage() {
  try { navigator.storage?.persist?.().catch(() => {}); } catch (_) { /* not in this browser */ }
}
if (window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true) keepStorage();
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", () => refreshSettings());
  navigator.serviceWorker.ready.then(() => refreshSettings());
}

// The notebook opened from its own icon, not in a browser's window.
export function installedCopy() {
  return !!window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
}
// An iPhone, an iPad, or an iPod, whatever the browser. An iPad calls itself a Mac, and no Mac has a touch screen.
export function onIPhone() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
// Safari itself, on a phone, a tablet, or a Mac. It deletes what a site has stored once Safari has been
// used on seven days with no tap or key on that site, and leaves installed copies alone
// (webkit.org/tracking-prevention). The other browsers on an iPhone run on the same engine, but whether
// they do the same is not written down anywhere, so they are not counted.
export function inSafari() {
  const ua = navigator.userAgent;
  return /Apple/.test(navigator.vendor) && /Version\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|Ddg\//.test(ua) && !installedCopy();
}

export function readOfflineStatus() {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return Promise.resolve(null);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (value) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(value);
    };
    const timeout = setTimeout(() => finish(null), 3000);
    channel.port1.onmessage = (event) => finish(event.data);
    try { worker.postMessage({ type: "offline-status" }, [channel.port2]); }
    catch (_) { finish(null); }
  });
}

// An iPhone keeps a home screen copy's storage apart from the browser's, so the copy opens on an empty
// notebook. Nowhere else does: an Android or a computer's installed copy shares the browser's.
function homeScreenNoteHTML() {
  if (!onIPhone() || installedCopy()) return "";
  return `<p class="set-note">A copy on your home screen is one Safari won’t clear. Choose Share, then Add to Home Screen (it can hide under View More). <b>It&nbsp;opens&nbsp;empty</b>, so export a backup here first, then import it there.</p>`;
}

export function offlineSettingsHTML() {
  return `<p class="set-note" id="offlineStatus" role="status">${said}</p>` +
    `<div class="set-actions" id="offlineStamps" hidden><button type="button" class="date-stamp" id="offlineCheck" hidden>check again<small id="offlineChecked">checking</small></button>` +
    `<button type="button" class="date-stamp" id="installNotebook" hidden>keep it close<small>${window.matchMedia?.("(hover: none)").matches ? "add to home screen" : "install as an app"}</small></button></div>` +
    homeScreenNoteHTML();
}

// What it said last, so a sheet drawn again under a press does not blink through "Checking".
let said = "Checking the offline copy…";
const listed = (names) => names.length < 3 ? names.join(" and ") : names.slice(0, -1).join(", ") + ", and " + names.at(-1);

// `clock` writes a time of day the way the player has asked for it.
export function mountOfflineSettings(body, guests, clock) {
  const status = body.querySelector("#offlineStatus");
  const check = body.querySelector("#offlineCheck");
  const stamps = body.querySelector("#offlineStamps");
  const install = body.querySelector("#installNotebook");
  if (!status || !install) return;
  let request = 0;
  // A control that goes while the keyboard is on it hands it to the divider, which is always there.
  const toDivider = (from) => { if (document.activeElement === from) document.getElementById("set-tab-data")?.focus({ preventScroll: true }); };
  const show = () => {
    install.hidden = !installPrompt || installedCopy();
    stamps.hidden = install.hidden && check.hidden;
  };
  const refresh = async (pressed = false) => {
    if (!status.isConnected) return;
    const current = ++request, checked = body.querySelector("#offlineChecked");
    show();
    // The answer is back in a blink. Held for a moment, or a press that finds nothing new shows nothing at all.
    if (pressed) checked.textContent = "checking";
    const [result] = await Promise.all([readOfflineStatus(), pressed && new Promise((done) => setTimeout(done, 700))]);
    if (!status.isConnected || current !== request) return;
    checked.textContent = `last · ${clock(new Date())}`;
    const files = new Set(result?.guests || []);
    const saved = guests.filter((guest) => files.has(new URL(guest.file, document.baseURI).href));
    // Nothing to check once it is all here, nor where the browser cannot keep it.
    const ready = !!result?.ready, able = "serviceWorker" in navigator;
    if (ready || !able) toDivider(check);
    check.hidden = ready || !able;
    said = ready
      ? "The game and the lyric search are saved on this device, and work with no connection. Each guest artist is saved the first time you open them." +
        (saved.length ? ` Saved so far: ${listed(saved.map((guest) => guest.name))}.` : "")
      : able ? "Still saving the game for offline play. Stay online a little longer."
      : "This browser can’t save the game for offline play.";
    status.textContent = said;
    show();
  };
  refreshSettings = refresh;
  // A download that broke off is only tried again when the page next loads, so "check again" also
  // asks for it, and picks up where it stopped.
  check.addEventListener("click", async () => {
    await refresh(true);
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
    if (navigator.serviceWorker && !reg?.active && !reg?.installing) navigator.serviceWorker.register("sw.js").catch(() => {});
  });
  install.addEventListener("click", async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    // The button goes with its own press.
    toDivider(install);
    install.hidden = true;
    try { await prompt.prompt(); await prompt.userChoice; }
    catch (_) { /* The browser menu remains available if the native prompt is unavailable. */ }
    refresh();
  });
  refresh();
}
