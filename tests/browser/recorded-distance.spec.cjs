const { test, expect } = require("@playwright/test");
const { readFile } = require("node:fs/promises");

test.use({ locale: "en-AU", serviceWorkers: "block" });

test.beforeEach(async ({ context, page }) => {
  await context.route("**/*", (route) => new URL(route.request().url()).origin === "http://127.0.0.1:4173"
    ? route.continue() : route.abort("blockedbyclient"));
  await page.clock.setFixedTime(new Date("2026-09-09T14:30:00Z"));
});

async function openTrip(page) {
  await page.getByRole("button", { name: "+ Add trip" }).click();
  return page.locator("#trip-dialog");
}

async function fillRoute(dialog) {
  await dialog.getByLabel("Starting location").fill("Synthetic Depot");
  await dialog.getByLabel("Destination", { exact: true }).fill("Synthetic Office");
}

test("outbound routing and live recorded totals agree with persisted and reported distance", async ({ page }) => {
  const requests = [];
  await page.route("**/route", (route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    return route.fulfill({ json: { distanceKm: body.stops.length ? 82.6 : 79.4 } });
  });
  await page.goto("/");
  const dialog = await openTrip(page);
  const total = dialog.getByRole("status", { name: "Recorded total distance" });
  const roundTrip = dialog.getByLabel("This was a round trip");
  const distance = dialog.locator("#distance");
  const calculate = dialog.getByRole("button", { name: "Calculate route" });
  await expect(total).toHaveText("—");
  await expect(total).toHaveAttribute("aria-atomic", "true");
  await fillRoute(dialog);
  await calculate.click();
  await expect(total).toHaveText("79.4 km");
  await roundTrip.focus();
  await roundTrip.press("Space");
  await expect(roundTrip).toBeChecked();
  await expect(total).toHaveText("158.8 km");
  await expect(total).toHaveAccessibleDescription(/retrac.*outbound route including any stops/);
  await expect(distance).toHaveValue("79.4");
  expect(requests).toHaveLength(1);

  await calculate.click();
  await expect(calculate).toBeEnabled();
  await expect(total).toHaveText("158.8 km");
  await dialog.locator("#trip-more-details summary").click();
  await dialog.getByRole("button", { name: "+ Add stop" }).click();
  await dialog.getByPlaceholder("Stop address").fill("Synthetic Stop");
  await calculate.click();
  await expect(total).toHaveText("165.2 km");
  await roundTrip.uncheck();
  await expect(total).toHaveText("82.6 km");
  await roundTrip.check();
  await expect(total).toHaveText("165.2 km");
  expect(requests).toEqual([
    { start: "Synthetic Depot", stops: [], end: "Synthetic Office" },
    { start: "Synthetic Depot", stops: [], end: "Synthetic Office" },
    { start: "Synthetic Depot", stops: ["Synthetic Stop"], end: "Synthetic Office" },
  ]);

  await dialog.getByLabel("Work", { exact: true }).check();
  await dialog.getByLabel("Client or project").fill("Round trip fixture");
  await dialog.getByRole("button", { name: "Save trip" }).click();
  await expect(dialog).not.toBeVisible();
  const stored = await page.evaluate(() => window.__travelLogFixture.trips.find((row) => row.client_project === "Round trip fixture"));
  expect(stored).toMatchObject({ distance_km: 82.6, round_trip: true, distance_source: "route_calculated", stops: ["Synthetic Stop"] });
  const card = page.locator("article.trip", { hasText: "Round trip fixture" });
  await expect(card.locator(".trip-distance")).toContainText("165.2 km");
  await expect(page.locator("#total-distance")).toHaveText("190.2 km");
  await page.locator("#filter-client").fill("Round trip fixture");
  await expect(page.locator("#total-distance")).toHaveText("165.2 km");

  const csvReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const csv = await readFile(await (await csvReady).path(), "utf8");
  const [head, row] = csv.replace(/^\uFEFF/, "").split("\r\n").map((line) => line.split(",").map((value) => value.replace(/^"|"$/g, "")));
  expect(row[head.indexOf("Route estimate (km)")]).toBe("82.6");
  expect(row[head.indexOf("Round trip")]).toBe("Yes");
  expect(row[head.indexOf("Recorded total distance (km)")]).toBe("165.2");
  const popup = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Print / Save PDF" }).click();
  const report = await popup;
  await expect(report.locator("#report-distance")).toHaveText("165.2 km");
  await expect(report.locator("#report-rows")).toContainText("165.2 km");
  await report.close();
});

