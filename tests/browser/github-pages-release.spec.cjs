const { test, expect } = require("@playwright/test");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const basePath = "/Travel-Log/";
const legacyRevision = "1408f8f6b1ab817e8c4ab3945578ff3b2f65399c";
const previousRevision = "78fad7a5affa1677b3fe02fea689daae5eeed0de";
const legacyAssets = ["app.js", "config.js", "logic.js", "report.js", "theme.js", "styles.css", "report.css"];
const pages = ["index.html", "ato-guide.html", "privacy.html", "report.html"];
const mimeTypes = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const fixture = `window.__fixturePrivacyVersion = "2026-08-20-ato-logbook"; window.__fixturePersistPrivacy = true;\n` + fs.readFileSync(path.join(__dirname, "supabase-fixture.js"), "utf8") + `
  const originalFetch = window.fetch.bind(window);
  window.fetch = (url, options) => {
    const target = new URL(url, location.href);
    const routing = new URL(window.TravelLogConfig.distanceApiUrl);
    if (target.origin !== routing.origin) return originalFetch(url, options);
    return originalFetch(new URL(
      target.pathname === routing.pathname ? "fixture-route" : "fixture-suggestions",
      new URL(location.pathname.startsWith("/Travel-Log/") ? "/Travel-Log/" : "/", location.origin)
    ), options);
  };
`;

test.use({ serviceWorkers: "block", proxy: { server: "http://127.0.0.1:1", bypass: "127.0.0.1" } });

let temp, server, home, previous, release, rollback, cloudflare, active;
const legacy = new Map();
const rawRelease = new Map();
const requested = [];

test.beforeAll(async () => {
  temp = fs.mkdtempSync(path.join(os.tmpdir(), "legacy-pages-release-"));
  const output = path.join(temp, "build");
  execFileSync("bash", [path.join(root, "scripts/build-github-pages.sh"), output], { cwd: root });
  previous = path.join(output, "previous");
  release = path.join(output, "release");
  cloudflare = path.join(temp, "cloudflare");
  execFileSync("bash", [path.join(root, "scripts/build-github-pages.sh"), cloudflare, "--cloudflare"], { cwd: root });
  rollback = path.join(output, "rollback");
  for (const file of [...pages, ...legacyAssets]) {
    legacy.set(file, execFileSync("git", ["show", `${legacyRevision}:${file}`], { cwd: root }));
    rawRelease.set(file, execFileSync("git", ["show", `${previousRevision}:${file}`], { cwd: root }));
  }
  server = http.createServer((req, res) => {
    const url = new URL(req.url, home);
    const prefix = url.pathname.startsWith(basePath) ? basePath : "/";
    const file = url.pathname.slice(prefix.length) || "index.html";
    if (file === "fixture.js" || file === "fixture-route" || file === "fixture-suggestions") {
      res.writeHead(200, {
        "Content-Type": file === "fixture.js" ? "text/javascript" : "application/json",
        "Cache-Control": "no-store",
      });
      return res.end(file === "fixture.js" ? fixture : file === "fixture-route"
        ? JSON.stringify({ distanceKm: 79.4 }) : JSON.stringify({ suggestions: [] }));
    }
    const type = mimeTypes[path.extname(file)];
    if (!type || !/^(?:assets\/)?[a-z0-9.-]+$/i.test(file)) return res.writeHead(404).end();
    const filename = active instanceof Map ? null : path.join(active, file);
    let body = filename ? (fs.existsSync(filename) && fs.readFileSync(filename)) : active.get(file);
    if (!body) return res.writeHead(404).end();
    requested.push({ active, file });
    if (file === "index.html") {
      // Substitute only the external SDK and its CSP, keeping all local JS/CSS bytes intact.
      body = body.toString().replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js[^"]+"[^>]*><\/script>/, '<script src="fixture.js"></script>')
        .replace(/connect-src 'self' [^;]+;/, "connect-src 'self';");
    }
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "max-age=600" });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  home = `http://127.0.0.1:${server.address().port}${basePath}`;
});

