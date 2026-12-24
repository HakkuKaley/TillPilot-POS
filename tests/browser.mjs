import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server/server.mjs"], {
  env: {
    ...process.env,
    PORT: "45328",
    SEED: "1",
    TILL_PG: "0",
    TILL_FILE: ":memory:",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(server.stdout, "data");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const p = await browser.newPage({ viewport: { width: 1440, height: 940 } });
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => console.error(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 160));
  });
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("http://127.0.0.1:45328");
  await p.getByPlaceholder("Enter your PIN").fill("2468");
  await click("Sign in");
  await p.getByText("Sales overview").waitFor();
  await p.waitForTimeout(2100);
  await p.screenshot({ path: "work/dashboard.png" });
  await click("New sale");
  const scan = p.getByPlaceholder("Search products or scan SKU");
  for (let i = 0; i < 2; i++) {
    await scan.fill("1001");
    await scan.press("Enter");
  }
  const qty = p.getByLabel("Quantity for Basmati rice");
  await qty.fill("26");
  assert.ok(await p.locator(".products button").first().isDisabled());
  await qty.fill("27");
  assert.ok(await qty.evaluate((el) => !el.validity.valid));
  await qty.fill("2");
  await qty.press("Enter");
  await p.getByLabel("Discount type").selectOption("%");
  await p.getByLabel("Discount (%)").fill("10");
  await p.locator(".receipt-total").getByText("Rs. 333.00").waitFor();
  await click("Hold");
  await click("Resume");
  assert.equal(await p.getByLabel("Discount (%)").inputValue(), "10");
  await p.getByLabel("Discount type").selectOption("Rs.");
  await p.getByLabel("Discount (Rs.)").fill("20");
  await p.getByLabel("Cash received").fill("400");
  await p.getByText("Rs. 50.00", { exact: true }).waitFor();
  await p.getByText("Complete sale · Rs. 350.00").click();
  await p.getByText("Basmati rice × 2").waitFor();
  await p.emulateMedia({ media: "print" });
  assert.ok(await p.locator(".receipt-items tbody tr").isVisible());
  assert.ok((await p.getByRole("dialog").boundingBox()).y >= 0);
  assert.ok((await p.locator(".receipt-items").boundingBox()).y >= 0);
  assert.ok((await p.pdf({ path: "work/receipt-proof.pdf" })).length > 1000);
  await p.emulateMedia({ media: "screen" });
  await click("Close");
  await click("Sales");

  await click("Refund");
  await p.getByLabel("Return 1001").fill("1");
  await click("Confirm refund · Rs. 175.00");
  await p.getByText("Partial · Rs. 175.00").waitFor();
  await click("Refund");
  await click("Select all remaining");
  await click("Confirm refund · Rs. 175.00");
  await p.getByText("Refunded", { exact: true }).waitFor();
  await click("Reports");
  const download = p.waitForEvent("download");
  await click("Excel");
  const exported = await download;
  assert.equal(await exported.failure(), null);
  const { Workbook } = (await import("exceljs")).default;
  const book = new Workbook();
  await book.xlsx.readFile(await exported.path());
  const sales = book.getWorksheet("Sales");
  assert.equal(sales.getCell("D2").value, 0);
  assert.equal(sales.getCell("F2").value, 350);
  assert.equal(book.getWorksheet("Profit").getCell("A6").value, "Net profit");
  for (const name of [
    "Inventory",
    "Purchases",
    "Customers",
    "Digital Khata",
    "Expenses",
    "Employees",
    "Settings",
    "Dashboard",
  ]) {
    await click(name);
    await p.getByRole("heading", { name, exact: true, level: 1 }).waitFor();
  }
  async function form(action, values) {
    await click(action);
    for (const [k, v] of Object.entries(values)) {
      const el = p.locator('[role="dialog"] [name="' + k + '"]');
      if (typeof v === "number") await el.selectOption({ index: v });
      else await el.fill(v);
    }
    await click("Save");
    await p.getByRole("dialog").waitFor({ state: "hidden" });
  }
  await click("Inventory");
  await form("Add product", {
    sku: "NEP1",
    name: "Dhaka cap",
    variant: "Blue",
    category: "Clothing",
    unit: "piece",
    price: "500",
    cost: "300",
    stock: "10",
  });
  await p.getByRole("gridcell", { name: "Dhaka cap · Blue" }).waitFor();
  await p
    .getByRole("row")
    .filter({ hasText: "NEP1" })
    .getByText("Edit")
    .click();
  await p.locator('[role="dialog"] [name="category"]').fill("Apparel");
  await click("Save");
  await p.getByRole("gridcell", { name: "Apparel" }).waitFor();
  await click("Purchases");
  await form("Add supplier", { name: "Pokhara Textiles" });
  await form("Add purchase", { contact: 1, sku: 1, qty: "3", cost: "150" });
  await click("Customers");
  await click("Add customer");
  const phone = p.locator('input[name="phone"]');
  await phone.fill("981234567890123");
  assert.ok(await phone.evaluate((el) => !el.checkValidity()));
  await phone.fill("01-5550103");
  assert.ok(await phone.evaluate((el) => el.checkValidity()));
  await click("Close");
  await form("Add customer", { name: "Sita Gurung", phone: "9812345678" });
  await click("New sale");
  await scan.fill("NEP1");
  const newCard = p.locator(".products button");
  await newCard.getByText("Apparel", { exact: true }).waitFor();
  assert.equal(await newCard.locator("svg").count(), 0);
  assert.match(await newCard.innerText(), /Dhaka cap · Blue/);
  await scan.press("Enter");
  await p
    .getByLabel("Customer", { exact: true })
    .selectOption({ label: "Sita Gurung" });
  await p.getByLabel("Payment", { exact: true }).selectOption("Khata");
  await p.getByText("Complete sale · Rs. 500.00").click();
  await p.getByRole("dialog").waitFor();
  await click("Close");
  await click("Digital Khata");
  await form("Repay", { amount: "200" });
  await p.getByRole("gridcell", { name: "Rs. 300.00", exact: true }).waitFor();
  await click("Sales");
  await p
    .getByRole("row")
    .filter({ hasText: "Sita Gurung" })
    .getByText("Refund")
    .click();
  await click("Select all remaining");
  await p.getByText("Reduce Khata balance").waitFor();
  await p.getByText("Simulated payout").waitFor();
  await click("Confirm refund · Rs. 500.00");
  await p.getByRole("dialog").waitFor({ state: "hidden" });
  await click("Digital Khata");
  await p.getByText(/Payout · Return/).waitFor();
  assert.equal(
    await p.locator(".ledger-summary dd").first().innerText(),
    "Rs. 0.00",
  );
  await click("Sales");
  await p
    .locator(".ledger-summary")
    .getByText("Rs. 850.00", { exact: true })
    .waitFor();
  await click("Reports");
  assert.equal(
    await p.locator(".ledger-summary dd").first().innerText(),
    await p.locator("tbody tr:last-child td:last-child").innerText(),
  );
  await click("Expenses");
  await form("Add expense", { note: "Delivery", amount: "50" });
  await click("Employees");
  await form("Add employee", { name: "Sita", id: "sita", role: 1, pin: "5678" });
  const person = p.getByRole("row").filter({ hasText: "sita" });
  await person.getByText("Edit").click();
  await p.getByLabel("Display name").fill("Sita Lama");
  await p.getByText("Active account", { exact: true }).click();
  await click("Deactivate employee");
  await person.getByText("Inactive").waitFor();
  await person.getByText("Edit").click();
  await p.getByRole("switch", { name: "Active account" }).press("Space");
  await click("Save changes");
  await person.getByText("Active", { exact: true }).waitFor();
  await click("Settings");
  await form("Edit settings", { rate: "13", pan: "123456789" });
  await click("New sale");
  assert.equal(await p.getByLabel("VAT (%)").inputValue(), "13");
  await click("Dashboard");
  console.log(
    "PASS Chrome catalog, purchase, contacts, Khata, repayment, expense, staff and VAT",
  );
  await click("Change theme");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(3700);
  await p.screenshot({ path: "work/mobile.png" });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("Toggle navigation");
  await click("Point of sale");
  await scan.waitFor();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  console.log(
    "PASS Chrome dashboard, checkout, holds, PDF, refund, Excel, navigation, mobile",
  );
} finally {
  await browser?.close();
  server.kill();
}
