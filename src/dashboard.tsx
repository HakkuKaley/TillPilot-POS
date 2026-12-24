import { Button } from "@/components/base/buttons/button";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { cx } from "@/utils/cx";
import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { RiArrowRightLine } from "@remixicon/react";
import { type State, sum, money, day, title, date } from "./model";
const periods = [7, 14, 30];
const panel =
  "min-w-0 rounded-3xl border border-border-button-default bg-background-primary-default p-4 sm:p-6";
const sectionTitle = "text-title-3-semibold text-text-primary";
const muted = "text-body-2-regular text-text-secondary";
const quietAction =
  "bg-transparent text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary";
export function Dashboard({
  data,
  go,
  receipt,
}: {
  data: State;
  go: (s: string) => void;
  receipt: (s: string) => void;
}) {
  const [period, set] = useState(7);
  const now = Date.now();
  const dates = Array.from(
    { length: period },
    (_, i) => now - (period - i - 1) * 86400000,
  );
  const firstDay = day(dates[0]);
  const lastDay = day(now);
  const priorStart = day(dates[0] - period * 86400000);
  const valid = data.sales.filter(
    (x) =>
      !x.refunded && day(x.created) >= firstDay && day(x.created) <= lastDay,
  );
  const prior = data.sales.filter(
    (x) =>
      !x.refunded && day(x.created) >= priorStart && day(x.created) < firstDay,
  );
  const priorTotal = sum(prior, (x) => x.total);
  const series = dates.map((t) => ({
    day: new Date(t).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kathmandu",
    }),
    previous:
      sum(prior, (x) =>
        day(x.created) === day(t - period * 86400000) ? x.total : 0,
      ) / 100,
    sales: sum(valid, (x) => (day(x.created) === day(t) ? x.total : 0)) / 100,
  }));
  const total = sum(valid, (x) => x.total);
  const payments = Array.from(new Set(valid.map((x) => x.method)))
    .map((name) => ({
      name,
      value: sum(valid, (x) => (x.method === name ? x.total : 0)),
    }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  const low = data.products
    .filter((p) => p.stock <= 5)
    .sort((a, b) => a.stock - b.stock || title(a).localeCompare(title(b)));
  const soldOut = low.filter((p) => p.stock === 0).length;

  const change = (n: number, p: number) =>
    p
      ? (((n - p) / p) * 100).toLocaleString("en", {
          signDisplay: "exceptZero",
          maximumFractionDigits: 1,
        }) + "%"
      : null;
  const average = Math.round(total / (valid.length || 1));
  const metrics = [
    ["Net sales", money(total), change(total, priorTotal), "Sales"],
    ["Transactions", valid.length, change(valid.length, prior.length), "Sales"],
    [
      "Average sale",
      money(average),
      change(average, Math.round(priorTotal / (prior.length || 1))),
      "Sales",
    ],
    [
      "Low stock",
      low.length + " " + (low.length === 1 ? "item" : "items"),
      soldOut ? `${soldOut} sold out` : "5 units or fewer",
      "Inventory",
    ],
  ] as const;
  return (
    <div className="dashboard grid gap-4 sm:gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-title-1-medium text-text-primary">Dashboard</h1>
          <p className={muted}>
            {series[0].day} – {series.at(-1)?.day}
          </p>
        </div>
        <SegmentedControl
          aria-label="Reporting period"
          selectedKeys={[period]}
          onSelectionChange={(keys) => {
            const selected = Number(keys.values().next().value);
            if (periods.includes(selected)) set(selected);
          }}
        >
          {periods.map((days) => (
            <SegmentedControlItem id={days} key={days}>
              {days} days
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border-button-default bg-separator-border xl:grid-cols-[1.25fr_1fr_1fr_1fr]">
        {metrics.map(([label, value, delta, page], i) => (
          <Button
            variant="ghost"
            className="h-auto min-h-24 min-w-0 items-start justify-start rounded-none bg-background-primary-default p-4 text-start hover:bg-background-secondary-hover focus-visible:ring-inset sm:p-6 [&>span]:min-w-0 [&>span]:shrink"
            key={label}
            onClick={() => go(page)}
          >
            <span className="grid gap-1 whitespace-normal">
              <span className="text-body-2-medium text-text-secondary">
                {label}
              </span>
              <strong
                className={cx(
                  "text-title-3-semibold text-text-primary tabular-nums wrap-anywhere",
                  i === 0 &&
                    "text-(color:--workspace-accent-ink) sm:text-title-2-medium",
                )}
              >
                {value}
              </strong>
              <span className="text-caption-1-medium text-text-secondary">
                {i === 3
                  ? delta
                  : delta === null
                    ? [
                        "After returns",
                        payments.length === 1
                          ? "1 payment method"
                          : `${payments.length} payment methods`,
                        "Per transaction",
                      ][i]
                    : `${delta} vs prior ${period} days`}
              </span>
            </span>
          </Button>
        ))}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:gap-6">
        <section className={cx(panel, "flex flex-col self-stretch")}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className={sectionTitle}>Sales overview</h2>
              <p className={muted}>Daily net sales in NPR</p>
            </div>
            <div className="flex gap-3">
              <span className="flex items-center gap-1 text-caption-1-semibold text-text-secondary">
                <span className="h-0.5 w-3 bg-(--workspace-chart-line)" />
                Selected period
              </span>
              {prior.length > 0 && (
                <span className="flex items-center gap-1 text-caption-1-semibold text-text-secondary">
                  <span className="w-3 border-t border-dashed border-foreground-icon-tertiary" />
                  Previous
                </span>
              )}
            </div>
          </div>
          <div className="plot mt-4 sm:min-h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series}
                margin={{ top: 12, right: 20, left: 0, bottom: 4 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--color-separator-border)"
                  strokeDasharray="3 4"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={12}
                  minTickGap={12}
                  interval="preserveStartEnd"
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  width={40}
                  tickFormatter={(v) =>
                    Number(v).toLocaleString("en", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    })
                  }
                />
                <Tooltip
                  cursor={{
                    stroke: "var(--workspace-chart-line)",
                    strokeDasharray: "3 3",
                  }}
                  itemStyle={{ color: "var(--color-text-primary)" }}
                  contentStyle={{
                    background: "var(--color-background-primary-default)",
                    border: "1px solid var(--color-border-button-default)",
                    borderRadius: 12,
                    fontSize: 13,
                  }}
                  formatter={(v) => money(Math.round(Number(v) * 100))}
                />
                {prior.length > 0 && (
                  <Area
                    type="monotone"
                    dataKey="previous"
                    name="Previous period"
                    stroke="var(--color-foreground-icon-tertiary)"
                    strokeDasharray="5 4"
                    fill="none"
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Net sales"
                  stroke="var(--workspace-chart-line)"
                  strokeWidth={2}
                  fill="none"
                  dot={
                    period === 7
                      ? {
                          r: 2.5,
                          strokeWidth: 2,
                          fill: "var(--color-background-primary-default)",
                        }
                      : false
                  }
                  activeDot={{ r: 4 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className={cx(panel, "grid gap-4 self-stretch content-start")}>
          <div>
            <h2 className={sectionTitle}>Payment mix</h2>
            <p className={muted}>Share of net sales</p>
          </div>
          <ul aria-label="Payments by method" className="grid gap-3">
            {payments.map(({ name, value }) => {
              const share = total ? (value / total) * 100 : 0;
              return (
                <li key={name} className="payment-method grid gap-1">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-baseline gap-2">
                    <span className="text-body-2-medium text-text-primary">
                      {name}
                    </span>
                    <span className="text-body-2-regular text-text-secondary tabular-nums">
                      {money(value)}
                    </span>
                    <span className="w-12 text-end text-caption-1-medium text-text-secondary tabular-nums">
                      {share.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    className="h-1 bg-background-secondary-default"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-status-cyan-text"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          {!payments.length && <p className={muted}>No sales in this period</p>}
        </section>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:gap-6">
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={sectionTitle}>Recent sales</h2>
            <Button
              size="small"
              variant="ghost"
              className={quietAction}
              trailingIcon={RiArrowRightLine}
              onClick={() => go("Sales")}
            >
              All sales
            </Button>
          </div>
          <div className="mt-2 border-b border-dashed border-separator-border">
            {data.sales.slice(0, 5).map((s) => (
              <Button
                variant="ghost"
                key={s.id}
                className="h-auto w-full justify-start rounded-none border-x-0 border-b-0 border-t border-dashed border-separator-border bg-transparent px-0 py-3 text-start hover:bg-background-secondary-hover [&>span]:w-full"
                onClick={() => receipt(s.id)}
              >
                <span className="flex w-full items-center justify-between gap-2 whitespace-normal">
                  <span className="grid">
                    <b className="font-mono text-body-2-medium text-text-primary">
                      #{s.id.slice(0, 6)}
                    </b>
                    <small className={muted}>{date(s.created)}</small>
                  </span>
                  <span className="grid justify-items-end">
                    <b className="text-body-medium text-text-primary tabular-nums">
                      {money(s.total)}
                    </b>
                    <span
                      className={cx(
                        "text-caption-1-medium",
                        s.refunded
                          ? "text-text-error-primary"
                          : "text-text-secondary",
                      )}
                    >
                      {s.refunded ? "Refunded" : s.method}
                    </span>
                  </span>
                </span>
              </Button>
            ))}
            {!data.sales.length && <p className={muted}>No sales yet</p>}
          </div>
        </section>
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={sectionTitle}>Low stock</h2>
            <Button
              size="small"
              variant="ghost"
              className={quietAction}
              trailingIcon={RiArrowRightLine}
              onClick={() => go("Inventory")}
            >
              Open inventory
            </Button>
          </div>
          <ul className="mt-2">
            {low.slice(0, 5).map((p) => (
              <li
                className="flex items-center justify-between gap-2 border-t border-separator-border py-3"
                key={p.sku}
              >
                <span className="text-body-medium text-text-primary">
                  {title(p)}
                </span>
                <span
                  className={cx(
                    "shrink-0 text-body-2-medium tabular-nums",
                    p.stock ? "text-text-secondary" : "text-text-error-primary",
                  )}
                >
                  {p.stock ? `${p.stock} ${p.unit}` : "Sold out"}
                </span>
              </li>
            ))}
          </ul>
          {!low.length && (
            <p className={muted}>All products above five units</p>
          )}
        </section>
      </div>
    </div>
  );
}
