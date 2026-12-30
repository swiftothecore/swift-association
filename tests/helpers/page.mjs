// Just enough of a page to press: markup read into elements that can be asked for by a selector, listened to, and
// focused. For the parts of the game that draw a whole sheet and then wire it, where a stand-in for each element would
// only repeat what the code says. It has no layout, so every size on it is nothing.
const VOID = new Set(["img", "input", "br", "hr", "use", "path", "circle", "rect"]);
const said = (s) => s.replace(/&(quot|#39|lt|gt|amp);/g, (_, n) => ({ quot: '"', "#39": "'", lt: "<", gt: ">", amp: "&" }[n]));
const dashed = (k) => "data-" + k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

// Splits on `mark` wherever it stands outside brackets. The same few selectors are asked of every element there is, so each is cut once.
const cuts = new Map();
function split(sel, mark) {
  const key = mark.source + sel;
  if (!cuts.has(key)) cuts.set(key, cut(sel, mark));
  return cuts.get(key);
}
function cut(sel, mark) {
  const out = [""]; let deep = 0;
  for (const c of sel) { deep += "([".includes(c) ? 1 : ")]".includes(c) ? -1 : 0; if (!deep && mark.test(c)) out.push(""); else out[out.length - 1] += c; }
  return out.map((s) => s.trim()).filter(Boolean);
}
// Tags, ids, classes, attributes, :focus, :not(), and :is(), one inside another, and commas. Anything else is an error, not a miss.
function fits(el, sel) {
  return split(sel, /,/).some((one) => {
    const parts = split(one.replace(/\s*>\s*/g, " > "), /\s/);
    const from = (at, i) => {
      if (!simple(at, parts[i])) return false;
      if (!i) return true;
      if (parts[i - 1] === ">") return !!at.parentElement && from(at.parentElement, i - 2);
      for (let up = at.parentElement; up; up = up.parentElement) if (from(up, i - 1)) return true;
      return false;
    };
    return from(el, parts.length - 1);
  });
}
function simple(el, sel) {
  for (let s = sel, m; s; s = s.slice(m[0].length)) {
    if ((m = /^:(not|is)\(((?:[^()]|\([^()]*\))*)\)/.exec(s))) { if (fits(el, m[2]) === (m[1] === "not")) return false; }
    else if ((m = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(s))) { if (!el.hasAttribute(m[1]) || (m[2] !== undefined && el.getAttribute(m[1]) !== m[2])) return false; }
    else if ((m = /^:focus(-visible)?/.exec(s))) { if (el.page.document.activeElement !== el) return false; }
    else if ((m = /^\.([\w-]+)/.exec(s))) { if (!el.classList.contains(m[1])) return false; }
    else if ((m = /^#([\w-]+)/.exec(s))) { if (el.id !== m[1]) return false; }
    else if ((m = /^[a-zA-Z][\w-]*/.exec(s))) { if (el.tag !== m[0].toLowerCase()) return false; }
    else throw new Error("the stand-in page cannot read " + s);
  }
  return true;
}

class Text { constructor(text) { this.textContent = text; } remove() { drop(this); } }
const drop = (n) => { const up = n.parentElement; if (up) up.childNodes.splice(up.childNodes.indexOf(n), 1); n.parentElement = null; };

class Element {
  constructor(page, tag) {
    Object.assign(this, { page, tag, attrs: new Map(), childNodes: [], parentElement: null, heard: [], scrollTop: 0, offsetWidth: 0, offsetHeight: 0, offsetLeft: 0, offsetTop: 0, clientHeight: 0, clientWidth: 0 });
    const el = this, words = () => (el.getAttribute("class") || "").split(/\s+/).filter(Boolean), write = (all) => el.setAttribute("class", [...new Set(all)].join(" "));
    this.classList = { [Symbol.iterator]: () => words()[Symbol.iterator](), contains: (c) => words().includes(c), add: (...c) => write([...words(), ...c]), remove: (...c) => write(words().filter((x) => !c.includes(x))),
      toggle: (c, on = !words().includes(c)) => { el.classList[on ? "add" : "remove"](c); return on; } };
    this.dataset = new Proxy({}, { get: (_, k) => el.getAttribute(dashed(k)) ?? undefined, set: (_, k, v) => { el.setAttribute(dashed(k), v); return true; }, has: (_, k) => el.hasAttribute(dashed(k)), deleteProperty: (_, k) => { el.removeAttribute(dashed(k)); return true; } });
    const rules = () => new Map(split(el.getAttribute("style") || "", /;/).map((r) => [r.slice(0, r.indexOf(":")).trim(), r.slice(r.indexOf(":") + 1).trim()]));
    this.style = { getPropertyValue: (k) => rules().get(k) || "", setProperty: (k, v) => el.setAttribute("style", [...rules().set(k, String(v))].map((r) => r.join(":")).join(";")) };
  }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  hasAttribute(k) { return this.attrs.has(k); }
  removeAttribute(k) { this.attrs.delete(k); }
  getAttributeNames() { return [...this.attrs.keys()]; }
  get attributes() { return [...this.attrs].map(([name, value]) => ({ name, value })); }
  get id() { return this.getAttribute("id") || ""; }
  get className() { return this.getAttribute("class") || ""; }
  set className(v) { this.setAttribute("class", v); }
  get title() { return this.getAttribute("title") || ""; }
  set title(v) { this.setAttribute("title", v); }
  get tabIndex() { return this.hasAttribute("tabindex") ? +this.getAttribute("tabindex") : this.tag === "button" ? 0 : -1; }
  set tabIndex(v) { this.setAttribute("tabindex", v); }
  get children() { return this.childNodes.filter((n) => n instanceof Element); }
  get content() { return this; }   // a template's
  get isConnected() { return this.page.root.contains(this); }
  get textContent() { return this.childNodes.map((n) => n.textContent).join(""); }
  set textContent(v) { this.replaceChildren(new Text(String(v))); }
  set innerHTML(html) { this.replaceChildren(...this.page.read(String(html))); }
  append(...all) { for (const n of all) { drop(n); n.parentElement = this; this.childNodes.push(n); } }
  replaceChildren(...all) { for (const n of [...this.childNodes]) n.remove(); this.append(...all); }
  insertAdjacentHTML(where, html) {
    const made = this.page.read(String(html)), into = where.endsWith("begin") === where.startsWith("before") ? this.parentElement : this;
    const at = { beforebegin: () => into.childNodes.indexOf(this), afterbegin: () => 0, beforeend: () => into.childNodes.length, afterend: () => into.childNodes.indexOf(this) + 1 }[where]();
    made.forEach((n) => { n.parentElement = into; });
    into.childNodes.splice(at, 0, ...made);
  }
  remove() { if (this.contains(this.page.document.activeElement)) this.page.document.activeElement = this.page.body; drop(this); }
  contains(n) { for (; n; n = n.parentElement) if (n === this) return true; return false; }
  matches(sel) { return fits(this, sel); }
  closest(sel) { for (let n = this; n; n = n.parentElement) if (fits(n, sel)) return n; return null; }
  querySelectorAll(sel, all = []) { for (const c of this.childNodes) if (c instanceof Element) { if (fits(c, sel)) all.push(c); c.querySelectorAll(sel, all); } return all; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  addEventListener(type, fn) { this.heard.push([type, fn]); }
  removeEventListener(type, fn) { this.heard = this.heard.filter((h) => h[0] !== type || h[1] !== fn); }
  fire(type, more = {}) {
    let stopped = false;
    const e = { type, target: this, detail: 0, preventDefault() {}, stopPropagation() { stopped = true; }, ...more };
    for (let n = this; n && !stopped; n = n.parentElement) for (const [t, fn] of [...n.heard]) if (t === type) fn(e);
  }
  // A mouse's click counts itself, and one made by a key does not.
  click() { this.fire("click", { detail: 1 }); }
  press(key) { this.fire("keydown", { key }); if (this.tag === "button" && key === "Enter") this.fire("click"); }
  focus() { if (this.isConnected) { this.page.document.activeElement = this; this.fire("focusin"); } }
  getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  getClientRects() { return [this.getBoundingClientRect()]; }
  animate() { return { cancel() {} }; }
  scrollTo() { this.page.ran.push(this); }
  scrollIntoView() { this.page.ran.push(this); }
}

export function standInPage(html = "") {
  const page = {
    ran: [],   // what the sheet was sent running to
    read(text) {
      const top = new Element(page, "#top"), open = [top];
      for (const [, note, close, tag, attrs, shut, words] of text.matchAll(/(<!--[^]*?-->)|<\/([\w-]+)>|<([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
        if (note) continue;
        if (words) { open.at(-1).append(new Text(said(words))); continue; }
        if (close) { const i = open.findLastIndex((e) => e.tag === close.toLowerCase()); if (i > 0) open.length = i; continue; }
        const el = new Element(page, tag.toLowerCase());
        for (const [, k, v = ""] of attrs.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) el.setAttribute(k, said(v));
        open.at(-1).append(el);
        if (!shut && !VOID.has(el.tag)) open.push(el);
      }
      const all = [...top.childNodes];
      all.forEach(drop);
      return all;
    },
  };
  page.root = new Element(page, "html");
  page.body = new Element(page, "body");
  page.root.append(page.body);
  page.document = { body: page.body, documentElement: page.root, activeElement: page.body, hidden: false, createElement: (tag) => new Element(page, tag), addEventListener() {}, removeEventListener() {},
    contains: (n) => page.root.contains(n), querySelector: (s) => page.root.querySelector(s), querySelectorAll: (s) => page.root.querySelectorAll(s), getElementById: (id) => page.root.querySelector("#" + id) };
  page.body.innerHTML = html;
  return page;
}
