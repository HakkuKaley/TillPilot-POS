# TillPilot development log
## 18 December 2026 · First build
- Confirmed one general store, NPR, English, Admin and Cashier, local college demo.
- Located PostgreSQL 19. The default server did not respond. npm registry DNS failed. Building a dependency-free Node version with a local demo database and PostgreSQL support.
- In progress — stock, checkout, sales history and architecture documentation.
- Next — customer Khata, suppliers, purchase orders, returns, expenses, analytics, exports and dark mode.
- Update this file after each milestone with changes, checks, limitations and next steps.
- Completed first version of Admin and Cashier sign-in, inventory creation and restocking, register, cash change, simulated payment recording, sales history and printable receipts.
- Added docs/Database.svg and docs/System.svg for the implemented design. Updated cart refresh to preserve products by SKU when the catalog changes.
- Verified Node syntax and automated SQLite backend checks for permissions, checkout arithmetic, rollback, retries and receipt data. Browser rendering, printing, Windows launchers and PostgreSQL remain unverified.
- Current implementation uses plain browser JavaScript and Node HTTP. Revisit the React/TypeScript migration when package downloads are available. No live payment processing. Discounts and VAT reset on leaving Register.

## Workspace migration
Original SQLite suite passed. npm and PostgreSQL 19 reachable outside sandbox. Preserved outputs and work as archives. Active source now lives at root under server, tests and src.

## Transaction migration
Express and Zod now serve the original API with parameterized SQL, salted scrypt, SQLite or Prisma PostgreSQL. Added seven related tables and expanded tests. Original and new checks passed on SQLite and isolated PostgreSQL 19. Installed service login also verified.

## React milestone
Built Vite, TypeScript and Tailwind UI with Inter, Radix/CVA button, Lucide, Motion, Recharts and ExcelJS. Chrome passed desktop and mobile workflow checks. Corrected low-contrast button text after reviewing screenshots.
## Recovery and verification
The PostgreSQL 19 workspace launcher uses port 55482. Verified local sign-in and 42 historical sales. Restored the PostgreSQL backup into tillpilot_restore_check and confirmed 42 sales and 42 lines. SQLite recovery and foreign key checks passed. Verified profit excluding VAT and refunded sales. Fixed the settings response so changes to VAT appear immediately on an empty register. Re-ran backend tests on both engines and exercised management forms in Chrome.

## Documentation
Updated the root plan, README, database and system designs, test results, ER and architecture SVGs and Mermaid workflows. Both SVG files parse. The original archive remains unchanged. Follow up on partial returns, staff lifecycle, receipt hardware and accessibility.

## 18 December 2026 · Return accounting
Added return_lines, item_cost and staff_profile using additive schema initialization. Kept old full refund markers. Implemented per-SKU return quantities, request replay safety, VAT and cost allocation, stock restoration, Khata offsets and simulated payouts. Updated receipts, net sales, profit and Excel. SQLite and PostgreSQL passed original and expanded transaction suites.

## Employee and catalog management
Added name, role, PIN reset, deactivation and reactivation. Protected own admin access and revoked other affected sessions. Admin can edit product details, categories and current costs while preserving historical prices. Tested permission failures, session revocation and reactivation.

## shadcn/ui integration
Installed official registry components and configured aliases and theme tokens. Migrated the login, shell, register, dashboard, management forms, tables, dialogs and notifications. Reviewed desktop and mobile screenshots. Chrome tests verified two successive returns, Khata settlement, employee status changes, product edits, receipt rendering and workbook contents. TypeScript and Vite passed with dependency and bundle-size warnings.

## Deployment and documentation
Backed up the workspace PostgreSQL database before stopping the demo to regenerate Prisma. Rehearsed migration on the restored copy, restarted the demo and verified all sales, receipt lines and products against the backup. Updated the plan, setup guide, database and system notes, SVGs, Mermaid diagrams and test register. Physical peripherals and concurrent registers still require validation.

