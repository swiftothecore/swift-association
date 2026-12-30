// Lift one top-level function out of a source file's text and run it against a stand-in for the
// module around it. Everything the function names that the test does not supply is a "blackhole":
// callable, indexable, assignable and coercible to an empty string, so the parts of a function
// the test is not about (DOM writes, renders, sounds) run without each one being stubbed by hand.
// Values the test passes in `env` are real, and every assignment the function makes to a module
// variable lands back on `env`, where the test can read it.
import { readFileSync } from 'node:fs';

const read = new Map();
const sourceOf = (file) => read.get(file) || read.set(file, readFileSync(new URL(file, import.meta.url), 'utf8')).get(file);

export function liftSource(file, name) {
  const source = sourceOf(file);
  const start = source.search(new RegExp(`^(?:async )?function ${name}\\(`, 'm'));
  if (start < 0) throw new Error(`no top-level function ${name} in ${file}`);
  const end = source.indexOf('\n}\n', start);
  return source.slice(start, end + 2);
}

// A top-level `const` or `let` on its own, as the expression it is set to: a one-line helper, or a number the page goes by.
function liftValue(file, name) {
  const at = sourceOf(file).match(new RegExp(`^(?:const|let) ${name} = ([^]*?);(?=[ \\t]*(?://[^\\n]*)?\\n(?:[^\\s}]|\\n))`, 'm'));
  return at && at[1];
}

// Found once each: a test that stands the same page up twenty times would read the source through twenty times over.
const found = new Map();
function expressionOf(file, name) {
  const key = `${file} ${name}`;
  if (!found.has(key)) found.set(key, liftValue(file, name) || liftSource(file, name));
  return found.get(key);
}

const blackhole = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => '' : key === Symbol.iterator ? [][Symbol.iterator] : blackhole),
  set: () => true,
  apply: () => blackhole,
  construct: () => blackhole,
});

// The word as a label prints it, which nearly every line of the page asks for and almost no test is about.
const COMMON = { printedWord: (word) => word };

export function lift(file, names, env = {}) {
  const scope = new Proxy(env, {
    has: (target, key) => typeof key === 'string' && !(key in globalThis && !(key in target)),
    get: (target, key) => (key === Symbol.unscopables ? undefined : key in target ? target[key] : key in COMMON ? COMMON[key] : blackhole),
    set: (target, key, value) => { target[key] = value; return true; },
  });
  const list = [].concat(names);
  // As expressions, so each name is bound to its function rather than looked up through `scope`.
  const body = list.map((n) => `${JSON.stringify(n)}: (${expressionOf(file, n)})`).join(',\n');
  // eslint-disable-next-line no-new-func
  const fns = new Function('scope', `with (scope) { return {\n${body}\n}; }`)(scope);
  for (const n of list) env[n] = fns[n];
  return fns;
}
