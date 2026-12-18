import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["server/server.mjs"], {
  env: { ...process.env, PORT: "45334", TILL_PG: "0", TILL_FILE: ":memory:" },
  stdio: ["ignore", "pipe", "inherit"],
});
let b;
try {
  await once(server.stdout, "data");
  b = await chromium.launch({ channel: "chrome" });
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(4000);
  await p.goto("http://127.0.0.1:45334");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.getByPlaceholder("Enter your PIN").fill("2468");
  await click("Sign in");
  await click("New sale");
  const items = p.locator(".products button");
  const panel = p.locator(".order-panel");
  const submit = p.locator(".complete-order");
  const search = p.getByPlaceholder("Search products or scan SKU");
  const view = async (name) =>
    p.getByRole("radio", { name, exact: true }).click();
  await click("Drinks");
  await search.fill("tea");
  await view("List");
  assert.equal(await items.count(), 1);
  assert.equal(await search.inputValue(), "tea");
  await items.first().click();
  await view("Cards");
  assert.match(await items.first().innerText(), /Qty 1/);
  await click("Decrease");
  await search.clear();
  assert.equal(await items.count(), 3);
  await click("All");
  await search.fill("1001");
  assert.equal(await items.count(), 1);
  await search.press("Enter");
  await items.first().click();
  assert.equal(await items.first().getAttribute("data-ordered"), "true");
  assert.match(await items.first().innerText(), /24 kg left/);
  await click("Decrease");
  const quantity=p.getByLabel("Quantity for Basmati rice");
  await quantity.fill("0");
  await quantity.press("Enter");
  assert.match(await items.first().innerText(), /26 kg left/);
  assert.equal(await items.first().getAttribute("data-ordered"), "false");
  await p
    .locator(".register > div")
    .first()
    .screenshot({ path: "work/catalog-light.png" });
  const prices = await p
    .locator(".product-foot strong")
    .evaluateAll((nodes) =>
      nodes.slice(0, 4).map((n) => n.getBoundingClientRect().top),
    );
  assert.equal(new Set(prices).size, 1);
  await panel.screenshot({ path: "work/checkout-empty.png" });
  const empty = await submit.boundingBox();
  for (let i = 0; i < 4; i++) await items.nth(i).click();
  await panel.screenshot({ path: "work/order-after.png" });
  const filled = await submit.boundingBox();
  console.log({ empty, filled });
  for (let i = 4; i < 12; i++) await items.nth(i).click();
  const full = await submit.boundingBox();
  console.log({ full });
  assert.ok(full.y + full.height <= 768);
  assert.equal(empty.y, full.y);
  assert.ok(
    await p
      .locator(".order-lines")
      .evaluate((el) => el.scrollTop > 0 && el.scrollHeight > el.clientHeight),
  );
  await view("List");
  await p.locator(".catalog-sheet").screenshot({ path: "work/list-light.png" });
  await view("Cards");
  await click("Change theme");
  await panel.screenshot({ path: "work/order-dark.png" });
  await p
    .locator(".register > div")
    .first()
    .screenshot({ path: "work/catalog-dark.png" });
  for (const method of [
    "Card",
    "QR",
    "Khalti",
    "eSewa",
    "Fonepay",
    "Khata",
    "Cash",
  ]) {
    await p.getByLabel("Payment", { exact: true }).selectOption(method);
    assert.equal(
      await p.getByLabel("Cash received").isVisible(),
      method === "Cash",
    );
    assert.equal(
      await p
        .getByLabel("Customer", { exact: true })
        .evaluate((el) => el.required),
      method === "Khata",
    );
  }
  for (const [width, height] of [
    [1280, 720],
    [900, 768],
    [390, 844],
    [360, 740],
  ]) {
    await p.setViewportSize({ width, height });
    assert.ok(
      await items.evaluateAll((cards) =>
        cards.every((c) => c.scrollWidth <= c.clientWidth + 1),
      ),
    );
    await view("List");
    assert.ok(
      await items.evaluateAll((rows) =>
        rows.every((r) => r.scrollWidth <= r.clientWidth + 1),
      ),
    );
    if (width === 360)
      await p
        .locator(".catalog-sheet")
        .screenshot({ path: "work/list-mobile.png" });
    await view("Cards");
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width > 720) {
      const box = await submit.boundingBox();
      console.log(width, box.y + box.height);
      assert.ok(box.y + box.height <= height);
    }
  }
  await view("List");
  await p.reload();
  await p
    .locator('.products[data-layout="List"]')
    .waitFor({ state: "attached", timeout: 4000 });
  console.log(
    "PASS order panel, scrolling, payment methods, responsive widths",
  );
} finally {
  await b?.close();
  server.kill();
}
