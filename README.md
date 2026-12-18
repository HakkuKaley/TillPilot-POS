# TillPilot POS
Smarter Sales. Simpler Management.

Local college demonstration for one Nepalese retail store. English UI, NPR, whole quantities. All electronic payments and refunds are simulations. Use fictional records only.

## Run on this PC
Open Start.cmd from the project root or run **npm.cmd run demo** and visit http://127.0.0.1:4317. If already running, use the existing URL. Initial database creation can take a few seconds. Use admin with PIN 2468 or cashier with PIN 1357. The demo shows these credentials on screen.

Stop Node with Ctrl+C. Run **npm.cmd run stop** afterwards to stop only the workspace PostgreSQL cluster.

## Fresh installation
Use Windows, Node 26 and PostgreSQL 19. Set PG_BIN to the PostgreSQL bin directory if installed outside C:/Program Files/PostgreSQL/19/bin. Run from the workspace root.

    npm.cmd ci
    npx.cmd prisma generate
    npm.cmd run build
    npm.cmd run demo

Rebuild after frontend edits. Restart Node after server edits. Vite bundles assets locally. npm and Prisma downloads require internet during setup.

The demo starts a private loopback PostgreSQL cluster on port 55482 in .localpg. Keep its generated password, backups and employee hashes private. SEED=1 creates 42 historical transactions for a fresh demo only. Opening inventory already reflects these transactions. Set SEED=0 before first launch to skip sample sales.

For an existing PostgreSQL service, create a separate empty database owned by a development role and put TILL_PG=1 and DATABASE_URL=postgresql://USER:PASSWORD@127.0.0.1:5432/tillpilot on separate lines in a private .env file. URL-encode credentials. Use **npm.cmd start**. Without TILL_PG=1 this opens SQLite at demo.sqlite. To reuse a legacy SQLite file, stop the old server and copy the database to the root as demo.sqlite before starting. Datasets remain separate. Run one server per database.

## Demonstration
1. As admin, inspect sales and low stock. Open New sale and enter 1001 twice with Enter. Hold and resume.
2. Use zero VAT, discount Rs. 20, receive Rs. 400 and confirm change of Rs. 50. Complete and print. Reprint from Sales. Choose Refund and enter one unit. Verify Rs. 175, confirm, then select all remaining for a full return. The original receipt keeps its price and quantity.
3. Sell to a named customer using Khata. Record a partial repayment in Digital Khata. Receive a supplier purchase, enter an expense and review Reports.
4. In Employees, edit a second account to change its name, role or PIN. Turn off Active account to deactivate it. Edit again to reactivate. Account IDs stay fixed.
5. Choose Print / PDF and Save as PDF in Chrome, or download Excel. Sign in as cashier to verify restricted controls.

## Backup and recovery
Use trusted backup files only. Recovery always creates a new target. For workspace PostgreSQL run the following, substituting the actual filename. Stop the app before switching databases.

    npm.cmd run backup
    npm.cmd run restore -- backups/tillpilot-TIMESTAMP.dump tillpilot_recovered
    $env:TILL_DB='tillpilot_recovered'
    npm.cmd run demo

For SQLite use **node scripts/backup.mjs backup** then **node scripts/backup.mjs restore backups/FILE.sqlite recovered.sqlite**. Set TILL_FILE to recovered.sqlite before launching. For external PostgreSQL use node --env-file=.env scripts/backup.mjs with backup or restore and a fresh tillpilot_ name. The role must have permission to create databases.

## Project map
- src and index.html contain React. server contains Express and the authoritative SQL. prisma contains the introspected model. scripts handles local operations.
- tests and docs contain verification and diagrams. See PROJECT_PLAN.md, WORKLOG.md, DATABASE_DESIGN.md, SYSTEM_DESIGN.md and docs/TEST_CASES.md.
- outputs and work contain historical material and local checks. Avoid legacy copy scripts. Never distribute database directories, credentials or backups.


## Returns and inventory
Only Admin can change products, issue returns and manage employees. Edit a product in Inventory to change its name, category, variant, unit, price or cost. Stock changes through receiving, sales and returns. Historical prices remain on the receipt.

In Sales, choose Refund, enter whole quantities or select all remaining, then check the VAT and amount before confirmation. Returned units are treated as resellable. For Khata the balance is reduced first. Excess appears under Digital Khata as a simulated payout. Reopening a receipt shows the return history. Sales, dashboard, profit and Excel show net values. Returns are attributed to the original sale date.

## UI development
components.json configures the official shadcn/ui New York registry. The shared components live in src/components/ui, with Tailwind tokens in src/style.css and cn in src/lib/utils.ts. Use the local shadcn CLI to add components and review imports before rebuilding. Run npm.cmd test, node tests/recovery.mjs and npm.cmd run browser after changes.

## Graphite, paper and indigo interface
The theme button works before and after sign-in. The receipt on the sign-in screen is a static illustration. It uses sample prices and never reads store data. Money is displayed in NPR to two decimal places. Use the sidebar toggle to collapse the desktop navigation or open the phone menu. Wide tables scroll horizontally within their own panels.

Run **node tests/layout.mjs** after building to check themes, widths, cashier access, chart controls and receipt print styles using Chrome and an isolated SQLite server on port 45332. Screenshots go to work. See [design notes](docs/DESIGN.md).

## Retail ledger
The full navigation groups checkout, store operations and management. Inventory shows the current number of low-stock products. The cards above each register of records show store-wide totals, independent of search. Dashboard metrics follow the period selector. Sales totals include VAT and deduct returns. Profit excludes VAT. Switch between light and dark with the header button. On desktop, opening Point of sale focuses SKU entry. On touchscreens, tap the field to start scanning or typing.

See [design review](docs/RETAIL_LEDGER.md) for screenshots, component references and test coverage. Restart the Node server when upgrading from the previous version so the new balance data is available.

## Validation, billing and receipt printing

Type a quantity between the minus and plus controls. Enter zero and press Enter to remove the line. Available stock reflects the active cart. Held orders do not reserve inventory. Discounts default to rupees. Select % to recalculate a percentage when quantities change. VAT applies after discount. Print receipts from the sale or sales history.
