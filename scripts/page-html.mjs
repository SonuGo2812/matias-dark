// Runs after "vite build": one HTML file per page with its own title, description,
// canonical and share tags, plus a 404.html that Vercel serves with status 404.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { canonicalFor, notFoundMeta, pageMeta } from "../src/Utlits/pageMeta.js";

const dist = path.resolve(process.argv[2] || "dist");
const template = readFileSync(path.join(dist, "index.html"), "utf8");

const escapeHtml = (text) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Fails the build when index.html changes and a tag is no longer found
const replaceTag = (html, pattern, value) => {
  if (!pattern.test(html)) throw new Error(`Tag not found: ${pattern}`);
  return html.replace(pattern, () => value);
};

const withTexts = (html, { title, description }) => {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  html = replaceTag(html, /<title>[^<]*<\/title>/, `<title>${t}</title>`);
  for (const [attribute, value] of [
    ['name="description"', d],
    ['property="og:title"', t],
    ['property="og:description"', d],
    ['name="twitter:title"', t],
    ['name="twitter:description"', d],
  ]) {
    html = replaceTag(
      html,
      new RegExp(`<meta ${attribute} content="[^"]*"`),
      `<meta ${attribute} content="${value}"`
    );
  }
  return html;
};

const canonicalTag = /<link rel="canonical" href="[^"]*"\s*\/?>/;

for (const [route, meta] of Object.entries(pageMeta)) {
  const url = canonicalFor(route);
  let html = withTexts(template, meta);
  html = replaceTag(html, canonicalTag, `<link rel="canonical" href="${url}" />`);
  html = replaceTag(html, /<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${url}"`);
  html = replaceTag(html, /<meta name="twitter:url" content="[^"]*"/, `<meta name="twitter:url" content="${url}"`);
  const folder = path.join(dist, route);
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, "index.html"), html);
}

let notFound = withTexts(template, notFoundMeta);
notFound = replaceTag(notFound, canonicalTag, "");
notFound = replaceTag(notFound, /<meta name="robots" content="[^"]*"/, '<meta name="robots" content="noindex"');
writeFileSync(path.join(dist, "404.html"), notFound);

console.log(`page-html: ${Object.keys(pageMeta).length} pages and 404.html written`);
