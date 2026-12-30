// GitHub Pages in miniature: /x is x.html, a folder answers with its index, anything missing gets 404.html and a 404.
// smoke.mjs opens the site through it. To look round a built site by hand:
//
//   node .github/build/pages.mjs [site] [port]      (default: _site 9990)
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg",
};
const kind = (path) => stat(path).then((s) => (s.isDirectory() ? "folder" : "file"), () => null);

// `site` may be a function, for a server whose site is swapped for the next version while it runs.
export async function servePages(site, port = 0) {
  const root = () => resolve(typeof site === "function" ? site() : site);
  const server = createServer(async (req, res) => {
    const { pathname, search } = new URL(req.url, "http://x"), SITE = root();
    let file = join(SITE, decodeURIComponent(pathname));
    if (file !== SITE && !file.startsWith(SITE + sep)) return res.writeHead(403).end();
    if (pathname.endsWith("/")) file = join(file, "index.html");
    else {
      const is = await kind(file);
      if (is !== "file" && await kind(file + ".html") === "file") file += ".html";
      else if (is === "folder") return res.writeHead(301, { location: pathname + "/" + search }).end();
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404, { "content-type": TYPES[".html"] }).end(await readFile(join(SITE, "404.html")));
    }
  });
  await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "../../_site");
  const server = await servePages(site, +process.argv[3] || 9990);
  console.log(`http://localhost:${server.address().port}`);
}
