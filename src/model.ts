import type {
  products,
  sales,
  settings,
  contacts,
  ledger,
  items,
  holds,
  staff,
} from "@prisma/client";
export type Product = products & { variant: string; cost?: number };
export type Sale = sales & {
  customer: string | null;
  cost?: number | null;
  returnedAmount: number;
  returnedQty: number;
  refunded: string | null;
  header: string | null;
};
export type State = {
  id: string;
  role: string;
  db: string;
  settings: settings;
  contacts: contacts[];
  ledger: ledger[];
  balances: Record<string, number>;
  staff: (Omit<staff, "hash"> & { name: string; active: number })[];
  products: Product[];
  sales: Sale[];
  holds: holds[];
};
export type Receipt = {
  sale: sales & { header: string | null };
  items: (items & { returned: number })[];
  returns: {
    sku: string;
    qty: number;
    amount: number;
    created: string;
    staff_id: string;
  }[];
};
export const money = (v: number) =>
  "Rs. " +
  (v / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const date = (v: string) =>
  new Date(v).toLocaleString("en-GB", {
    timeZone: "Asia/Kathmandu",
    dateStyle: "medium",
    timeStyle: "short",
  });
export const day = (v: string | number) =>
  new Date(v).toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });
export const sum = <T>(a: T[], f: (x: T) => number) =>
  a.reduce((n, x) => n + f(x), 0);
export async function api<T = State>(
  path: string,
  body: unknown = {},
): Promise<T> {
  const r = await fetch("/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const a = await r.json();
  if (!r.ok) throw Error(a.error || "Request failed");
  return a;
}
export function profit(data: State) {
  const valid = data.sales.filter((x) => !x.refunded);
  const revenue = sum(valid, (x) => x.total - x.tax),
    cost = sum(valid, (x) => x.cost || 0),
    expense = sum(data.ledger, (x) => (x.kind === "Expense" ? x.amount : 0));
  return [
    ["Revenue excluding VAT", revenue],
    ["Cost of goods sold", cost],
    ["Gross profit", revenue - cost],
    ["Expenses", expense],
    ["Net profit", revenue - cost - expense],
  ] as const;
}
export const title = (p: Product) =>
  [p.name, p.variant].filter(Boolean).join(" · ");
