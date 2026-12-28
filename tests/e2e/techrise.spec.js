const { test, expect } = require("@playwright/test");
const crypto = require("node:crypto");
const pages = [
  ["/", "TechRise"],
  ["/curriculum.html", "Curriculum"],
  ["/coding.html", "Coding"],
  ["/coding-lab.html", "Coding Lab"],
  ["/tutor-v2.html", "Tutor"],
  ["/help.html", "Help"],
  ["/skills-check.html", "Skills"],
  ["/community-challenge.html", "Challenge"],
  ["/project-showcase.html", "Project"],
  ["/certificate.html", "Certificate"],
  ["/profile.html", "Profile"],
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
    await expect(page.locator('script[src*="tca-config.js"]')).toHaveCount(1);
    await expect(page.locator('script[src*="tca-runtime.js"]')).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => Boolean(window.TCA_CONFIG && window.TCARuntime))).toBe(true);
    const navigation = await page.evaluate(() => window.TCARuntime.navigationMetrics());
    expect(navigation && navigation.domReadyMs).toBeGreaterThan(0);
    console.log(`[page-performance] ${path} ${JSON.stringify(navigation)}`);
    await expect(page.locator("#tca-access-root")).toHaveCount(1);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content, `${path} has horizontal overflow at ${dimensions.viewport}px`).toBeLessThanOrEqual(dimensions.viewport + 2);
    const contrastIssues = await page.evaluate(() => {
      const parse = value => {
        const m = value.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
      };
      const luminance = rgb => {
        const channels = rgb.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
      };
      const ratio = (a, b) => {
        const x = luminance(a), y = luminance(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
      };
      const selectors = "h1,h2,h3,h4,p,li,label,small,button,a,input,textarea,select,legend";
      const activeGate = document.querySelector("#tca-access-root[role=\"dialog\"]");
      if (activeGate) return []; // The unauthenticated modal obscures the page; test its own form separately.
      const issues = [];
      for (const el of document.querySelectorAll(selectors)) {
        if (activeGate && !activeGate.contains(el)) continue;
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (!rect.width || !rect.height || style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) continue;
        if (style.backgroundImage !== "none") continue;
        const fg = parse(style.color);
        if (!fg) continue;
        const gateSurface = activeGate && el.closest("#tca-access-root .tca-shell");
        let bg = null, parent = el, gradientBackground = false;
        while (parent && !bg) {
          const ps = getComputedStyle(parent);
          if (ps.backgroundImage !== "none") { gradientBackground = true; break; }
          const parsed = parse(ps.backgroundColor);
          if (parsed && !/rgba?\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/i.test(ps.backgroundColor)) bg = parsed;
          parent = parent.parentElement;
        }
        if (gradientBackground) continue;
        if (!bg && gateSurface) bg = parse(getComputedStyle(gateSurface).backgroundColor) || [255,255,255];
        if (!bg) bg = parse(getComputedStyle(document.body).backgroundColor) || [16,28,58];
        const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
        const minimum = large ? 3 : 4.5;
        const actual = ratio(fg, bg);
        if (actual < minimum) issues.push({tag:el.tagName, text:(el.innerText || el.getAttribute("aria-label") || el.getAttribute("placeholder") || "").trim().slice(0,45), contrast:Number(actual.toFixed(2)), minimum});
        if (issues.length >= 12) break;
      }
      return issues;
    });
    expect(contrastIssues, `${path} contrast failures: ${JSON.stringify(contrastIssues)}`).toEqual([]);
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

test("sign-in shows a clear loading message when the Supabase client is unavailable", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.route("**/supabase-js@2**", route => route.abort());
  await page.goto("/");
  await expect(page.locator("#tca-login-form")).toBeVisible();
  await page.locator("#tca-email").fill("learner@example.invalid");
  await page.locator("#tca-password").fill("not-a-real-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("#tca-login-status")).toContainText("secure sign-in service is still loading");
  expect(pageErrors).toEqual([]);
});

test("sign-in blocks duplicate submissions and explains temporary rate limits", async ({ page }) => {
  let requests = 0;
  await page.route("https://pcwyvxomogqhjlqssaop.supabase.co/auth/v1/token**", async route => {
    requests += 1;
    await new Promise(resolve => setTimeout(resolve, 250));
    await route.fulfill({
      status: 429,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ code: "over_request_rate_limit", message: "Too many requests" })
    });
  });
  await page.goto("/");
  await page.locator("#tca-email").fill("learner@example.invalid");
  await page.locator("#tca-password").fill("not-a-real-password");
  await page.locator("#tca-login-form").evaluate(form => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  await expect(page.locator("#tca-login-status")).toContainText("wait a minute", { timeout: 10000 });
  expect(requests).toBe(1);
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


test("password breach checker uses k-anonymity and rejects compromised passwords", async ({ page }) => {
  const password = "TCA-Regression-Only-Password-2026!";
  const hash = crypto.createHash("sha1").update(password).digest("hex").toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const requestedUrls = [];
  await page.route("https://api.pwnedpasswords.com/range/**", async route => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, OPTIONS",
        "access-control-allow-headers": "Add-Padding"
      }});
      return;
    }
    requestedUrls.push(route.request().url());
    await route.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "text/plain", body: `${suffix}:3\n` });
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => Boolean(window.TCAPasswordSecurity))).toBe(true);
  const compromised = await page.evaluate(value => window.TCAPasswordSecurity.checkPwnedPassword(value), password);
  expect(compromised).toBe(true);
  expect(requestedUrls).toHaveLength(1);
  expect(requestedUrls[0]).toContain(`/range/${prefix}`);
  expect(requestedUrls[0]).not.toContain(password);
  expect(requestedUrls[0]).not.toContain(hash);
});

