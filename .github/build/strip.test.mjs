import test from "node:test";
import assert from "node:assert/strict";
import { stripCSS, stripHTML, stripJS } from "./strip.mjs";

test("things that only look like comments are left alone", () => {
  const js = 'const a = "http://x.y", b = `/* ${a} // */ <!-- -->`, c = /\\/\\*[/*]/g;';
  assert.equal(stripJS(js), js);
  const css = '.a { background: url(//x.y/*.png); content: "/* hi */"; }';
  assert.equal(stripCSS(css), css);
  const html = '<!DOCTYPE html><html><head></head><body><p title="<!-- a -->">b</p></body></html>';
  assert.equal(stripHTML(html), html);
});

test("code keeps its line numbers", () => {
  assert.equal(stripJS("/* one\n   two */\nlet a; // three\nlet b;"), "\n\nlet a;\nlet b;");
  assert.equal(stripCSS("/* one\n   two */\n.a { color: red; } /* three */\n"), "\n\n.a { color: red; }\n");
});

test("a comment inside a template's expression goes and the template's own text stays", () => {
  assert.equal(stripJS("`// ${a /* b */} /* c */`"), "`// ${a } /* c */`");
});

test("taking a comment out never joins or parts its neighbours", () => {
  assert.equal(stripJS("let/**/a"), "let a");
  assert.equal(stripJS("function f() { return/*\n*/1 }"), "function f() { return\n1 }");
  assert.equal(stripCSS(".a/* x */.b {}"), ".a/**/.b {}");
  assert.match(stripHTML("<body><b>a</b><!--\n--><b>c</b></body>"), /<b>a<\/b><b>c<\/b>/);
});

test("comments inside a page's scripts and styles go too, and data blocks are left alone", () => {
  const out = stripHTML('<body><script>a(); // b\n</script><style>i { top: 0 } /* c */</style><script type="application/ld+json">{"u":"http://x"}</script></body>');
  assert.equal(out, '<body><script>a();\n</script><style>i { top: 0 }</style><script type="application/ld+json">{"u":"http://x"}</script></body>');
});

test("a licence notice stays", () => {
  assert.equal(stripJS("/*! MIT, someone */\nlet a;"), "/*! MIT, someone */\nlet a;");
});
