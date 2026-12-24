import {
  domesticPhone,
  phoneHint,
  validPan,
  percentageAmount,
} from "../src/validation.ts";
import { allocate } from "../src/refunds.ts";
import express from "express";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
const pg = process.env.TILL_PG !== "0" && !process.argv.includes("--sqlite"),
  demo = process.env.TILL_DEMO !== "0",
  port = Number(process.env.PORT || 4317);
if (pg && !process.env.DATABASE_URL)
  throw Error("Set DATABASE_URL for PostgreSQL or run npm run store for local setup");
const db = pg
  ? new PrismaClient()
  : new DatabaseSync(process.env.TILL_FILE || "demo.sqlite");
const sqlText = (s) => {
  let i = 0;
  return s.replaceAll("?", () => "$" + ++i);
};
function adapter(tx) {
  return {
    all: async (s, ...args) =>
      pg ? tx.$queryRawUnsafe(sqlText(s), ...args) : tx.prepare(s).all(...args),
    run: async (s, ...args) =>
      pg
        ? tx.$executeRawUnsafe(sqlText(s), ...args)
        : tx.prepare(s).run(...args),
  };
}
async function atomic(fn) {
  if (pg)
    return db.$transaction((tx) => fn(adapter(tx)), {
      isolationLevel: "Serializable",
      timeout: 20000,
    });
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = await fn(adapter(db));
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
function check(ok, msg = "Invalid request") {
  if (!ok) throw Error(msg);
}
function num(n, min = 0, max = 999999999) {
  check(
    Number.isSafeInteger(n) && n >= min && n <= max,
    "Check amounts and quantities",
  );
  return n;
}

const str = z.string().trim().min(1).max(100),
  optional = z.string().trim().max(100).default("");
const accountId = z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,30}$/);
const pinCode = z.string().regex(/^\d{4,12}$/);
const storeRegistration = z.object({
  id: accountId,
  name: str,
  store: str,
  pin: pinCode.min(6),
  confirmPin: pinCode.min(6),
});
const hash = (pin, salt) => scryptSync(pin, salt, 32).toString("hex");
async function employee(run, id, role, pin) {
  const salt = randomUUID();
  await run(
    "INSERT INTO staff VALUES (?,?,?)",
    accountId.parse(id),
    z.enum(["Admin", "Cashier"]).parse(role),
    salt +
      ":" +
      hash(pinCode.parse(pin), salt),
  );
}
function validateCart(b, products) {
  check(
    Array.isArray(b.cart) && b.cart.length > 0 && b.cart.length <= 200,
    "Check cart size",
  );
  const seen = new Set();
  const lines = [];
  let cost = 0;
  let subtotal = 0;
  for (const line of b.cart) {
    const sku = str.parse(line?.sku);
    check(!seen.has(sku), "Duplicate product in cart");
    seen.add(sku);
    const p = products.find((p) => p.sku === sku);
    const qty = num(line.qty, 1, 99999);
    check(p && qty <= p.stock, "Insufficient stock");
    subtotal = num(subtotal + p.price * qty);
    cost = num(cost + p.cost * qty);
    lines.push([p, qty]);
  }
  num(b.rate, 0, 10000);
  num(b.discount, 0, subtotal);
  if (b.discountRate !== undefined)
    check(
      percentageAmount(subtotal, num(b.discountRate, 0, 10000)) === b.discount,
      "Review percentage discount",
    );
  return { subtotal, cost, lines };
}
const stamp = () => new Date().toISOString();
await atomic(async ({ run, all }) => {
  for (const s of readFileSync(
    new URL("schema.sql", import.meta.url),
    "utf8",
  ).split(";"))
    if (s.trim()) await run(s);
  if (!(await all("SELECT * FROM settings")).length)
    await run(
      "INSERT INTO settings VALUES (1,?,?,?,0)",
      demo ? "Sajha Mart · Lalitpur" : "New store",
      "",
      "Thank you for shopping with us!",
    );
  if (!demo || (await all("SELECT id FROM staff LIMIT 1")).length) return;
  await employee(run, "admin", "Admin", "2468");
  await employee(run, "cashier", "Cashier", "1357");
  const seed = [
    ["Basmati rice", "Pantry", "kg", 185, 26],
    ["Himalayan tea", "Drinks", "pack", 245, 4],
    ["Mustard oil", "Pantry", "L", 325, 18],
    ["Masala noodles", "Snacks", "pack", 25, 56],
    ["Mineral water", "Drinks", "bottle", 30, 40],
    ["Butter cookies", "Snacks", "box", 95, 12],
    ["Bath soap", "Home", "bar", 75, 5],
    ["Dishwash gel", "Home", "bottle", 165, 16],
    ["A5 notebook", "Stationery", "pc", 90, 20],
    ["Ballpoint pen", "Stationery", "pc", 15, 45],
    ["Roasted peanuts", "Snacks", "pack", 65, 10],
    ["Black coffee", "Drinks", "jar", 460, 3],
  ];
  for (const [i, [name, c, u, p, s]] of seed.entries()) {
    const sku = String(1001 + i);
    await run(
      "INSERT INTO products VALUES (?,?,?,?,?,?)",
      sku,
      name,
      c,
      u,
      p * 100,
      s,
    );
    await run("INSERT INTO catalog VALUES (?,?,?)", sku, "", p * 78);
  }
  for (const [kind, name, phone] of [
    ["Customer", "Anisha Shrestha", "9800000101"],
    ["Customer", "Bikash Thapa", "9800000102"],
    ["Supplier", "Kalimati Traders", "015550103"],
    ["Supplier", "Patan Stationery", "015550104"],
  ])
    await run(
      "INSERT INTO contacts VALUES (?,?,?,?)",
      randomUUID(),
      kind,
      name,
      phone,
    );
  if (process.env.SEED === "1") {
    for (let i = 0; i < 42; i++) {
      const [name, , , price] = seed[i % seed.length],
        qty = 1 + ((i * 7) % 5),
        total = price * 100 * qty,
        sale = randomUUID();
      await run(
        "INSERT INTO sales VALUES (?,?,?,?,?,?,?,?,?)",
        sale,
        "cashier",
        new Date(Date.now() - i * 4 * 3600000).toISOString(),
        ["Cash", "QR", "Cash", "eSewa", "Card", "Khalti", "Fonepay"][i % 7],
        total,
        0,
        0,
        total,
        total,
      );
      await run(
        "INSERT INTO items VALUES (?,?,?,?,?)",
        sale,
        String(1001 + (i % 12)),
        name,
        price * 100,
        qty,
      );
      await run(
        "INSERT INTO billing VALUES (?,?,?,?)",
        sale,
        null,
        price * 78 * qty,
        "{}",
      );
    }
  }
});
const sessions = new Map();
const productSQL =
  "SELECT p.*,coalesce(c.cost,0) cost,coalesce(c.variant,'') variant FROM products p LEFT JOIN catalog c ON p.sku=c.sku ORDER BY p.sku";
