const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { buildRelease } = require("../scripts/build-release.cjs");

const root = path.resolve(__dirname, "..");
const entries = ["index.html", "privacy.html", "ato-guide.html", "report.html"];
const staticFiles = ["app.js", "config.js", "logic.js", "report.js", "theme.js", "styles.css", "report.css"];
const read = (directory, file) => fs.readFileSync(path.join(directory, file), "utf8");
const localRef = /assets\/[\w-]+\.([a-f0-9]{64})\.(?:css|js)/g;

test("release rewrites every HTML entry while preserving policies, order and original bytes", (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "kaywise-release-test-"));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const outputDir = path.join(temp, "release");
  assert.equal(buildRelease({ sourceDir: root, legacyDir: root, outputDir }), 19);
  for (const page of entries) {
    const html = read(outputDir, page);
    const matches = [...html.matchAll(localRef)];
    assert.ok(matches.length >= 2, page);
    const source = html.replace(localRef, (url) => {
      const original = url.replace(/^assets\//, "").replace(/\.[a-f0-9]{64}\./, ".");
      const bytes = fs.readFileSync(path.join(outputDir, url));
      assert.equal(createHash("sha256").update(bytes).digest("hex"), url.split(".").at(-2));
      assert.deepEqual(bytes, fs.readFileSync(path.join(root, original)));
      return original;
    });
    assert.equal(source, read(root, page));
  }
  for (const file of staticFiles) assert.equal(read(outputDir, file), read(root, file));
  const headers = read(outputDir, "_headers");
  for (const route of ["/", "/index.html", "/ato-guide", "/privacy.html", "/report", "/app.js"]) {
    assert.ok(headers.includes(route + "\n  Cache-Control: no-cache\n"), route);
  }
  assert.match(headers, /\/assets\/\*\n  Cache-Control: public, max-age=31536000, immutable/);
  assert.throws(() => buildRelease({ sourceDir: root, legacyDir: root, outputDir }), { code: "EEXIST" });
});

test("a changed asset gets a new URL and an older release can retain it for rollback", (t) => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "kaywise-retention-test-"));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const sourceDir = path.join(temp, "source");
  fs.mkdirSync(sourceDir);
  for (const file of [...entries, ...staticFiles]) fs.copyFileSync(path.join(root, file), path.join(sourceDir, file));
  fs.appendFileSync(path.join(sourceDir, "app.js"), "\n// New release content\n");
  const candidate = path.join(temp, "candidate");
  const rollback = path.join(temp, "rollback");
  buildRelease({ sourceDir, legacyDir: root, outputDir: candidate });
  buildRelease({ sourceDir: root, legacyDir: root, outputDir: rollback, retainDirs: [candidate] });

  const asset = (dir, stem) => read(dir, "index.html").match(new RegExp("assets/" + stem + "\\.[a-f0-9]{64}\\.(?:css|js)"))[0];
  const changedUrl = asset(candidate, "app");
  assert.notEqual(changedUrl, asset(rollback, "app"));
  assert.equal(asset(candidate, "styles"), asset(rollback, "styles"));
  assert.equal(read(rollback, changedUrl), read(candidate, changedUrl));
  assert.equal(read(candidate, "app.js"), read(root, "app.js"));

  fs.appendFileSync(path.join(candidate, changedUrl), "\n// Corrupted retained content\n");
  assert.throws(() => buildRelease({ sourceDir, legacyDir: root, outputDir: path.join(temp, "invalid"), retainDirs: [candidate] }), /does not match its fingerprint/);
  fs.writeFileSync(path.join(sourceDir, "report.html"), '<script type="module" src="report.js"></script>');
  assert.throws(() => buildRelease({ sourceDir, legacyDir: root, outputDir: path.join(temp, "module") }), /Unsupported local/);
});
