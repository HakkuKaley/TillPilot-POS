# System design

[Architecture](docs/System.svg) · [ER](docs/Database.svg) · [Data flows and UML](docs/Flows.md)

React and TypeScript render the Vite build served by Express. The interface uses Tailwind, official shadcn/ui components with Radix primitives, Sonner and shared Tailwind tokens, Inter, Lucide, Motion, Recharts and lazy-loaded ExcelJS. Browser print handles PDF. The server binds to 127.0.0.1 and accepts JSON requests. Zod and explicit checks validate input. Sessions use an HttpOnly SameSite cookie with in-memory IDs.

## Write path
Express serializes requests in one process. The adapter binds parameters to SQLite statements or Prisma raw queries in a serializable PostgreSQL transaction. Any failed operation rolls back. Prisma models also type the client data. A restart clears sessions. Re-login or refresh to fetch other employees' changes.

1. Sign in with employee ID and PIN. Resolve role from staff on each request. Cashiers can sell, view sales and inventory, add customers and record repayments. Only Admin can change inventory, record purchases or expenses, issue refunds, manage staff, view cost reports or change settings.
2. Checkout looks up the UUID, loads prices, checks stock and totals, applies fixed discount then VAT rounded to paisa, checks cash tender, inserts sale, billing and lines, deducts quantities and clears the resumed hold. A retry with the same completed UUID returns the sale ID.
3. The refund dialog and API share the deterministic allocation in src/refunds.ts. The server checks the request ID, remaining quantity for each SKU, expected amount and Khata payout. It appends return lines and any payout, restores inventory, and marks fully reversed sales in refunds. Replaying a request ID leaves stock unchanged. The original receipt remains. Repayment cannot exceed outstanding credit.
4. Dashboard groups sales by Kathmandu date. Low stock means five units or fewer. The browser computes all-time P&L and exports locally. Backup and restore use operator scripts and separate recovery targets.

## Employee and catalog changes
Admin edits role, display name, PIN and active status. An admin cannot demote or deactivate their own account. PIN changes and role changes revoke other sessions for the target. Deactivation prevents new logins and invalidates existing sessions. Product edits leave the SKU, stock, sale lines and recorded historical costs intact.

## Presentation
The shared shadcn/ui layer supplies Button, Input, Label, NativeSelect, Table, Card, Badge, Dialog, Switch, Separator, Skeleton, Tooltip and Sonner. Radix dialogs manage keyboard focus and dismissal. Receipt printing hides the underlying app. The dashboard and Excel use net figures on original sale dates.

## Scope
Local college use only. Demo PINs are visible. Sessions do not expire automatically. No live payment, tax filing, device integration or multi-server locking. No automatic synchronization between storage engines.

## Interface release
Theme selection is stored in browser localStorage. The static login illustration has no database connection. The dashboard aggregates existing sales in Kathmandu calendar days. It shows the previous period only when transaction history reaches its start. A zero prior denominator suppresses percentage change. Payment rows rank net sales by recorded method. Returned amounts are still attributed to their original sale date. Styling, responsive layouts and printed totals share the same presentation layer. No schema or API changes were required.

## Retail ledger
The API builds a customer balance map from net Khata sales and settlements before applying role-specific ledger visibility. Admin receives the complete ledger. Cashier receives repayment rows and the calculated balances. The register, customer tables and summary use the same values. The database schema is unchanged.

The shared Retail ledger presentation uses src/ledger.tsx and src/ledger.css. Tables use right-aligned currency columns, receipt rules, explicit status text and horizontally scrollable regions. CSS handles the page transition and respects reduced motion. No third-party service is required at runtime.

## Validation, billing and receipt printing

The form and server share src/validation.ts. Optional phone numbers accept domestic or +977 formats with single spaces or hyphens and are normalized to domestic digits. Validation checks format only. See the [Nepal Telecommunications Authority numbering plan](https://www.nta.gov.np/uploads/contents/National%20Numbering%20Allocation%20Plan.pdf). PAN accepts nine digits or blank. The register subtracts the cart from displayed stock. Hold and checkout revalidate line uniqueness, stock, discount and VAT. Only checkout commits stock deductions. Printing uses screen-only dialog centering so all rows start within the printable area.
