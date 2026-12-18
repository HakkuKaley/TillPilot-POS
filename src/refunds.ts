// Allocate each receipt in SKU order. Adjacent intervals share a rounded
// boundary so split returns reconcile down to the last paisa.
type Line = {
  sku: string;
  qty: number;
  price: number;
  returned: number;
  unit_cost?: number | null;
};
type Bill = {
  total: number;
  tax: number;
  subtotal: number;
  cost?: number | null;
};
function share(value: number, position: number, base: number) {
  if (!base) return 0;
  return Number(
    (BigInt(value) * BigInt(position) + BigInt(Math.floor(base / 2))) /
      BigInt(base),
  );
}
export function allocate(s: Bill, items: Line[], request: Map<string, number>) {
  let offset = 0;
  return items
    .map((p) => {
      const qty = request.get(p.sku) ?? 0,
        start = offset + p.returned * p.price,
        end = start + qty * p.price;
      offset += p.price * p.qty;
      const part = (value: number) =>
        share(value, end, s.subtotal) - share(value, start, s.subtotal);
      const tax = part(s.tax);
      return {
        sku: p.sku,
        qty,
        tax,
        amount: part(s.total - s.tax) + tax,
        cost: p.unit_cost == null ? part(s.cost ?? 0) : p.unit_cost * qty,
      };
    })
    .filter((x) => x.qty > 0);
}
