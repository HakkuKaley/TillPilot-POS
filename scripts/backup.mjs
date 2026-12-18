import { DatabaseSync, backup } from "node:sqlite";
import { existsSync, mkdirSync, copyFileSync, constants } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const [, , task, input, output] = process.argv;
const pg = process.env.TILL_PG === "1";
const dir = "backups";
mkdirSync(dir, { recursive: true });
const file =
  task === "backup"
    ? join(dir, "tillpilot-" + Date.now() + (pg ? ".dump" : ".sqlite"))
    : input;
if (
  !["backup", "restore"].includes(task) ||
  !file ||
  (task === "restore" && (!existsSync(file) || !output))
)
  throw Error("Specify backup or restore FILE NEW_TARGET");
if (pg) {
  const url = new URL(process.env.DATABASE_URL);
  const bin = process.env.PG_BIN || "C:/Program Files/PostgreSQL/19/bin";
  function run(tool, ...args) {
    execFileSync(join(bin, tool + ".exe"), args, {
      stdio: "inherit",
      windowsHide: true,
      env: {
        ...process.env,
        PGHOST: url.hostname,
        PGPORT: url.port || "5432",
        PGUSER: decodeURIComponent(url.username),
        PGPASSWORD: decodeURIComponent(url.password),
      },
    });
  }
  if (task === "backup")
    run("pg_dump", "-Fc", "-f", file, url.pathname.slice(1));
  else {
    if (!/^tillpilot_[a-z0-9_]+$/.test(output))
      throw Error("Use a fresh tillpilot_ database name");
    run("createdb", output);
    run("pg_restore", "--no-owner", "--no-acl", "-1", "-d", output, file);
  }
} else {
  const db = new DatabaseSync(
    task === "backup" ? process.env.TILL_FILE || "demo.sqlite" : file,
    { readOnly: true },
  );
  if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
    throw Error("Integrity check failed");
  db.prepare("SELECT id FROM sales LIMIT 1").get();
  if (task === "backup") await backup(db, file);
  else copyFileSync(file, output, constants.COPYFILE_EXCL);
  db.close();
}
console.log(task === "backup" ? file : "Restored into " + output);
