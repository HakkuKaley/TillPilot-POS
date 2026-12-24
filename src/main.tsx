import { domesticPhone, phoneHint, validPan } from "./validation";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Button as BoardButton,
  buttonStyles,
} from "@/components/base/buttons/button";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import {
  DateRangePicker,
  DateRangePickerCalendar,
  DateRangePickerClear,
  DateRangePickerContent,
  DateRangePickerFooter,
  DateRangePickerGrid,
  DateRangePickerHeader,
  DateRangePickerSelection,
  DateRangePickerTrigger,
  type DateRange,
} from "@/components/ui/date-range-picker";
import { today } from "@internationalized/date";
import {
  ScrollFade,
  useScrollFade,
} from "@/components/foundations/scroll-fade/scroll-fade";
import {
  RiAddLine,
  RiArchiveStackLine,
  RiBarChartBoxLine,
  RiBookOpenLine,
  RiCalendarLine,
  RiContactsLine,
  RiDashboardLine,
  RiDownloadLine as Download,
  RiGroupLine,
  RiLayoutLeftLine,
  RiLogoutBoxRLine,
  RiMoonLine,
  RiPrinterLine as Printer,
  RiQrScan2Line,
  RiReceiptLine,
  RiSearchLine as Search,
  RiSettings3Line,
  RiSunLine,
  RiStore2Line as Store,
  RiTruckLine,
  RiWallet3Line,
} from "@remixicon/react";
import { cx } from "@/utils/cx";
import { SampleReceipt } from "./sample-receipt";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/base/input/label";
import { Input as AccountInput } from "@/components/base/input/input";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Refund, EditEmployee } from "./actions";
import { Modal, ModalBody, ModalHeader } from "@/components/base/modal/modal";
import {
  Table as DataTable,
  TableHeader,
  TableBody,
  TableColumn,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
import { Skeleton } from "@/components/base/skeleton/skeleton";
import { Avatar } from "@/components/base/avatar/avatar";
import { Toaster } from "@/components/ui/sonner";
import { toast as notify } from "sonner";
import { Tooltip, TooltipTrigger } from "@/components/base/tooltip/tooltip";
import { Button as AriaButton } from "react-aria-components";
import { useState, useEffect, type ReactNode, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { LedgerSummary, SaleStatus } from "./ledger";
import "@fontsource-variable/inter";
import "./style.css";
import "./ledger.css";
import "./workspace.css";
import {
  api,
  type State,
  type Receipt,
  money,
  date,
  day,
  profit,
  sum,
  title,
} from "./model";
import { Dashboard } from "./dashboard";
import { Register } from "./register";
import { Button } from "./components/ui/button";
const salesPeriods = ["All time", "Today", "Last 7 days", "Last month"] as const;
type SalesPeriod = (typeof salesPeriods)[number] | Required<DateRange>;

function salesDateRange(period: SalesPeriod) {
  if (typeof period !== "string") return period;
  if (period === "All time") return null;
  const end = today("Asia/Kathmandu");
  if (period === "Today") {
    const businessDay = end.toString();
    return { from: businessDay, to: businessDay };
  }
  const start =
    period === "Last 7 days"
      ? end.subtract({ days: 6 })
      : end.subtract({ months: 1 }).add({ days: 1 });
  return { from: start.toString(), to: end.toString() };
}

function SalesDatePicker({
  value,
  onApply,
}: {
  value: Required<DateRange> | null;
  onApply: (range: Required<DateRange> | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | null>(null);
  const businessDay = today("Asia/Kathmandu").toString();
  const canApply = draft ? Boolean(draft.to) : value !== null;

  return (
    <DateRangePicker
      label="Sales date range"
      currentDate={businessDay}
      max={businessDay}
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        setOpen(next);
      }}
      value={open ? draft : value}
      onValueChange={setDraft}
    >
      <DateRangePickerTrigger
        placeholder="Custom dates"
        variant={value ? "primary" : "secondary"}
      />
      <DateRangePickerContent>
        <DateRangePickerCalendar className="w-full rounded-none border-0">
          <DateRangePickerHeader />
          <DateRangePickerGrid />
          <DateRangePickerFooter className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <DateRangePickerSelection />
              <DateRangePickerClear />
            </div>
            <div className="flex justify-end gap-2">
              <BoardButton size="small" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </BoardButton>
              <BoardButton
                size="small"
                disabled={!canApply}
                onClick={() => {
                  if (draft && !draft.to) return;
                  onApply(draft?.to ? { from: draft.from, to: draft.to } : null);
                  setOpen(false);
                }}
              >
                Apply
              </BoardButton>
            </div>
          </DateRangePickerFooter>
        </DateRangePickerCalendar>
      </DateRangePickerContent>
    </DateRangePicker>
  );
}

const pages = [
  ["Dashboard", RiDashboardLine],
  ["Point of sale", RiQrScan2Line],
  ["Sales", RiReceiptLine],
  ["Inventory", RiArchiveStackLine],
  ["Purchases", RiTruckLine],
  ["Customers", RiGroupLine],
  ["Digital Khata", RiBookOpenLine],
  ["Expenses", RiWallet3Line],
  ["Employees", RiContactsLine],
  ["Reports", RiBarChartBoxLine],
  ["Settings", RiSettings3Line],
] as const;
const brand = (
  <div className="brand">
    <i>
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
        <path
          fill="currentColor"
          d="M5 3h22v26l-4-2.5-3.5 2.5-3.5-2.5-3.5 2.5L9 26.5 5 29z"
        />
        <path d="M9 9h14l-3 4h-3v7l-4 2V13H9z" fill="var(--mark-ink)" />
      </svg>
    </i>
    <span>TillPilot</span>
  </div>
);
const fields: Record<string, string[]> = {
  product: [
    "sku",
    "name",
    "variant",
    "category",
    "unit",
    "price",
    "cost",
    "stock",
  ],
  "Edit product": ["name", "variant", "category", "unit", "price", "cost"],
  restock: ["sku", "qty"],
  Purchase: ["contact", "sku", "qty", "cost", "note"],
  Supplier: ["name", "phone"],
  Customer: ["name", "phone"],
  Repayment: ["contact", "amount", "note"],
  Expense: ["note", "amount"],
  employee: ["name", "id", "role", "pin"],
  settings: ["store", "pan", "footer", "rate"],
};
const labels: Record<string, string> = {
  id: "Account ID",
  pin: "PIN (4–12 digits)",
  sku: "SKU",
  cost: "Unit cost (Rs.)",
  price: "Selling price (Rs.)",
  rate: "Default VAT (%)",
  amount: "Amount (Rs.)",
  pan: "PAN",
  qty: "Quantity",
  footer: "Receipt footer",
  note: "Description",
};
const numericColumn = (name: string) =>
  ["Price", "Net total", "Stock", "Outstanding", "Amount", "Balance"].includes(
    name,
  )
    ? "numeric"
    : ["Receipt", "SKU"].includes(name)
      ? "reference"
      : "";
function Identity({ name }: { name: string }) {
  return (
    <span className="identity">
      <Avatar
        size="sm"
        aria-hidden="true"
        initials={name.trim().slice(0, 1).toUpperCase()}
      />
      {name}
    </span>
  );
}
function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div
      className="scroll"
      role="region"
      aria-label={head.filter(Boolean).join(", ")}
      tabIndex={0}
    >
      <DataTable
        aria-label={head.filter(Boolean).join(", ")}
        containerClassName="ledger-table-scroll"
      >
        <TableHeader>
          {head.map((h, index) => (
            <TableColumn
              id={index}
              key={index}
              isRowHeader={index === 0}
              data-slot="table-head"
              className={numericColumn(h)}
            >
              {h || <span className="sr-only">Actions</span>}
            </TableColumn>
          ))}
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow key={i}>
              {row.map((v, j) => (
                <TableCell
                  key={j}
                  data-slot="table-cell"
                  className={numericColumn(head[j])}
                >
                  {v}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
      {!rows.length && <p className="p-6">No records yet</p>}
    </div>
  );
}
async function excel(d: State) {
  const { Workbook } = await import("exceljs");
  const wb = new Workbook();
  for (const [name, rows] of Object.entries({
    Profit: [["All time", "NPR"], ...profit(d).map(([l, v]) => [l, v / 100])],
    Sales: [
      [
        "Receipt",
        "Date",
        "Method",
        "Net total NPR",
        "Net VAT NPR",
        "Returned NPR",
        "Fully refunded on",
      ],
      ...d.sales.map((x) => [
        x.id,
        date(x.created),
        x.method,
        x.total / 100,
        x.tax / 100,
        x.returnedAmount / 100,
        x.refunded || "",
      ]),
    ],
    Inventory: [
      ["SKU", "Product", "Stock", "Price NPR"],
      ...d.products.map((p) => [p.sku, title(p), p.stock, p.price / 100]),
    ],
    Ledger: [
      ["Date", "Type", "Note", "Amount NPR"],
      ...d.ledger.map((x) => [date(x.created), x.kind, x.note, x.amount / 100]),
    ],
  })) {
    const ws = wb.addWorksheet(name);
    ws.addRows(rows);
    ws.columns.forEach((c) => (c.width = 26));
    ws.getRow(1).font = { bold: true, color: { argb: "FF4F46E5" } };
  }
  const a = document.createElement("a");
  a.download = "TillPilot.xlsx";
  a.href = URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()]));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function App() {
  const navFade = useScrollFade();
  const [data, set] = useState<State | null>(),
    [registration, setRegistration] = useState({
      available: false,
      demo: false,
    }),
    [authError, setAuthError] = useState(""),
    [authNotice, setAuthNotice] = useState(""),
    [registeredId, setRegisteredId] = useState(""),
    [authBusy, setAuthBusy] = useState(false),
    [page, go] = useState("Dashboard"),
    [dark, theme] = useState(localStorage.theme === "dark"),
    [mini, toggle] = useState(false),
    [modal, show] = useState(""),
    [record, view] = useState<Receipt>(),
    [preset, pre] = useState(""),
    [filter, filterBy] = useState("All"),
    [salesPeriod, setSalesPeriod] = useState<SalesPeriod>("All time"),
    [query, search] = useState(""),
    [busy, lock] = useState(false);
  async function refresh(state?: State) {
    set(state || (await api("state")));
  }
  useEffect(() => {
    Promise.all([
      api<State | null>("session"),
      api<typeof registration>("registration"),
    ])
      .then(([session, status]) => {
        setRegistration(status);
        set(session);
      })
      .catch(() => {
        setAuthError("Could not reach the store. Reload the page to try again.");
        set(null);
      });
    window.onunhandledrejection = (e) => {
      notify(e.reason.message);
      if (e.reason.message === "Sign in") {
        set(null);
        show("");
      }
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);

  useEffect(() => {
    search("");
    filterBy("All");
    setSalesPeriod("All time");
    window.scrollTo(0, 0);
  }, [page]);
  async function authenticate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (authBusy) return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");
    try {
      if (registration.available) {
        await api("register", values);
        setRegisteredId(String(values.id).trim().toLowerCase());
        setRegistration({ available: false, demo: false });
        setAuthNotice("Store registered. Sign in with your account ID and PIN.");
      } else {
        set(await api("login", values));
        toggle(false);
        go("Dashboard");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      setAuthError(message);
      if (message === "Store registration is closed") {
        setRegistration({ available: false, demo: false });
      }
    } finally {
      setAuthBusy(false);
    }
  }
  const message = <Toaster theme={dark ? "dark" : "light"} />;
  if (data === undefined) return <Skeleton className="skeleton" />;
  if (!data)
    return (
      <main className="login">
        <Button
          variant="ghost"
          className="login-theme"
          aria-label="Change theme"
          onClick={() => theme(!dark)}
        >
          {dark ? <RiSunLine aria-hidden /> : <RiMoonLine aria-hidden />}
        </Button>
        <Card>
          {brand}
          <h1>{registration.available ? "Register your store" : "Sign in"}</h1>
          <p>
            {registration.available
              ? "Create your store and its administrator account."
              : "Open the register with your store account"}
          </p>
          <form key={String(registration.available)} onSubmit={authenticate}>
            {registration.available && (
              <>
                <AccountInput
                  name="store"
                  label="Store name"
                  autoComplete="organization"
                  maxLength={100}
                  isRequired
                />
                <AccountInput
                  name="name"
                  label="Your name"
                  autoComplete="name"
                  maxLength={100}
                  isRequired
                />
              </>
            )}
            <AccountInput
              name="id"
              label="Account ID"
              isRequired
              maxLength={30}
              defaultValue={registration.demo ? "admin" : registeredId}
              autoComplete="username"
              pattern="[a-zA-Z0-9_\-]{3,30}"
              hint={
                registration.available
                  ? "3–30 letters, digits, underscores or hyphens"
                  : undefined
              }
            />
            <AccountInput
              name="pin"
              label="PIN"
              isRequired
              type="password"
              inputMode="numeric"
              maxLength={12}
              pattern={registration.available ? "[0-9]{6,12}" : "[0-9]{4,12}"}
              autoComplete={registration.available ? "new-password" : "current-password"}
              placeholder="Enter your PIN"
              hint={registration.available ? "6–12 digits" : undefined}
            />
            {registration.available && (
              <AccountInput
                name="confirmPin"
                label="Confirm PIN"
                isRequired
                type="password"
                inputMode="numeric"
                maxLength={12}
                pattern="[0-9]{6,12}"
                autoComplete="new-password"
              />
            )}
            {authError && (
              <p role="alert" className="text-body-2-regular text-text-error-primary">
                {authError}
              </p>
            )}
            {authNotice && (
              <p role="status" className="text-body-2-regular text-text-secondary">
                {authNotice}
              </p>
            )}
            <BoardButton type="submit" disabled={authBusy}>
              {registration.available ? "Register store" : "Sign in"}
            </BoardButton>
          </form>
          {registration.demo && (
            <div className="credentials">
              <p>Demo accounts</p>
              <div className="row">
                <span>admin</span>
                <code>2468</code>
              </div>
              <div className="row">
                <span>cashier</span>
                <code>1357</code>
              </div>
            </div>
          )}
          {message}
        </Card>
        <SampleReceipt />
      </main>
    );
  const d = data,
    admin = d.role === "Admin",
    customers = d.contacts.filter((x) => x.kind === "Customer"),
    suppliers = d.contacts.filter((x) => x.kind === "Supplier");
  const name = (id: string | null) =>
    d.contacts.find((x) => x.id === id)?.name || "Walk-in";
  const due = (id: string) => d.balances[id] ?? 0;
  function open(action: string, value = "") {
    pre(value);
    show(action);
  }
  function done(state: State, message: string) {
    set(state);
    show("");
    notify(message);
  }
  async function receipt(id: string, action = "Receipt") {
    view(await api<Receipt>("receipt", { id }));
    show(action);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    lock(true);
    try {
      const body: Record<string, string | number> = {};
      for (const [k, v] of new FormData(e.currentTarget))
        body[k] = ["cost", "price", "amount", "rate"].includes(k)
          ? Math.round(Number(v) * 100)
          : ["qty", "stock"].includes(k)
            ? Number(v)
            : String(v);
      if (modal === "Edit product") body.sku = preset;
      set(await api(modal, body));
      show("");
      notify("Saved successfully");
    } finally {
      lock(false);
    }
  }
  const action = (
    {
      Inventory: "product",
      Customers: "Customer",
      Purchases: "Purchase",
      "Digital Khata": "Repayment",
      Expenses: "Expense",
      Employees: "employee",
      Settings: "settings",
    } as Record<string, string>
  )[page];
  const header = JSON.parse(record?.sale.header || "{}");
  const s = record?.sale;
  const options: string[] | undefined = (
    {
      Sales: ["All", "Paid", "Credit", "Returns"],
      Inventory: ["All", "Low stock", "Sold out"],
      Customers: ["All", "Owing", "Clear"],
      "Digital Khata": ["All", "Owing", "Clear"],
    } as Record<string, string[]>
  )[page];
  const active = options?.includes(filter) ? filter : "All";
  const accepts = (status: string) => active === "All" || active === status;
  const matches = (...values: unknown[]) =>
    values.join(" ").toLowerCase().includes(query.toLowerCase());
  const salesRange = page === "Sales" ? salesDateRange(salesPeriod) : null;
  let periodSales = d.sales;
  if (salesRange) {
    const { from, to } = salesRange;
    periodSales = d.sales.filter(({ created }) => {
      const saleDay = day(created);
      return saleDay >= from && saleDay <= to;
    });
  }
  return (
    <div
      className={cx("shell bg-background-secondary-default", mini && "mini")}
    >
      <aside className="workspace-sidebar">
        {brand}
        <div className="relative min-h-0 flex-1">
          <nav
            aria-label="Store navigation"
            id="store-navigation"
            className="workspace-navigation"
            onScroll={navFade.onScroll}
          >
            {pages.map(([label, Icon]) =>
              !admin &&
              [
                "Purchases",
                "Expenses",
                "Employees",
                "Reports",
                "Settings",
              ].includes(label) ? null : (
                <div className="nav-entry" key={label}>
                  {label === "Dashboard" && (
                    <span className="nav-section">Sales desk</span>
                  )}
                  {label === "Inventory" && (
                    <span className="nav-section">Store operations</span>
                  )}
                  {label === "Employees" && (
                    <span className="nav-section">Management</span>
                  )}
                  <BoardButton
                    variant="ghost"
                    leadingIcon={Icon}
                    data-slot="button"
                    data-variant="ghost"
                    title={label}
                    aria-label={label}
                    aria-current={page === label ? "page" : undefined}
                    className={page === label ? "selected" : ""}
                    onClick={() => {
                      go(label);
                      if (innerWidth <= 850) toggle(false);
                    }}
                  >
                    {label}
                    {label === "Inventory" &&
                      d.products.some((p) => p.stock <= 5) && (
                        <span className="nav-count" title="Low stock">
                          {d.products.filter((p) => p.stock <= 5).length}
                        </span>
                      )}
                  </BoardButton>
                </div>
              ),
            )}
          </nav>
          <ScrollFade progress={navFade.progress} />
        </div>
        <BoardButton
          variant="ghost"
          leadingIcon={RiLogoutBoxRLine}
          data-slot="button"
          data-variant="ghost"
          title="Sign out"
          aria-label="Sign out"
          onClick={async () => {
            await api("logout");
            toggle(false);
            set(null);
            view(undefined);
          }}
        >
          Sign out
        </BoardButton>
      </aside>
      {mini && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => toggle(false)}
        />
      )}
      <main>
        <header className="row workspace-header">
          <div className="flex items-center gap-2">
            <BoardButton
              variant="ghost"
              className="workspace-icon"
              iconOnly
              leadingIcon={RiLayoutLeftLine}
              aria-label="Toggle navigation"
              aria-controls="store-navigation"
              aria-expanded={innerWidth <= 850 ? mini : !mini}
              onClick={() => toggle(!mini)}
            />
            <Store />
            <span>{d.settings.store}</span>
          </div>
          <div className="flex gap-2 items-center">
            <time className="business-date">
              <RiCalendarLine aria-hidden="true" />
              {new Date().toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kathmandu",
              })}
            </time>
            <BoardButton
              leadingIcon={RiAddLine}
              variant={page === "Dashboard" ? "primary" : "secondary"}
              className={cx(
                "shrink-0 px-3",
                page === "Dashboard" && "workspace-primary",
              )}
              onClick={() => {
                go("Point of sale");
                if (innerWidth <= 850) toggle(false);
              }}
            >
              New sale
            </BoardButton>
            <TooltipTrigger>
              <AriaButton
                className={cx(
                  buttonStyles.base,
                  buttonStyles.variant.ghost,
                  buttonStyles.size.medium,
                  buttonStyles.iconOnlySize.medium,
                  "workspace-icon",
                )}
                aria-label="Change theme"
                onPress={() => theme(!dark)}
              >
                {dark ? (
                  <RiSunLine className="size-5" aria-hidden />
                ) : (
                  <RiMoonLine className="size-5" aria-hidden />
                )}
              </AriaButton>
              <Tooltip>Change theme</Tooltip>
            </TooltipTrigger>
            <Avatar
              aria-hidden="true"
              initials={d.id[0].toUpperCase()}
              className="ms-2"
            />
            <span>
              {d.id}
              <small>{d.role}</small>
            </span>
          </div>
        </header>
        <article data-page={page}>
          <div hidden={page !== "Point of sale"}>
            <Register
              active={page === "Point of sale"}
              {...{ data: d, refresh, receipt, notify }}
            />
          </div>
          {page !== "Point of sale" && (
            <div className="ledger-page" key={page}>
              {page === "Dashboard" ? (
                <Dashboard data={d} go={go} receipt={receipt} />
              ) : (
                <>
                  <div className="row mb-6 page-title">
                    <div>
                      <h1>{page}</h1>
                      <p>
                        {
                          (
                            {
                              Sales: "Receipts, returns and net sales",
                              Inventory: "Products, variants and stock on hand",
                              Purchases: "Suppliers and stock received",
                              Customers: "Customer directory and balances",
                              "Digital Khata":
                                "Outstanding credit, repayments and payouts",
                              Expenses: "Store spending and payment records",
                              Employees: "Account access and roles",
                              Reports: "Sales, costs and profit in NPR",
                              Settings:
                                "Store details, VAT and printed receipts",
                            } as Record<string, string>
                          )[page]
                        }
                      </p>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {page === "Purchases" && (
                        <Button
                          variant="outline"
                          onClick={() => open("Supplier")}
                        >
                          Add supplier
                        </Button>
                      )}
                      {action && (admin || page !== "Inventory") && (
                        <Button onClick={() => open(action)}>
                          {page === "Settings" ? (
                            "Edit settings"
                          ) : (
                            <>
                              <RiAddLine aria-hidden />
                              Add {action.toLowerCase()}
                            </>
                          )}
                        </Button>
                      )}
                      {page === "Reports" && (
                        <>
                          <Button variant="outline" onClick={() => print()}>
                            <Printer />
                            Print / PDF
                          </Button>
                          <Button onClick={() => excel(d)}>
                            <Download />
                            Excel
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {page === "Sales" && (
                    <div
                      role="group"
                      aria-label="Filter sales by date"
                      className="mb-4 flex flex-wrap items-center gap-2"
                    >
                      {salesPeriods.map((period) => (
                        <BoardButton
                          key={period}
                          size="small"
                          variant={
                            salesPeriod === period ? "primary" : "secondary"
                          }
                          aria-pressed={salesPeriod === period}
                          onClick={() => setSalesPeriod(period)}
                        >
                          {period}
                        </BoardButton>
                      ))}
                      <SalesDatePicker
                        value={
                          typeof salesPeriod === "string" ? null : salesPeriod
                        }
                        onApply={(range) => setSalesPeriod(range ?? "All time")}
                      />
                    </div>
                  )}
                  <LedgerSummary
                    page={page}
                    data={salesRange ? { ...d, sales: periodSales } : d}
                  />
                  <Card className="ledger-book">
                    {options && (
                      <div className="ledger-tools">
                        <div className="ledger-search">
                          <Search aria-hidden="true" />
                          <Input
                            aria-label={"Search " + page.toLowerCase()}
                            placeholder={"Search " + page.toLowerCase()}
                            value={query}
                            onChange={(e) => search(e.target.value)}
                          />
                        </div>
                        <SegmentedControl
                          label={page + " filter"}
                          options={options}
                          value={active}
                          onChange={filterBy}
                        />
                      </div>
                    )}
                    {page === "Sales" && (
                      <Table
                        head={[
                          "Receipt",
                          "Date",
                          "Customer",
                          "Payment",
                          "Net total",
                          "Status",
                          "Actions",
                        ]}
                        rows={periodSales
                          .filter(
                            (x) =>
                              accepts(
                                x.refunded || x.returnedQty
                                  ? "Returns"
                                  : x.method === "Khata"
                                    ? "Credit"
                                    : "Paid",
                              ) && matches(x.id, x.method, name(x.customer)),
                          )
                          .map((x) => [
                            x.id.slice(0, 8),
                            date(x.created),
                            name(x.customer),
                            x.method,
                            money(x.total),
                            <SaleStatus sale={x} />,
                            <>
                              <Button
                                variant="ghost"
                                onClick={() => receipt(x.id)}
                              >
                                Receipt
                              </Button>
                              {admin && !x.refunded && (
                                <Button
                                  variant="ghost"
                                  onClick={() => receipt(x.id, "Refund")}
                                >
                                  Refund
                                </Button>
                              )}
                            </>,
                          ])}
                      />
                    )}
                    {page === "Inventory" && (
                      <>
                        <p>
                          {d.products.filter((x) => x.stock <= 5).length}{" "}
                          products at or below five units
                        </p>
                        <Table
                          head={[
                            "SKU",
                            "Product",
                            "Category",
                            "Price",
                            "Stock",
                            "",
                          ]}
                          rows={d.products
                            .filter(
                              (p) =>
                                (active === "All" ||
                                  (active === "Low stock"
                                    ? p.stock <= 5
                                    : p.stock === 0)) &&
                                matches(p.sku, title(p), p.category),
                            )
                            .map((p) => [
                              p.sku,
                              title(p),
                              p.category,
                              money(p.price),
                              <span
                                className="ledger-status-text"
                                data-state={
                                  p.stock === 0
                                    ? "return"
                                    : p.stock <= 5
                                      ? "credit"
                                      : undefined
                                }
                              >
                                {p.stock} {p.unit}
                              </span>,
                              admin && (
                                <>
                                  <Button
                                    variant="ghost"
                                    onClick={() => open("Edit product", p.sku)}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    onClick={() => open("restock", p.sku)}
                                  >
                                    Restock
                                  </Button>
                                </>
                              ),
                            ])}
                        />
                      </>
                    )}
                    {["Customers", "Digital Khata"].includes(page) && (
                      <Table
                        head={["Customer", "Phone", "Outstanding", ""]}
                        rows={customers
                          .filter(
                            (c) =>
                              accepts(due(c.id) > 0 ? "Owing" : "Clear") &&
                              matches(c.name, c.phone),
                          )
                          .map((c) => [
                            <Identity name={c.name} />,
                            c.phone,
                            money(due(c.id)),
                            due(c.id) > 0 && (
                              <Button
                                variant="ghost"
                                onClick={() => open("Repayment", c.id)}
                              >
                                Repay
                              </Button>
                            ),
                          ])}
                      />
                    )}
                    {page === "Purchases" && (
                      <>
                        <h2>Suppliers</h2>
                        <Table
                          head={["Name", "Phone"]}
                          rows={suppliers.map((c) => [
                            <Identity name={c.name} />,
                            c.phone,
                          ])}
                        />
                      </>
                    )}
                    {["Purchases", "Digital Khata", "Expenses"].includes(
                      page,
                    ) && (
                      <>
                        <h2 className="mt-6">
                          {page === "Digital Khata"
                            ? "Repayments and payouts"
                            : page}
                        </h2>
                        <Table
                          head={[
                            "Date",
                            "Details",
                            "Description",
                            "Staff",
                            "Amount",
                          ]}
                          rows={d.ledger
                            .filter(
                              (x) =>
                                x.kind === action ||
                                (page === "Digital Khata" &&
                                  x.kind === "Credit refund"),
                            )
                            .map((x) => [
                              date(x.created),
                              x.contact
                                ? name(x.contact) +
                                  (x.sku ? " · " + x.qty + " × " + x.sku : "")
                                : "Expense",
                              x.kind === "Credit refund"
                                ? "Payout · " + x.note
                                : x.note,
                              x.staff_id,
                              money(x.amount),
                            ])}
                        />
                      </>
                    )}
                    {page === "Employees" && (
                      <Table
                        head={[
                          "Account ID",
                          "Name",
                          "Role",
                          "Status",
                          "Actions",
                        ]}
                        rows={d.staff.map((x) => [
                          x.id,
                          <Identity name={x.name} />,
                          x.role,
                          <span className="ledger-status-text">
                            {x.active ? "Active" : "Inactive"}
                          </span>,
                          <Button
                            variant="ghost"
                            onClick={() => open("Edit employee", x.id)}
                          >
                            Edit
                          </Button>,
                        ])}
                      />
                    )}
                    {page === "Settings" && (
                      <>
                        <div className="store-profile">
                          <Store aria-hidden="true" />
                          <div>
                            <h2>{d.settings.store}</h2>
                            <p>Store profile</p>
                          </div>
                        </div>
                        <Table
                          head={["Setting", "Value"]}
                          rows={[
                            ["Database", d.db],
                            ["Store", d.settings.store],
                            ["PAN", d.settings.pan || "Not entered"],
                            ["Default VAT", d.settings.rate / 100 + "%"],
                            ["Receipt footer", d.settings.footer || "None"],
                          ]}
                        />
                      </>
                    )}
                    {page === "Reports" && (
                      <>
                        <h2>{d.settings.store} · Profit and loss</h2>
                        <p>
                          All time · includes credit sales, excludes refunded
                          sales. Missing costs count as zero.
                        </p>
                        <Table
                          head={["Item", "Amount"]}
                          rows={profit(d).map(([k, v]) => [k, money(v)])}
                        />
                      </>
                    )}
                  </Card>
                </>
              )}
            </div>
          )}
        </article>
      </main>

      {modal && (
        <Modal
          isOpen
          className="workspace-dialog"
          overlayClassName="workspace-dialog-overlay"
          onOpenChange={(o) => {
            if (!o) show("");
          }}
        >
          <ModalHeader
            title={
              modal === "Receipt"
                ? header.store || d.settings.store
                : modal === "Refund"
                  ? "Return items"
                  : modal === "settings"
                    ? "Edit settings"
                    : modal === "restock"
                      ? "Restock product"
                      : modal.startsWith("Edit ")
                        ? modal
                        : "Add " + modal.toLowerCase()
            }
          />
          <ModalBody>
            <div className="workspace-dialog-content" data-view={modal}>
              {modal === "Refund" && record ? (
                <Refund
                  record={record}
                  due={due(
                    d.sales.find((x) => x.id === record.sale.id)?.customer ||
                      "",
                  )}
                  done={done}
                />
              ) : modal === "Edit employee" ? (
                <EditEmployee
                  person={d.staff.find((x) => x.id === preset)!}
                  self={preset === d.id}
                  done={done}
                />
              ) : modal === "Receipt" && s && record ? (
                <>
                  {header.pan && <p>PAN {header.pan}</p>}
                  <p>
                    Receipt #{s.id.slice(0, 8)} · {s.staff_id}
                  </p>
                  <p>{date(s.created)}</p>
                  <table className="receipt-items">
                    <thead>
                      <tr>
                        <th>Item</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.items.map((x) => (
                        <tr key={x.sku}>
                          <td>
                            <strong>
                              {x.name} × {x.qty}
                            </strong>
                            <small>
                              SKU {x.sku} · {money(x.price)} each
                            </small>
                          </td>
                          <td>{money(x.price * x.qty)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {Object.entries({
                    Subtotal: s.subtotal,
                    Discount: s.discount,
                    VAT: s.tax,
                    Total: s.total,
                    ...(s.method === "Cash"
                      ? { Tender: s.tender, Change: s.tender - s.total }
                      : {}),
                  }).map(([l, v]) => (
                    <p
                      className={l === "Total" ? "row receipt-total" : "row"}
                      key={l}
                    >
                      {l}
                      <b>{money(v)}</b>
                    </p>
                  ))}
                  <p>
                    {s.method}{" "}
                    {s.method === "Khata"
                      ? "· Credit"
                      : s.method === "Cash"
                        ? ""
                        : "· Simulation"}{" "}
                    {d.sales.find((x) => x.id === s.id)?.refunded &&
                      "· Refunded"}
                  </p>
                  {record.returns.length > 0 && (
                    <>
                      <h3>Return history</h3>
                      {record.returns.map((r, i) => (
                        <p key={i}>
                          {date(r.created)} · {r.staff_id} · {r.sku} × {r.qty} ·{" "}
                          {money(r.amount)}
                        </p>
                      ))}
                      <b>
                        Net sale{" "}
                        {money(s.total - sum(record.returns, (r) => r.amount))}
                      </b>
                    </>
                  )}
                  <p>{header.footer}</p>
                  <Button onClick={() => print()}>
                    <Printer />
                    Print receipt
                  </Button>
                </>
              ) : (
                <>
                  <form onSubmit={save}>
                    {fields[modal].map((k) => {
                      const choices =
                        k === "role"
                          ? ["Cashier", "Admin"].map((id) => ({ id, name: id }))
                          : k === "contact"
                            ? modal === "Purchase"
                              ? suppliers
                              : customers
                            : k === "sku" && modal !== "product"
                              ? d.products.map((p) => ({
                                  id: p.sku,
                                  name: title(p),
                                }))
                              : null;
                      const decimal = [
                        "price",
                        "cost",
                        "amount",
                        "rate",
                      ].includes(k);
                      const product = d.products.find((x) => x.sku === preset);
                      const value =
                        modal === "Edit product" && product
                          ? k === "price"
                            ? product.price / 100
                            : k === "cost"
                              ? (product.cost ?? 0) / 100
                              : product[k as keyof typeof product]
                          : modal === "settings"
                            ? k === "rate"
                              ? d.settings.rate / 100
                              : d.settings[k as keyof State["settings"]]
                            : undefined;
                      return (
                        <Label data-slot="label" key={k}>
                          {k === "contact"
                            ? modal === "Purchase"
                              ? "Supplier"
                              : "Customer"
                            : labels[k] ||
                              k.charAt(0).toUpperCase() + k.slice(1)}
                          {choices ? (
                            <NativeSelect
                              name={k}
                              required
                              defaultValue={k === "role" ? "Cashier" : preset || ""}
                            >
                              <option value="">Select</option>
                              {choices.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.name}
                                </option>
                              ))}
                            </NativeSelect>
                          ) : (
                            <Input
                              name={k}
                              defaultValue={value}
                              maxLength={k === "pin" ? 12 : 100}
                              onInput={(e) => {
                                const el = e.currentTarget;
                                el.setCustomValidity(
                                  k === "phone" &&
                                    domesticPhone(el.value) === null
                                    ? phoneHint
                                    : k === "pan" && !validPan(el.value)
                                      ? "PAN must contain 9 digits"
                                      : el.required &&
                                          el.value &&
                                          !el.value.trim()
                                        ? "Enter a value"
                                        : "",
                                );
                              }}
                              pattern={
                                k === "pin"
                                  ? "[0-9]{4,12}"
                                  : k === "id"
                                    ? "[a-z0-9_\\-]{3,30}"
                                    : undefined
                              }
                              placeholder={
                                k === "phone"
                                  ? "98XXXXXXXX or 01-XXXXXXX"
                                  : undefined
                              }
                              required={
                                !["variant", "phone", "pan", "footer"].includes(
                                  k,
                                ) && !(k === "note" && modal !== "Expense")
                              }
                              type={
                                k === "phone"
                                  ? "tel"
                                  : decimal || ["qty", "stock"].includes(k)
                                    ? "number"
                                    : k === "pin"
                                      ? "password"
                                      : "text"
                              }
                              min={
                                ["stock", "rate"].includes(k)
                                  ? 0
                                  : decimal
                                    ? 0.01
                                    : 1
                              }
                              max={
                                k === "rate"
                                  ? 100
                                  : k === "qty"
                                    ? 99999
                                    : k === "stock"
                                      ? 999999999
                                      : decimal
                                        ? 9999999.99
                                        : undefined
                              }
                              step={decimal ? ".01" : "1"}
                            />
                          )}
                        </Label>
                      );
                    })}
                    <Button disabled={busy}>Save</Button>
                  </form>
                </>
              )}
            </div>
          </ModalBody>
        </Modal>
      )}
      {message}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <DirectionProvider locale="en-US">
    <App />
  </DirectionProvider>,
);
