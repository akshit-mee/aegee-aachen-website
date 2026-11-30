// Checks that every internal link/image in the built site (_site) points to an
// existing file. Run with: npm run check   (after npm run build)
import fs from "node:fs";
import path from "node:path";

const ROOT = process.env.SITE_DIR || "_site";
// When built for the GitHub Pages preview, links start with the prefix (e.g. /aegee-aachen-website/)
const PREFIX = (process.env.PATH_PREFIX || "/").replace(/\/?$/, "/");
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".html")) files.push(p);
  }
})(ROOT);

const exists = (url) => {
  const clean = decodeURI(url.split(/[?#]/)[0]);
  const p = path.join(ROOT, clean);
  if (clean.endsWith("/")) return fs.existsSync(path.join(p, "index.html"));
  return fs.existsSync(p);
};

const ids = new Map(); // file -> Set of ids
const idsOf = (file) => {
  if (!ids.has(file)) {
    const html = fs.readFileSync(file, "utf8");
    ids.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return ids.get(file);
};

let broken = 0;
for (const file of files) {
  const html = fs.readFileSync(file, "utf8");
  const pageUrl = "/" + path.relative(ROOT, file).replace(/index\.html$/, "");
  for (const [, attr, url] of html.matchAll(/\s(href|src|srcset)="([^"]+)"/g)) {
    for (const u of attr === "srcset" ? url.split(",").map((s) => s.trim().split(" ")[0]) : [url]) {
      if (/^(https?:|mailto:|tel:|data:)/.test(u) || u === "#") continue;
      let [p, hash] = u.split("#");
      if (PREFIX !== "/" && p.startsWith(PREFIX)) p = "/" + p.slice(PREFIX.length);
      const target = p === "" ? pageUrl : p.startsWith("/") ? p : path.posix.join(pageUrl, p);
      if (!exists(target)) {
        console.error(`✗ ${file}: ${u}`);
        broken++;
      } else if (hash) {
        const tf = path.join(ROOT, decodeURI(target.split("?")[0]), target.endsWith("/") ? "index.html" : "");
        if (tf.endsWith(".html") && !idsOf(tf).has(hash)) {
          console.error(`✗ ${file}: ${u} (anchor #${hash} not found)`);
          broken++;
        }
      }
    }
  }
}
console.log(`${files.length} pages checked, ${broken} broken internal link(s).`);
process.exit(broken ? 1 : 0);