test.afterAll(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  if (temp) fs.rmSync(temp, { recursive: true, force: true });
});

async function ready(page, name) {
  await expect(page).toHaveTitle(name);
  await expect(page.locator("#account-name")).toHaveText("Browser Test User");
  await expect(page.locator("#trip-list")).toContainText("Fixture baseline");
}

async function unsavedRoute(page, expectedTotal) {
  const dialog = page.locator("#trip-dialog");
  await page.getByRole("button", { name: "+ Add trip" }).click();
  await dialog.getByLabel("Starting location").fill("Synthetic Depot");
  await dialog.getByLabel("Destination", { exact: true }).fill("Synthetic Office");
  await dialog.getByRole("button", { name: "Calculate route" }).click();
  await expect(dialog.locator("#distance")).toHaveValue("79.4");
  const total = dialog.locator("#recorded-distance");
  if (expectedTotal === "absent") {
    await expect(total).toHaveCount(0);
  } else {
    await expect(total).toHaveText(expectedTotal);
    if (expectedTotal === "79.4 km") {
      await dialog.getByLabel("This was a round trip").check();
      await expect(total).toHaveText("158.8 km");
      await expect(dialog.locator(".recorded-distance")).toHaveCSS("display", "flex");
    }
  }
  await dialog.getByRole("button", { name: "Cancel" }).click();
}

async function reportWorks(page, site = home) {
  const popup = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Print / Save PDF" }).click();
  const report = await popup;
  await expect(report).toHaveURL(new URL("report.html", site).href);
  await expect(report.locator("#report-distance")).toHaveText("25 km");
  await expect(report.locator("script[src^='assets/report.']")).toHaveCount(1);
  await report.close();
}

async function acceptNotice(page, version, includesResend) {
  const dialog = page.getByRole("dialog", { name: "Please review our pilot notice" });
  await expect(dialog).toBeVisible();
  expect(await page.evaluate(() => window.__travelLogFixture.reads.trips || 0)).toBe(0);
  const link = dialog.getByRole("link", { name: "Read the Privacy & Security Notice" });
  await expect(link).toHaveAttribute("href", /^privacy\.[a-f0-9]{64}\.html$/);
  const opened = page.waitForEvent("popup");
  await link.click();
  const notice = await opened;
  if (includesResend) await expect(notice.locator("body")).toContainText("Resend");
  else await expect(notice.locator("body")).not.toContainText("Resend");
  const url = notice.url();
  await notice.close();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Accept and continue" }).click();
  await ready(page, "KayWise");
  expect(await page.evaluate(() => window.__travelLogFixture.acceptedPrivacyVersion)).toBe(version);
  return url;
}

async function privacyTransition(page, context, site, prior, candidate, recovery, viewport) {
  active = prior;
  const previousTab = await context.newPage();
  await previousTab.setViewportSize(viewport);
  await previousTab.goto(new URL("index.html", site).href);
  await previousTab.reload();
  await ready(previousTab, "KayWise");
  // Populate the ordinary, unversioned privacy-page cache before the release.
  await page.goto(new URL("privacy.html", site).href);
  await expect(page.locator("body")).not.toContainText("Resend");
  await page.goBack();
  await ready(page, "KayWise");
  active = candidate;
  await page.reload();
  const candidateNotice = await acceptNotice(page, "2026-12-22-resend", true);
  await page.reload();
  await ready(page, "KayWise");
  await unsavedRoute(page, "79.4 km");
  await reportWorks(page, site);
  await unsavedRoute(previousTab, "79.4 km");
  active = recovery;
  await unsavedRoute(page, "79.4 km");
  await reportWorks(page, site);
  await previousTab.reload();
  await acceptNotice(previousTab, "2026-08-20-ato-logbook", false);
  await unsavedRoute(previousTab, "79.4 km");
  const retained = await context.request.get(candidateNotice);
  expect(await retained.text()).toContain("Resend");
  await reportWorks(previousTab, site);
}