## 18 December 2026 · Interface redesign
Reviewed the live login, dashboard, inventory and register with the unslop skill. Implemented the approved graphite, paper and indigo direction across the UI. Added a local receipt illustration, aligned figures, consistent two-decimal NPR, ranked payment amounts, period comparisons and receipt perforations. Preserved data, permissions, application routes and checkout logic.

## Interface verification
Suppressed misleading comparisons for incomplete historical periods. Reset the navigation drawer after sign-out. Verified 88 responsive screen combinations, cashier controls, dark and light receipt PDFs, browser workflows, Excel values, SQLite recovery and backend regression tests on both engines. Updated design notes, README, plan, system description, architecture and test record.

## Order panel refinement
Preserved all fields and controls inline. Grouped cart, adjustments, receipt totals and tender. Added a unit count and item-only scrolling. Verified the checkout controls at laptop and phone widths with a disposable SQLite store. No API, schema or catalog changes.

## POS catalog contrast
Added category accents, local Lucide product icons, a search icon, stronger product names and prices, a low-stock marker and an in-cart quantity indicator. Retained all product fields and whole-card activation. Built and inspected both themes and verified the order-panel regression suite. No server or data changes.

## Text-only catalog
Removed product icons and name matching. Category labels and tints come from the catalog automatically. Tightened the quantity label to keep cards stable when selected. Updated the new-product browser check.

## Retail ledger · 18 December 2026
Reviewed 12 public 21st previews and applied the selected Retail ledger direction using existing shadcn/ui components. Updated the sidebar, mark, sign-in, dashboard, register styling, transaction statuses, reports and dialogs. Retained text-only category cards, all inline payment controls and responsive themes.

## Ledger verification
Fixed a role-specific balance discrepancy after credit payouts. Regression tests passed on PostgreSQL and SQLite. Backed up the workspace database before restarting TillPilot. Verified the production build, layout matrix, browser workflows, receipt PDF, Excel and SQLite recovery. The final 21st review recorded no warnings or errors and 75 color suggestions. See docs/RETAIL_LEDGER.md.

## Segmented controls · 2026-12-18

Integrated segmented dashboard periods and quick filters for Sales, Inventory, Customers and Digital Khata. Preserved summary totals, checkout and product cards. Build, browser, layout, order panel, SQLite and recovery suites passed. See docs/RETAIL_LEDGER.md.

## Site-wide workspace redesign

Updated sign-in, navigation, dashboard, register, directories, store profile, reports, tables and forms in both themes. See docs/WORKSPACE_DESIGN.md. Production build, Chrome layout checks on 11 pages at 1440, 900, 390 and 360 px in both themes, payment ring count, browser workflows, order panel stability, SQLite backend and recovery passed. PostgreSQL was not retested. Final 21st review found no errors or warnings and 32 color suggestions.

## POS catalog views

Cards and List share search, category, stock and order state. The terminal remembers the layout in local storage when available. Production build and tests/order-panel.mjs passed, including SKU input, quantity, switching, price alignment, reload, checkout stability and responsive widths from 360 to 1366 px. No database or transaction changes.

POS view switch now uses grid and list icons with accessible names and hover titles. Build and responsive register tests passed.

## POS order panel refinement

Grouped receipt amounts and simplified quantity and payment styling. Production build, tests/order-panel.mjs and tests/browser.mjs passed. Complete sale held its position for zero, four and twelve items at 1366 × 768. Checked light and dark panels, scrolling, responsive widths, payment methods, holds, refunds and checkout. No transaction or schema changes.

## Validation, billing and receipt printing

Removed the requested invalid customer after checking that no sales, ledger rows or held orders referenced it. Added shared contact and PAN format checks, expense and cart validation, live available stock, direct quantity entry and percentage discounts. Fixed off-page printed receipt content and added an item table. Verified the restarted local server and isolated PostgreSQL and SQLite suites.
