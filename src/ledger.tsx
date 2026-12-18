import { Chip } from "@/components/base/badges/chip";
import {
  Wallet,
  Users,
  ReceiptText,
  Boxes,
  Tags,
  PackageX,
  UserRoundCheck,
  UserRoundX,
  Truck,
  ChartNoAxesCombined,
  ListChecks,
  Undo2,
} from "lucide-react";
const summaryIcons: Record<string, typeof Wallet> = {
  Products: Boxes,
  Categories: Tags,
  "Out of stock": PackageX,
  "Active staff": UserRoundCheck,
  Inactive: UserRoundX,
  Accounts: Users,
  Customers: Users,
  Receipts: ReceiptText,
  Returned: Undo2,
  Suppliers: Truck,
  Entries: ListChecks,
  "Purchase entries": ListChecks,
  "Gross profit": ChartNoAxesCombined,
  "Net profit": ChartNoAxesCombined,
};
function SummaryIcon({ label }: { label: string }) {
  const Icon = summaryIcons[label] ?? Wallet;
  return <Icon aria-hidden="true" />;
}
import { type State, money, sum, profit } from "./model";

type Detail = [string, string | number];

function summary(page: string, d: State): Detail[] {
  const entries = (kind: string) => d.ledger.filter((x) => x.kind === kind);
  const spent = (kind: string) => sum(entries(kind), (x) => x.amount);
  const count = (kind: string) =>
    d.contacts.filter((x) => x.kind === kind).length;
  switch (page) {
    case "Sales":
      return [
        ["Net sales", money(sum(d.sales, (x) => (x.refunded ? 0 : x.total)))],
        ["Receipts", d.sales.length],
        ["Returned", money(sum(d.sales, (x) => x.returnedAmount))],
      ];
    case "Inventory":
      return [
        ["Products", d.products.length],
        ["Categories", new Set(d.products.map((x) => x.category)).size],
        ["Out of stock", d.products.filter((x) => !x.stock).length],
      ];
    case "Purchases":
      return [
        ["Purchases", money(spent("Purchase"))],
        ["Purchase entries", entries("Purchase").length],
        ["Suppliers", count("Supplier")],
      ];
    case "Customers":
    case "Digital Khata": {
      return [
        ["Outstanding", money(sum(Object.values(d.balances), (x) => x))],
        ["Customers", count("Customer")],
        ["Repayments", money(spent("Repayment"))],
      ];
    }
    case "Expenses":
      return [
        ["Expenses", money(spent("Expense"))],
        ["Entries", entries("Expense").length],
      ];
    case "Employees":
      return [
        ["Active staff", d.staff.filter((x) => x.active).length],
        ["Accounts", d.staff.length],
        ["Inactive", d.staff.filter((x) => !x.active).length],
      ];
    case "Reports":
      return [
        ["Net profit", money(profit(d)[4][1])],
        ["Gross profit", money(profit(d)[2][1])],
        ["Expenses", money(spent("Expense"))],
      ];
    default:
      return [];
  }
}

export function LedgerSummary({ page, data }: { page: string; data: State }) {
  const details = summary(page, data);
  if (!details.length) return null;
  return (
    <dl className="ledger-summary" aria-label="Store totals">
      {details.map(([label, value]) => (
        <div key={label}>
          <dt>
            <SummaryIcon label={label} />
            {label}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SaleStatus({ sale }: { sale: State["sales"][number] }) {
  const credit = sale.method === "Khata";
  const label = sale.refunded
    ? "Refunded"
    : sale.returnedQty
      ? "Partial · " + money(sale.returnedAmount)
      : credit
        ? "Credit"
        : "Paid";
  return (
    <Chip
      color={
        sale.refunded || sale.returnedQty ? "rose" : credit ? "yellow" : "lime"
      }
    >
      {label}
    </Chip>
  );
}
