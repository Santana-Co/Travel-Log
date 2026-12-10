const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { buildRelease } = require("../../scripts/build-release.cjs");

const root = path.resolve(__dirname, "../..");
const files = ["index.html", "ato-guide.html", "privacy.html", "report.html", "app.js", "config.js", "logic.js", "report.js", "theme.js", "styles.css", "report.css"];
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
let server, origin, temp, active, legacy, unsafe, candidate, retainedRollback, policy;
const requests = [];

// Reject traffic off loopback without route interception, which disables HTTP caching.
test.use({ serviceWorkers: "block", proxy: { server: "http://127.0.0.1:1", bypass: "127.0.0.1" } });

test.beforeAll(async () => {
  temp = fs.mkdtempSync(path.join(os.tmpdir(), "kaywise-cache-browser-"));
  legacy = path.join(temp, "legacy");
  unsafe = path.join(temp, "unsafe");
  candidate = path.join(temp, "candidate");
  retainedRollback = path.join(temp, "retained-rollback");
  fs.mkdirSync(legacy);
  fs.mkdirSync(unsafe);
  // CI may have a shallow checkout. The optional release directory supplies the
  // exact previous app; the default fixture models the same unversioned contract.
  const actualLegacy = process.env.KAYWISE_LEGACY_SOURCE;
  for (const file of files) {
    fs.copyFileSync(path.join(root, file), path.join(unsafe, file));
    fs.copyFileSync(path.join(actualLegacy || root, file), path.join(legacy, file));
  }
  if (!actualLegacy) {
    const index = path.join(legacy, "index.html");
    fs.writeFileSync(index, fs.readFileSync(index, "utf8").replace(/<div class="recorded-distance full-width">[\s\S]*?<\/div>/, ""));
    fs.appendFileSync(path.join(legacy, "app.js"), "\nfunction updateRecordedDistance() {}\n");
    fs.appendFileSync(path.join(legacy, "styles.css"), "\n:root { --legacy-cache-fixture: 1; }\n");
  }
  const fixture = fs.readFileSync(path.join(__dirname, "supabase-fixture.js"));
  server = http.createServer((req, res) => {
    const route = new URL(req.url, origin).pathname;
    requests.push({ release: active, route });
    if (route === "/route") {
      let body = "";
      req.on("data", (chunk) => { body += chunk; });
      req.on("end", () => {
        res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ distanceKm: JSON.parse(body).stops.length ? 82.6 : 79.4 }));
      });
      return;
    }
    if (route === "/fixture.js") {
      res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" });
      res.end(fixture);
      return;
    }
    const relative = route === "/" ? "index.html" : route.slice(1);
    const filename = path.join(active, relative);
    if (!filename.startsWith(active + path.sep) || !types[path.extname(filename)] || !fs.existsSync(filename)) {
      res.writeHead(404).end();
      return;
    }
    let body = fs.readFileSync(filename);
    if (relative === "index.html") {
      // Only the local harness changes the external SDK and connection target.
      body = body.toString().replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js[^"]+"[^>]*><\/script>/, '<script src="/fixture.js"></script>')
        .replace(/connect-src 'self' [^;]+;/, "connect-src 'self';");
    }
    const cache = active === candidate || active === retainedRollback
      ? (policy.get(route) || (route.startsWith("/assets/") ? policy.get("/assets/*") : undefined))
      : (/\.(js|css)$/.test(relative) ? "public, max-age=14400, must-revalidate" : "no-cache");
    res.writeHead(200, { "Content-Type": types[path.extname(filename)], "Cache-Control": cache || "no-cache" });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  origin = "http://127.0.0.1:" + server.address().port;
  for (const directory of [legacy, unsafe]) {
    fs.writeFileSync(path.join(directory, "config.js"), 'window.TravelLogConfig = ' + JSON.stringify({
      environment: "test", supabaseUrl: "http://synthetic.invalid", supabasePublishableKey: "fixture", distanceApiUrl: origin + "/route",
    }) + ";");
  }
  buildRelease({ sourceDir: unsafe, legacyDir: legacy, outputDir: candidate });
  buildRelease({ sourceDir: legacy, legacyDir: legacy, outputDir: retainedRollback, retainDirs: [candidate] });
  policy = new Map(fs.readFileSync(path.join(candidate, "_headers"), "utf8").trim().split("\n\n").map((rule) => {
    const [route, header] = rule.split("\n");
    return [route, header.replace(/^\s*Cache-Control:\s*/i, "")];
  }));
});

test.afterAll(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  if (temp) fs.rmSync(temp, { recursive: true, force: true });
});

function awaitApp(page) {
  return expect(page.locator("#trip-list")).toContainText("Fixture baseline");
}

async function routeTrip(page) {
  const dialog = page.locator("#trip-dialog");
  await page.getByRole("button", { name: "+ Add trip" }).click();
  await dialog.getByLabel("Starting location").fill("Synthetic Depot");
  await dialog.getByLabel("Destination", { exact: true }).fill("Synthetic Office");
  await dialog.getByRole("button", { name: "Calculate route" }).click();
  await expect(dialog.locator("#distance")).toHaveValue("79.4");
  return dialog;
}

