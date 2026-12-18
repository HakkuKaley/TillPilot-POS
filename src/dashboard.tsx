import { Chip } from "@/components/base/badges/chip";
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
import {
  RiArrowRightLine,
  RiWallet3Line,
  RiReceiptLine,
  RiLineChartLine,
  RiBox3Line,
} from "@remixicon/react";
import { type State, sum, money, day, title, date } from "./model";
const metricIcons = [RiWallet3Line, RiReceiptLine, RiLineChartLine, RiBox3Line];
const periods = [7, 14, 30];
const panel =
  "min-w-0 rounded-3xl border border-border-button-default bg-background-primary-default p-4 sm:p-6";
const sectionTitle = "text-title-3-semibold text-text-primary";
const muted = "text-body-2-regular text-text-secondary";
const chartColors = [1, 4, 3, 5, 2].map(
  (index) => `var(--color-chart-${index}-active)`,
);
const seriesColor = (index: number) => chartColors[index % chartColors.length];

function MetricIcon({ index }: { index: number }) {
  const Icon = metricIcons[index];
  return <Icon className="size-5" aria-hidden="true" />;
}
function PaymentRing({ values, total }: { values: number[]; total: number }) {
  if (!total) return null;
  return (
    <svg
      className="payment-ring size-12 shrink-0"
      aria-hidden="true"
      viewBox="0 0 40 40"
    >
      {values.map((value, i) => {
        const share = (value * 100) / total;
        const start =
          (values.slice(0, i).reduce((a, b) => a + b, 0) * 100) / total;
        return (
          <circle
            key={i}
            cx="20"
            cy="20"
            r="16"
            pathLength="100"
            fill="none"
            strokeWidth="6"
            stroke={seriesColor(i)}
            strokeDasharray={
              Math.max(share - Math.min(1, share / 4), 0) + " 100"
            }
            strokeDashoffset={-start}
          />
        );
      })}
    </svg>
  );
}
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
      : "—";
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
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map(([label, value, delta, page], i) => (
          <Button
            variant="ghost"
            className={cx(
              panel,
              "h-auto min-h-28 justify-start overflow-hidden text-start hover:border-border-button-hover hover:bg-background-secondary-hover [&>span]:min-w-0 [&>span]:shrink",
              i === 0 && "bg-background-secondary-default",
            )}
            key={label}
            onClick={() => go(page)}
          >
            <span className="grid gap-2 whitespace-normal">
              <span className="flex items-center gap-2 text-caption-1-semibold text-text-secondary">
                <MetricIcon index={i} />
                {label}
              </span>
              <strong className="text-title-3-semibold sm:text-title-2-medium text-text-primary tabular-nums wrap-anywhere">
                {value}
              </strong>
              <small className={muted}>
                {i === 3 ? (
                  delta
                ) : delta === "—" ? (
                  [
                    "After returns",
                    payments.length +
                      " payment " +
                      (payments.length === 1 ? "method" : "methods"),
                    "Per transaction",
                  ][i]
                ) : (
                  <>
                    <Chip
                      color={
                        delta.startsWith("+")
                          ? "lime"
                          : delta.startsWith("-")
                            ? "rose"
                            : "neutral"
                      }
                    >
                      {delta}
                    </Chip>{" "}
                    vs prior {period} days
                  </>
                )}
              </small>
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
                <span className="size-2 rounded-full bg-chart-1-active" />
                Current
              </span>
              {prior.length > 0 && (
                <span className="flex items-center gap-1 text-caption-1-semibold text-text-secondary">
                  <span className="size-2 rounded-full bg-chart-4-active" />
                  Previous
                </span>
              )}
            </div>
          </div>
          <div className="plot mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={series}
                margin={{ top: 12, right: 20, left: 0, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="inkFill" x1="0" x2="0" y1="0" y2="1">
                    <stop stopColor="var(--color-chart-1)" stopOpacity=".28" />
                    <stop
                      offset="1"
                      stopColor="var(--color-chart-1)"
                      stopOpacity=".01"
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="var(--color-separator-border)"
                  strokeDasharray="2 4"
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
                  width={52}
                  tickFormatter={(v) =>
                    Number(v).toLocaleString("en", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    })
                  }
                />
                <Tooltip
                  cursor={{
                    stroke: "var(--color-chart-1-active)",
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
                    stroke="var(--color-chart-4-active)"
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
                  stroke="var(--color-chart-1-active)"
                  strokeWidth={2.5}
                  fill="url(#inkFill)"
                  dot={
                    period === 7
                      ? {
                          r: 3,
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
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className={sectionTitle}>Payment mix</h2>
              <p className={muted}>Share of net sales</p>
            </div>
            <PaymentRing values={payments.map((x) => x.value)} total={total} />
          </div>
          <div className="grid gap-3">
            {payments.map((x, i) => (
              <div key={x.name} className="payment-method grid gap-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <b className="text-body-medium text-text-primary">{x.name}</b>
                  <span className={cx(muted, "tabular-nums")}>
                    {money(x.value)} ·{" "}
                    {((x.value * 100) / (total || 1)).toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-background-tertiary-default">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: (x.value * 100) / (total || 1) + "%",
                      background: seriesColor(i),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          {!payments.length && <p className={muted}>No sales in this period</p>}
        </section>
      </div>
      <div className="grid gap-4 lg:grid-cols-2 sm:gap-6">
        <section className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className={sectionTitle}>Recent sales</h2>
            <Button
              size="small"
              variant="ghost"
              trailingIcon={RiArrowRightLine}
              onClick={() => go("Sales")}
            >
              View all
            </Button>
          </div>
          <div className="mt-2">
            {data.sales.slice(0, 5).map((s) => (
              <Button
                variant="ghost"
                key={s.id}
                className="h-auto w-full justify-start rounded-none border-x-0 border-b-0 border-t border-separator-border bg-transparent px-0 py-2 text-start hover:bg-background-secondary-hover [&>span]:w-full"
                onClick={() => receipt(s.id)}
              >
                <span className="flex w-full items-center justify-between gap-2 whitespace-normal">
                  <span className="grid">
                    <b className="text-body-medium text-text-primary">
                      #{s.id.slice(0, 6)}
                    </b>
                    <small className={muted}>{date(s.created)}</small>
                  </span>
                  <span className="grid justify-items-end gap-1">
                    <b className="text-body-medium text-text-primary tabular-nums">
                      {money(s.total)}
                    </b>
                    <Chip color={s.refunded ? "rose" : "neutral"}>
                      {s.refunded ? "Refunded" : s.method}
                    </Chip>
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
              trailingIcon={RiArrowRightLine}
              onClick={() => go("Inventory")}
            >
              Inventory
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
                <Chip className="shrink-0" color={p.stock ? "yellow" : "rose"}>
                  {p.stock ? `${p.stock} ${p.unit}` : "Sold out"}
                </Chip>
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
