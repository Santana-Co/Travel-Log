const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { parseArgs } = require("node:util");

const pages = ["index.html", "ato-guide.html", "privacy.html", "report.html"];
const assets = ["app.js", "config.js", "logic.js", "report.js", "theme.js", "styles.css", "report.css"];
const fresh = "no-cache";
const immutable = "public, max-age=31536000, immutable";
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function fingerprint(name, bytes) {
  const { name: stem, ext } = path.parse(name);
  return stem + "." + sha256(bytes) + ext;
}

function rewritePage(html, urls) {
  return html.replace(/<(?:script|link)\b[^>]*>/gi, (tag) => {
    const isScript = /^<script\b/i.test(tag);
    if (!isScript && !/\brel=(["'])stylesheet\1/i.test(tag)) return tag;
    const attribute = isScript ? "src" : "href";
    const reference = new RegExp("\\s" + attribute + "=(['\"])([^'\"]+)\\1", "i");
    const match = tag.match(reference);
    if (!match) throw new Error("Expected a quoted " + attribute + " in the release HTML");
    const url = match[2];
    if (/^https:\/\//i.test(url)) return tag;
    const versioned = urls.get(url.replace(/^\.\//, ""));
    if (!versioned || /\btype=(["'])module\1/i.test(tag)) {
      throw new Error("Unsupported local stylesheet or script reference: " + url);
    }
    return tag.replace(reference, (value) => value.replace(url, versioned));
  });
}

function cacheHeaders() {
  const documentRoutes = ["/", ...pages.flatMap((page) => ["/" + page, "/" + page.slice(0, -5)])];
  return [...documentRoutes, ...assets.map((name) => "/" + name)]
    .map((route) => route + "\n  Cache-Control: " + fresh)
    .concat("/assets/*\n  Cache-Control: " + immutable)
    .join("\n\n") + "\n";
}

function buildRelease({ sourceDir, outputDir, legacyDir, retainDirs = [] }) {
  const files = new Map();
  const urls = new Map();
  for (const name of assets) {
    const bytes = fs.readFileSync(path.join(sourceDir, name));
    if (name.endsWith(".css") && /@import\b|url\s*\(/i.test(bytes.toString("utf8"))) {
      throw new Error("Review stylesheet asset dependencies before fingerprinting " + name);
    }
    if (name.endsWith(".js") && /\bimport\s*\(/.test(bytes.toString("utf8"))) {
      throw new Error("Review dynamic imports before fingerprinting " + name);
    }
    const url = "assets/" + fingerprint(name, bytes);
    urls.set(name, url);
    files.set(url, bytes);
    // Old HTML can still request these paths. Serve only the original bytes there.
    files.set(name, fs.readFileSync(path.join(legacyDir, name)));
  }

  for (const previous of retainDirs) {
    for (const name of assets) {
      if (!files.get(name).equals(fs.readFileSync(path.join(previous, name)))) {
        throw new Error("Retained release has a different legacy asset: " + name);
      }
    }
    const directory = path.join(previous, "assets");
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isFile()) throw new Error("Expected a retained asset file: " + entry.name);
      const bytes = fs.readFileSync(path.join(directory, entry.name));
      if (!assets.some((name) => fingerprint(name, bytes) === entry.name)) {
        throw new Error("Retained asset does not match its fingerprint: " + entry.name);
      }
      files.set("assets/" + entry.name, bytes);
    }
  }

  for (const name of pages) {
    files.set(name, rewritePage(fs.readFileSync(path.join(sourceDir, name), "utf8"), urls));
  }
  files.set("_headers", cacheHeaders());

  // Only create a new directory, so a failed or partial build can't overwrite a release.
  fs.mkdirSync(outputDir);
  fs.mkdirSync(path.join(outputDir, "assets"));
  for (const [name, bytes] of files) fs.writeFileSync(path.join(outputDir, name), bytes);
  return files.size;
}

if (require.main === module) {
  const { values, positionals } = parseArgs({ options: { source: { type: "string" } }, allowPositionals: true });
  const [outputDir, legacyDir, ...retainDirs] = positionals;
  if (!outputDir || !legacyDir) {
    console.error("Usage: npm run build:release -- [--source <source-directory>] <new-output-directory> <legacy-source-directory> [retained-release-directory ...]");
    process.exitCode = 1;
  } else {
    const sourceDir = values.source || path.join(__dirname, "..");
    const count = buildRelease({ sourceDir, outputDir, legacyDir, retainDirs });
    console.log("Built " + count + " Pages files in " + outputDir);
  }
}

module.exports = { buildRelease };
