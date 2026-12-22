// Copies the site into a folder with the comments taken out, ready for GitHub Pages.
//
//   node .github/build/strip.mjs [out]      (default: _site)
//
// Comments are the ONLY thing removed. Nothing is minified, renamed or reprinted: the code that
// ships is the code in the repo, character for character, with holes where the comments were.
// The line breaks inside a comment stay behind, so a line number in an error from the live site
// is the same line number here and there is no source map to keep. Runs of blank lines cost
// next to nothing once gzipped.
//
// Each file is read by a real parser and then checked: the stripped copy has to give back the
// same tokens on the same lines (JS and CSS) or the same document (HTML). A file that doesn't
// stops the build, and the site that is already up stays up.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import * as acorn from "acorn";
import { parse } from "parse5";
import { tokenize, TokenType } from "@csstools/css-tokenizer";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

// Tracked, but no part of the site.
const SKIP = /^(\.|tests\/|scripts\/)/;

// A licence notice has to travel with the code it covers.
const KEEP = /^\/[*/]!|@license|@preserve|SPDX-License|copyright/i;

const newlines = (s) => s.replace(/[^\n]/g, "");

/* Cut the comments out of `src`, leaving their line breaks. `joint` says what to put where a
   comment had code hard up against both sides and was all that held the two apart. */
function cut(src, comments, joint) {
  let out = "", at = 0;
  for (const [start, end] of comments) {
    const gap = newlines(src.slice(start, end));
    const tight = /\S/.test(src[start - 1] ?? " ") && /\S/.test(src[end] ?? " ");
    const before = src.slice(at, start);
    const endsLine = gap || (src[end] ?? "\n") === "\n";
    out += endsLine && !tight ? before.replace(/[ \t]+$/, "") : before;
    out += tight ? joint(gap) : gap;
    at = end;
  }
  return out + src.slice(at);
}

function same(a, b, name) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++)
    if (a[i] !== b[i]) throw new Error(`${name}: stripping changed the code at piece ${i}\n  was ${a[i]}\n  now ${b[i]}`);
}

function readJS(src, sourceType) {
  const comments = [], tokens = [];
  acorn.parse(src, {
    ecmaVersion: "latest", sourceType, locations: true,
    onComment: (_block, _text, start, end) => comments.push([start, end]),
    onToken: (t) => tokens.push(`${t.loc.start.line} ${t.type.label} ${src.slice(t.start, t.end)}`),
  });
  return { comments, tokens };
}

export function stripJS(src, name = "script", sourceType = "module") {
  const was = readJS(src, sourceType);
  const out = cut(src, was.comments.filter(([s, e]) => !KEEP.test(src.slice(s, e))), (gap) => gap || " ");
  same(was.tokens, readJS(out, sourceType).tokens, name);
  return out;
}

function readCSS(src) {
  const comments = [], tokens = [];
  let line = 1, space = false;
  for (const [type, raw, start, end] of tokenize({ css: src })) {
    if (type === TokenType.Comment) comments.push([start, end + 1]);
    else if (type === TokenType.Whitespace) space = true;
    else if (type !== TokenType.EOF) {
      // Whether there was a space matters (".a .b" is not ".a.b"); how much of one does not.
      tokens.push(`${line} ${space ? "_" : ""}${type} ${raw}`);
      space = false;
    }
    if (type !== TokenType.EOF) line += newlines(raw).length;
  }
  return { comments, tokens };
}

export function stripCSS(src, name = "style") {
  const was = readCSS(src);
  // A space can mean something in CSS, so the joint is an empty comment instead.
  const out = cut(src, was.comments.filter(([s, e]) => !KEEP.test(src.slice(s, e))), (gap) => `/*${gap}*/`);
  same(was.tokens, readCSS(out).tokens, name);
  return out;
}

const isScript = (n) => {
  const type = n.attrs.find((a) => a.name === "type")?.value ?? "";
  if (type === "module") return "module";
  return /^(|text\/javascript|application\/javascript)$/.test(type) ? "script" : null;
};

/* The document with its comments ignored: tags, attributes, and text with its spacing evened out.
   Script and style bodies are left to their own checks. */
function readHTML(src) {
  const comments = [], bodies = [], shape = [];
  let text = null;
  const flush = () => { if (text !== null) shape.push(`text ${text.replace(/\s+/g, " ")}`); text = null; };
  (function walk(node) {
    if (node.nodeName === "#comment") {
      const { startOffset, endOffset } = node.sourceCodeLocation;
      comments.push([startOffset, endOffset]);
      return;
    }
    if (node.nodeName === "#text") {
      const parent = node.parentNode;
      if (parent.tagName === "script" || parent.tagName === "style") {
        const { startOffset, endOffset } = node.sourceCodeLocation;
        bodies.push({ parent, startOffset, endOffset });
      } else text = (text ?? "") + node.value;
      return;
    }
    flush();
    shape.push(`<${node.nodeName} ${JSON.stringify((node.attrs || []).map((a) => [a.name, a.value]))}`);
    for (const child of [...(node.childNodes || []), ...(node.content ? [node.content] : [])]) walk(child);
    flush();
    shape.push(`/${node.nodeName}`);
  })(parse(src, { sourceCodeLocationInfo: true }));
  return { comments, bodies, shape };
}

export function stripHTML(src, name = "page") {
  const was = readHTML(src);
  let out = "", at = 0;
  for (const { parent, startOffset, endOffset } of was.bodies) {
    const body = src.slice(startOffset, endOffset), where = `${name} <${parent.tagName}>`;
    const kind = parent.tagName === "style" ? "style" : isScript(parent);
    out += src.slice(at, startOffset);
    out += !kind ? body : kind === "style" ? stripCSS(body, where) : stripJS(body, where, kind);
    at = endOffset;
  }
  out += src.slice(at);
  // Tags with only a comment between them must close up with no gap, or a space would show.
  out = cut(out, readHTML(out).comments, () => "");
  same(was.shape, readHTML(out).shape, name);
  return out;
}

export function stripSVG(src) {
  return src.includes("<![CDATA[") ? src : src.replace(/<!--[\s\S]*?-->/g, "");
}

const STRIP = {
  // Everything is a module except the service worker, which is registered as a classic script.
  ".js": (src, name) => stripJS(src, name, name === "sw.js" ? "script" : "module"),
  ".mjs": stripJS,
  ".css": stripCSS,
  ".html": stripHTML,
  ".svg": stripSVG,
};

function build(out) {
  if (existsSync(out)) {
    if (!existsSync(join(out, ".built-by-strip"))) throw new Error(`${out} exists and isn't a build. Not touching it.`);
    rmSync(out, { recursive: true });
  }
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, ".built-by-strip"), "");
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
    .split("\0").filter((f) => f && !SKIP.test(f));
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  let before = 0, after = 0;
  for (const file of files) {
    const to = join(out, file);
    mkdirSync(dirname(to), { recursive: true });
    const strip = STRIP[extname(file)];
    if (!strip) { cpSync(join(ROOT, file), to); continue; }
    const src = readFileSync(join(ROOT, file), "utf8");
    const slim = strip(src, file);
    writeFileSync(to, slim);
    const a = gzipSync(src).length, b = gzipSync(slim).length;
    before += a; after += b;
    if (a - b > 10240) console.log(`${file}: ${kb(a)} to ${kb(b)} gzipped`);
  }
  console.log(`${files.length} files. Code and pages: ${kb(before)} to ${kb(after)} gzipped.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) build(resolve(process.argv[2] || join(ROOT, "_site")));
