/*
  ALL RECORDS screen (opened from the Accounts top-right button).

  Every sale with Ah Ma items and every kuih order, newest first,
  with filters (date range, type, item name, paid to) that apply
  instantly, a totals bar, and a "Show more" button (50 rows at a time).
  Voided rows stay visible with a VOID tag and a line through them,
  but they never count in the totals.
*/

import { useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { TopBar } from "../components";
import { formatDateWords, formatMoney, formatTime } from "../helpers";
import {
  allRecords,
  filterRecords,
  recordsTotals,
  type RecordFilters,
} from "../logic/accounts";
import type { Deal, KuihOrder } from "../storage";

const PAGE_SIZE = 50; // rows shown first; "Show more" adds 50 more

interface AllRecordsProps {
  deals: Deal[];
  orders: KuihOrder[];
  onBack: () => void; // returns to Accounts
}

export function AllRecords({ deals, orders, onBack }: AllRecordsProps) {
  const [filters, setFilters] = useState<RecordFilters>({
    from: "",
    to: "",
    type: "all",
    itemName: "",
    paidTo: "all",
  });
  const [shown, setShown] = useState(PAGE_SIZE);

  const records = useMemo(() => allRecords(deals, orders), [deals, orders]);
  const filtered = useMemo(() => filterRecords(records, filters), [records, filters]);
  const totals = useMemo(() => recordsTotals(filtered), [filtered]);

  // Changing a filter resets "Show more" back to the first 50 rows.
  function updateFilters(changes: Partial<RecordFilters>) {
    setFilters((current) => ({ ...current, ...changes }));
    setShown(PAGE_SIZE);
  }

  function clearFilters() {
    updateFilters({ from: "", to: "", type: "all", itemName: "", paidTo: "all" });
  }

  const visible = filtered.slice(0, shown);

  return (
    <div className="page records-page">
      <TopBar
        title="All records"
        onHome={onBack}
        right={
          /* Icon-only Back arrow that returns to Accounts (far right). */
          <button className="btn-icon" onClick={onBack} aria-label="Back to Accounts">
            <ArrowLeft size={24} />
          </button>
        }
      />

      {/* Filters in one tidy block (they apply while typing/changing). */}
      <div className="records-filters">
        <div className="filter-row">
          <div className="filter-field">
            <label htmlFor="filter-from">From</label>
            <input
              id="filter-from"
              type="date"
              value={filters.from}
              onChange={(e) => updateFilters({ from: e.target.value })}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="filter-to">To</label>
            <input
              id="filter-to"
              type="date"
              value={filters.to}
              onChange={(e) => updateFilters({ to: e.target.value })}
            />
          </div>
        </div>

        <div className="filter-row">
          <div className="filter-field">
            <label>Type</label>
            <div className="filter-toggles">
              {(["all", "sales", "orders"] as const).map((value) => (
                <button
                  key={value}
                  className={`filter-toggle ${filters.type === value ? "filter-toggle-on" : ""}`}
                  onClick={() => updateFilters({ type: value })}
                >
                  {value === "all" ? "All" : value === "sales" ? "Sales" : "Orders"}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-item">Item name</label>
            <input
              id="filter-item"
              type="text"
              placeholder="Search items"
              value={filters.itemName}
              onChange={(e) => updateFilters({ itemName: e.target.value })}
            />
          </div>
        </div>

        <div className="filter-row">
          <div className="filter-field">
            <label>Paid to</label>
            <div className="filter-toggles">
              {(["all", "ahma", "aunty"] as const).map((value) => (
                <button
                  key={value}
                  className={`filter-toggle ${filters.paidTo === value ? "filter-toggle-on" : ""}`}
                  onClick={() => updateFilters({ paidTo: value })}
                >
                  {value === "all" ? "All" : value === "ahma" ? "Ah Ma" : "Aunty"}
                </button>
              ))}
            </div>
          </div>

          <button className="tap-word" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      </div>

      {/* Totals for the filtered records (voided excluded). */}
      <div className="records-totals">
        <div className="records-total">
          <span>Income</span>
          <span className="records-total-amount">+{formatMoney(totals.income)}</span>
        </div>
        <div className="records-total">
          <span>Spending</span>
          <span className="records-total-amount records-spending">-{formatMoney(totals.spending)}</span>
        </div>
        <div className="records-total">
          <span>{totals.profit < 0 ? "Loss" : "Profit"}</span>
          <span
            className={`records-total-amount ${totals.profit < 0 ? "records-loss" : "records-profit"}`}
          >
            {totals.profit < 0 ? "-" : "+"}
            {formatMoney(Math.abs(totals.profit))}
          </span>
        </div>
      </div>

      {/* The list, newest first. */}
      {filtered.length === 0 ? (
        <p className="records-empty">No records match these filters.</p>
      ) : (
        <>
          {visible.map((r) => (
            <div key={r.id} className={`deal-row ${r.voided ? "deal-row-voided" : ""}`}>
              <div className="deal-row-time-line">
                <span className="deal-time">
                  {formatDateWords(r.date)} {formatTime(new Date(r.timestamp))}
                </span>
                <span className="records-kind">{r.kind === "sale" ? "Sale" : "Order"}</span>
                {r.isSample && <span className="sample-tag">SAMPLE</span>}
                {r.voided && <span className="void-tag">VOID</span>}
              </div>
              <div className="deal-owner-line">
                {r.items.map((it) => `${it.qty}× ${it.name}`).join(", ")}
              </div>
              <div className="deal-total-line">
                {r.kind === "sale" ? "" : "-"}
                {formatMoney(r.amount)}
                {r.kind === "sale" && (
                  <span className="deal-paidto-note">
                    {" "}(Paid to: {r.paidTo === "ahma" ? "Ah Ma" : "Aunty"})
                  </span>
                )}
              </div>
            </div>
          ))}

          {shown < filtered.length && (
            <div className="records-more">
              <button className="btn btn-field" onClick={() => setShown((n) => n + PAGE_SIZE)}>
                Show more ({filtered.length - shown} left)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
