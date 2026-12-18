import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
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
process.env.DATABASE_URL =
  "postgresql://tillpilot:" +
  readFileSync(pw, "utf8").trim() +
  "@127.0.0.1:55482/" +
  (process.env.TILL_DB || "postgres");
if (task === "backup" || task === "restore") await import("./backup.mjs");
else await import("../server/server.mjs");
