import { percentageAmount } from "./validation";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/base/input/label";
import { Input } from "@/components/ui/input";
import {
  ScrollFade,
  useScrollFade,
} from "@/components/foundations/scroll-fade/scroll-fade";
import { NativeSelect } from "@/components/ui/native-select";
import { useEffect, useRef, useState } from "react";
import { type State, api, money, sum, title } from "./model";
import { Button } from "@/components/ui/button";
import {
  RiAddLine as Plus,
  RiSubtractLine as Minus,
  RiPauseLine as Pause,
  RiShoppingBasket2Line as ShoppingBasket,
  RiLayoutGridLine as LayoutGrid,
  RiListUnordered as List,
} from "@remixicon/react";

// Stable across catalog edits and independent of product names.
function categoryTone(category: string) {
  let hash = 2166136261;
  for (const char of category.trim().toLowerCase())
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  return (hash % 5) + 1;
}
function Quantity({
  name,
  qty,
  limit,
  update,
}: {
  name: string;
  qty: number;
  limit: number;
  update: (n: number) => void;
}) {
  const [draft, edit] = useState<string | null>(null);
  const invalid =
    draft !== null &&
    draft !== "" &&
    (!/^[0-9]+$/.test(draft) || Number(draft) > limit);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (input.current && document.activeElement !== input.current) {
      edit(null);
      input.current.setCustomValidity("");
    }
  }, [qty]);
  return (
    <Input
      ref={input}
      className="line-quantity"
      form="order-form"
      aria-invalid={invalid}
      title={"Enter 0–" + limit + " units. Zero removes the item."}
      aria-label={"Quantity for " + name}
      inputMode="numeric"
      value={draft ?? qty}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const v = e.target.value;
        edit(v);
        e.currentTarget.setCustomValidity(
          v && (!/^[0-9]+$/.test(v) || Number(v) > limit)
            ? "Enter a whole quantity from 0 to " + limit
            : "",
        );
        if (/^[0-9]+$/.test(v) && Number(v) > 0 && Number(v) <= limit)
          update(Number(v));
      }}
      onBlur={(e) => {
        if (invalid) {
          e.currentTarget.reportValidity();
          return;
        }
        if (draft !== null && /^0+$/.test(draft)) update(0);
        edit(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    />
  );
}
export function Register({
  active,
  data,
  refresh,
  receipt,
  notify,
}: {
  active: boolean;
  data: State;
  refresh: (s?: State) => Promise<void>;
  receipt: (id: string) => void;
  notify: (s: string) => void;
}) {
  const catalogFade = useScrollFade();
  const orderFade = useScrollFade();
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem("tillpilot.catalog") === "List"
        ? "List"
        : "Cards";
    } catch {
      return "Cards";
    }
  });
  function selectView(next: string) {
    setView(next);
    try {
      localStorage.setItem("tillpilot.catalog", next);
    } catch {
      /* Storage can be disabled on a shared terminal. */
    }
  }
  const scanInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (active && window.matchMedia("(pointer:fine)").matches)
      scanInput.current?.focus({ preventScroll: true });
  }, [active]);
  const [cart, set] = useState(new Map<string, number>()),
    [search, find] = useState(""),
    [cat, choose] = useState(""),
    [amount, off] = useState(0),
    [percent, asPercent] = useState(false),
    [rate, vat] = useState(data.settings.rate),
    [contact, customer] = useState(""),
    [method, pay] = useState("Cash"),
    [cash, tender] = useState(""),
    [ticket, id] = useState(crypto.randomUUID()),
    [busy, lock] = useState(false),
    [hold, resume] = useState("");
  useEffect(() => {
    if (!cart.size) vat(data.settings.rate);
  }, [data.settings.rate, cart.size]);
  const lines = Array.from(cart, ([sku, qty]) => ({
    sku,
    qty,
    p: data.products.find((p) => p.sku === sku)!,
  }));
  const itemCount = sum(lines, (x) => x.qty);
  const list = useRef<HTMLDivElement>(null);
  const lastAdded = useRef<string | null>(null);
  useEffect(() => {
    if (lastAdded.current && list.current) {
      const target = Array.from(list.current.children).find(
        (el) => el.getAttribute("data-sku") === lastAdded.current,
      ) as HTMLElement | undefined;
      if (target) {
        const parent = list.current;
        if (target.offsetTop < parent.scrollTop)
          parent.scrollTop = target.offsetTop;
        else if (
          target.offsetTop + target.offsetHeight >
          parent.scrollTop + parent.clientHeight
        )
          parent.scrollTop =
            target.offsetTop + target.offsetHeight - parent.clientHeight;
      }
    }
    lastAdded.current = null;
  }, [cart]);
  const sub = sum(lines, (x) => x.p.price * x.qty),
    discount = percent
      ? percentageAmount(sub, Math.min(amount, 10000))
      : Math.min(amount, sub),
    tax = Math.round(((sub - discount) * rate) / 10000),
    total = sub - discount + tax,
    received = cash ? Math.round(+cash * 100) : total;
  function change(sku: string, n: number) {
    const next = new Map(cart),
      qty = (next.get(sku) || 0) + n;
    if (
      n > 0 &&
      qty > Math.min(99999, data.products.find((p) => p.sku === sku)!.stock)
    )
      return notify("No more stock available");
    if (n > 0) lastAdded.current = sku;
    if (qty < 0) return;
    if (qty) next.set(sku, qty);
    else next.delete(sku);
    if (!next.size) {
      resume("");
      off(0);
    }
    set(next);
    id(crypto.randomUUID());
  }
  function reset() {
    set(new Map());
    id(crypto.randomUUID());
    off(0);
    asPercent(false);
    vat(data.settings.rate);
    customer("");
    pay("Cash");
    tender("");
    resume("");
  }
  async function submit(save = false) {
    if (busy || !cart.size) return;
    const bad = list.current?.querySelector<HTMLInputElement>("input:invalid");
    if (bad) {
      bad.reportValidity();
      return;
    }
    if (rate < 0 || rate > 10000)
      return notify("VAT must be between 0 and 100%");
    if (amount > (percent ? 10000 : sub))
      return notify("Check the discount limit");
    if (lines.some((l) => l.qty > l.p.stock))
      return notify("Reduce quantities to available stock");
    lock(true);
    try {
      const body = {
        cart: lines.map(({ sku, qty }) => ({ sku, qty })),
        discount,
        discountRate: percent ? amount : undefined,
        rate,
        contact,
      };
      if (save) {
        const state = await api("hold", { ...body, hold });
        reset();
        await refresh(state);
        notify("Order held");
      } else {
        const result = await api<{ sale: string }>("checkout", {
          ...body,
          hold,
          id: ticket,
          total,
          method,
          tender: received,
        });
        reset();
        await refresh();
        receipt(result.sale);
      }
    } finally {
      lock(false);
    }
  }
  return (
    <div className="register columns">
      <Card className="catalog-sheet">
        <div className="row">
          <h1>Point of sale</h1>
          <small>
            Scan a SKU or press <kbd>Enter</kbd>
          </small>
        </div>
        <div className="catalog-search">
          <Input
            ref={scanInput}
            aria-label="Search products or scan SKU"
            placeholder="Search products or scan SKU"
            value={search}
            onChange={(e) => find(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const p = data.products.find((p) => p.sku === search.trim());
                if (p) {
                  change(p.sku, 1);
                  find("");
                }
              }
            }}
          />
          <SegmentedControl
            label="Product view"
            icons={{
              Cards: <LayoutGrid size={18} aria-hidden="true" />,
              List: <List size={18} aria-hidden="true" />,
            }}
            options={["Cards", "List"]}
            value={view}
            onChange={selectView}
          />
        </div>
        <div className="categories flex flex-wrap gap-1 my-4">
          {["", ...new Set(data.products.map((x) => x.category))].map((c) => (
            <Button
              variant="ghost"
              key={c}
              aria-pressed={cat === c}
              className={cat === c ? "selected" : ""}
              onClick={() => choose(c)}
            >
              {c || "All"}
            </Button>
          ))}
        </div>
        <div className="relative">
          <div
            className="products"
            data-layout={view}
            onScroll={catalogFade.onScroll}
          >
            {data.products
              .filter(
                (p) =>
                  (!cat || p.category === cat) &&
                  (title(p) + " " + p.sku)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
              )
              .map((p) => {
                const ordered = cart.get(p.sku) ?? 0;
                const available = Math.max(0, p.stock - ordered);
                return (
                  <Button
                    style={
                      {
                        "--tone": `var(--color-chart-${categoryTone(p.category)}-active)`,
                      } as React.CSSProperties
                    }
                    data-ordered={ordered > 0}
                    title={p.category}
                    variant="ghost"
                    key={p.sku}
                    disabled={!available}
                    onClick={() => change(p.sku, 1)}
                  >
                    <span className="product-head">
                      <span className="product-category">{p.category}</span>
                      <span className="product-sku">{p.sku}</span>
                    </span>
                    <span className="product-info">
                      <b>{title(p)}</b>
                      <small className={available <= 5 ? "stock-alert" : ""}>
                        {available} {p.unit} left
                      </small>
                    </span>
                    <span className="product-foot">
                      <strong>{money(p.price)}</strong>
                      <span className="product-add">
                        {!p.stock ? (
                          "Sold out"
                        ) : ordered ? (
                          <>
                            <span className="sr-only">In cart </span>Qty{" "}
                            {ordered}
                          </>
                        ) : (
                          "Add"
                        )}
                      </span>
                    </span>
                  </Button>
                );
              })}
          </div>
          <ScrollFade progress={catalogFade.progress} />
        </div>
      </Card>
      <div className="order-column">
        <Card className="order-panel">
          <div className="row order-heading">
            <h2>Current order</h2>
            <small aria-live="polite">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </small>
            <Button
              variant="ghost"
              disabled={!cart.size || busy}
              onClick={() => submit(true)}
            >
              <Pause />
              {hold ? "Put back" : "Hold"}
            </Button>
          </div>
          <div className="relative">
            <div
              className="order-lines"
              onScroll={orderFade.onScroll}
              ref={list}
              role="region"
              aria-label="Order items"
              tabIndex={0}
            >
              {!lines.length && (
                <div className="order-empty">
                  <ShoppingBasket size={32} />
                  <p>Add products to begin</p>
                </div>
              )}
              {lines.map(({ p, qty }) => (
                <div className="order-item" key={p.sku} data-sku={p.sku}>
                  <b>{title(p)}</b>
                  <span className="stepper" role="group" aria-label={title(p)}>
                    <Button
                      variant="ghost"
                      aria-label="Decrease"
                      onClick={() => change(p.sku, -1)}
                    >
                      <Minus />
                    </Button>{" "}
                    <Quantity
                      name={title(p)}
                      qty={qty}
                      limit={Math.min(99999, p.stock)}
                      update={(n) => change(p.sku, n - qty)}
                    />
                    <Button
                      variant="ghost"
                      aria-label="Increase"
                      disabled={qty >= Math.min(99999, p.stock)}
                      onClick={() => change(p.sku, 1)}
                    >
                      <Plus />
                    </Button>
                  </span>
                  <strong>{money(p.price * qty)}</strong>
                </div>
              ))}
            </div>
            <ScrollFade progress={orderFade.progress} />
          </div>
          <form
            id="order-form"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div className="order-options">
              <NativeSelect
                aria-label="Customer"
                value={contact}
                required={method === "Khata"}
                onChange={(e) => customer(e.target.value)}
              >
                <option value="">Walk-in customer</option>
                {data.contacts
                  .filter((x) => x.kind === "Customer")
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </NativeSelect>
              <div className="flex gap-3">
                <div className="discount-field">
                  <label htmlFor="discount">
                    Discount ({percent ? "%" : "Rs."})
                  </label>
                  <div>
                    <NativeSelect
                      inline
                      aria-label="Discount type"
                      value={percent ? "%" : "Rs."}
                      onChange={(e) => {
                        const useRate = e.target.value === "%";
                        asPercent(useRate);
                        off(
                          useRate
                            ? sub
                              ? Math.round((discount * 10000) / sub)
                              : 0
                            : discount,
                        );
                      }}
                    >
                      <option>Rs.</option>
                      <option>%</option>
                    </NativeSelect>
                    <Input
                      id="discount"
                      type="number"
                      min="0"
                      step=".01"
                      max={percent ? 100 : sub / 100}
                      value={amount / 100}
                      onChange={(e) =>
                        off(Math.max(0, Math.round(+e.target.value * 100)))
                      }
                    />
                  </div>
                </div>
                <Label data-slot="label">
                  VAT (%)
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step=".01"
                    value={rate / 100}
                    onChange={(e) => vat(Math.round(+e.target.value * 100))}
                  />
                </Label>
              </div>
            </div>
            <div className="order-summary">
              <p className="row">
                Subtotal <b>{money(sub)}</b>
              </p>
              {percent && amount > 0 && (
                <p className="row">
                  Discount ({amount / 100}%)<b>− {money(discount)}</b>
                </p>
              )}
              <p className="row">
                VAT <b>{money(tax)}</b>
              </p>
              <h2 className="row receipt-total">
                Total due <span>{money(total)}</span>
              </h2>
            </div>
            <div className="payment-block">
              <div className="payment-pair">
                <Label data-slot="label">
                  Payment
                  <NativeSelect
                    aria-label="Payment"
                    value={method}
                    onChange={(e) => pay(e.target.value)}
                  >
                    {[
                      "Cash",
                      "Card",
                      "QR",
                      "eSewa",
                      "Khalti",
                      "Fonepay",
                      "Khata",
                    ].map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </NativeSelect>
                </Label>
                {method === "Cash" && (
                  <Label data-slot="label">
                    Cash received
                    <Input
                      type="number"
                      step=".01"
                      min={total / 100}
                      value={cash}
                      placeholder={String(total / 100)}
                      onChange={(e) => tender(e.target.value)}
                    />
                  </Label>
                )}
              </div>
              {method === "Cash" ? (
                <p className="row">
                  Change <b>{money(received - total)}</b>
                </p>
              ) : (
                <p>
                  {method === "Khata"
                    ? "Record as outstanding credit"
                    : "Simulated payment only"}
                </p>
              )}
              <Button className="complete-order" disabled={busy || !cart.size}>
                Complete sale · {money(total)}
              </Button>
            </div>
          </form>
        </Card>
        {!!data.holds.length && (
          <Card className="mt-4">
            <h2>Held orders</h2>
            {data.holds.map((h) => {
              const x = JSON.parse(h.payload);
              return (
                <div className="row" key={h.id}>
                  #{h.id.slice(0, 5)} · {x.cart.length} lines
                  <Button
                    variant="ghost"
                    disabled={!!cart.size}
                    onClick={() => {
                      set(
                        new Map(
                          x.cart.map((l: { sku: string; qty: number }) => [
                            l.sku,
                            l.qty,
                          ]),
                        ),
                      );
                      asPercent(x.discountRate !== undefined);
                      off(x.discountRate ?? x.discount);
                      vat(x.rate);
                      customer(x.contact);
                      resume(h.id);
                    }}
                  >
                    Resume
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={hold === h.id}
                    onClick={async () =>
                      refresh(await api("discard", { id: h.id }))
                    }
                  >
                    Discard
                  </Button>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </div>
  );
}
