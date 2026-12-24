import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { Client } from "pg";
const dir = ".localpg",
  data = dir + "/data",
  pw = dir + "/password";
const bin = process.env.PG_BIN || "C:/Program Files/PostgreSQL/19/bin";
function command(tool, ...args) {
  execFileSync(join(bin, tool + ".exe"), args, {
    stdio: "inherit",
    windowsHide: true,
  });
}
mkdirSync(dir, { recursive: true });
if (!existsSync(pw))
  writeFileSync(pw, randomUUID(), { flag: "wx", mode: 0o600 });
if (!existsSync(data + "/PG_VERSION"))
  command(
    "initdb",
    "-D",
    data,
    "-U",
    "tillpilot",
    "-A",
    "scram-sha-256",
    "--pwfile=" + pw,
    "-E",
    "UTF8",
    "--locale=C",
  );
const task = process.argv[2];
if (task === "stop") {
  command("pg_ctl", "-D", data, "stop");
  process.exit();
}
if (!existsSync(data + "/postmaster.pid"))
  command(
    "pg_ctl",
    "-D",
    data,
    "-l",
    dir + "/postgres.log",
    "-o",
    "-p 55482 -h 127.0.0.1",
    "start",
  );
process.env.TILL_PG = "1";
process.env.SEED ??= "1";
const test = task === "test";
const store = task === "store";
const database = test
  ? "tillpilot_test_" + randomUUID().replaceAll("-", "")
  : process.env.TILL_DB || (store ? "tillpilot_store" : "postgres");
const connection = new URL("postgresql://tillpilot@127.0.0.1:55482/postgres");
connection.password = readFileSync(pw, "utf8").trim();
const target = new URL(connection);
target.pathname = "/" + database;
process.env.DATABASE_URL = target.href;

if (store || test) {
  if (!/^tillpilot_[a-z0-9_]{1,53}$/.test(database))
    throw Error("Use a database name starting with tillpilot_");
  process.env.TILL_DEMO = "0";
  if (store) process.env.PORT ??= "4318";
  const admin = new Client({ connectionString: connection.href });
  await admin.connect();
  try {
    const { rowCount } = await admin.query(
      "SELECT 1 FROM pg_database WHERE datname=$1",
      [database],
    );
    if (!rowCount) await admin.query(`CREATE DATABASE "${database}"`);
    if (test) {
      try {
        execFileSync(process.execPath, ["tests/registration.mjs"], {
          stdio: "inherit",
          windowsHide: true,
        });
      } finally {
        await admin.query(`DROP DATABASE "${database}" WITH (FORCE)`);
      }
    }
  } finally {
    await admin.end();
  }
}

if (task === "backup" || task === "restore") await import("./backup.mjs");
else if (!test) await import("../server/server.mjs");
