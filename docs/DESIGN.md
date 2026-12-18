# TillPilot interface

The direction combines graphite controls, receipt paper and indigo actions. The visual reference is a Nepalese retail counter. The sales trend and checkout total receive the most emphasis.

|Pass|Application|
|---|---|
|Spacing|Four-pixel rhythm, 36px navigation rows, 40px fields and grouped amounts.|
|Color|Neutral light and dark surfaces. Indigo marks selection and primary actions. Amber identifies low stock.|
|Icons|Lucide controls use a consistent stroke. Stat icons were removed.|
|Copy|Page descriptions identify the operational task. Comparisons name the previous period.|
|Type|Inter with tabular figures. SKU and receipt references use monospace. NPR always shows two decimals.|
|Layout|244px desktop sidebar, compact mode, mobile drawer, stacked register and independently scrolling tables.|
|Details|Perforated dividers distinguish totals on the order, refund and printable receipt.|
|Visuals|A locally drawn storefront and sample receipt accompany desktop sign-in. The chart and ranked payment rows use stored sales. No image generation prompt was needed.|
|Motion|Short feedback transitions and one content entrance. Reduced-motion preferences suppress animation.|

Design process informed by [unslop by Damir Sokolovsky](https://heydamir.design/unslop), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted for TillPilot POS.

The order panel keeps customer, adjustments, totals, tender and change inline. A bounded list scrolls to newly added products. Quantity controls share a row with the product and price on desktop. The payment method sits beside cash received. Narrow panels wrap the price below the product name.

Product cards use text-only category and SKU headers. A stable hash of the normalized category assigns the tint, including for new categories. The name, variant, stock, unit and price stay visible. The Add label changes to the cart quantity after selection. No product-name mappings or image assets are required.

The [Retail ledger release](RETAIL_LEDGER.md) adds the receipt mark, grouped graphite sidebar, dominant net sales figure, store summaries and stock and payment status treatments. Product cards remain text-only.