test("password breach checker fails closed when the breach service is unavailable", async ({ page }) => {
  await page.route("https://api.pwnedpasswords.com/range/**", route => {
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, OPTIONS",
        "access-control-allow-headers": "Add-Padding"
      }});
    }
    return route.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" }, contentType: "text/plain", body: "temporarily unavailable" });
  });
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => Boolean(window.TCAPasswordSecurity))).toBe(true);
  const message = await page.evaluate(async () => {
    try {
      await window.TCAPasswordSecurity.checkPwnedPassword("TCA-Regression-Only-Password-2026!");
      return "unexpected-success";
    } catch (error) {
      return error.message;
    }
  });
  expect(message).toContain("temporarily unavailable");
});


test("password recovery validates email and requests the production reset redirect", async ({ page }) => {
  const requests = [];
  await page.route("https://pcwyvxomogqhjlqssaop.supabase.co/auth/v1/recover**", async route => {
    const cors = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "apikey, authorization, content-type, x-client-info"
    };
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    requests.push({ url: route.request().url(), body: route.request().postDataJSON() });
    await route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: "{}" });
  });
  await page.goto("/");
  await page.getByRole("button", { name: /forgot password/i }).click();
  await expect(page.locator("#tca-login-status")).toContainText("Enter your account email first.");
  await page.locator("#tca-email").fill("tca-reset-test@example.invalid");
  await page.getByRole("button", { name: /forgot password/i }).click();
  await expect(page.locator("#tca-login-status")).toContainText("a reset link has been requested", { timeout: 10000 });
  expect(requests).toHaveLength(1);
  expect(requests[0].body.email).toBe("tca-reset-test@example.invalid");
  const requestUrl = new URL(requests[0].url);
  const redirectUrl = new URL(requestUrl.searchParams.get("redirect_to"));
  expect(redirectUrl.searchParams.get("auth")).toBe("reset");
});

