# Test record · 18 December 2026

|Check|Expected result|Observed|
|---|---|---|
|Original backend|Login, checkout, retry and receipt assertions succeed|Passed SQLite before migration|
|npm.cmd run build|Strict TypeScript and Vite bundle|Passed with third-party directive and chunk size warnings|
|npm.cmd test|Reject invalid PIN, unauthorized writes, insufficient stock, short tender and duplicate lines. Roll back, retry once and preserve receipt|Passed SQLite and PostgreSQL 19|
|Extended backend|Refund once, receive stock, create contacts, prevent excess repayment, QR checkout, hold/discard, role and settings checks|Passed both engines|
|npm.cmd run browser|Chrome at 1440×940, two units, hold/resume, discount, change, receipt PDF generation, refund, Excel download|Passed on in-memory SQLite|
|Chrome forms|Create variant, supplier, purchase, customer, Khata sale, partial repayment, expense and employee. Save 13% VAT and read it immediately|Passed after correcting stale settings|
|Chrome mobile|390×844 dark dashboard, menu and register fit viewport|Passed|
|Workspace PostgreSQL|Sign in and list seeded sales. Restore pg_dump to separate target|42 sales and 42 lines restored|

Run browser tests after building, with Google Chrome installed and ports 45327 and 45328 free. For PostgreSQL backend tests set TEST_PG=1 and DATABASE_URL pointing to a **new empty disposable database** each time. Fixtures persist. Never target the demo or personal data.

Manual follow-up includes physical receipt printing, keyboard-only accessibility, multi-device concurrency, Windows batch launcher behavior.


**node tests/recovery.mjs** passed SQLite backup and restore with 42 sales, 42 lines and zero foreign-key violations. A separate report fixture yielded Rs. 25 profit after subtracting Rs. 13 VAT, Rs. 70 cost and Rs. 5 expenses from Rs. 113. A refunded sale and a repayment did not affect profit.

## Return and access milestone · 18 December 2026

|Module|Assertions|Result|
|---|---|---|
|Employee access|Cashier blocked, own demotion and deactivation blocked, existing session revoked, disabled login rejected, reactivation and new PIN and role accepted|Passed on SQLite and PostgreSQL 19|
|Partial refunds|Original receipt remains intact. Reject duplicate SKUs, excess units, wrong totals and zero quantities. Retrying one request ID restores stock once.|Passed on both engines|
|Cost and VAT|After changing current cost and price, one returned unit leaves 495 paisa total, 45 VAT and 300 cost. Mixed SKU returns sum to 4406 paisa including 507 VAT.|Passed on both engines|
|Khata|Full repayment followed by return records only the excess as payout. Partial repayment and mixed returns reconcile to zero outstanding.|Passed on both engines|
|Catalog|Admin edits product and category. Cashier edit denied. Historical sale price preserved.|Passed API and Chrome|
|shadcn/ui|Hold, checkout, two Rs. 175 returns, Khata payout preview, employee switch off and on, forms, theme, mobile navigation and receipt rendering|Passed Chrome|
|Excel|Reopened browser download with ExcelJS. Sales row shows zero net and Rs. 350 returned. Profit sheet contains Net profit.|Passed|
|Migration|Restored the pre-upgrade dump to a new PostgreSQL database and launched the new API. Compared the upgraded live store with this copy.|Matched 44 sales, 45 lines, 12 products and two employee accounts by count. Row checksums matched for sales, lines and inventory.|

The original 42-sale recovery check above describes the earlier seed run. The later snapshot includes subsequent activity. Browser tests use a separate in-memory SQLite store.

