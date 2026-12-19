// Eleventy configuration for the AEGEE-Aachen website.
// Content lives in src/_data/*.yml (edited via Pages CMS); templates in src/.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import yaml from "js-yaml";
import markdownIt from "markdown-it";
import Image from "@11ty/eleventy-img";
import { HtmlBasePlugin } from "@11ty/eleventy";

const md = markdownIt({ html: true, breaks: true, typographer: false });

// The real site lives at "/". For the GitHub Pages preview it lives under
// "/<repo-name>/" – set via the PATH_PREFIX environment variable in the workflow.
const PATH_PREFIX = process.env.PATH_PREFIX || "/";
const FA_DIR = "node_modules/@fortawesome/fontawesome-free/svgs";

export default function (eleventyConfig) {
  // ── Data: allow .yml / .yaml data files ────────────────────────────
  eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));
  // true → adds <meta name="robots" content="noindex">. Set NOINDEX=true/false to force it;
  // by default only builds under a sub-path (the github.io preview) are hidden from Google.
  eleventyConfig.addGlobalData(
    "isPreview",
    process.env.NOINDEX ? process.env.NOINDEX === "true" : PATH_PREFIX !== "/"
  );
  // Absolute site address for canonical/social links. SITE_URL (set by the GitHub Pages
  // workflow, e.g. https://aegee-aachen.de) overrides "url" from src/_data/site.yml.
  eleventyConfig.addGlobalData("siteUrlOverride", (process.env.SITE_URL || "").replace(/\/$/, ""));

  // Rewrites all root-relative links (href/src/srcset) to include PATH_PREFIX
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // ── Static files ───────────────────────────────────────────────────
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/.htaccess": ".htaccess" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });
  eleventyConfig.addWatchTarget("src/assets/css/");
  eleventyConfig.addWatchTarget("src/assets/js/");

  // ── Filters ────────────────────────────────────────────────────────
  // Pick the text for the current language from a { de, en } object.
  // Falls back to German if the translation is empty.
  const t = (value, lang = "de") => {
    if (value == null) return "";
    if (typeof value !== "object") return String(value);
    const v = value[lang];
    return v != null && String(v).trim() !== "" ? v : value.de ?? "";
  };
  eleventyConfig.addFilter("t", t);

  // Markdown → HTML (paragraphs) and inline Markdown (no <p>)
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdInline", (s) => (s ? md.renderInline(String(s)) : ""));
  // Markdown → plain text (for <meta description>)
  eleventyConfig.addFilter("plain", (s) =>
    String(s ?? "").replace(/[*_`#>\[\]]/g, "").replace(/\(([^)]*)\)/g, "").replace(/\s+/g, " ").trim()
  );

  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("initials", (name) =>
    String(name ?? "")
      .replace(/(Prof\.|Dr\.)\s*/g, "")
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .filter((_, i, a) => i === 0 || i === a.length - 1)
      .join("")
      .toUpperCase()
  );

  // Cache-busting: /assets/css/style.css?v=<hash of file>
  eleventyConfig.addFilter("versioned", (url) => {
    try {
      const file = path.join("src", url);
      const hash = crypto.createHash("md5").update(fs.readFileSync(file)).digest("hex").slice(0, 8);
      return `${url}?v=${hash}`;
    } catch {
      return url;
    }
  });

  // ── Shortcodes ─────────────────────────────────────────────────────
  // {% icon "globe" %} → inline Font Awesome (Free, CC BY 4.0) SVG
  const iconCache = new Map();
  eleventyConfig.addShortcode("icon", (name, cls = "") => {
    name = String(name || "").trim();
    if (!iconCache.has(name)) {
      let svg = "";
      for (const set of ["solid", "brands", "regular"]) {
        const file = path.join(FA_DIR, set, `${name}.svg`);
        if (fs.existsSync(file)) {
          svg = fs.readFileSync(file, "utf8").replace(/<!--.*?-->/s, "");
          break;
        }
      }
      if (!svg) console.warn(`[icon] Unknown icon "${name}" – using "star" instead.`);
      if (!svg) svg = fs.readFileSync(path.join(FA_DIR, "solid", "star.svg"), "utf8").replace(/<!--.*?-->/s, "");
      iconCache.set(name, svg);
    }
    return iconCache.get(name).replace("<svg ", `<svg class="icon ${cls}" aria-hidden="true" focusable="false" fill="currentColor" `);
  });

  // {% avatar person.photo, person.name %}
  // Resizes uploaded photos automatically (webp + original format).
  // No photo, or a missing/broken file, never breaks the build: the
  // person's initials are shown instead.
  const escapeHtml = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  eleventyConfig.addAsyncShortcode("avatar", async (src, name = "", size = 240) => {
    const img = await photo(src, escapeHtml(name), "avatar-img", size);
    if (img) return img;
    const initials = eleventyConfig.getFilter("initials")(name);
    return `<span class="avatar-initials" aria-hidden="true">${escapeHtml(initials)}</span>`;
  });

  // {% picture "/assets/img/x.png", "Alt text", "class", 770 %} – any (non-square) image,
  // resized to the given width and half of it. Returns "" if the file is missing.
  eleventyConfig.addAsyncShortcode("picture", async (src, alt = "", cls = "", width = 770) =>
    photo(src, escapeHtml(alt), cls, width, [Math.round(width / 2), width], `(max-width: ${width}px) 100vw, ${width}px`)
  );

  async function photo(src, alt = "", cls = "", size = 240, widths = [size, size * 2], sizes = `${Math.round(size / 2)}px`) {
    if (!src) return "";
    if (/^https?:\/\//.test(src)) {
      return `<img src="${src}" alt="${alt}" class="${cls}" loading="lazy" decoding="async" width="${size}" height="${size}">`;
    }
    const input = path.join("src", decodeURI(src));
    try {
      const metadata = await Image(input, {
        widths,
        formats: ["webp", "auto"],
        outputDir: path.join(eleventyConfig.directories.output, "assets/img/generated/"),
        urlPath: "/assets/img/generated/",
      });
      return Image.generateHTML(metadata, {
        alt,
        class: cls,
        sizes, // avatars: shown at half size → sharp on retina screens
        loading: "lazy",
        decoding: "async",
      });
    } catch (err) {
      console.warn(`[photo] Could not process "${src}": ${err.message}`);
      return "";
    }
  }

  // ── Hide e-mail addresses from spam bots ───────────────────────────
  // Every e-mail address in page text becomes "name [at] domain" in the HTML;
  // a small script (assets/js/main.js) turns it back into a clickable link.
  const EMAIL = /([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
  eleventyConfig.addTransform("obfuscate-emails", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    const parts = content.split(/(<[^>]+>)/);
    let skip = 0; // inside <script>, <style>, <title>, <a>, <textarea>
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.startsWith("<")) {
        if (/^<(script|style|title|a|textarea|head)\b/i.test(p)) skip++;
        else if (/^<\/(script|style|title|a|textarea|head)>/i.test(p)) skip = Math.max(0, skip - 1);
        continue;
      }
      if (skip || !p.includes("@")) continue;
      parts[i] = p.replace(EMAIL, (_, user, domain) => {
        const enc = Buffer.from(`${user}@${domain}`).toString("base64");
        return `<a class="js-mail" data-m="${enc}" href="#">${user}<span class="at"> [at] </span>${domain}</a>`;
      });
    }
    return parts.join("");
  });

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md", "html"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    pathPrefix: PATH_PREFIX,
  };
}
