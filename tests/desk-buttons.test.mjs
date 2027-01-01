// The desk buttons on a tablet: from 561px to 899px wide they stand up the side of the page instead of
// running across it, on the desk from 764px and half on the page's blank margin below that. This works
// the rule's own numbers at every one of those widths.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
const open = "@media (min-width: 561px) and (max-width: 899px) {";
const at = css.indexOf(open);
const band = css.slice(at, css.indexOf("\n  }", at));
const num = (re) => { const m = band.match(re); assert.ok(m, String(re)); return m.slice(1).map(Number); };

// js/scrollbar.js floats a scrollbar over the desk where the computer always shows one: 11px or 12px
// wide in the browsers that follow ink.css, up to 17px in one that does not.
for (const bar of [0, 11, 12, 15, 17]) {
  test(`each button clears the page and the window's edge at every width, scrollbar ${bar}px`, () => {
    assert.ok(at > 0 && css.indexOf(open, at + 1) < 0, "one band, and only one");
    const [least, page, share, half, most] = num(/right: clamp\(max\((\d+)px, var\(--page-scroll-width, 0px\)\), \(100vw - (\d+)px\) \/ (\d+) - (\d+)px, (\d+)px\)/);
    const [full, sheet, clear] = num(/--side: min\((\d+)px, \(100vw - (\d+)px\) \/ 2 - var\(--page-scroll-width, 0px\) - (\d+)px\);\s*width: var\(--side\); height: var\(--side\);/);
    assert.equal(full, 44);
    assert.equal(sheet, page);
    assert.match(css, new RegExp(`\\.app \\{ width: 100%; max-width: ${page}px;`));
    for (let w = 764; w <= 899; w++) {
      const side = Math.min(full, (w - page) / 2 - bar - clear);
      // clamp(): the floor wins, so a wide scrollbar pushes past the usual 14px.
      const right = Math.max(least, bar, Math.min((w - page) / share - half, most));
      const gap = (w - page) / 2 - right - side;
      const where = `${w}px: a ${side}px button, ${right}px from the edge, ${gap}px from the page`;
      assert.ok(right >= Math.max(4, bar) && gap >= (bar ? clear : 4), where);
      // Only a mouse has that scrollbar, so only a mouse ever gets less than a finger's 44px.
      assert.ok(bar ? side >= 32 : side === 44, where);
    }
  });
}

const narrow = css.slice(css.indexOf("@media (min-width: 561px) and (max-width: 763px) {"));
for (const bar of [0, 11, 12, 15, 17]) {
  test(`below 764px each button keeps off the writing, scrollbar ${bar}px`, () => {
    const m = narrow.match(/--side: min\((\d+)px, max\((\d+)px, \(100vw - (\d+)px\) \/ 2\) - max\((\d+)px, var\(--page-scroll-width, 0px\)\) - (\d+)px\)/);
    assert.ok(m);
    const [full, strip, column, least, clear] = m.slice(1).map(Number);
    for (let w = 561; w <= 763; w++) {
      const right = Math.max(least, bar);
      const side = Math.min(full, Math.max(strip, (w - column) / 2) - right - clear);
      // The page: 18px of desk beside it, 660px at its widest, and a 30px margin down its right side.
      const writing = w - Math.max(18, (w - 660) / 2) - 30;
      assert.ok(w - right - side - writing >= clear, `${w}px: a ${side}px button`);
      assert.ok(side >= (bar ? 28 : 42), `${w}px: a ${side}px button`);
    }
  });
}

const rule = (sel) => { const m = css.match(new RegExp(`(?:^|\\n)\\s*${sel.replace(/[.[\]()*]/g, "\\$&")} \\{([^}]*)\\}`)); assert.ok(m, sel); return m[1]; };
// The seats, worked out as the stylesheet does: gear, sound, night, weather, jar.
function seats({ night, weather }) {
  assert.match(rule(":root[data-theme-auto]"), /--day-switch: 0;/);
  const at = (sel) => { const v = rule(sel).match(/--seat: ([^;]+);/)[1]; return new Function(`return ${v.replace("calc", "").replace("var(--day-switch, 1)", night ? 1 : 0)}`)(); };
  return { sound: at(".sound-gear"), ...(night && { night: at(".night-gear") }), ...(weather && { weather: at(".weather-gear, .keepsakes-gear") }),
    jar: at(weather ? "body[data-weather] .keepsakes-gear" : ".weather-gear, .keepsakes-gear") };
}

test("the buttons sit next to each other with no gap, whichever of them are on the desk", () => {
  for (const night of [true, false]) for (const weather of [true, false]) {
    const order = Object.values(seats({ night, weather }));
    assert.deepEqual(order, order.map((_, i) => i + 1), JSON.stringify({ night, weather }));
  }
});

test("five buttons stand clear of each other up the side of the page", () => {
  const [foot, step] = num(/bottom: calc\(max\((\d+)px, env\(safe-area-inset-bottom, 0px\)\) \+ var\(--seat, 0\) \* (\d+)px\)/);
  assert.ok(step >= 44 + 8);
  // Not a phone on its side, which keeps the gear alone: the shortest thing with this column is a small window.
  assert.ok(480 - (foot + 4 * step + 44) > 120, "the top one stays under the masthead");
});

test("five in a row clear the wordmark and the page", () => {
  const m = css.match(/@media \(min-width: (\d+)px\) and \(max-width: (\d+)px\) \{\s*body\[data-weather\] \.settings-gear \{ top: 20px; right: calc\(14px \+ var\(--seat, 0\) \* (\d+)px\); width: (\d+)px;/);
  assert.ok(m);
  const [from, to, step, size] = m.slice(1).map(Number), word = 452, page = 660;   // the wordmark's width on a computer, and the notebook's
  const clear = (w, left) => left > (w + word) / 2 + 12 && left > (w + page) / 2;
  assert.ok(clear(from, from - (14 + 4 * step + size)), "the small row, in the narrowest window that has one");
  assert.ok(clear(to + 1, to + 1 - (22 + 4 * 50 + 42)), "and the full row, in the narrowest of its own");
  assert.match(css, new RegExp(`max-width: ${from - 1}px\\) \\{\\s*body\\[data-weather\\] \\.settings-gear \\{ top: auto;`), "and under that they stand in a column");
});

test("the row reads the same seats, 50px apart", () => {
  assert.match(css, /\.settings-gear \{\s*position: fixed; top: 14px; right: calc\(var\(--rail, 14px\) \+ var\(--seat, 0\) \* 50px\);/);
  assert.ok(at > css.indexOf("right: calc(var(--rail, 14px)"), "the column comes after the row, which weighs the same");
});

test("on System the day and night switch is not on the desk, from the first frame", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8"), app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(css, /:root\[data-theme-auto\] \.night-gear \{ display: none; \}/);
  assert.match(app, /toggleAttribute\("data-theme-auto", settings\.theme === "system"\)/);
  const boot = html.slice(html.indexOf("// Set the theme before first paint")).match(/\(function \(\) \{[^]*?\}\)\(\);/)[0];
  for (const [theme, auto] of [["light", false], ["dark", false], ["system", true], [undefined, false]]) {
    const set = {};
    new Function("localStorage", "document", "window", boot)({ getItem: () => theme && JSON.stringify({ theme }) },
      { documentElement: { setAttribute: (k, v) => { set[k] = v; } }, querySelector: () => null }, { matchMedia: () => ({ matches: true }) });
    assert.equal("data-theme-auto" in set, auto, String(theme));
    assert.equal(set["data-theme"], theme === "dark" || theme === "system" ? "dark" : "light");
  }
});
