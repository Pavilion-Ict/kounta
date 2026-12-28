"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CircleDollarSign,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  Menu,
  Package,
  Receipt,
  ShieldCheck,
  X,
} from "lucide-react";
import WaitlistForm from "@/components/WaitlistForm";
import { getPaymentBadgeClass, uiCard } from "@/lib/ui";

const specimenRows = [
  {
    id: "RCP-1041",
    client: "Heritage Ventures",
    service: "Bulk Pack",
    qty: 120,
    total: "₦180,000.00",
    payment: "Transfer",
  },
  {
    id: "RCP-1042",
    client: "Civic Forum",
    service: "Standard Order",
    qty: 350,
    total: "₦210,000.00",
    payment: "POS",
  },
  {
    id: "RCP-1043",
    client: "Adeola Mart",
    service: "Packaging",
    qty: 80,
    total: "₦42,500.00",
    payment: "Cash",
  },
  {
    id: "RCP-1044",
    client: "Northgate College",
    service: "Supply Kit",
    qty: 90,
    total: "₦54,000.00",
    payment: "Credit",
  },
];

const roleRows = [
  {
    capability: "Record daily sales, COP, and stock counts",
    staff: "Included",
    owner: "Included",
  },
  {
    capability: "Print client receipts and export day sheets",
    staff: "Included",
    owner: "Included",
  },
  {
    capability: "Settle partial or full client balances",
    staff: "Included",
    owner: "Included",
  },
  {
    capability: "Edit or delete unit COP catalogue rates",
    staff: "Auto-applied only",
    owner: "PIN-protected",
  },
  {
    capability: "Delete ledger entries",
    staff: "Restricted",
    owner: "Soft-delete with snapshot",
  },
  {
    capability: "Invite teammates and inspect audit logs",
    staff: "View-only",
    owner: "Full control",
  },
];

