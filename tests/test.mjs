import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const server = spawn(process.execPath, ["server/server.mjs"], {
  env: {
    ...process.env,
    TILL_PG: process.env.TEST_PG || "0",
    SEED: "0",
    TILL_FILE: ":memory:",
    PORT: "45327",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let cookie = "";
async function post(route, body = {}, status = 200) {
  const r = await fetch("http://127.0.0.1:45327/" + route, {
    method: "POST",
    headers: { cookie, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
  const a = await r.json();
  assert.equal(r.status, status, JSON.stringify(a));
  return a;
}
try {
  await once(server.stdout, "data");
  await post("state", {}, 400);
  await post("login", { id: "admin", pin: "0000" }, 400);
  await post("login", { id: "admin", pin: "2468" });
  await post("product", {
    sku: "A",
    name: "Sam's",
    category: "Food",
    unit: "pc",
    stock: 10,
    price: 500,
  });
  await post("restock", { sku: "A", qty: 1 });
  await post("logout");
  await post("login", { id: "cashier", pin: "1357" });
  await post("restock", { sku: "A", qty: 1 }, 400);
  const sale = {
    id: randomUUID(),
    cart: [{ sku: "A", qty: 2 }],
    method: "Cash",
    discount: 100,
    rate: 1000,
    total: 990,
    tender: 1000,
  };
  await post("checkout", { ...sale, tender: 800 }, 400);
  await post("checkout", { ...sale, cart: [{ sku: "A", qty: 12 }] }, 400);
  await post(
    "checkout",
    {
      ...sale,
      cart: [
        { sku: "A", qty: 1 },
        { sku: "A", qty: 1 },
      ],
    },
    400,
  );
  await post("checkout", sale);
  await post("checkout", sale);
  const state = await post("state");
  assert.equal(state.sales.length, 1);
  assert.equal(state.products.find((p) => p.sku === "A").stock, 9);
  assert.equal((await post("receipt", { id: sale.id })).items[0].qty, 2);
  await post("refund", { id: sale.id }, 400);
  await post("login", { id: "admin", pin: "2468" });
  await post("receipt", { id: randomUUID() }, 400);
  await post("checkout", sale, 400);
  assert.equal(
    (await post("refund", { id: sale.id })).products.find((p) => p.sku === "A")
      .stock,
    11,
  );
  await post("refund", { id: sale.id }, 400);
  const supplier = state.contacts.find((x) => x.kind === "Customer").id;
  for (const phone of [
    "9812367534643764367346743",
    "123",
    "98765432xx",
    "0000000000",
    "98123456789",
  ])
    for (const kind of ["Customer", "Supplier"])
      await post(kind, { name: "Invalid", phone }, 400);
  await post("settings", { store: "Test", rate: 0, pan: "123" }, 400);
  await post("Expense", { amount: 100, note: "   " }, 400);
  await post("hold", { ...sale, contact: "", discount: 1001 }, 400);
  await post("hold", { ...sale, contact: "", discountRate: 5000 }, 400);
  await post(
    "hold",
    { ...sale, contact: "", cart: [{ sku: "A", qty: 12 }] },
    400,
  );
  await post(
    "hold",
    {
      ...sale,
      contact: "",
      cart: [
        { sku: "A", qty: 1 },
        { sku: "A", qty: 1 },
      ],
    },
    400,
  );
  const admin = await post("Supplier", { name: "Patan Wholesale" });
  const contact = admin.contacts.find((x) => x.kind === "Supplier").id;
  await post("Purchase", { contact, sku: "A", qty: 2, cost: 300 });
  await post("Expense", { amount: 100, note: "Delivery" });
  const ram = await post("Customer", {
    name: "Ram",
    phone: "+977 981-234-5678",
  });
  assert.equal(ram.contacts.find((c) => c.name === "Ram").phone, "9812345678");
  const credit = {
    ...sale,
    id: randomUUID(),
    method: "Khata",
    contact: supplier,
  };
  await post("checkout", credit);
  await post("Repayment", { amount: 990, contact: supplier });
  await post("Repayment", { amount: 1, contact: supplier }, 400);
  await post("checkout", { ...sale, id: randomUUID(), method: "QR" });
  await post("hold", { ...sale, contact: "", rate: -1 }, 400);
  await post("hold", { ...sale, contact: "missing" }, 400);
  const held = await post("hold", { ...sale, contact: "" });
  assert.equal(held.holds.length, 1);
  assert.equal(
    (await post("discard", { id: held.holds[0].id })).holds.length,
    0,
  );
  const employee = { id: "mira", name: "Mira", role: "Cashier", pin: "3456" };
  const employees = (await post("employee", employee)).staff;
  assert.equal(employees.find((person) => person.id === "mira").name, "Mira");
  await post("employee", { ...employee, id: "MIRA" }, 400);
  assert.equal(
    (await post("settings", { store: "Kathmandu", rate: 1300 })).settings.rate,
    1300,
  );
  const mira = await post("login", { id: "mira", pin: "3456" });
  assert.equal(mira.settings.rate, 1300);
  assert.equal(mira.products.find((p) => p.sku === "A").stock, 9);
  assert.equal(mira.products[0].cost, undefined);
  await post("Expense", { amount: 1 }, 400);
  const profile = {
    id: "mira",
    role: "Cashier",
    name: "Mira Rai",
    active: false,
  };
  await post("editEmployee", profile, 400);
  const update = {
    sku: "A",
    name: "New item",
    category: "Apparel",
    unit: "piece",
    price: 800,
    cost: 700,
  };
  await post("Edit product", update, 400);
  const old = cookie;
  cookie = "";
  await post("login", { id: "admin", pin: "2468" });
  const own = { ...profile, id: "admin", role: "Admin" };
  await post("editEmployee", own, 400);
  await post("editEmployee", { ...own, role: "Cashier", active: true }, 400);
  await post("editEmployee", profile);
  const boss = cookie;
  cookie = old;
  await post("state", {}, 400);
  await post("login", { id: "mira", pin: "3456" }, 400);
  cookie = boss;
  await post("editEmployee", {
    ...profile,
    role: "Admin",
    active: true,
    pin: "8796",
  });
  await post("login", { id: "mira", pin: "3456" }, 400);
  cookie = "";
  const promoted = await post("login", { id: "mira", pin: "8796" });
  assert.equal(promoted.role, "Admin");
  assert.equal(promoted.staff.find((x) => x.id === "mira").name, "Mira Rai");
  assert.ok(promoted.staff.every((x) => !x.hash));
  cookie = boss;
  const part = {
    id: credit.id,
    requestId: randomUUID(),
    lines: [{ sku: "A", qty: 1 }],
    expected: 495,
    payout: 495,
  };
  await post("refund", { ...part, expected: 500 }, 400);
  await post("Edit product", update);
  assert.equal((await post("receipt", { id: credit.id })).items[0].price, 500);
  const first = await post("refund", part);
  const again = await post("refund", part);
  assert.equal(first.products.find((x) => x.sku === "A").stock, 10);
  assert.equal(again.products.find((x) => x.sku === "A").stock, 10);
  const remaining = again.sales.find((x) => x.id === credit.id);
  assert.deepEqual(
    [remaining.total, remaining.tax, remaining.cost, remaining.refunded],
    [495, 45, 300, null],
  );
  assert.equal(
    again.ledger.filter((x) => x.kind === "Credit refund").length,
    1,
  );
  await post("Repayment", { contact: supplier, amount: 1 }, 400);
  for (const lines of [
    [{ sku: "A", qty: 2 }],
    [
      { sku: "A", qty: 1 },
      { sku: "A", qty: 1 },
    ],
    [{ sku: "A", qty: 0 }],
    [{ sku: "B", qty: 1 }],
  ]) {
    await post("refund", { id: credit.id, lines }, 400);
  }
  await post("refund", { id: credit.id });
  const receipt = await post("receipt", { id: credit.id });
  assert.equal(receipt.sale.total, 990);
  assert.equal(receipt.returns.length, 2);
  assert.equal(receipt.items[0].returned, 2);
  await post("Edit product", { ...update, price: 500, cost: 300 });
  const mixed = {
    ...credit,
    id: randomUUID(),
    cart: [
      { sku: "A", qty: 3 },
      { sku: "1004", qty: 1 },
    ],
    discount: 101,
    rate: 1300,
    total: 4406,
  };
  await post("checkout", mixed);
  await post("Repayment", { contact: supplier, amount: 100 }, 200);
  for (const sku of ["A", "1004", "A", "A"])
    await post("refund", {
      id: mixed.id,
      requestId: randomUUID(),
      lines: [{ sku, qty: 1 }],
    });
  const r = await post("receipt", { id: mixed.id });
  assert.equal(
    r.returns.reduce((s, x) => s + x.amount, 0),
    4406,
  );
  assert.equal(
    r.returns.reduce((s, x) => s + x.tax, 0),
    507,
  );
  const after = await post("state");
  assert.equal(after.balances[supplier], 0);
  const clerk = await post("login", { id: "cashier", pin: "1357" });
  assert.equal(clerk.balances[supplier], 0);
  assert.ok(clerk.ledger.every((x) => x.kind === "Repayment"));
  assert.equal(clerk.sales[0].cost, undefined);
  await post("checkout", { ...credit, id: randomUUID() });
  assert.equal((await post("state")).balances[supplier], 990);
  console.log(
    "PASS cashier balance after refund, new credit and private payout rows",
  );
  assert.equal(
    after.ledger
      .filter((x) => x.kind === "Credit refund")
      .reduce((a, x) => a + x.amount, 0),
    1090,
  );
  assert.equal(after.products.find((x) => x.sku === "A").stock, 11);
  assert.equal(after.sales.find((x) => x.id === mixed.id).total, 0);
  console.log(
    "PASS session revocation, self-protection, PIN and role changes, partial and repeated refunds, cost, tax rounding and Khata payouts",
  );
  console.log(
    "PASS refund, purchase, expense, contacts, credit, repayment, QR, holds, employees, settings",
  );
  console.log(
    "PASS login, roles, stock, tax, discounts, tender, rollback, retries, receipts",
  );
} finally {
  server.kill();
}
