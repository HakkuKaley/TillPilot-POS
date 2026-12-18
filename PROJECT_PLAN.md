# TillPilot POS
Smarter Sales. Simpler Management.

English, responsive, single-store retail in Nepal. Multiple Admin and Cashier accounts. NPR in paisa. All digital payments simulated.

## Roadmap
1. Preserve inventory, checkout, discounts, VAT, change, receipts and role tests. Move to Express, Zod, Vite, TypeScript, React, Tailwind, shadcn/ui, Lucide, Motion, Recharts and Prisma PostgreSQL. Keep SQLite for local use.
2. Dashboard, analytics, product categories, variants, custom units, low stock, hold and resume, Cash, Card, QR, eSewa, Khalti and Fonepay.
3. Customers, Digital Khata and repayments, purchases and suppliers, returns and refunds, expenses, employees, store settings, receipt customization, VAT and PAN.
4. Profit and loss, PDF and Excel exports, database backup and restore. Test both databases and browser workflows. Maintain diagrams and test records.
5. Validate a trading day including rejected payments, duplicate retries, refunds, stock, outstanding credit and net earnings. Rehearse recovery before presenting.

## Current milestone
The demo covers the listed workflows. Admin can edit employees, change PINs, deactivate and reactivate accounts, edit product details and categories, and refund selected units of paid or Khata sales. The official shadcn/ui components are integrated across all screens. See docs/TEST_CASES.md for results.

## Next validation
- Test physical receipt hardware, scanner input and keyboard-only use on a real checkout device.
- Exercise simultaneous registers and large catalogs. Profile Vite chunks and optimize table pagination if needed.
- Before real deployment, replace visible demo credentials, introduce session expiry and rate limiting, and review financial controls. Electronic payments and payouts remain simulated.

## Interface release
Graphite and paper surfaces, indigo actions, receipt-style totals, consistent NPR precision, theme selection at sign-in and responsive controls are implemented. The current validation matrix covers all 11 signed-in screens in both themes at 360, 390, 900 and 1440 CSS pixels. Physical device and concurrency checks remain open.

## Retail ledger release
Implemented the approved navigation, net sales emphasis, receipt-style tables and store-wide summaries. Verified checkout positioning and desktop keyboard entry. Both roles now receive the same customer balance while payout details remain restricted. Physical peripheral and simultaneous-register checks remain open.
