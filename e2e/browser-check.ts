import { chromium } from "playwright-core";

async function main(): Promise<void> {
  const base = process.env.E2E_BASE ?? "http://localhost:3001";
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  const failures: string[] = [];

  await page.goto(`${base}/g/group_il_1?t=tok_gil_group`);
  const ilDir = await page.evaluate(() => document.documentElement.dir);
  const ilLang = await page.evaluate(() => document.documentElement.lang);
  const ilText = await page.locator("h1").first().textContent();
  if (ilDir !== "rtl") failures.push(`IL dir=${ilDir}`);
  if (ilLang !== "he") failures.push(`IL lang=${ilLang}`);
  if (!ilText?.includes("קבוצת") && !ilText?.includes("Guest")) failures.push(`IL title=${ilText}`);

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await page.waitForTimeout(500);
  const enDir = await page.evaluate(() => document.documentElement.dir);
  if (enDir !== "ltr") failures.push(`after EN dir=${enDir}`);

  await page.goto(`${base}/g/group_nyc_1?t=tok_alex_group`);
  const nycText = await page.content();
  if (!nycText.includes("Bedford")) failures.push("NYC missing Bedford address");
  if (!nycText.includes("7:30") && !nycText.includes("19:30")) failures.push("NYC missing 7:30 evening time");
  const nycDir = await page.evaluate(() => document.documentElement.dir);
  if (nycDir !== "ltr") failures.push(`NYC dir=${nycDir} (cookie may still be he if switcher did not persist)`);

  await page.goto(`${base}/host/dinner_tamar?t=tok_tamar_host`);
  const host = await page.content();
  if (!host.includes("דיזנגוף")) failures.push("host missing Form address");
  if (host.includes("חסר כתובת")) failures.push("host shows missing-address pill");

  await page.goto(`${base}/rate/dinner_noa?t=tok_gil_rate`);
  const alreadyDone = (await page.content()).includes("Thanks") || (await page.content()).includes("תודה");
  if (!alreadyDone) {
    const scores = [8, 7, 8, 8];
    const rows = page.locator("fieldset");
    for (let i = 0; i < scores.length; i += 1) {
      await rows.nth(i).getByRole("button", { name: String(scores[i]), exact: true }).click();
    }
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(800);
    const after = await page.content();
    if (!after.includes("Thanks") && !after.includes("תודה")) failures.push("rate submit did not lock");
  }

  await page.goto(`${base}/admin/login`);
  await page.locator('input[name="password"]').fill("dev-admin");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => url.pathname === "/admin" || url.pathname.startsWith("/admin?"), {
    timeout: 10_000,
  });
  const admin = await page.content();
  if (!admin.includes("season_il9") && !admin.includes("season_nyc2026") && !admin.includes("il-9")) {
    failures.push("admin missing season options");
  }

  await page.goto(`${base}/admin/registration`);
  const reg = await page.content();
  if (!reg.includes("מאיה") && !reg.includes("נועה") && !reg.includes("Alex") && !reg.includes("Jordan")) {
    failures.push("registration missing roster names");
  }

  await browser.close();
  if (failures.length > 0) {
    console.error(failures.join("\n"));
    process.exit(1);
  }
  console.info("browser-check ok: IL RTL, EN switch, NYC address/time, host address, admin login");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
