import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server/server.mjs"], {
  env: {
    ...process.env,
    TILL_PG: "0",
    SEED: "1",
    TILL_FILE: ":memory:",
    PORT: "45332",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const p = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 0.65,
  });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const shot = (key) =>
    process.env.NO_SCREENSHOTS
      ? Promise.resolve()
      : p.screenshot({ path: "work/design-" + key + ".png" });
  await p.goto("http://127.0.0.1:45332");
  await p.getByPlaceholder("Enter your PIN").waitFor();
  await p.evaluate(() => document.fonts.ready);
  await shot("login");
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.setViewportSize({ width: 1440, height: 960 });
  await click("Change theme");
  await p.getByPlaceholder("Enter your PIN").fill("2468");
  await click("Sign in");
  await p.getByText("Sales overview").waitFor();
  const pages = [
    "Dashboard",
    "Point of sale",
    "Sales",
    "Inventory",
    "Purchases",
    "Customers",
    "Digital Khata",
    "Expenses",
    "Employees",
    "Reports",
    "Settings",
  ];
  await click("Toggle navigation");
  assert.equal(await p.locator("aside").evaluate((el) => el.offsetWidth), 72);
  await click("Toggle navigation");
  const navHeight = await p
    .locator("nav button")
    .first()
    .evaluate((el) => el.offsetHeight);
  assert.equal(navHeight, 36);
  for (const width of [1440, 900, 390, 360]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 960 });
    for (const theme of ["dark", "light"]) {
      if (
        (await p.evaluate(() =>
          document.documentElement.classList.contains("dark"),
        )) !==
        (theme === "dark")
      )
        await click("Change theme");
      for (const page of pages) {
        if (width < 850) await click("Toggle navigation");
        await p
          .locator("nav")
          .getByRole("button", { name: page, exact: true })
          .click();
        await p
          .getByRole("heading", { level: 1, name: page, exact: true })
          .waitFor();
        const delta = await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (delta > 1) errors.push([width, theme, page, delta]);
        if (page === "Dashboard") {
          if (width === 1440 || width === 390) {
            await p.waitForTimeout(270);
            await shot(width + "-" + theme + "-" + page);
          }
          const paymentMethods = p
            .getByRole("list", { name: "Payments by method" })
            .getByRole("listitem");
          assert.ok((await paymentMethods.count()) > 0);
          assert.match(await paymentMethods.first().innerText(), /\d+\.\d%/);
          const period = p.getByRole("radiogroup", {
            name: "Reporting period",
          });
          await period.getByText("14 days").click();
          await p.keyboard.press("ArrowRight");
          await p.keyboard.press("Space");
          await period
            .getByRole("radio", { name: "30 days", checked: true })
            .waitFor();
          await period.getByText("7 days").click();
          await p.locator(".plot .recharts-area-curve").first().waitFor();
        }
        if (
          ["Customers", "Digital Khata", "Inventory", "Sales"].includes(page)
        ) {
          const radios = p
            .getByRole("radiogroup", { name: page + " filter" })
            .getByRole("radio");
          const count = await radios.count();
          assert.ok(count >= 3);
          for (let i = count - 1; i >= 0; i--) {
            await radios.nth(i).click();
            if (page === "Inventory") {
              const rows = p
                .locator(".ledger-book tbody tr")
                .filter({ has: p.getByRole("button", { name: "Restock" }) });
              assert.equal(await rows.count(), [12, 3, 0][i]);
              if (i === 1) {
                const search = p.getByLabel("Search inventory");
                await search.fill("tea");
                assert.equal(await rows.count(), 1);
                assert.match(await rows.first().innerText(), /Himalayan tea/i);
                await search.clear();
              }
            }
            assert.equal(
              await radios.nth(i).getAttribute("aria-checked"),
              "true",
            );
          }
        }
        if (page === "Sales" && width === 390) {
          await click("Receipt");
          await p.getByRole("dialog").waitFor();
          await p.emulateMedia({ media: "print" });
          assert.equal(await p.locator("#root").isVisible(), false);
          assert.ok(await p.getByRole("dialog").isVisible());
          assert.ok((await p.pdf()).length > 1000);
          await p.emulateMedia({ media: "screen" });
          await click("Close");
        }
        if (
          (width === 1440 && page !== "Dashboard") ||
          (width === 390 && ["Point of sale"].includes(page))
        ) {
          await p.waitForTimeout(270);
          await shot(width + "-" + theme + "-" + page);
        }
      }
      console.log(width, theme, "11 pages checked");
    }
  }
  await click("Toggle navigation");
  await click("Sign out");
  await p.locator("[name=id]").fill("cashier");
  await p.getByPlaceholder("Enter your PIN").fill("1357");
  await click("Sign in");
  await p.getByText("Sales overview").waitFor();
  await click("Toggle navigation");
  assert.equal(await p.locator("nav button").count(), 6);
  await click("Inventory");
  assert.equal(
    await p.getByRole("button", { name: "Add product", exact: true }).count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log("PASS theme, layout, reporting period, cashier UI");
} finally {
  await browser?.close();
  server.kill();
}