## Graphite, paper and indigo release
- npm.cmd run build passed strict TypeScript and Vite. Dependency directive and chunk-size warnings remain.
- tests/test.mjs passed on SQLite and a fresh workspace PostgreSQL 19 database. tests/recovery.mjs passed SQLite recovery and profit checks.
- tests/browser.mjs passed Chrome checkout, SKU entry, holds, partial and full returns, Khata settlement, product edits, purchases, customer, supplier, employee and expense forms, VAT, receipt PDF generation and Excel content checks.
- tests/layout.mjs passed 11 screens × two themes × four widths (1440, 900, 390 and 360). Checked headings, document overflow, sidebar dimensions, theme changes, chart period selection, cashier navigation and absence of the Admin product button. Receipt print mode hid the shell and generated PDF output in both themes at 390px.
- Browser tests ran in headless desktop Chrome with responsive viewports and a disposable SQLite database. Physical devices and peripherals were not exercised.

Order panel · node tests/order-panel.mjs checked 0, 4 and 12 products, auto-scroll, all seven payment options, Khata customer validation, light and dark rendering and widths from 360 to 1366px. At 1366 × 768 the checkout button stayed at y=686–730 in all three cart sizes.

Catalog contrast · tests/order-panel.mjs verifies category filtering, SKU search, Enter, repeated selection, quantity removal, stock text, card overflow at phone and desktop widths, both themes and the fixed checkout position.

The browser suite creates a Dhaka cap variant, edits its category, verifies the text-only card and category in the register, then adds it using its SKU.

## Retail ledger validation
- Production TypeScript and Vite build passed with nonblocking third-party directive and bundle warnings.
- SQLite and disposable PostgreSQL 19 suites passed. After refunding repaid credit, both roles see zero due. The cashier receives no payout rows or costs. A subsequent 990-paisa credit sale yields 990 due. SQLite recovery and profit checks passed.
- Chrome verified dashboard and navigation in 88 combinations across 11 pages, 1440, 900, 390 and 360 CSS pixels, in light and dark. The main workflow checked the new total returned (Rs. 850), Khata balance (Rs. 0) and net profit against the underlying table. The checkout action remained at y=690 through y=734 at 1366×768 with 0, 4 or 12 products.
- Browser tests use disposable SQLite data. Physical hardware, cross-browser coverage and simultaneous registers remain unverified.

## Segmented controls · 2026-12-18

Passed tests/layout.mjs across 11 pages in both themes at 1440, 900, 390 and 360 px. Tested period changes by click and arrow key, all four record filter groups and seeded inventory counts (12 total, 3 low, 0 sold out). Searching low stock for tea returned only Himalayan tea. Production build, tests/browser.mjs, tests/order-panel.mjs, tests/test.mjs and tests/recovery.mjs passed using local SQLite fixtures. PostgreSQL was outside this UI retest.

## Site-wide workspace redesign

Updated sign-in, navigation, dashboard, register, directories, store profile, reports, tables and forms in both themes. See WORKSPACE_DESIGN.md. Production build, Chrome layout checks on 11 pages at 1440, 900, 390 and 360 px in both themes, payment ring count, browser workflows, order panel stability, SQLite backend and recovery passed. PostgreSQL was not retested. Final 21st review found no errors or warnings and 32 color suggestions.

## POS catalog views

Cards and List share search, category, stock and order state. The terminal remembers the layout in local storage when available. Production build and tests/order-panel.mjs passed, including SKU input, quantity, switching, price alignment, reload, checkout stability and responsive widths from 360 to 1366 px. No database or transaction changes.

## POS order panel refinement

Grouped receipt amounts and simplified quantity and payment styling. Production build, tests/order-panel.mjs and tests/browser.mjs passed. Complete sale held its position for zero, four and twelve items at 1366 × 768. Checked light and dark panels, scrolling, responsive widths, payment methods, holds, refunds and checkout. No transaction or schema changes.

## Validation, billing and receipt printing

Passed build, SQLite and temporary PostgreSQL backend suites, recovery, Chrome browser and register suites. Checked invalid phones, formatted mobile and fixed numbers, invalid PAN, blank expense, duplicate cart lines, excessive quantities, invalid holds, direct quantities, zero removal, live availability, percentage hold/resume and amount checkout. Chrome print coordinates and PDF text extraction confirmed the item name, SKU, units, rate, line amount and totals. An 80 mm wide three-page PDF contained all 12 fixture SKUs and change. No physical printer tested.