export default function LandingPage({
  isSignedIn = false,
}: {
  isSignedIn?: boolean;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeExport, setActiveExport] = useState<"xlsx" | "pdf" | "csv">(
    "xlsx"
  );

  return (
    <div className="landing-theme min-h-screen bg-bg text-ink">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-bg/95 backdrop-blur-sm border-b border-line">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] pr-2 shrink-0"
          >
            <span className="text-lg font-semibold tracking-tight text-ink">
              Kounta
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-1"
          >
            <a
              href="#ledgers"
              className="inline-flex min-h-[44px] items-center px-3.5 text-sm font-medium text-muted hover:text-ink transition-colors duration-150"
            >
              Ledgers
            </a>
            <a
              href="#receivables"
              className="inline-flex min-h-[44px] items-center px-3.5 text-sm font-medium text-muted hover:text-ink transition-colors duration-150"
            >
              Receivables
            </a>
            <a
              href="#roles"
              className="inline-flex min-h-[44px] items-center px-3.5 text-sm font-medium text-muted hover:text-ink transition-colors duration-150"
            >
              Roles &amp; audit
            </a>
            <a
              href="#exports"
              className="inline-flex min-h-[44px] items-center px-3.5 text-sm font-medium text-muted hover:text-ink transition-colors duration-150"
            >
              Exports
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={isSignedIn ? "/" : "#waitlist-footer"}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-on-primary transition-colors duration-150 hover:bg-primary-hover active:translate-y-[1px]"
            >
              {isSignedIn ? "Open overview" : "Join Waitlist"}
            </a>

            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
              className="md:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line-control bg-surface text-ink"
            >
              {mobileNavOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-line bg-surface px-4 py-4 space-y-1">
            {[
              { href: "#ledgers", label: "Ledgers" },
              { href: "#receivables", label: "Receivables" },
              { href: "#roles", label: "Roles & audit" },
              { href: "#exports", label: "Exports" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className="flex min-h-[44px] items-center px-3 rounded-[8px] text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-ink">
                <span
                  className="h-2 w-2 rounded-full bg-primary"
                  aria-hidden="true"
                />
                Early access for growing businesses
              </div>

              <h1 className="text-4xl sm:text-5xl font-semibold leading-[1.04] tracking-[-0.03em] text-ink">
                Know what every day{" "}
                <mark className="ledger-mark">cleared</mark> before you close.
              </h1>

              <p className="text-lg text-muted max-w-[54ch] leading-relaxed">
                Kounta puts fixed-cost catalog sales, custom orders, daily stock
                counts, production costs, and unpaid client balances in one
                bound workspace. Totals tally in Naira as entries land, and
                every edit stays in the audit trail.
              </p>

              <div className="pt-1">
                <WaitlistForm source="hero" />
              </div>

              <p className="text-sm text-muted max-w-[58ch]">
                Built for shops, studios, and multi-branch teams with Owner and
                Staff roles, PIN-locked unit cost rates, and one-click Excel,
                CSV, or PDF closes.
              </p>
            </div>

            {/* Hero Visual Anchor: Elevated Daily Close Specimen */}
            <div className="lg:col-span-6">
              <div
                className={`${uiCard} overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.55)]`}
              >
                <div className="bg-surface-subtle px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    Daily close specimen, Fixed Cost Product
                  </span>
                  <span className="font-mono text-xs font-semibold text-muted tabular-nums">
                    4 sample entries
                  </span>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-line divide-y sm:divide-y-0 sm:divide-x divide-line">
                  <div className="p-4">
                    <div className="text-xs font-medium text-muted">
                      Revenue
                    </div>
                    <div className="mt-1 text-xl font-semibold text-primary-text tabular-nums">
                      ₦486,500.00
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="text-xs font-medium text-muted">
                      Total COP
                    </div>
                    <div className="mt-1 text-xl font-semibold text-ink tabular-nums">
                      ₦194,200.00
                    </div>
                  </div>
                  <div className="p-4 bg-surface-subtle/50">
                    <div className="text-xs font-medium text-muted">
                      Gross profit
                    </div>
                    <div className="mt-1 text-xl font-semibold text-success tabular-nums">
                      ₦292,300.00
                    </div>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-muted font-semibold bg-surface">
                        <th className="py-2.5 px-4">Client</th>
                        <th className="py-2.5 px-3">Service</th>
                        <th className="py-2.5 px-3 text-right">Qty</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                        <th className="py-2.5 px-4 text-center">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {specimenRows.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2.5 px-4 font-medium text-ink whitespace-nowrap">
                            {row.client}
                          </td>
                          <td className="py-2.5 px-3 text-muted whitespace-nowrap">
                            {row.service}
                          </td>
                          <td className="py-2.5 px-3 text-right text-ink tabular-nums">
                            {row.qty}
                          </td>
                          <td className="py-2.5 px-3 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                            {row.total}
                          </td>
                          <td className="py-2.5 px-4 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${getPaymentBadgeClass(
                                row.payment
                              )}`}
                            >
                              {row.payment}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-surface-subtle px-5 py-3 border-t border-line flex flex-wrap items-center justify-between gap-2 text-xs text-muted tabular-nums">
                  <span>Opening stock: 420 units</span>
                  <span>Closing stock: 315 units</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Four Ledgers (2x2 Grid with Embedded Mini UI Specimens) */}
        <section id="ledgers" className="bg-surface-subtle py-16 sm:py-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-[65ch]">
              <h2 className="text-2xl sm:text-3xl font-semibold leading-tight text-ink">
                Four ledgers that match how your business runs
              </h2>
              <p className="mt-3 text-base text-muted">
                Separate catalog-priced sales from custom orders, open credit
                accounts, and company overhead without merging unrelated numbers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Fixed-cost product ledger */}
              <div
                className={`${uiCard} p-6 sm:p-7 flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-primary-tint text-primary-text">
                    <Package className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-ink">
                    Fixed-cost product ledger
                  </h3>
                  <p className="text-sm text-muted max-w-[56ch]">
                    Standard products and services pull unit Cost of Production
                    from an owner-PIN-locked catalog beside daily stock logs.
                  </p>
                </div>

                <div className="rounded-[8px] border border-line bg-surface-subtle p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
                    <span>Automatic unit COP calculation</span>
                    <span className="inline-flex items-center gap-1 text-ink font-semibold">
                      <Lock
                        className="w-3.5 h-3.5 text-primary-text"
                        aria-hidden="true"
                      />
                      Owner PIN locked
                    </span>
                  </div>
                  <div className="font-mono text-sm text-ink tabular-nums">
                    Bulk Pack (120 × ₦429.00) ={" "}
                    <strong className="font-semibold text-primary-text">
                      ₦51,480.00 COP
                    </strong>
                  </div>
                </div>
              </div>

              {/* Card 2: Non-fixed cost product ledger */}
              <div
                className={`${uiCard} p-6 sm:p-7 flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-brand-cyan-bg text-brand-cyan-text">
                    <Layers className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-ink">
                    Non-fixed cost product ledger
                  </h3>
                  <p className="text-sm text-muted max-w-[56ch]">
                    Custom jobs and bespoke orders vary by materials and labor.
                    Record direct client sale totals alongside itemized per-job
                    production costs in one view.
                  </p>
                </div>

                <div className="rounded-[8px] border border-line bg-surface-subtle p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      Custom Order (Event Setup)
                    </span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      ₦64,000.00
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                    <span className="text-muted">
                      Direct COP: Materials &amp; labor
                    </span>
                    <span className="font-mono font-semibold text-danger tabular-nums">
                      −₦14,500.00
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Unpaid balances & debtor aging */}
              <div
                id="receivables"
                className={`${uiCard} p-6 sm:p-7 flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-brand-pink-bg text-brand-pink-text">
                    <Receipt className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-ink">
                    Unpaid balances &amp; debtor aging
                  </h3>
                  <p className="text-sm text-muted max-w-[56ch]">
                    Group open credit orders by client or review line by line
                    across aging windows. Record partial payments or settle
                    balances in full with audit notes.
                  </p>
                </div>

                <div className="rounded-[8px] border border-line bg-surface-subtle p-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded-[8px] bg-success-bg px-3 py-2 text-success font-semibold tabular-nums">
                    Under 30d: ₦120,000
                  </div>
                  <div className="rounded-[8px] bg-brand-yellow-bg px-3 py-2 text-brand-yellow-text font-semibold tabular-nums">
                    30–60d: ₦54,000
                  </div>
                  <div className="rounded-[8px] bg-danger-bg px-3 py-2 text-danger font-semibold tabular-nums">
                    Over 60d: ₦18,500
                  </div>
                </div>
              </div>

              {/* Card 4: Company overhead & sundry income */}
              <div
                className={`${uiCard} p-6 sm:p-7 flex flex-col justify-between gap-6`}
              >
                <div className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-brand-yellow-bg text-brand-yellow-text">
                    <CircleDollarSign className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-xl font-semibold text-ink">
                    Company overhead &amp; sundry income
                  </h3>
                  <p className="text-sm text-muted max-w-[56ch]">
                    Log generator fuel, courier fees, utilities, and equipment or
                    scrap sales separately from job COP so weekly net profit
                    reflects actual cash on hand.
                  </p>
                </div>

                <div className="rounded-[8px] border border-line bg-surface-subtle p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      Generator Diesel (Utilities)
                    </span>
                    <span className="font-mono font-semibold text-danger tabular-nums">
                      −₦18,000.00
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                    <span className="text-muted">
                      Surplus Stock Sale (Sundry)
                    </span>
                    <span className="font-mono font-semibold text-success tabular-nums">
                      +₦6,500.00
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: High-Contrast Dark Section Break (Roles & Audit) */}
        <section id="roles" className="bg-[#000000] border-y border-line text-[#F2F5F2] py-16 sm:py-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4 space-y-4">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#132213] text-[#66C766]">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold leading-tight text-[#F2F5F2]">
                  Shop-floor speed without losing owner oversight
                </h2>
                <p className="text-base text-[#A6B0A7]">
                  Every team member signs into the shared workspace under an
                  explicit role. Deletions never erase history; Kounta archives
                  a JSON snapshot with user email and timestamp.
                </p>
              </div>

              <div className="lg:col-span-8">
                <div className="rounded-[12px] border border-[#222822] bg-[#0A0C0A] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="bg-[#111411] border-b border-[#222822] text-xs font-semibold text-[#A6B0A7]">
                          <th className="py-3.5 px-5">Capability</th>
                          <th className="py-3.5 px-4">Shop-floor staff</th>
                          <th className="py-3.5 px-5">Workspace owner</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#272D27]">
                        {roleRows.map((row) => (
                          <tr key={row.capability}>
                            <td className="py-3.5 px-5 font-medium text-[#F2F5F2]">
                              {row.capability}
                            </td>
                            <td className="py-3.5 px-4 text-[#A6B0A7]">
                              {row.staff}
                            </td>
                            <td className="py-3.5 px-5 font-semibold text-[#F2F5F2]">
                              {row.owner}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Exports & Close Specimen */}
        <section id="exports" className="bg-surface-subtle py-16 sm:py-24">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-[65ch]">
                <h2 className="text-2xl sm:text-3xl font-semibold leading-tight text-ink">
                  End-of-day closes ready for accountants and clients
                </h2>
                <p className="mt-3 text-base text-muted">
                  Export any date range across all ledgers without retyping rows
                  into a spreadsheet.
                </p>
              </div>

              <div
                role="group"
                aria-label="Inspect export format"
                className="flex flex-wrap gap-1.5 bg-surface p-1.5 rounded-[8px] border border-line w-fit"
              >
                {[
                  { id: "xlsx" as const, label: "Excel (.xlsx)" },
                  { id: "pdf" as const, label: "Printable PDF" },
                  { id: "csv" as const, label: "CSV (.csv)" },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setActiveExport(fmt.id)}
                    aria-pressed={activeExport === fmt.id}
                    className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-[8px] transition-colors duration-150 ${
                      activeExport === fmt.id
                        ? "bg-primary text-on-primary"
                        : "text-muted hover:text-ink hover:bg-surface-subtle"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`${uiCard} p-6 sm:p-8`}>
              {activeExport === "xlsx" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-success">
                      <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                      Multi-sheet Excel workbook
                    </div>
                    <h3 className="text-xl font-semibold text-ink">
                      Four structured tabs in one download
                    </h3>
                    <p className="text-sm text-muted max-w-[55ch]">
                      Global exports bundle an executive summary with raw sales,
                      cost of production, and overhead sheets for the exact
                      dates you select.
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-sm">
                    {[
                      "Executive Summary: total revenue, COP, gross profit, overhead, and net income",
                      "Sales Records: client, description, qty, price, balance, payment, and delivery",
                      "Cost of Production: direct manufacturing items across ledgers",
                      "Expenses & Income: company-wide overhead and sundry revenues",
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5 text-ink">
                        <Check
                          className="w-4 h-4 text-primary-text shrink-0 mt-1"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeExport === "pdf" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-primary-text">
                      <FileText className="w-4 h-4" aria-hidden="true" />
                      Print-ready receipts and ledgers
                    </div>
                    <h3 className="text-xl font-semibold text-ink">
                      Formatted for counter receipts and A4 day sheets
                    </h3>
                    <p className="text-sm text-muted max-w-[55ch]">
                      Generate single or multi-item client receipts stamped with
                      your business logo, or print full day-by-day summaries
                      including stock logs.
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-sm">
                    {[
                      "Client receipts with automatic RCP reference numbers and balance due",
                      "Daily stock log blocks attached beneath each date's sales table",
                      "Consolidated multi-ledger totals for weekly owner reviews",
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5 text-ink">
                        <Check
                          className="w-4 h-4 text-primary-text shrink-0 mt-1"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeExport === "csv" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                      <FileSpreadsheet
                        className="w-4 h-4 text-muted"
                        aria-hidden="true"
                      />
                      Plain CSV ledger export
                    </div>
                    <h3 className="text-xl font-semibold text-ink">
                      Clean tabular rows for external bookkeeping
                    </h3>
                    <p className="text-sm text-muted max-w-[55ch]">
                      Download filtered sales or unpaid balance records as
                      standard UTF-8 CSV files ready for any accounting tool.
                    </p>
                  </div>
                  <ul className="space-y-2.5 text-sm">
                    {[
                      "Date, client, description, quantity, unit price, and balance columns",
                      "Includes payment method, delivery mode, and entry notes",
                      "Matches the exact date range selected in your dashboard",
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2.5 text-ink">
                        <Check
                          className="w-4 h-4 text-primary-text shrink-0 mt-1"
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section 5: Bottom Waitlist Conversion Section */}
        <section
          id="waitlist-footer"
          className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-16 sm:py-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold tracking-widest uppercase text-primary-text">
                EARLY ACCESS
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold leading-[1.08] text-ink">
                Your workspace is{" "}
                <mark className="ledger-mark">waiting</mark>.
              </h2>
              <p className="text-base text-muted max-w-[46ch]">
                One email when your invite is ready. No spam.
              </p>
              <div className="pt-1">
                <WaitlistForm source="footer" />
              </div>
            </div>

            {/* Founding Member — Early Access Pass Preview */}
            <div className="lg:col-span-6">
              <div className="rounded-[12px] border border-[#222822] bg-[#0A0C0A] text-[#F2F5F2] overflow-hidden shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
                <div className="grid grid-cols-1 sm:grid-cols-12">
                  {/* Main Ticket Body */}
                  <div className="sm:col-span-8 p-6 sm:p-7 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold tracking-tight">
                        Kounta
                      </span>
                      <span className="font-mono text-xs text-[#A6B0A7]">
                        FOUNDING MEMBER
                      </span>
                    </div>

                    <div>
                      <p className="text-xs text-[#A6B0A7]">Early Access Pass</p>
                      <p className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#66C766] tabular-nums">
                        Priority Wave
                      </p>
                    </div>

                    <ul className="space-y-2 text-sm text-[#F2F5F2]">
                      <li className="flex items-center gap-2">
                        <Check
                          className="w-4 h-4 text-[#66C766] shrink-0"
                          aria-hidden="true"
                        />
                        Priority workspace onboarding
                      </li>
                      <li className="flex items-center gap-2">
                        <Check
                          className="w-4 h-4 text-[#66C766] shrink-0"
                          aria-hidden="true"
                        />
                        Locked-in early member rate
                      </li>
                      <li className="flex items-center gap-2">
                        <Check
                          className="w-4 h-4 text-[#66C766] shrink-0"
                          aria-hidden="true"
                        />
                        Free catalog setup support
                      </li>
                    </ul>
                  </div>

                  {/* Perforated Stub */}
                  <div className="sm:col-span-4 border-t sm:border-t-0 sm:border-l border-dashed border-[#222822] bg-[#111411] p-6 flex flex-row sm:flex-col items-center justify-between gap-4">
                    <span className="font-mono text-xs text-[#A6B0A7]">
                      ADMIT ONE TEAM
                    </span>
                    <div className="h-20 w-20 rounded-full border-2 border-[#226B22] bg-[#172817] flex flex-col items-center justify-center text-center">
                      <span className="font-mono text-[10px] font-semibold text-[#66C766]">
                        FOUNDING
                      </span>
                      <span className="text-xs font-semibold text-[#F2F5F2]">
                        2026
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[#A6B0A7] tabular-nums">
                      INVITE-ONLY
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Oversized Cropped Wordmark */}
      <footer className="border-t border-line bg-surface overflow-hidden">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-12 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-ink">Kounta</p>
            <p className="text-xs text-muted">
              Business &amp; operations ledger for teams.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <a
              href="#ledgers"
              className="inline-flex min-h-[44px] items-center text-muted hover:text-ink transition-colors duration-150"
            >
              Ledgers
            </a>
            <a
              href="#receivables"
              className="inline-flex min-h-[44px] items-center text-muted hover:text-ink transition-colors duration-150"
            >
              Receivables
            </a>
            <a
              href="#roles"
              className="inline-flex min-h-[44px] items-center text-muted hover:text-ink transition-colors duration-150"
            >
              Roles &amp; audit
            </a>
            <a
              href="#exports"
              className="inline-flex min-h-[44px] items-center text-muted hover:text-ink transition-colors duration-150"
            >
              Exports
            </a>
            <a
              href="mailto:hello@kounta.app"
              className="inline-flex min-h-[44px] items-center font-medium text-primary-text hover:underline"
            >
              hello@kounta.app
            </a>
          </div>
        </div>

        {/* Oversized Cropped Wordmark */}
        <div
          aria-hidden="true"
          className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 select-none overflow-hidden"
        >
          <p className="text-[19vw] sm:text-[15vw] lg:text-[180px] font-semibold leading-[0.76] tracking-[-0.04em] text-ink/10 translate-y-[18%]">
            Kounta
          </p>
        </div>
      </footer>
    </div>
  );
}
