import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/base/input/label";
import { Switch } from "@/components/base/switch/switch";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { api, money, sum, type State, type Receipt } from "./model";
import { allocate } from "./refunds";

type Done = (data: State, message: string) => void;
export function EditEmployee({
  person,
  self,
  done,
}: {
  person: State["staff"][number];
  self: boolean;
  done: Done;
}) {
  const [active, set] = useState(!!person.active),
    [busy, lock] = useState(false);
  return (
    <>
      <p>Account ID · {person.id}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          lock(true);
          try {
            done(
              await api("editEmployee", {
                role: person.role,
                ...fields,
                id: person.id,
                active,
              }),
              "Employee updated",
            );
          } finally {
            lock(false);
          }
        }}
      >
        <Label data-slot="label">
          Display name
          <Input
            name="name"
            required
            maxLength={100}
            defaultValue={person.name}
          />
        </Label>
        <Label data-slot="label">
          Role
          <NativeSelect name="role" defaultValue={person.role} disabled={self}>
            <option>Admin</option>
            <option>Cashier</option>
          </NativeSelect>
        </Label>
        <Label data-slot="label">
          New PIN
          <Input
            name="pin"
            type="password"
            autoComplete="new-password"
            inputMode="numeric"
            pattern="[0-9]{4,12}"
            placeholder="Leave blank to keep current PIN"
          />
        </Label>
        <Separator />
        <div className="row">
          <Switch isDisabled={self} isSelected={active} onChange={set}>
            Active account
          </Switch>
        </div>
        <p>
          {self
            ? "Your own admin access is protected."
            : active
              ? "Changing a role or PIN ends other sessions."
              : "Deactivation signs the employee out and preserves sales history."}
        </p>
        <Button disabled={busy} variant={active ? "default" : "destructive"}>
          {active ? "Save changes" : "Deactivate employee"}
        </Button>
      </form>
    </>
  );
}
export function Refund({
  record,
  due,
  done,
}: {
  record: Receipt;
  due: number;
  done: Done;
}) {
  const { sale, items } = record;
  const [requestId] = useState(() => crypto.randomUUID()),
    [busy, lock] = useState(false);
  const [values, set] = useState(new Map<string, string>());
  const quantities = new Map(
    items.map((x) => [x.sku, Number(values.get(x.sku) || 0)]),
  );
  const valid = items.every((x) => {
    const n = quantities.get(x.sku)!;
    return Number.isInteger(n) && n >= 0 && n <= x.qty - x.returned;
  });
  const parts = valid ? allocate(sale, items, quantities) : [],
    expected = sum(parts, (x) => x.amount),
    credit = sale.method === "Khata" ? Math.min(expected, due) : 0,
    payout = expected - credit;
  return (
    <>
      <p>
        Receipt #{sale.id.slice(0, 8)} · {sale.method}. Returned units go back
        into stock.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!parts.length || busy) return;
          lock(true);
          try {
            done(
              await api("refund", {
                id: sale.id,
                requestId,
                expected,
                payout,
                lines: parts.map(({ sku, qty }) => ({ sku, qty })),
              }),
              "Refund recorded · " + money(expected),
            );
          } finally {
            lock(false);
          }
        }}
      >
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            set(new Map(items.map((x) => [x.sku, String(x.qty - x.returned)])))
          }
        >
          Select all remaining
        </Button>
        {items.map((x) => (
          <div key={x.sku} className="row">
            <div>
              <b>{x.name}</b>
              <p>
                {x.qty - x.returned} available · {money(x.price)} each
              </p>
            </div>
            <Input
              aria-label={"Return " + x.sku}
              type="number"
              min={0}
              max={x.qty - x.returned}
              disabled={x.qty === x.returned}
              step={1}
              style={{ width: 82 }}
              placeholder="0"
              value={values.get(x.sku) ?? ""}
              onChange={(e) => set(new Map(values).set(x.sku, e.target.value))}
            />
          </div>
        ))}
        <Separator />
        <p className="row">
          VAT included <b>{money(sum(parts, (x) => x.tax))}</b>
        </p>
        {sale.method === "Khata" && (
          <p className="row">
            Reduce Khata balance <b>{money(credit)}</b>
          </p>
        )}
        <p className="row">
          {sale.method === "Cash" ? "Cash refund" : "Simulated payout"}{" "}
          <b>{money(payout)}</b>
        </p>
        {!valid && (
          <p role="alert">Use whole units within the available quantity.</p>
        )}
        <Button disabled={busy || !parts.length}>
          Confirm refund · {money(expected)}
        </Button>
      </form>
    </>
  );
}
