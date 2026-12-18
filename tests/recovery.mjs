import { DatabaseSync } from "node:sqlite";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { profit } from "../src/model.ts";
const file = "work/" + randomUUID() + ".sqlite";
const env = {
  ...process.env,
  PORT: "45329",
  TILL_PG: "0",
  SEED: "1",
  TILL_FILE: file,
};
const server = spawn(process.execPath, ["server/server.mjs"], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await once(server.stdout, "data");
  const run = (...args) =>
    execFileSync(process.execPath, ["scripts/backup.mjs", ...args], {
      env,
      encoding: "utf8",
    }).trim();
  const backup = run("backup");
  run("restore", backup, file + ".restored.sqlite");
  const db = new DatabaseSync(file + ".restored.sqlite", { readOnly: true });
  assert.equal(db.prepare("select count(*) n from sales").get().n, 42);
  assert.equal(db.prepare("select count(*) n from items").get().n, 42);
  assert.deepEqual(db.prepare("pragma foreign_key_check").all(), []);
  db.close();
  const data = {
    sales: [
      { total: 11300, tax: 1300, cost: 7000 },
      { total: 1000, tax: 0, cost: 400, refunded: "today" },
    ],
    ledger: [
      { kind: "Expense", amount: 500 },
      { kind: "Repayment", amount: 200 },
    ],
  };
  assert.equal(profit(data).at(-1)[1], 2500);
  console.log(
    "PASS SQLite recovery, foreign keys, profit after VAT, refunds and expenses",
  );
} finally {
  server.kill();
}
