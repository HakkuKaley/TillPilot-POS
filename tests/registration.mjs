import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chromium } from "playwright-core";

const url = "http://127.0.0.1:45333";
const postgres = process.env.TILL_PG === "1";
const server = spawn(process.execPath, ["server/server.mjs"], {
  env: {
    ...process.env,
    PORT: "45333",
    TILL_DEMO: "0",
    TILL_PG: postgres ? undefined : "0",
    TILL_FILE: ":memory:",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const exited = once(server, "close");

let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    exited.then(([code]) => { throw Error("Test server exited with code " + code); }),
  ]);
  const post = (route, data) =>
    fetch(url + "/" + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  const owner = {
    store: "Corner Store",
    name: "Store Owner",
    id: "Owner_1",
    pin: "426813",
    confirmPin: "426813",
  };
  assert.equal((await post("login", { id: "admin", pin: "2468" })).status, 400);
  assert.equal((await post("register", { ...owner, store: "   " })).status, 400);
  assert.equal((await post("register", { ...owner, pin: "1234", confirmPin: "1234" })).status, 400);

  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(5000);
  await page.goto(url);
  await page.getByRole("heading", { name: "Register your store" }).waitFor();
  assert.equal(await page.getByText("Demo accounts").count(), 0);
  await page.getByLabel("Store name").fill(owner.store);
  await page.getByLabel("Your name").fill(owner.name);
  await page.getByLabel("Account ID").fill(owner.id);
  await page.getByPlaceholder("Enter your PIN").fill(owner.pin);
  await page.getByLabel("Confirm PIN").fill("123456");
  await page.getByRole("button", { name: "Register store" }).click();
  assert.equal(await page.getByRole("alert").innerText(), "PINs do not match");
  await page.getByLabel("Confirm PIN").fill(owner.confirmPin);
  await page.getByRole("button", { name: "Register store" }).click();
  await page.getByRole("status").getByText("Store registered.", { exact: false }).waitFor();
  assert.equal(await page.getByLabel("Account ID").inputValue(), "owner_1");
  assert.equal((await post("register", { ...owner, id: "another" })).status, 400);

  await page.getByPlaceholder("Enter your PIN").fill(owner.pin);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByText("Sales overview").waitFor();
  const signedIn = (route, data = {}) => page.request.post(url + "/" + route, { data });
  const state = await (await signedIn("state")).json();
  assert.equal(state.db, postgres ? "PostgreSQL" : "SQLite");
  assert.equal(state.settings.store, owner.store);
  assert.equal(state.role, "Admin");
  assert.equal(state.staff[0].name, owner.name);
  assert.equal(state.products.length, 0);
  assert.equal(state.sales.length, 0);
  assert.equal(state.contacts.length, 0);
  const product = await signedIn("product", {
    sku: "TEA1",
    name: "Himalayan tea",
    category: "Drinks",
    unit: "pack",
    price: 12500,
    cost: 8000,
    stock: 5,
  });
  assert.ok(product.ok(), await product.text());
  const cart = [{ sku: "TEA1", qty: 2 }];
  const sale = { cart, method: "Cash", discount: 0, rate: 0, total: 25000 };
  const rejected = await signedIn("checkout", { ...sale, id: randomUUID(), tender: 24999 });
  assert.equal(rejected.status(), 400);
  assert.equal((await (await signedIn("state")).json()).products[0].stock, 5);

  await page.setViewportSize({ width: 1440, height: 940 });
  await page.reload();
  await page.getByRole("button", { name: "New sale", exact: true }).click();
  const scan = page.getByPlaceholder("Search products or scan SKU");
  for (let i = 0; i < 2; i++) {
    await scan.fill("TEA1");
    await scan.press("Enter");
  }
  await page.getByLabel("Cash received").fill("300");
  await page.getByText("Rs. 50.00", { exact: true }).waitFor();
  await page.getByText("Complete sale · Rs. 250.00").click();
  await page.getByText("Himalayan tea × 2").waitFor();
  const sold = await (await signedIn("state")).json();
  assert.equal(sold.products[0].stock, 3);
  assert.equal(sold.sales.length, 1);
  const id = sold.sales[0].id;
  const receipt = await (await signedIn("receipt", { id })).json();
  assert.equal(receipt.sale.total, 25000);
  assert.equal(receipt.sale.tender, 30000);
  assert.equal(receipt.items[0].qty, 2);
  const retry = await signedIn("checkout", { ...sale, id, tender: 30000 });
  assert.ok(retry.ok(), await retry.text());
  const afterRetry = await (await signedIn("state")).json();
  assert.equal(afterRetry.sales.length, 1);
  assert.equal(afterRetry.products[0].stock, 3);
  console.log(`PASS ${state.db} store registration, sign-in, cash checkout, receipt, stock and retry`);
} finally {
  try {
    await browser?.close();
  } finally {
    server.kill();
    await exited;
  }
}
