/*
  ACCOUNTS screen (Phase 4) — Ah Ma only.

  How much Ah Ma earned (her kuih sales) and spent (her kuih orders)
  each day and each month. Aunty's items are never counted.

  Layout:
  - Top bar: Home button, title, "All records" button (top right).
  - Month calendar with arrows, "Today" word, day boxes.
  - Tapping a day opens a read-only day popup (deals + orders).
  - Dashboard cards for the shown month.
  All money maths lives in src/logic/accounts.ts (pure + tested).
*/

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, List } from "lucide-react";
import { TopBar, Modal } from "../components";
import { formatDayTitle, formatDateWords, formatMoney, formatTime, todayStr } from "../helpers";
import {
  MONTHS_LONG,
  MONTHS_SHORT,
  changeVsLastMonth,
  dayAmounts,
  daysInMonth,
  firstWeekdayOfMonth,
  formatCompact,
  previousMonth,
  summarizeMonth,
} from "../logic/accounts";
import { loadData, type Deal, type KuihOrder } from "../storage";
import { AllRecords } from "./AllRecords";

/* Short weekday names, Sunday first (the calendar starts on Sunday). */
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function Accounts({ goHome }: { goHome: () => void }) {
  const [deals] = useState<Deal[]>(() => loadData().deals);
  const [orders] = useState<KuihOrder[]>(() => loadData().orders ?? []);

  // The month being shown: { year, month } with month 0-based like Date.
  // It opens on the current month.
  const now = new Date();
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });

  const [popupDay, setPopupDay] = useState<string | null>(null);
  const [showAllRecords, setShowAllRecords] = useState(false);

  /* The month summary, the previous month, and the change between them. */
  const summary = useMemo(
    () => summarizeMonth(deals, orders, view.year, view.month),
    [deals, orders, view],
  );
  const prev = useMemo(() => {
    const p = previousMonth(view.year, view.month);
    return summarizeMonth(deals, orders, p.year, p.month);
  }, [deals, orders, view]);
  const change = useMemo(
    () => changeVsLastMonth(summary, prev, MONTHS_SHORT[prev.month]),
    [summary, prev],
  );

  // Point 7: "no records at all" = no deals and no orders ever saved.
  const hasAnyRecords = deals.length > 0 || orders.length > 0;

  function goPrevMonth() {
    setView((v) => previousMonth(v.year, v.month));
  }

  function goNextMonth() {
    setView((v) =>
      v.month === 11 ? { year: v.year + 1, month: 0 } : { year: v.year, month: v.month + 1 },
    );
  }

  function goToday() {
    const t = new Date();
    setView({ year: t.getFullYear(), month: t.getMonth() });
  }

  /* Calendar cells: empty gaps before the 1st, then one cell per day. */
  const firstWeekday = firstWeekdayOfMonth(view.year, view.month);
  const totalDays = daysInMonth(view.year, view.month);
  const today = todayStr();
  const dateKeyOf = (day: number) =>
    `${view.year}-${String(view.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null), // days of the previous month
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  /* ---------- Render ---------- */

  if (showAllRecords) {
    return (
      <AllRecords
        deals={deals}
        orders={orders}
        onBack={() => setShowAllRecords(false)}
      />
    );
  }

  return (
    <div className="page accounts-page">
      <TopBar
        title="Accounts"
        onHome={goHome}
        right={
          /* "All records": list icon + words, styled like the Cash check button. */
          <button className="cash-check-btn" onClick={() => setShowAllRecords(true)}>
            <List size={22} /> All records
          </button>
        }
      />

      {/* 1. Month calendar */}
      <section className="calendar">
        <div className="calendar-header">
          <h2 className="calendar-title">
            {MONTHS_LONG[view.month]} {view.year}
          </h2>
          <div className="calendar-nav">
            <button className="btn-icon calendar-arrow" onClick={goPrevMonth} aria-label="Previous month">
              <ChevronLeft size={26} />
            </button>
            <button className="btn-icon calendar-arrow" onClick={goNextMonth} aria-label="Next month">
              <ChevronRight size={26} />
            </button>
            <button className="tap-word calendar-today" onClick={goToday}>
              Today
            </button>
          </div>
        </div>

        <p className="calendar-note">Amounts in RM</p>

        <div className="calendar-weekdays">
          {WEEKDAYS.map((name) => (
            <div key={name} className="calendar-weekday">
              {name}
            </div>
          ))}
        </div>

        <div className="calendar-grid">
          {cells.map((day, i) => {
            if (day === null) {
              return <div key={`gap-${i}`} className="calendar-day calendar-day-empty" aria-hidden="true" />;
            }
            const dateKey = dateKeyOf(day);
            // Only days with non-voided income/spending get + / - numbers.
            const amountsToday = dayAmounts(deals, orders, dateKey);
            const hasIncome = amountsToday.income > 0;
            const hasSpending = amountsToday.spending > 0;
            return (
              <button
                key={dateKey}
                className={`calendar-day ${dateKey === today ? "calendar-day-today" : ""}`}
                onClick={() => setPopupDay(dateKey)}
                aria-label={`Open ${formatDateWords(dateKey)}`}
              >
                <span className="calendar-day-number">{day}</span>
                {hasIncome && (
                  <span className="calendar-day-income">+{formatCompact(amountsToday.income)}</span>
                )}
                {hasSpending && (
                  <span className="calendar-day-spending">-{formatCompact(amountsToday.spending)}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Point 7: with no records AT ALL, the calendar and zeros still show. */}
        {!hasAnyRecords && (
          <p className="accounts-empty">No records yet. Your sales and orders will appear here.</p>
        )}
      </section>

      {/* 2. Dashboard for the shown month */}
      <section className="accounts-dashboard">
        <div className="dashboard-card dashboard-card-big">
          <span className="dashboard-label">{summary.profit < 0 ? "Loss" : "Profit"}</span>
          <span
            className={`dashboard-value dashboard-profit ${summary.profit < 0 ? "dashboard-loss" : ""}`}
          >
            {formatMoney(summary.profit)}
          </span>
        </div>
        <div className="dashboard-card">
          <span className="dashboard-label">Income</span>
          <span className="dashboard-value">+{formatMoney(summary.income)}</span>
        </div>
        <div className="dashboard-card">
          <span className="dashboard-label">Spending</span>
          <span className="dashboard-value dashboard-spending">-{formatMoney(summary.spending)}</span>
        </div>
        <div className="dashboard-card">
          <span className="dashboard-label">Customers</span>
          <span className="dashboard-value">{summary.customers}</span>
        </div>
        <div className="dashboard-card">
          <span className="dashboard-label">Best seller</span>
          <span className="dashboard-value">{summary.bestSeller ?? "-"}</span>
        </div>
        <div className="dashboard-card">
          <span className="dashboard-label">Change vs last month</span>
          <span className="dashboard-value dashboard-change">{change.text}</span>
        </div>
      </section>

      {/* 3. Day popup (read-only; voiding stays in Selling and Ordering) */}
      {popupDay && (
        <DayModal
          dateStr={popupDay}
          deals={deals}
          orders={orders}
          onClose={() => setPopupDay(null)}
        />
      )}
    </div>
  );
}

/* ---------- Day popup: income, spending, profit, then the day's records ---------- */

interface DayModalProps {
  dateStr: string;
  deals: Deal[];
  orders: KuihOrder[];
  onClose: () => void;
}

function DayModal({ dateStr, deals, orders, onClose }: DayModalProps) {
  const amounts = dayAmounts(deals, orders, dateStr);
  const profit = amounts.income - amounts.spending;

  // Sales: this date's deals WITH Ah Ma items, newest first (read-only).
  const dayDeals = deals
    .filter((d) => d.date === dateStr && d.lines.some((line) => line.owner === "ahma"))
    .slice()
    .sort((a, b) => b.timestamp - a.timestamp);
  const dayOrders = orders
    .filter((o) => o.date === dateStr)
    .slice()
    .sort((a, b) => b.timestamp - a.timestamp);

  return (
    <Modal title={formatDayTitle(dateStr)} onClose={onClose}>
      <div className="day-lines">
        <div className="day-line">
          <span>Income</span>
          <span className="day-line-amount">+{formatMoney(amounts.income)}</span>
        </div>
        <div className="day-line">
          <span>Spending</span>
          <span className="day-line-amount day-spending">-{formatMoney(amounts.spending)}</span>
        </div>
        <div className="day-line">
          <span>{profit < 0 ? "Loss" : "Profit"}</span>
          <span className={`day-line-amount ${profit < 0 ? "day-loss" : "day-profit"}`}>
            {profit < 0 ? "-" : "+"}
            {formatMoney(Math.abs(profit))}
          </span>
        </div>
      </div>

      <h3 className="day-list-title">Sales</h3>
      {dayDeals.length === 0 ? (
        <p className="day-empty">No sales with Ah Ma items on this day.</p>
      ) : (
        dayDeals.map((deal) => (
          <div key={deal.id} className={`deal-row ${deal.voided ? "deal-row-voided" : ""}`}>
            <div className="deal-row-time-line">
              <span className="deal-time">{formatTime(new Date(deal.timestamp))}</span>
              {deal.voided && <span className="void-tag">VOID</span>}
            </div>
            {/* Ah Ma's items only, e.g. "2× kuih 1, 1× kuih 2". */}
            <div className="deal-owner-line">
              {deal.lines
                .filter((line) => line.owner === "ahma")
                .map((line) => `${line.qty}× ${line.itemName}`)
                .join(", ")}
            </div>
            <div className="deal-total-line">
              {formatMoney(
                deal.lines
                  .filter((line) => line.owner === "ahma")
                  .reduce((sum, line) => sum + line.qty * line.unitPrice, 0),
              )}
              <span className="deal-paidto-note"> (Paid to: {deal.paidTo === "ahma" ? "Ah Ma" : "Aunty"})</span>
            </div>
          </div>
        ))
      )}

      <h3 className="day-list-title">Orders</h3>
      {dayOrders.length === 0 ? (
        <p className="day-empty">No orders on this day.</p>
      ) : (
        dayOrders.map((saved) => (
          <div key={saved.id} className={`deal-row ${saved.voided ? "deal-row-voided" : ""}`}>
            <div className="deal-row-time-line">
              <span className="deal-time">{formatTime(new Date(saved.timestamp))}</span>
              {saved.voided && <span className="void-tag">VOID</span>}
            </div>
            <div className="deal-owner-line">
              {saved.lines.map((l) => `${l.qty}× ${l.itemName}`).join(", ")}
            </div>
            <div className="deal-total-line">-{formatMoney(saved.totalCost)}</div>
          </div>
        ))
      )}
    </Modal>
  );
}