for (const [device, viewport] of [
  ["desktop", { width: 1366, height: 1000 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  test(`normal cached navigation upgrades and rolls back on ${device}`, async ({ context, page }) => {
    const failures = [];
    // Observing requests keeps Chromium's real HTTP cache enabled.
    context.on("request", (request) => {
      if (new URL(request.url()).origin !== origin) failures.push("Request outside the local fixture");
    });
    context.on("response", (response) => {
      if (response.status() >= 400) failures.push(response.status() + " " + response.url());
    });
    function observe(page) {
      page.on("pageerror", (error) => failures.push(error.message));
      page.on("console", (message) => { if (message.type() === "error") failures.push(message.text()); });
    }
    observe(page);
    context.on("page", observe);
    await page.setViewportSize(viewport);
    active = legacy;
    const response = await page.goto(origin);
    expect(response.headers()["cache-control"]).toBe("no-cache");
    await awaitApp(page);
    await expect(page.locator("#account-name")).toHaveText("Browser Test User");
    expect(requests.some(({ release, route }) => release === legacy && route === "/app.js")).toBe(true);

    const openTab = await context.newPage();
    await openTab.setViewportSize(viewport);
    await openTab.goto(origin);
    await awaitApp(openTab);
    await page.getByRole("link", { name: "Privacy & Security Notice", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Privacy & Security Notice" })).toBeVisible();

    active = unsafe;
    await page.getByRole("link", { name: "Back to KayWise" }).click();
    await awaitApp(page);
    let dialog = await routeTrip(page);
    await expect(dialog.locator("#recorded-distance")).toHaveText("—");
    expect(requests.some(({ release, route }) => release === unsafe && route === "/app.js")).toBe(false);
    await dialog.getByRole("button", { name: "Cancel" }).click();

    active = candidate;
    await page.getByRole("link", { name: "ATO records guide", exact: true }).click();
    await expect(page).toHaveTitle(/guide/i);
    await expect(page.locator("link[rel=stylesheet]")).toHaveAttribute("href", /^assets\/styles\.[a-f0-9]{64}\.css$/);
    await page.getByRole("link", { name: "Back to KayWise" }).click();
    await awaitApp(page);
    await expect(page.locator("script[src^='assets/app.']")).toHaveCount(1);
    await expect(page.locator("script[src='app.js']")).toHaveCount(0);
    dialog = await routeTrip(page);
    const total = dialog.getByRole("status", { name: "Recorded total distance" });
    await expect(total).toHaveText("79.4 km");
    await dialog.getByLabel("This was a round trip").check();
    await expect(total).toHaveText("158.8 km");
    await expect(dialog.locator(".recorded-distance")).toHaveCSS("display", "flex");
    await dialog.getByRole("button", { name: "Cancel" }).click();

    // An open legacy document remains coherent until it is refreshed normally.
    await expect(openTab.locator("#recorded-distance")).toHaveCount(0);
    await openTab.reload();
    await awaitApp(openTab);
    const otherDialog = await routeTrip(openTab);
    await otherDialog.getByLabel("This was a round trip").check();
    await expect(otherDialog.getByRole("status", { name: "Recorded total distance" })).toHaveText("158.8 km");
    await otherDialog.getByRole("button", { name: "Cancel" }).click();

    const popup = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Print / Save PDF" }).click();
    const report = await popup;
    await expect(report.locator("#report-distance")).toHaveText("25 km");
    await expect(report.locator("script[src^='assets/report.']")).toHaveCount(1);
    await report.close();
    const candidateScript = await page.locator("script[src^='assets/app.']").getAttribute("src");
    const asset = await context.request.get(origin + "/" + candidateScript);
    expect(asset.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");

    active = legacy;
    await page.reload();
    await awaitApp(page);
    await expect(page.locator("#recorded-distance")).toHaveCount(0);
    await expect(page.locator("script[src='app.js']")).toHaveCount(1);
    dialog = await routeTrip(page);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    // The already-open candidate stays functional after rollback, with its loaded code.
    const warmDialog = await routeTrip(openTab);
    await warmDialog.getByLabel("This was a round trip").check();
    await expect(warmDialog.getByRole("status", { name: "Recorded total distance" })).toHaveText("158.8 km");
    await warmDialog.getByRole("button", { name: "Cancel" }).click();
    await openTab.reload();
    await awaitApp(openTab);
    await expect(openTab.locator("#recorded-distance")).toHaveCount(0);

    // The prepared fallback also serves candidate assets to in-flight documents.
    active = retainedRollback;
    await page.reload();
    await awaitApp(page);
    await expect(page.locator("#recorded-distance")).toHaveCount(0);
    await expect(page.locator("script[src^='assets/app.']")).not.toHaveAttribute("src", candidateScript);
    const retained = await context.request.get(origin + "/" + candidateScript);
    expect(retained.ok()).toBe(true);
    expect(await retained.body()).toEqual(await asset.body());
    expect(failures).toEqual([]);
  });
}
