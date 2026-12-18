# Retail ledger design review

The shop counter and its paper ledger provide the visual reference. A cashier can scan items and collect a payment on one screen. An owner can compare sales and identify exceptions without opening each record.

## Interface decisions

|Pass|Change|
|---|---|
|Spacing|Grouped navigation with 36px rows, aligned summary figures and consistent table margins.|
|Color|Graphite sidebar and net sales field, paper surfaces, indigo actions and distinct low-stock, refund and credit treatments.|
|Icons|A receipt-shaped T marks TillPilot. Kept text-only product cards with dynamic category labels.|
|Copy|Separated sales, operations and management. Status text remains readable independently of color.|
|Type|Inter for actions and headings. Monospaced references and monetary columns use two decimal places.|
|Layout|Full sidebar with collapse and mobile drawer. Store summaries appear above records. Cart, discount, VAT and payment stay inline.|
|Details|Perforated rules mark totals. Refunds, credit and stock exceptions have visible labels or quantities.|
|Visuals|The dashboard uses stored sales. The shop illustration and new mark are local vector artwork. No generated image prompt was needed.|
|Motion|CSS handles a short page entrance with reduced-motion support. Register focus follows navigation on desktop.|

## 21st references

Reviewed 12 previews across dashboard, inventory, navigation and checkout searches. These three informed the local components. No external component code was imported.

- [Corbel — Sales Analytics Dashboard by codeandchill](https://21st.dev/@codeandchill/components/corbel-sales-dashboard) informed the contrast between primary sales and secondary figures.
- [Inventory Table by arihantcodes](https://21st.dev/@arihantcodes_1f7b8c4d/components/inventory-table) informed stock exceptions, column alignment and search placement.
- [Receipt Checkout by whosmariiia](https://21st.dev/@whosmariiia/components/receipt-checkout) informed the total separators and numeric hierarchy.

No single reference matched the Nepalese Khata workflow, fixed checkout controls and text-only product catalog. These remain TillPilot-specific. Design audit adapted from [unslop by Damir Sokolovsky](https://heydamir.design/unslop), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Review and files

The initial 21st check flagged runtime motion in src/main.tsx at line 51 and automatic input focus in src/register.tsx at line 138. CSS now handles motion and the SKU field receives focus when a desktop user opens the register. The final check of seven UI files found no errors or warnings. The [75 suggestions](21st-review.csv) flag CSS color literals, including the palette definitions themselves. Shared colors were consolidated while retaining intentional theme colors.

UI files include src/main.tsx, src/dashboard.tsx, src/register.tsx, src/style.css, src/model.ts, src/ledger.tsx and src/ledger.css. The balance correction is in server/server.mjs with coverage in tests/test.mjs and tests/browser.mjs. The decision is recorded under .21st. See [test cases](TEST_CASES.md) for verification.


## Segmented controls · 2026-12-18

Adapted [Segmented Tabs by micka_design](https://21st.dev/@micka_design/components/tabs-base) using Radix radio groups in src/components/ui/segmented-control.tsx and a sliding CSS highlight in src/ledger.css with reduced motion support. src/dashboard.tsx exposes all periods. src/main.tsx combines quick filters with search and clears them on navigation. Summaries stay global. Returns includes partial and full returns. Low stock includes sold out products. Customer filters apply to balances. No data model or architecture changes. The [21st review](21st-segment-review.csv) found zero errors or warnings and 24 suggestions for existing CSS color values.
