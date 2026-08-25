import fs from "fs";
import path from "path";
import { chromium, type Page } from "playwright-core";

const OUT = "/tmp/bmg-browser-shots";
const BASE = process.env.E2E_BASE ?? "http://localhost:3001";

async function shot(page: Page, name: string, fullPage = true): Promise<void> {
  fs.mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });
}

async function main(): Promise<void> {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.context().addCookies([{ name: "BMG_LOCALE", value: "he", url: BASE }]);
  const issues: string[] = [];
  const jsErrors: string[] = [];
  page.on("pageerror", (error) => {
    jsErrors.push(error.message);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      if (!text.includes("favicon") && !text.includes("Download the React DevTools") && !text.includes("caret-color")) {
        jsErrors.push(text);
      }
    }
  });

  const visit = async (name: string, url: string, check: (html: string) => void) => {
    const res = await page.goto(url, { waitUntil: "networkidle" });
    if (!res || res.status() >= 400) issues.push(`${name}: HTTP ${res?.status()}`);
    await shot(page, name);
    await shot(page, `${name}-fold`, false);
    const html = await page.content();
    if (html.includes("Application error") || html.includes("Unhandled Runtime")) {
      issues.push(`${name}: runtime error overlay`);
    }
    check(html);
  };

  await visit("guest-il", `${BASE}/g/group_il_1?t=tok_gil_group`, (html) => {
    if (!html.includes('dir="rtl"')) issues.push("guest-il: not rtl");
    if (!html.includes("תפריט") && !html.includes("Menu")) issues.push("guest-il: missing menu control");
  });
  await page.getByText("ציון, תאריכים ותמונות").click();
  await page.getByText("בחירת ערב").click();
  const attend = page.getByRole("button", { name: "אגיע" });
  if ((await attend.count()) > 0) {
    await attend.first().click();
    await page.waitForTimeout(400);
    await shot(page, "guest-il-voted");
  }

  await visit("host-tamar", `${BASE}/host/dinner_tamar?t=tok_tamar_host`, (html) => {
    if (html.includes("חסר כתובת")) issues.push("host: missing-address copy");
    if (!html.includes("דיזנגוף")) issues.push("host: missing Form address");
  });

  await visit("rate-gil", `${BASE}/rate/dinner_noa?t=tok_gil_rate`, (html) => {
    if (html.includes("Unauthorized")) issues.push("rate-gil: unauthorized");
  });
  await visit("rate-gil-tamar", `${BASE}/rate/dinner_tamar?t=tok_gil_rate_tamar`, (html) => {
    if (html.includes("Unauthorized")) issues.push("rate-gil-tamar: unauthorized");
    if (!html.includes("הגשת ציונים") && !html.includes("Score the dinner")) {
      issues.push("rate-gil-tamar: missing rate title");
    }
  });

  await page.goto(`${BASE}/g/group_il_1?t=tok_gil_group`);
  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.waitForTimeout(400);
  await shot(page, "guest-il-en");
  if ((await page.evaluate(() => document.documentElement.dir)) !== "ltr") {
    issues.push("guest-il-en: dir not ltr after EN");
  }

  await visit("guest-nyc", `${BASE}/g/group_nyc_1?t=tok_alex_group`, (html) => {
    if (!html.includes("Bedford")) issues.push("guest-nyc: missing address");
    if (!html.includes("7:30") && !html.includes("19:30")) issues.push("guest-nyc: time not evening NY");
  });

  await visit("rate-sam", `${BASE}/rate/dinner_nyc?t=tok_sam_rate`, (html) => {
    if (html.includes("Unauthorized")) issues.push("rate-sam: unauthorized");
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/admin/login`);
  await page.locator('input[name="password"]').fill("dev-admin");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => u.pathname === "/admin" || u.pathname.startsWith("/admin?"), {
    timeout: 10_000,
  });
  await page.getByRole("button", { name: "עב", exact: true }).click();
  await page.waitForTimeout(400);
  await page.goto(`${BASE}/admin?season=season_il9`);
  await page.waitForLoadState("networkidle");
  await shot(page, "admin-home-il-he");
  const ilHome = await page.content();
  if (!ilHome.includes("bmg-table")) issues.push("admin-home-il-he: table markup missing");
  if ((await page.evaluate(() => document.documentElement.dir)) !== "rtl") {
    issues.push("admin-il-he: dir not rtl");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "admin-home-il-he-phone", false);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/admin/groups/group_il_1?season=season_il9`);
  await shot(page, "admin-group-il-he");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot(page, "admin-group-il-he-phone", false);
  await page.setViewportSize({ width: 1280, height: 900 });

  const registrationLink = page.locator("aside a").filter({ hasText: /הרשמה|Registration/ }).first();
  await registrationLink.click();
  await page.waitForURL((u) => u.pathname.includes("/admin/registration"), { timeout: 10_000 });
  await shot(page, "admin-reg-from-nav");
  if (!page.url().includes("/admin/registration")) {
    issues.push("admin-nav: sidebar click did not reach registration");
  }

  for (const [name, pathName] of [
    ["admin-reg", "/admin/registration"],
    ["admin-place", "/admin/placement"],
    ["admin-settings", "/admin/settings"],
    ["admin-group-il", "/admin/groups/group_il_1"],
    ["admin-group-nyc", "/admin/groups/group_nyc_1"],
  ] as const) {
    await visit(name, `${BASE}${pathName}`, () => undefined);
  }

  await browser.close();
  console.info("shots:", OUT);
  if (jsErrors.length) {
    console.info("JS ERRORS:");
    for (const error of jsErrors) console.info("-", error);
    issues.push(...jsErrors.map((error) => `js: ${error}`));
  }
  if (issues.length) {
    console.info("ISSUES:");
    for (const issue of issues) console.info("-", issue);
    process.exitCode = 1;
  } else {
    console.info("no scripted issues");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
