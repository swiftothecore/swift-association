// The ledger at the foot of Settings, stood up on just enough of a page to be pressed: its lines, the slip
// that opens under one, and the redraw that follows a void. The functions are app.js's own.
import { lift } from "./lift.mjs";

const APP = "../../js/app.js";
export const classes = (...on) => {
  const set = new Set(on);
  return { contains: (c) => set.has(c), add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)),
    toggle: (c, v = !set.has(c)) => (v ? set.add(c) : set.delete(c)) };
};
const shutScreens = () => new Proxy({}, { get: () => ({ classList: classes() }) });

// Everything else on the page: there, and of no interest.
const elsewhere = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? [][Symbol.iterator] : elsewhere), set: () => true, apply: () => elsewhere });

export function ledger(keys, over = {}) {
  let rows = {};
  const draw = () => {
    const env = table.env;
    env.slip = null;   // a redraw takes the open slip with it
    rows = Object.fromEntries(keys.map((key) => {
      const parts = { ".led-item": { textContent: key }, ".led-count": { textContent: table.figures[key] ?? "3 things" }, ".led-act": { textContent: "void" } };
      const attrs = {}, row = {
        dataset: { danger: key, word: key === "settings" ? "reset" : "void", asks: `${key} goes` }, classList: classes("led-row"), attrs, parts,
        setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; }, focus() {}, matches: () => false,
        querySelector: (s) => parts[s], getBoundingClientRect: () => ({ top: 0 }),
        // what the listeners in wireInput ask of whatever Enter went down on
        closest: (s) => (/\.led-row/.test(s) ? row : null),
        click: () => env.pressLedgerLine(row),
        insertAdjacentHTML: (where, html) => {
          let press = null;
          const stamp = { html, addEventListener: (type, fn) => { press = fn; }, click: () => press(), matches: () => false,
            closest: (s) => (/\.led-press/.test(s) ? stamp : null) };
          env.slip = { stamp, html, previousElementSibling: row, remove() { env.slip = null; }, scrollIntoView() {}, querySelector: () => stamp };
        },
      };
      return [key, row];
    }));
  };
  const table = {
    figures: {}, now: 5000,
    env: {
      slip: null, lastVoid: null, SLIP_SETTLE_MS: 600, performance: { now: () => table.now },
      $: (id) => (id === "ledgerSlip" ? table.env.slip : elsewhere), escapeHtml: String,
      screens: shutScreens(), settingsOverRun: () => false, renderSettingsBody: draw, ...over,
    },
    row: (key) => rows[key], get slip() { return table.env.slip; },
    wait: (ms) => { table.now += ms; },
    void(key) { rows[key].click(); table.wait(700); table.slip.stamp.click(); },
  };
  lift(APP, ["shutSlip", "openSlip", "voidLine", "pressLedgerLine", "performDanger"], table.env);
  if (over.performDanger) table.env.performDanger = over.performDanger;
  draw();
  return table;
}