test("mobile recorded total follows manual input, odometer precedence and the trip's recording mode", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?mode=ato_logbook");
  const dialog = await openTrip(page);
  const distance = dialog.locator("#distance");
  const total = dialog.getByRole("status", { name: "Recorded total distance" });
  const roundTrip = dialog.getByLabel("This was a round trip");
  const start = dialog.getByLabel("Starting odometer (km)");
  const end = dialog.getByLabel("Ending odometer (km)");
  await expect(roundTrip).not.toBeVisible();
  await expect(dialog.locator("#distance-field-label")).toHaveText("Route estimate (km)");
  await distance.fill("79.4");
  await expect(total).toHaveText("—");
  await end.fill("1030.5");
  await expect(total).toHaveText("—");
  await start.fill("-1");
  await expect(total).toHaveText("—");
  await start.fill("1040");
  await expect(total).toHaveText("—");
  await start.fill("1000");
  await expect(total).toHaveText("30.5 km");
  await end.fill("1000000000");
  await expect(total).toHaveText("—");
  await end.fill("1030.5");
  await start.fill("0");
  await expect(total).toHaveText("1,030.5 km");
  await dialog.getByRole("button", { name: "Cancel" }).click();

  const baseline = page.locator("article.trip", { hasText: "Fixture baseline" });
  await baseline.getByRole("button", { name: "Edit" }).click();
  await expect(roundTrip).toBeChecked();
  await expect(total).toHaveText("25 km");
  await expect(distance).toHaveValue("12.5");
  await roundTrip.uncheck();
  await distance.fill("79.4");
  await expect(total).toHaveText("79.4 km");
  await roundTrip.check();
  await expect(total).toHaveText("158.8 km");
  await expect(dialog.locator("#manual-distance-evidence")).toBeVisible();
  await total.scrollIntoViewIfNeeded();
  await expect(total).toBeInViewport();
  const box = await total.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  for (const invalid of ["", "-1", "0", "100001"]) {
    await distance.fill(invalid);
    await expect(total).toHaveText("—");
  }
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(baseline.locator(".trip-distance")).toContainText("25 km");
  await baseline.getByRole("button", { name: "Edit" }).click();
  await expect(total).toHaveText("25 km");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await openTrip(page);
  await expect(distance).toHaveValue("");
  await expect(total).toHaveText("—");
  await expect(roundTrip).not.toBeVisible();
});

test("a delayed route uses the current checkbox and cannot populate a cancelled form", async ({ page }) => {
  let release = () => {};
  let pending;
  const holdNextResponse = () => { pending = new Promise((resolve) => { release = resolve; }); };
  await page.route("**/route", async (route) => {
    const held = pending;
    pending = undefined;
    await held;
    await route.fulfill({ json: { distanceKm: 79.4 } });
  });
  await page.goto("/");
  const dialog = await openTrip(page);
  await fillRoute(dialog);
  const total = dialog.getByRole("status", { name: "Recorded total distance" });
  const roundTrip = dialog.getByLabel("This was a round trip");
  const calculate = dialog.getByRole("button", { name: "Calculate route" });
  try {
    holdNextResponse();
    let sent = page.waitForRequest("**/route");
    await calculate.click();
    await sent;
    await roundTrip.check();
    release();
    await expect(total).toHaveText("158.8 km");

    await dialog.locator("form").evaluate((form) => form.reset());
    await expect(total).toHaveText("—");
    await expect(roundTrip).not.toBeChecked();
    await fillRoute(dialog);
    holdNextResponse();
    sent = page.waitForRequest("**/route");
    await calculate.click();
    await sent;
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await openTrip(page);
    await fillRoute(dialog);
    const response = page.waitForResponse("**/route");
    release();
    await (await response).finished();
    await expect(total).toHaveText("—");
    await expect(dialog.locator("#distance")).toHaveValue("");
    await expect(roundTrip).not.toBeChecked();
    await roundTrip.check();
    await calculate.click();
    await expect(total).toHaveText("158.8 km");
  } finally {
    release();
  }
});