const saleSQL =
  "SELECT s.*,b.customer,b.cost,b.header,r.created refunded FROM sales s LEFT JOIN billing b ON s.id=b.sale_id LEFT JOIN refunds r ON s.id=r.sale_id ORDER BY s.created DESC";

const staffSQL =
  "SELECT s.id,s.role,coalesce(p.name,s.id) name,coalesce(p.active,1) active FROM staff s LEFT JOIN staff_profile p ON p.staff_id=s.id";
const itemSQL =
  "SELECT i.*,c.cost unit_cost,coalesce((SELECT CAST(sum(qty) AS INTEGER) FROM return_lines r WHERE r.sale_id=i.sale_id AND r.sku=i.sku),0) returned FROM items i LEFT JOIN item_cost c ON c.sale_id=i.sale_id AND c.sku=i.sku WHERE i.sale_id=? ORDER BY i.sku";
async function balance(all, party) {
  const bills = await all(
    "SELECT s.total,s.id FROM sales s JOIN billing b ON s.id=b.sale_id WHERE s.method='Khata' AND b.customer=?",
    party,
  );
  const returns = await all(
    "SELECT r.amount FROM return_lines r JOIN billing b ON b.sale_id=r.sale_id JOIN sales s ON s.id=r.sale_id WHERE b.customer=? AND s.method='Khata'",
    party,
  );
  const payments = await all(
    "SELECT amount,kind FROM ledger WHERE contact=? AND kind IN ('Repayment','Credit refund')",
    party,
  );
  return (
    bills.reduce((a, b) => a + b.total, 0) -
    returns.reduce((a, b) => a + b.amount, 0) -
    payments.reduce(
      (a, b) => a + (b.kind === "Repayment" ? b.amount : -b.amount),
      0,
    )
  );
}
async function api(path, b, key, res, { run, all }) {
  const setupOpen = async () =>
    !demo && !(await all("SELECT id FROM staff LIMIT 1")).length;
  if (path === "registration") return { available: await setupOpen(), demo };
  if (path === "register") {
    check(await setupOpen(), "Store registration is closed");
    const { id, name, store, pin, confirmPin } = storeRegistration.parse(b);
    check(pin === confirmPin, "PINs do not match");
    await employee(run, id, "Admin", pin);
    await run("INSERT INTO staff_profile VALUES (?,?,1)", id, name);
    await run("UPDATE settings SET store=? WHERE id=1", store);
    return { registered: true };
  }
  if (path === "session" && !sessions.has(key)) return null;
  if (path === "login") {
    const loginId = accountId.safeParse(b.id);
    const pin = pinCode.safeParse(b.pin);
    check(loginId.success && pin.success, "Incorrect account or PIN");
    const a = (
      await all(
        "SELECT * FROM staff WHERE id=? AND NOT EXISTS(SELECT 1 FROM staff_profile WHERE staff_id=staff.id AND active=0)",
        loginId.data,
      )
    )[0];
    const [salt, digest] = a?.hash.includes(":")
      ? a.hash.split(":")
      : [a?.id, a?.hash];
    check(
      a &&
        timingSafeEqual(
          Buffer.from(digest, "hex"),
          Buffer.from(hash(pin.data, salt), "hex"),
        ),
      "Incorrect account or PIN",
    );
    sessions.delete(key);
    key = randomUUID();
    sessions.set(key, a.id);
    res.cookie("sid", key, { httpOnly: true, sameSite: "strict" });
  }
  if (path === "logout") {
    sessions.delete(key);
    res.clearCookie("sid");
    return {};
  }
  const id = sessions.get(key);
  check(id, "Sign in");
  const role = (
    await all(staffSQL + " WHERE s.id=? AND coalesce(p.active,1)=1", id)
  )[0]?.role;
  check(role, "Sign in");
  const admin = role === "Admin";
  if (
    ![
      "session",
      "state",
      "login",
      "checkout",
      "receipt",
      "Customer",
      "Repayment",
      "hold",
      "discard",
    ].includes(path)
  )
    check(admin, "Admin only");
  const settings = (await all("SELECT * FROM settings"))[0];
  const contact = async (kind) => {
    check(
      (
        await all("SELECT kind FROM contacts WHERE id=?", str.parse(b.contact))
      )[0]?.kind === kind,
      "Select a " + kind,
    );
    return b.contact;
  };
  switch (path) {
    case "employee": {
      const account = accountId.parse(b.id);
      const name = b.name === undefined ? account : str.parse(b.name);
      check(
        !(await all("SELECT id FROM staff WHERE id=?", account)).length,
        "Account ID is already in use",
      );
      await employee(run, account, b.role, b.pin);
      await run("INSERT INTO staff_profile VALUES (?,?,1)", account, name);
      break;
    }
    case "editEmployee": {
      const target = str.parse(b.id);
      const person = (await all(staffSQL + " WHERE s.id=?", target))[0];
      check(person, "Unknown employee");
      const role = z.enum(["Admin", "Cashier"]).parse(b.role),
        active = z.boolean().parse(b.active);
      check(
        target !== id || (active && role === "Admin"),
        "Cannot remove your own admin access",
      );
      const pin = optional.parse(b.pin);
      if (pin) {
        const salt = randomUUID();
        await run(
          "UPDATE staff SET hash=? WHERE id=?",
          salt +
            ":" +
            hash(pinCode.parse(pin), salt),
          target,
        );
      }
      await run("UPDATE staff SET role=? WHERE id=?", role, target);
      await run(
        "INSERT INTO staff_profile VALUES (?,?,?) ON CONFLICT(staff_id) DO UPDATE SET name=excluded.name,active=excluded.active",
        target,
        str.parse(b.name),
        Number(active),
      );
      if (pin || role !== person.role || !active)
        for (const [token, user] of sessions)
          if (user === target && token !== key) sessions.delete(token);
      break;
    }
    case "settings":
      check(validPan(optional.parse(b.pan)), "PAN must contain 9 digits");
      await run(
        "UPDATE settings SET store=?,pan=?,footer=?,rate=? WHERE id=1",
        str.parse(b.store),
        optional.parse(b.pan),
        optional.parse(b.footer),
        num(b.rate, 0, 10000),
      );
      break;
    case "Customer":
    case "Supplier": {
      const phone = domesticPhone(optional.parse(b.phone));
      check(phone !== null, phoneHint);
      await run(
        "INSERT INTO contacts VALUES (?,?,?,?)",
        randomUUID(),
        path,
        str.parse(b.name),
        phone,
      );
      break;
    }
    case "Edit product": {
      const sku = str.parse(b.sku);
      check(
        (await all("SELECT sku FROM products WHERE sku=?", sku)).length,
        "Unknown SKU",
      );
      await run(
        "UPDATE products SET name=?,category=?,unit=?,price=? WHERE sku=?",
        str.parse(b.name),
        str.parse(b.category),
        str.parse(b.unit),
        num(b.price, 1),
        sku,
      );
      await run(
        "INSERT INTO catalog VALUES (?,?,?) ON CONFLICT(sku) DO UPDATE SET variant=excluded.variant,cost=excluded.cost",
        sku,
        optional.parse(b.variant),
        num(b.cost),
      );
      break;
    }
    case "product": {
      const fields = [b.sku, b.name, b.category, b.unit].map((x) =>
        str.parse(x),
      );
      await run(
        "INSERT INTO products VALUES (?,?,?,?,?,?)",
        ...fields,
        num(b.price, 1),
        num(b.stock),
      );
      await run(
        "INSERT INTO catalog VALUES (?,?,?)",
        fields[0],
        optional.parse(b.variant),
        num(b.cost ?? 0),
      );
      break;
    }
    case "restock":
    case "Purchase":
    case "Expense":
    case "Repayment": {
      let party = null,
        sku = null,
        qty = null,
        amount = 0;
      if (path === "Purchase" || path === "restock") {
        sku = str.parse(b.sku);
        qty = num(b.qty, 1, 99999);
        const product = (
          await all("SELECT stock FROM products WHERE sku=?", sku)
        )[0];
        check(product, "Unknown SKU");
        num(product.stock + qty);
        await run("UPDATE products SET stock=stock+? WHERE sku=?", qty, sku);
        if (path === "Purchase") {
          party = await contact("Supplier");
          amount = num(num(b.cost, 1) * qty);
          await run(
            "INSERT INTO catalog VALUES (?,'',?) ON CONFLICT(sku) DO UPDATE SET cost=excluded.cost",
            sku,
            b.cost,
          );
        }
      } else {
        amount = num(b.amount, 1);
        if (path === "Repayment") {
          party = await contact("Customer");
          check(
            amount <= (await balance(all, party)),
            "Exceeds outstanding credit",
          );
        }
      }
      await run(
        "INSERT INTO ledger VALUES (?,?,?,?,?,?,?,?,?)",
        randomUUID(),
        stamp(),
        id,
        path,
        party,
        sku,
        qty,
        amount,
        path === "Expense" ? str.parse(b.note) : optional.parse(b.note),
      );
      break;
    }
    case "hold": {
      const payload = z
        .object({
          cart: z
            .array(z.object({ sku: str, qty: z.number().int().positive() }))
            .min(1)
            .max(200),
          discount: z.number(),
          discountRate: z.number().int().min(0).max(10000).optional(),
          rate: z.number(),
          contact: z.string(),
        })
        .parse(b);
      validateCart(payload, await all(productSQL));
      if (payload.contact) await contact("Customer");
      if (b.hold)
        await run(
          "DELETE FROM holds WHERE staff_id=? AND id=?",
          id,
          str.parse(b.hold),
        );
      await run(
        "INSERT INTO holds VALUES (?,?,?)",
        randomUUID(),
        id,
        JSON.stringify(payload),
      );
      break;
    }
    case "discard":
      await run(
        "DELETE FROM holds WHERE id=? AND staff_id=?",
        str.parse(b.id),
        id,
      );
      break;
    case "refund": {
      const saleId = str.parse(b.id);
      const request =
        b.requestId === undefined ? randomUUID() : z.uuid().parse(b.requestId);
      const prior = await all(
        "SELECT sale_id FROM return_lines WHERE request_id=?",
        request,
      );
      if (prior.length) {
        check(prior[0].sale_id === saleId);
        break;
      }
      const sale = (
        await all(
          "SELECT s.*,b.customer,b.cost FROM sales s LEFT JOIN billing b ON s.id=b.sale_id WHERE s.id=?",
          saleId,
        )
      )[0];
      check(
        sale &&
          !(await all("SELECT sale_id FROM refunds WHERE sale_id=?", saleId))
            .length,
        "Sale already refunded",
      );
      const items = await all(itemSQL, saleId);
      const selected =
        b.lines === undefined
          ? items
              .filter((x) => x.qty > x.returned)
              .map((x) => ({ sku: x.sku, qty: x.qty - x.returned }))
          : z
              .array(z.object({ sku: str, qty: z.number().int().positive() }))
              .min(1)
              .max(200)
              .parse(b.lines);
      const quantities = new Map();
      for (const line of selected) {
        const item = items.find((x) => x.sku === line.sku);
        check(
          item &&
            !quantities.has(line.sku) &&
            line.qty <= item.qty - item.returned,
          "Check remaining return quantity",
        );
        quantities.set(line.sku, line.qty);
      }
      const parts = allocate(sale, items, quantities);
      check(parts.length, "No units to return");
      const amount = parts.reduce((a, x) => a + x.amount, 0);
      if (b.expected !== undefined)
        check(b.expected === amount, "Refund changed. Reopen the sale.");
      const created = stamp();
      if (sale.method === "Khata") {
        check(sale.customer, "Missing customer");
        const payout = Math.max(
          0,
          amount - (await balance(all, sale.customer)),
        );
        if (b.payout !== undefined)
          check(payout === b.payout, "Balance changed. Refresh first.");
        if (payout)
          await run(
            "INSERT INTO ledger VALUES (?,?,?,?,?,?,?,?,?)",
            request,
            created,
            id,
            "Credit refund",
            sale.customer,
            null,
            null,
            payout,
            "Return " + saleId,
          );
      }
      for (const x of parts) {
        await run(
          "INSERT INTO return_lines VALUES (?,?,?,?,?,?,?,?,?)",
          request,
          saleId,
          x.sku,
          id,
          created,
          x.qty,
          x.amount,
          x.tax,
          x.cost,
        );
        await run(
          "UPDATE products SET stock=stock+? WHERE sku=?",
          x.qty,
          x.sku,
        );
      }
      if (
        items.every((x) => x.qty === x.returned + (quantities.get(x.sku) || 0))
      )
        await run("INSERT INTO refunds VALUES (?,?,?)", saleId, id, created);
      break;
    }
    case "checkout": {
      check(z.uuid().safeParse(b.id).success);
      const existing = (
        await all("SELECT staff_id FROM sales WHERE id=?", b.id)
      )[0];
      check(
        !existing || existing.staff_id === id,
        "Sale reference is already in use",
      );
      if (!existing) {
        check(
          [
            "Cash",
            "Card",
            "QR",
            "eSewa",
            "Khalti",
            "Fonepay",
            "Khata",
          ].includes(b.method),
        );
        const customer =
          b.contact || b.method === "Khata" ? await contact("Customer") : null;
        const products = await all(productSQL);
        const { subtotal, cost, lines } = validateCart(b, products);
        const d = b.discount,
          tax = Math.round(((subtotal - d) * num(b.rate, 0, 10000)) / 10000),
          total = num(subtotal - d + tax);
        check(total === b.total, "Refresh and review total");
        const tender = b.method === "Cash" ? num(b.tender, total) : total;
        await run(
          "INSERT INTO sales VALUES (?,?,?,?,?,?,?,?,?)",
          b.id,
          id,
          stamp(),
          b.method,
          subtotal,
          d,
          tax,
          total,
          tender,
        );
        await run(
          "INSERT INTO billing VALUES (?,?,?,?)",
          b.id,
          customer,
          cost,
          JSON.stringify({ ...settings, rate: b.rate }),
        );
        for (const [p, n] of lines) {
          await run("UPDATE products SET stock=stock-? WHERE sku=?", n, p.sku);
          await run(
            "INSERT INTO items VALUES (?,?,?,?,?)",
            b.id,
            p.sku,
            [p.name, p.variant].filter(Boolean).join(" · "),
            p.price,
            n,
          );
          await run(
            "INSERT INTO item_cost VALUES (?,?,?)",
            b.id,
            p.sku,
            p.cost,
          );
        }
        if (b.hold)
          check(
            (
              await all(
                "SELECT id FROM holds WHERE id=? AND staff_id=?",
                str.parse(b.hold),
                id,
              )
            ).length,
            "Order already closed",
          );
        if (b.hold)
          await run(
            "DELETE FROM holds WHERE id=? AND staff_id=?",
            str.parse(b.hold),
            id,
          );
      }
      return { sale: b.id };
    }
    case "receipt": {
      const saleId = str.parse(b.id);
      const sale = (
        await all(
          "SELECT s.*,b.header FROM sales s LEFT JOIN billing b ON b.sale_id=s.id WHERE s.id=?",
          saleId,
        )
      )[0];
      check(sale, "Receipt not found");
      return {
        sale,
        items: (await all(itemSQL, saleId)).map(({ unit_cost, ...item }) => item),
        returns: await all(
          "SELECT request_id,sku,staff_id,created,qty,amount,tax FROM return_lines WHERE sale_id=? ORDER BY created",
          saleId,
        ),
      };
    }
    case "session":
    case "state":
    case "login":
      break;
    default:
      throw Error("Unknown action");
  }
  const products = await all(productSQL),
    sales = await all(saleSQL);
  const byId = new Map(sales.map((s) => [s.id, s]));
  for (const s of sales) {
    s.returnedAmount = 0;
    s.returnedQty = 0;
  }
  for (const r of await all("SELECT * FROM return_lines")) {
    const s = byId.get(r.sale_id);
    s.returnedQty += r.qty;
    s.returnedAmount += r.amount;
    s.total -= r.amount;
    s.tax -= r.tax;
    s.cost = (s.cost ?? 0) - r.cost;
  }
  for (const s of sales)
    if (s.refunded) {
      if (!s.returnedQty) s.returnedAmount = s.total;
      s.total = 0;
      s.tax = 0;
      s.cost = 0;
    }
  // Calculate customer balances before restricting the ledger to visible rows.
  const balances = new Map();
  for (const sale of sales)
    if (sale.method === "Khata" && sale.customer)
      balances.set(
        sale.customer,
        (balances.get(sale.customer) ?? 0) + sale.total,
      );
  const ledger = await all(
    "SELECT * FROM ledger " +
      (admin ? "" : "WHERE kind IN ('Repayment','Credit refund') ") +
      "ORDER BY created DESC",
  );
  for (const entry of ledger)
    if (entry.kind === "Repayment" || entry.kind === "Credit refund")
      balances.set(
        entry.contact,
        (balances.get(entry.contact) ?? 0) +
          (entry.kind === "Repayment" ? -entry.amount : entry.amount),
      );
  if (!admin) for (const row of [...products, ...sales]) delete row.cost;
  return {
    id,
    role,
    settings:
      path === "settings" ? (await all("SELECT * FROM settings"))[0] : settings,
    products,
    sales,
    db: pg ? "PostgreSQL" : "SQLite",
    contacts: await all(
      admin
        ? "SELECT * FROM contacts"
        : "SELECT * FROM contacts WHERE kind='Customer'",
    ),
    balances: Object.fromEntries(balances),
    ledger: admin ? ledger : ledger.filter((x) => x.kind === "Repayment"),
    staff: admin ? await all(staffSQL + " ORDER BY s.id") : [],
    holds: await all("SELECT * FROM holds WHERE staff_id=?", id),
  };
}
const app = express();
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.headers.host !== "127.0.0.1:" + port) return res.sendStatus(403);
  next();
});
app.use(express.static("dist"), express.json({ limit: "50kb" }));
let queue = Promise.resolve();
app.post("/:path", async (req, res) => {
  check(req.is("application/json") && req.body);
  const job = queue.then(() =>
    atomic((tx) =>
      api(
        req.params.path,
        req.body,
        req.headers.cookie?.match(/sid=([a-f0-9-]+)/)?.[1],
        res,
        tx,
      ),
    ),
  );
  queue = job.catch(() => {});
  res.json(await job);
});
app.use((e, req, res, next) => {
  if (process.env.DEBUG_DB) console.error(e);
  res.status(400).json({
    error:
      e instanceof z.ZodError
        ? "Check " + e.issues[0].path.join(".") + " value"
        : e.message.length < 55
          ? e.message
          : "Check values or duplicate entry",
  });
});
app.listen(port, "127.0.0.1", () =>
  console.log("TillPilot http://127.0.0.1:" + port),
);