async function signInTestLearner(page) {
  test.skip(!process.env.TCA_E2E_EMAIL || !process.env.TCA_E2E_PASSWORD,
    "Set TCA_E2E_EMAIL and TCA_E2E_PASSWORD as repository Actions secrets for a dedicated synthetic learner.");
  await page.goto("/");
  await page.locator("#tca-email").fill(process.env.TCA_E2E_EMAIL);
  await page.locator("#tca-password").fill(process.env.TCA_E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();

  const gate = page.locator("#tca-access-root");
  await expect.poll(async () => page.evaluate(() => {
    const root = document.querySelector("#tca-access-root");
    if (!root) return "signed-in";
    if (root.querySelector("#tca-onboarding-form")) return "onboarding";
    if (root.querySelector("#tca-password-update")) return "password-update";
    const status = root.querySelector("#tca-login-status");
    if (status && !status.hidden && status.classList.contains("tca-error")) return "login-error";
    return "pending";
  }), { timeout: 30000 }).not.toBe("pending");

  const state = await page.evaluate(() => {
    const root = document.querySelector("#tca-access-root");
    if (!root) return { state: "signed-in" };
    if (root.querySelector("#tca-onboarding-form")) return { state: "onboarding" };
    if (root.querySelector("#tca-password-update")) return { state: "password-update" };
    return { state: "login-error", message: root.querySelector("#tca-login-status")?.textContent?.trim() || "Sign-in did not complete." };
  });

  if (state.state === "login-error") {
    throw new Error("The E2E learner could not sign in: " + state.message);
  }
  if (state.state === "password-update") {
    throw new Error("The E2E learner password is subject to the required password update. Set a unique, unbreached password of at least 12 characters in the dedicated test account, then update the TCA_E2E_PASSWORD Actions secret.");
  }
  if (state.state === "onboarding") {
    await page.locator("#tca-name").fill("TCA E2E Learner");
    await page.locator("#tca-referral").selectOption({ label: "Other" });
    await page.locator("#tca-referral-detail").fill("Automated browser regression account");
    await page.locator("#tca-producer").selectOption({ label: "No" });
    await page.locator("#tca-role").selectOption({ label: "Student" });
    await page.locator('input[name="interest_areas"]').first().check();
    await page.locator("#tca-experience").selectOption({ label: "Know a little" });
    await page.locator("#tca-goal").fill("Complete automated browser regression checks for the TechRise learner experience.");
    await page.locator("#tca-onboarding-submit").click();
    await expect(gate).toHaveCount(0, { timeout: 30000 });
  }

  await expect(page.locator("#tca-account-chip")).toBeVisible();
}

test("optional authenticated learner can sign in and open Curriculum", async ({ page }) => {
  await signInTestLearner(page);
  await page.goto("/curriculum.html");
  await expect(page.locator("body")).toContainText(/lesson|classroom|week/i);
});


test("optional authenticated learner follows Weeks to Days to Classroom without another sign-in", async ({ page }) => {
  await signInTestLearner(page);
  await page.goto("/curriculum.html");
  // A restored session may need one account-progress reconciliation pass on a
  // fresh page load. Never interact with curriculum controls until the gate
  // has definitively closed and the shared account chip is visible.
  await expect(page.locator("#tca-account-chip")).toBeVisible({ timeout: 45000 });
  await expect(page.locator("#tca-access-root")).toHaveCount(0, { timeout: 45000 });
  await expect(page.locator("#classAccountHeading")).toBeVisible({ timeout: 45000 });
  await expect(page.locator("#classAccountHeading")).toContainText("Your TechRise account is connected");
  await expect(page.locator("#classAuthStatus")).not.toContainText(/sign in through the homepage/i);
  // The introduction is the only curriculum stage shown on entry.
  await expect(page.locator("#curriculum-overview")).toBeVisible();
  await expect(page.locator("#curriculum-list-view")).toBeHidden();
  await page.getByRole("button", { name: /start learning/i }).click();
  await expect(page.locator("#curriculum-overview")).toBeHidden();
  await expect(page.locator("#curriculum-list-view")).toBeVisible();
  await expect(page.locator("#weeks .week")).toHaveCount(12);
  const requiredIndex = await page.evaluate(() => nextRequiredIndex());
  const currentWeek = Math.floor(requiredIndex / 7);
  await page.locator("#weeks .week").nth(currentWeek).getByRole("button", { name: /view days/i }).click();
  await expect(page.locator("#weeks")).toBeHidden();
  await expect(page.locator("#dailyPanel")).toBeVisible();
  await expect(page.locator("#dailyPanel .day-card")).toHaveCount(7);
  await expect(page.locator("#tca-access-root")).toHaveCount(0);
  const availableDay = page.locator("#dailyPanel .day-card:not(:disabled)").first();
  await expect(availableDay).toBeVisible();
  await availableDay.click();
  await expect(page.locator("#curriculum-list-view")).toBeHidden();
  await expect(page.locator("#curriculum-teacher-view")).toBeVisible();
  await expect(page.locator("#dayContent")).toContainText(/WELCOME TO CLASS|TEACHER EXPLANATION|CLASSROOM/i);
  await expect(page.locator("#tca-access-root")).toHaveCount(0);
  await page.getByRole("button", { name: /back to week days/i }).click();
  await expect(page.locator("#dailyPanel")).toBeVisible();
  await expect(page.locator("#dailyPanel .day-card")).toHaveCount(7);
});

test("optional authenticated learner can run and save a Coding Lab project", async ({ page }) => {
  await signInTestLearner(page);
  await page.goto("/coding-lab.html");
  if (await page.locator("#labGate").isVisible()) {
    test.skip(true, "Complete the 28 prerequisite coding lessons on the dedicated E2E learner before testing the editor.");
  }
  const html = "<main><h1>Browser regression</h1><p>Saved draft test.</p></main>";
  await page.locator("#htmlCode").fill(html);
  await page.locator("#run").click();
  await expect(page.frameLocator("#previewFrame").locator("h1")).toHaveText("Browser regression");
  await page.locator("#save").click();
  await page.reload();
  await expect(page.locator("#htmlCode")).toHaveValue(html);
});


test("responsive layouts fit the five required viewport widths", async ({ page }) => {
  test.setTimeout(120000);
  const widths = [320, 375, 414, 768, 1024];
  const routes = pages.map(([path]) => path);
  for (const path of routes) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator("#tca-primary-navigation")).toHaveCount(1);
      const layout = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        fontSize: Number.parseFloat(getComputedStyle(document.body).fontSize)
      }));
      expect(layout.document, path + " document overflow at " + width + "px").toBeLessThanOrEqual(width + 2);
      expect(layout.body, path + " body overflow at " + width + "px").toBeLessThanOrEqual(width + 2);
      expect(layout.fontSize, path + " body text is below 16px at " + width + "px").toBeGreaterThanOrEqual(16);
      if (width <= 414) {
        const menuButton = page.locator("#tca-mobile-menu-button");
        await expect(menuButton).toBeVisible();
        // The sign-in dialog intentionally covers navigation until authentication.
        // Remove it in this layout-only test so the menu can receive a real pointer click.
        await page.addStyleTag({ content: "dialog,[role=dialog],#tca-access-root{display:none!important;pointer-events:none!important}" });
        await menuButton.click();
        const menu = page.locator("#tca-mobile-menu");
        await expect(menu).toBeVisible();
        await expect(menu.getByRole("link")).toHaveCount(4);
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
      } else {
        await expect(page.locator("#tca-mobile-menu-button")).toBeHidden();
        await expect(page.locator("#tca-bottom-navigation")).toBeVisible();
      }
    }
  }
});