for (const [device, viewport] of [
  ["desktop", { width: 1366, height: 1000 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  test(`GitHub Pages warm cache and rollback under /Travel-Log/ on ${device}`, async ({ page, context }) => {
    const failures = [];
    context.on("request", (req) => {
      if (!req.url().startsWith(home)) failures.push("Request outside the local Pages fixture");
    });
    context.on("response", (res) => {
      if (!res.ok()) failures.push(`${res.status()} ${new URL(res.url()).pathname}`);
    });
    function observe(tab) {
      tab.on("pageerror", (err) => failures.push(err.message));
      tab.on("console", (message) => {
        if (message.type() === "error") failures.push(message.text());
      });
    }
    observe(page);
    context.on("page", observe);
    active = legacy;
    await page.setViewportSize(viewport);
    const start = await page.goto(home);
    expect(start.headers()["cache-control"]).toBe("max-age=600");
    await ready(page, "Travel Log");
    await expect(page.locator("script[src='app.js']")).toHaveCount(1);
    await expect(page.locator("link[href='styles.css']")).toHaveCount(1);
    const oldTab = await context.newPage();
    await oldTab.setViewportSize(viewport);
    await oldTab.goto(home);
    await ready(oldTab, "Travel Log");

    await page.getByRole("link", { name: "Privacy & Security Notice" }).click();
    active = rawRelease;
    // First visit to the HTML alias gets new markup while legacy JS is still fresh.
    await page.getByRole("link", { name: "Back to Travel Log" }).click();
    await expect(page).toHaveURL(new URL("index.html", home).href);
    await ready(page, "KayWise");
    await unsavedRoute(page, "—");
    expect(requested.some(r => r.active === rawRelease && r.file === "app.js")).toBe(false);

    active = previous;
    await page.reload();
    await ready(page, "KayWise");
    await expect(page.locator("link[href^='assets/styles.']")).toHaveCount(1);
    await expect(page.locator("script[src^='assets/app.']")).toHaveCount(1);
    await unsavedRoute(page, "79.4 km");
    await unsavedRoute(oldTab, "absent");
    await page.getByRole("link", { name: "ATO records guide" }).click();
    await expect(page).toHaveURL(new URL("ato-guide.html", home).href);
    await expect(page.locator("link[href^='assets/styles.']")).toHaveCount(1);
    await page.getByRole("link", { name: "Back to KayWise" }).click();
    await ready(page, "KayWise");
    await reportWorks(page);

    await privacyTransition(page, context, home, previous, release, rollback, viewport);
    await unsavedRoute(oldTab, "absent");
    for (const directory of [release, rollback]) {
      active = directory;
      for (const file of legacyAssets) {
        const response = await context.request.get(new URL(file, home).href);
        expect(await response.body()).toEqual(legacy.get(file));
      }
      for (const file of fs.readdirSync(path.join(release, "assets"))) {
        const response = await context.request.get(new URL(`assets/${file}`, home).href);
        expect(await response.body()).toEqual(fs.readFileSync(path.join(release, "assets", file)));
      }
    }
    expect(failures).toEqual([]);
  });
}

for (const [device, viewport] of [
  ["desktop", { width: 1366, height: 1000 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  test(`Cloudflare privacy notice release and rollback at the domain root on ${device}`, async ({ page, context }) => {
    const site = new URL("/", home).href;
    const failures = [];
    context.on("request", request => {
      if (!request.url().startsWith(site)) failures.push("Unexpected external request");
    });
    context.on("response", response => {
      if (!response.ok()) failures.push(`${response.status()} ${new URL(response.url()).pathname}`);
    });
    const observe = tab => {
      tab.on("pageerror", err => failures.push(err.message));
      tab.on("console", message => { if (message.type() === "error") failures.push(message.text()); });
    };
    observe(page);
    context.on("page", observe);
    const prior = path.join(cloudflare, "previous");
    active = prior;
    await page.setViewportSize(viewport);
    await page.goto(site);
    await ready(page, "KayWise");
    await privacyTransition(page, context, site, prior, path.join(cloudflare, "release"), path.join(cloudflare, "rollback"), viewport);
    expect(failures).toEqual([]);
  });
}
