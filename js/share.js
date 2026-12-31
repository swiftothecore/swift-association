// Sharing: the one place that knows how to get something out of the notebook and into
// someone else's hands. The searcher's deep link and the bonus shelf's go through shareOrCopy; the game's
// daily tag deliberately calls copyToClipboard alone, because pressing the tag is a
// single deliberate gesture and an OS sheet on top of it is just a modal to dismiss.
//
// Two paths, in order of preference:
//  1. navigator.share(): hands the payload to the OS share sheet (Messages, WhatsApp,
//     AirDrop…). Mobile Safari/Chrome and desktop Chrome/Edge have it; desktop Firefox
//     does not, which is why the clipboard path below is a peer and not a legacy relic.
//  2. the clipboard: what we always did, kept intact for everywhere the sheet isn't.
//
// Callers ask canShare() at render time to word their button honestly ("Share" vs "Copy"),
// then call shareOrCopy() and switch on the outcome. Nobody calls navigator.share directly.

// The canonical public address. Deliberately NOT location.origin: a result shared from
// localhost or a Pages preview should still send people somewhere real.
export const SITE_URL = "https://swiftassociation.com";

// Told the words of everything that leaves here, once it has really gone.
let heard = null;
export const whenSent = (fn) => { heard = fn; };
const gone = (words) => { try { heard?.(words || ""); } catch (e) { /* it has gone all the same */ } };

// Does this browser really have the sheet?
const hasNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

// Is the OS share sheet available at all? Cheap and synchronous, so it's safe to call
// while building markup.
export function canShare() {
  return hasNativeShare();
}

// Can this device hand over a PICTURE? A phone or a tablet only: a computer's own sheet is a poorer way to do what
// copying already does there. Synchronous, so a button can be worded by it.
export function canSharePictures() {
  try {
    return hasNativeShare() && matchMedia("(pointer: coarse)").matches && typeof navigator.canShare === "function"
      && navigator.canShare({ files: [new File([""], "picture.png", { type: "image/png" })] });
  } catch (e) { return false; }
}

// Hand a picture to the sheet: "shared", "cancelled" (closed without choosing), or "failed". A phone lets a page open
// the sheet only for a moment after the press, so the picture has to be nearly ready by then; "failed" is the caller's
// word to save it instead. `words` go with it, a link in them, wherever the phone takes the two together.
export async function sharePicture(png, filename, words = "") {
  const files = [new File([png], filename, { type: "image/png" })];
  try {
    const both = words && navigator.canShare?.({ files, text: words });
    await navigator.share(both ? { files, text: words } : { files });
    if (both) gone(words);
    return "shared";
  } catch (e) {
    // One that said it takes both and then would not says so before its sheet comes up, so the press still stands.
    if (words && e && e.name === "TypeError") return sharePicture(png, filename);
    return e && (e.name === "AbortError" || e.name === "InvalidStateError") ? "cancelled" : "failed";
  }
}

// Copy text to the clipboard, preferring the async Clipboard API and falling back to a
// hidden-textarea execCommand for older browsers / non-secure contexts. Returns success.
export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      gone(text);
      return true;
    }
  } catch (e) { /* fall through to the legacy path */ }
  let ta;
  try {
    ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    if (ok) gone(text);
    return ok;
  } catch (e) { return false; }
  finally { if (ta) ta.remove(); }
}

// Share `{title, text, url}` via the OS sheet, falling back to copying `copyText`
// (default: text and url on separate lines; pass it explicitly when the clipboard
// wants something different from the sheet, e.g. a bare link).
//
// Returns one of:
//   "shared":    handed off to the share sheet
//   "copied":    no sheet (or it declined the payload); the clipboard has it
//   "cancelled": the user dismissed the sheet without picking a target
//   "failed":    neither path worked
//
// "cancelled" is the important one: dismissing the sheet is a normal, frequent outcome
// that rejects with AbortError, and a caller that lumps it in with success will cheerfully
// claim "Shared!" when nothing was sent. Every caller must handle it separately.
//
// MUST be called directly from a user gesture; browsers reject share() otherwise, so
// don't await anything slow between the click and this call.
export async function shareOrCopy({ title, text, url, copyText } = {}) {
  const payload = {};
  if (title) payload.title = title;
  if (text) payload.text = text;
  if (url) payload.url = url;

  // canShare(data) is the payload-level check (a browser can have share() but refuse
  // these fields); when it's absent, the try/catch below is the safety net.
  const shareable = canShare() && hasNativeShare()
    && (!navigator.canShare || navigator.canShare(payload));
  if (shareable) {
    try {
      await navigator.share(payload);
      gone([text, url].filter(Boolean).join("\n"));
      return "shared";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancelled";
      // A second tap while the first one's sheet is still coming up. That sheet is the answer.
      if (e && e.name === "InvalidStateError") return "cancelled";
      // Anything else (permission, an unsupported target, a platform quirk) is a real
      // failure of the sheet, not of sharing. The clipboard can still do the job.
    }
  }

  const fallback = copyText != null ? copyText : [text, url].filter(Boolean).join("\n");
  return (await copyToClipboard(fallback)) ? "copied" : "failed";
}
