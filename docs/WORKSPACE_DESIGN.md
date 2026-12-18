# TillPilot workspace redesign

The shared shell uses a light rail on a cool grey canvas in light mode and layered navy surfaces in dark mode. Indigo marks the selected destination, the main action and net sales. Other colors identify payment series, category labels and status. All status values retain text. The catalog still generates its colors from categories without requiring photos or icons. Checkout retains its inline controls and scrollable item list.

## 21st references

The dashboard and directory previews shared compact headings, aligned numeric values, quiet dividers and selective use of color. The following previews informed the implementation. The 21st source retrieval quota prevented downloading the matching source. All changes use local React components and CSS.

- [Finance Dashboard Workspace by wrapcoders](https://21st.dev/@wrapcoders/components/finance-dashboard-workspace) informed the navigation rail and workspace hierarchy.
- [Admin Dashboard Cards by wrapcoders](https://21st.dev/@wrapcoders/components/admin-dashboard-cards) informed the individual summary cards, sales chart and payment ring.
- [Records Table by theshanelevine](https://21st.dev/@theshanelevine/components/records-table) informed the row spacing and status labels.
- [Split Sign In Form by diarmuradi](https://21st.dev/@diarmuradi/components/sign-in-3) informed the inset visual panel beside the login form.
- [Account Settings by clevision](https://21st.dev/@clevision/components/shadcn-studio-account-settings-01) informed the store profile header and separated setting rows.

Neither product preview suited a fast, text-only catalog. The existing SKU, category, product, stock, quantity and price layout remains with a more distinct price area.

## Implementation and review

Shared styling lives in src/workspace.css. src/main.tsx adds directory initials and the store profile. src/dashboard.tsx draws the payment share ring from existing amounts. src/ledger.tsx renders the summary icons. tests/layout.mjs checks payment segments and captures desktop previews. Database, architecture and transaction flows are unchanged, so the existing diagrams still apply.

The first check suggested sentence case for navigation group headings at src/workspace.css line 78. The uppercase transformation was removed. The remaining [line-level suggestions](21st-workspace-review.csv) concern explicit palette and shadow colors. The colors are intentional. The earlier Retail ledger notes record the previous design.

## Register catalog

The catalog uses a shelf-label layout with quieter category dots, larger product names and a dashed price rule. The quantity replaces Add inside the same clickable product. The narrow list stacks metadata while keeping prices right aligned. Existing segmented-control behavior handles keyboard navigation and reduced motion. No product artwork or new dependencies were required.

[View Mode Toggle Group by cnippet-dev](https://21st.dev/@cnippet-dev/components/v-toggle-group-7) informed the compact switch. [Product List 01 by clevision](https://21st.dev/@clevision/components/shadcn-studio-product-list-01) and [Product Listing Card by shadcnstore](https://21st.dev/@shadcnstore/components/product-card-1) informed the price and action grouping. None offered an exact text-only POS layout. Implementation in src/register.tsx and src/workspace.css uses the local segmented control. [21st findings](21st-catalog-review.csv) cover 32 existing color suggestions with no warnings or errors. Design review used [unslop by Damir Sokolovsky](https://heydamir.design/unslop).

## POS order panel

[Checkout Summary by astralyxdev](https://21st.dev/@astralyxdev/components/checkout-summary) informed the aligned amounts, separate total and full-width action. [Order Summary Separator by sean0205](https://21st.dev/@sean0205/components/c-separator-6) informed the fine rule. [Quantity by youcefbnm](https://21st.dev/@youcefbnm/components/quantity) informed the quiet quantity control. These were visual references because the 21st source retrieval limit was reached. No single preview included the full POS tender and Khata workflow. Existing controls remain inline.

Updated src/workspace.css and removed competing styles in src/ledger.css. tests/order-panel.mjs also captures the empty panel. The [21st review](21st-checkout-review.csv) lists the CSS color suggestions by file and line.
