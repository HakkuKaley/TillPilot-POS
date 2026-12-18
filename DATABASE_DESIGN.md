# Database design

[ER diagram](docs/Database.svg) · [SQL](server/schema.sql) · [Prisma](prisma/schema.prisma)

PostgreSQL 19 and SQLite share the SQL schema. CREATE TABLE IF NOT EXISTS preserves the four original tables. Run Prisma introspection against a disposable copy after SQL changes. SQL owns CHECK constraints. Money is integer paisa, rates are basis points, quantities are whole units, timestamps are UTC ISO strings.

|Table|Keys and relationships|Other fields|
|---|---|---|
|staff|id PK|role, hash (salted scrypt, legacy ID salt supported)|
|products|sku PK|name, category, unit, price, stock ≥ 0|
|catalog|sku PK → products|variant, cost (latest unit cost)|
|sales|id PK, staff_id → staff|created, method, subtotal, discount, tax, total, tender|
|items|sale_id → sales and sku → products form PK|name, price, qty > 0|
|billing|sale_id PK → sales, customer → contacts optional|cost at checkout, header JSON snapshot|
|refunds|sale_id PK → sales, staff_id → staff|created|
|contacts|id PK|kind (Customer or Supplier), name, phone|
|ledger|id PK, staff_id → staff, optional contact → contacts and sku → products|created, kind, qty, amount, note|
|settings|id PK fixed at 1|store, pan, footer, rate|
|holds|id PK, staff_id → staff|payload JSON with cart, discount, rate, contact|
|staff_profile|staff_id PK → staff|name, active (0 or 1). Missing profiles use the ID as name and are active|
|item_cost|sale_id and sku form PK and composite FK → items|cost per unit captured at checkout|
|return_lines|request_id and sku form PK, sale_id and sku → items, staff_id → staff|created, qty, amount including VAT, tax, cost reversed|

## Accounting rules
Each variant has a distinct SKU. Category and unit are editable free text. Settings are copied to billing at checkout. Holds reserve no stock.

Return lines are append-only in the app. A completed return also inserts the single refunds marker. Older full refunds without lines stay fully refunded. Each return restores stock and reduces revenue, VAT and cost. Net and VAT are allocated separately in SKU order using rounded cumulative boundaries. This ensures all units together reverse the full original amount. Historical sales without item_cost allocate billing cost by original price. Missing costs count as zero.

Outstanding Khata equals original credit sales minus returned amounts minus repayments plus Credit refund payouts. A payout ledger entry uses the return request ID and records only the excess beyond outstanding credit. Khata tender is an original schema placeholder and represents no cash received.

Purchases update stock and current cost. Restocks leave cost unchanged. All-time profit includes credit sales, subtracts returned revenue, excludes VAT and deducts remaining cost and expenses. Repayments and payouts are settlements. They do not affect profit again.

The Retail ledger balance map is calculated per response from existing sales, returns and payment records. It adds no persisted columns. Cashiers receive net balances without access to payout rows or product costs.

## Validation, billing and receipt printing

No schema migration required. contacts.phone stores an optional domestic Nepal number. holds.payload optionally includes discountRate in basis points alongside discount in paisa. Old holds default to amount discounts. Sales still store the final discount in paisa. Receipt lines use historical items records.
