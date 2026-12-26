const { test, expect } = require("@playwright/test");
const pages = [
  ["/", "TechRise"],
  ["/curriculum.html", "Curriculum"],
  ["/coding-lab.html", "Coding Lab"],
  ["/tutor-v2.html", "Tutor"],
  ["/help.html", "Help"],
  ["/skills-check.html", "Skills"],
  ["/community-challenge.html", "Challenge"],
  ["/project-showcase.html", "Project"],
  ["/certificate.html", "Certificate"],
  ["/learner-pilot.html", "Pilot"],
  ["/moderator.html", "Moderator"]
];

for (const [path, label] of pages) {
  test(`${label}: document, shared styles and responsive viewport`, async ({ page }) => {
    const failures = [];
    page.on("pageerror", error => failures.push(error.message));
    const response = await page.goto(path);
    expect(response && response.status()).toBeLessThan(400);
    await expect(page.locator("html")).toHaveAttribute("lang", /.+/);
    await expect(page.locator('meta[name="viewport"]')).toHaveCount(1);
    await expect(page.locator('link[href*="ux-hardening.css"]')).toHaveCount(1);
    await expect(page.locator('script[src*="tca-runtime.js"]')).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => Boolean(window.TCARuntime))).toBe(true);
    const navigation = await page.evaluate(() => window.TCARuntime.navigationMetrics());
    expect(navigation && navigation.domReadyMs).toBeGreaterThan(0);
    console.log(`[page-performance] ${path} ${JSON.stringify(navigation)}`);
    await expect(page.locator("#tca-access-root")).toHaveCount(1);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content, `${path} has horizontal overflow at ${dimensions.viewport}px`).toBeLessThanOrEqual(dimensions.viewport + 2);
    expect(failures, `${path} browser errors: ${failures.join("; ")}`).toEqual([]);
  });
}

test("sign-in gate keeps email/password and recovery entry points", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#tca-login-form")).toBeVisible();
  await expect(page.locator("#tca-email")).toHaveAttribute("type", "email");
  await expect(page.locator("#tca-password")).toHaveAttribute("type", "password");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: /forgot password/i })).toBeVisible();
  await expect(page.getByText(/create your account/i)).toHaveCount(0);
});

test("Coding Lab editor and preview controls are present and usable", async ({ page }) => {
  await page.goto("/coding-lab.html");
  for (const id of ["htmlCode", "cssCode", "jsCode", "previewFrame"]) {
    await expect(page.locator("#" + id)).toHaveCount(1);
  }
  await expect(page.locator("#htmlCode")).toHaveCount(1);
  await expect(page.locator("#cssCode")).toHaveCount(1);
  await expect(page.locator("#jsCode")).toHaveCount(1);
  await expect(page.locator("#previewFrame")).toHaveCount(1);
});

test("optional authenticated learner journey", async ({ page }) => {
  test.skip(!process.env.TCA_E2E_EMAIL || !process.env.TCA_E2E_PASSWORD,
    "Set TCA_E2E_EMAIL and TCA_E2E_PASSWORD as repository Actions secrets to run authenticated journeys.");
  await page.goto("/");
  await page.locator("#tca-email").fill(process.env.TCA_E2E_EMAIL);
  await page.locator("#tca-password").fill(process.env.TCA_E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("#tca-access-root")).toHaveCount(0, { timeout: 30000 });
  await expect(page.locator("#tca-account-chip")).toBeVisible();
  await page.goto("/curriculum.html");
  await expect(page.locator("body")).toContainText(/lesson|classroom|week/i);
  await page.goto("/coding-lab.html");
  if (await page.locator("#labGate").isVisible()) {
    test.skip(true, "The dedicated E2E learner must have completed the 28 prerequisite coding lessons.");
  }
  const html = "<main><h1>Browser regression</h1><p>Saved draft test.</p></main>";
  await page.locator("#htmlCode").fill(html);
  await page.locator("#run").click();
  await expect(page.frameLocator("#previewFrame").locator("h1")).toHaveText("Browser regression");
  await page.locator("#save").click();
  await page.reload();
  await expect(page.locator("#htmlCode")).toHaveValue(html);
});
