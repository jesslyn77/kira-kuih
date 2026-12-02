/*
  SELLING screen — used by Ah Ma and Aunty all morning.

  Layout, top to bottom (Phase 1.1):
  1. Item panels (~55% of screen height): Aunty left, Ah Ma right.
  2. Current order (inner box only) with the DEAL button and
     plain-text "Paid to" under it.
  3. Plain-text "earned today" words (Aunty left, Ah Ma right),
     with the Cash check button directly under "Aunty earned today".
  4. "Today's deals" list: all of today's deals, newest first, with
     thin dividers. Only the newest deal saved in this session has an
     UNDO button.
*/

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Pencil,
  Minus,
  Trash2,
  Undo2,
  Scale,
  ArrowRightLeft,
} from "lucide-react";
import { TopBar, Modal } from "../components";
import { formatMoney, formatTime, todayStr } from "../helpers";
import {
  addItem,
  addDeal,
  cashReceivedFor,
  deleteItem,
  earnedFor,
  loadData,
  removeDeal,
  saveData,
  updateItem,
  voidDeal,
  type Deal,
  type DealLine,
  type Item,
  type Owner,
} from "../storage";
import { ItemForm } from "./ItemForm";

/* One line in the current order: a copy of the item details. */
interface OrderLine {
  itemId: string;
  itemName: string;
  owner: Owner;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export function Selling({ goHome }: { goHome: () => void }) {
  const [items, setItems] = useState<Item[]>(() => loadData().items);
  const [deals, setDeals] = useState<Deal[]>(() => loadData().deals);

  const [order, setOrder] = useState<OrderLine[]>([]);
  const [paidTo, setPaidTo] = useState<Owner>("ahma"); // resets to Ah Ma after each deal

  // Pop-ups.
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formDefaultOwner, setFormDefaultOwner] = useState<Owner>("ahma");
  const [dealsListOwner, setDealsListOwner] = useState<Owner | null>(null);
  const [showCashCheck, setShowCashCheck] = useState(false);

  /*
    UNDO (Phase 1.1): remembers the newest deal saved in THIS session.
    The DEAL button always says DEAL. The UNDO button sits beside the
    newest deal row only, and disappears when another deal is saved,
    when it is used, or when the page reloads.
  */
  const [undoDeal, setUndoDeal] = useState<Deal | null>(null);

  // Guard against double-saving from fast double taps.
  const savingRef = useRef(false);

  const today = todayStr();

  // Save to the device whenever items or deals change.
  useEffect(() => {
    saveData({ items, deals });
  }, [items, deals]);

  /* ---------- Order handling ---------- */

  function tapItem(item: Item) {
    setOrder((current) => {
      const existing = current.find((line) => line.itemId === item.id);
      if (existing) {
        if (existing.qty >= 999) return current;
        return current.map((line) =>
          line.itemId === item.id ? { ...line, qty: line.qty + 1 } : line,
        );
      }
      // Copy item details NOW so later edits never change this order.
      return [
        ...current,
        {
          itemId: item.id,
          itemName: item.name,
          owner: item.owner,
          qty: 1,
          unitPrice: item.price,
          unitCost: item.cost,
        },
      ];
    });
  }

  function changeQty(itemId: string, newQty: number) {
    const qty = Math.max(1, Math.min(999, Math.floor(newQty) || 1));
    setOrder((current) =>
      current.map((line) => (line.itemId === itemId ? { ...line, qty } : line)),
    );
  }

  function removeLine(itemId: string) {
    setOrder((current) => current.filter((line) => line.itemId !== itemId));
  }

  function clearOrder() {
    if (order.length > 0) {
      if (window.confirm("Clear this order?")) {
        setOrder([]);
      }
    }
  }

  /* ---------- Deal + UNDO handling ---------- */

  function pressDeal() {
    if (order.length === 0 || savingRef.current) return;
    savingRef.current = true; // block fast double taps

    const lines: DealLine[] = order.map((line) => ({ ...line }));
    const deal = addDeal(lines, paidTo);
    setDeals((current) => [...current, deal]);
    setOrder([]);
    setPaidTo("ahma"); // always resets to Ah Ma after every deal
    setUndoDeal(deal); // only the newest deal in this session can be undone
    // Let the tap finish before allowing the next save.
    setTimeout(() => {
      savingRef.current = false;
    }, 400);
  }

  function pressUndo() {
    if (!undoDeal) return;

    if (order.length === 0) {
      // Restore directly, including the deal's original "Paid to".
      setDeals((current) => removeDeal(current, undoDeal.id));
      setOrder(undoDeal.lines.map((line) => ({ ...line })));
      setPaidTo(undoDeal.paidTo);
      setUndoDeal(null);
    } else {
      // Ask first, then merge quantities into the current order.
      const ok = window.confirm(
        "You are already adding a new order. Put the undone order back anyway? It will be added to the current order.",
      );
      if (!ok) return;
      setDeals((current) => removeDeal(current, undoDeal.id));
      setOrder((current) => {
        const merged = [...current];
        for (const line of undoDeal.lines) {
          const existing = merged.find((l) => l.itemId === line.itemId);
          if (existing) {
            // Merge quantities (same item = same owner/price).
            existing.qty = Math.min(999, existing.qty + line.qty);
          } else {
            merged.push({ ...line });
          }
        }
        return merged;
      });
      // Keep the current "Paid to" — it is not changed.
      setUndoDeal(null);
    }
  }

  /* ---------- Item form ---------- */

  function openAddItem(owner: Owner) {
    setFormDefaultOwner(owner);
    setEditingItem(null);
    setShowItemForm(true);
  }

  function openEditItem(item: Item) {
    setEditingItem(item);
    setShowItemForm(true);
  }

  function saveItem(data: Omit<Item, "id" | "sortOrder">) {
    if (editingItem) {
      setItems((current) => updateItem(current, editingItem.id, data));
    } else {
      setItems((current) => addItem(current, data));
    }
    setShowItemForm(false);
    setEditingItem(null);
  }

  function handleDeleteItem(id: string) {
    setItems((current) => deleteItem(current, id));
    setShowItemForm(false);
    setEditingItem(null);
  }

  /* ---------- Totals ---------- */

  const subtotalAunty = order
    .filter((l) => l.owner === "aunty")
    .reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
  const subtotalAhma = order
    .filter((l) => l.owner === "ahma")
    .reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
  const grandTotal = subtotalAunty + subtotalAhma;

  const earnedAunty = earnedFor(deals, "aunty", today);
  const earnedAhma = earnedFor(deals, "ahma", today);

  // All of today's deals, newest first.
  const todayDeals = deals
    .filter((d) => d.date === today)
    .slice()
    .sort((a, b) => b.timestamp - a.timestamp);

  /* ---------- Render ---------- */

  return (
    <div className="selling-page">
      <TopBar title="Selling" onHome={goHome} />

      {/* 1. Item panels (~55% height). Each has its own "+" button. */}
      <div className="item-panels">
        <OwnerGrid
          owner="aunty"
          items={items.filter((i) => i.owner === "aunty")}
          order={order}
          onTap={tapItem}
          onEdit={openEditItem}
          onAdd={() => openAddItem("aunty")}
        />
        <OwnerGrid
          owner="ahma"
          items={items.filter((i) => i.owner === "ahma")}
          order={order}
          onTap={tapItem}
          onEdit={openEditItem}
          onAdd={() => openAddItem("ahma")}
        />
      </div>

      {/* 2. Current order: NO outer box, inner box only. */}
      <div className="order-area">
        <div className="order-topline">
          <h2>Order</h2>
          <button
            className="btn btn-field"
            style={{ minHeight: 48 }}
            onClick={clearOrder}
            disabled={order.length === 0}
          >
            <Trash2 size={20} /> Clear
          </button>
        </div>

        <div className="order-list-box">
          {order.length > 0 && (
            <div className="order-lines">
              <OrderGroup owner="aunty" lines={order} onChangeQty={changeQty} onRemove={removeLine} />
              <OrderGroup owner="ahma" lines={order} onChangeQty={changeQty} onRemove={removeLine} />
            </div>
          )}
        </div>

        <div className="order-footer">
          <div className="order-totals">
            {order.length > 0 && (
              <div className="order-subtotals">
                Aunty: {formatMoney(subtotalAunty)} · Ah Ma: {formatMoney(subtotalAhma)}
              </div>
            )}
            <div className="order-grand-total">Total: {formatMoney(grandTotal)}</div>
          </div>

          <div className="order-actions">
            {/* DEAL always stays DEAL — UNDO is not here anymore. */}
            <button
              className="btn btn-field deal-btn"
              onClick={pressDeal}
              disabled={order.length === 0}
            >
              DEAL
            </button>
            {/* Plain text, directly under DEAL, centred. Tapping switches. */}
            <button
              className="paid-to"
              onClick={() => setPaidTo(paidTo === "ahma" ? "aunty" : "ahma")}
              aria-label={`Paid to ${paidTo === "ahma" ? "Ah Ma" : "Aunty"} — tap to switch`}
            >
              <ArrowRightLeft size={20} />
              Paid to: {paidTo === "ahma" ? "Ah Ma" : "Aunty"}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Earned today: plain clickable text + Cash check under Aunty's. */}
      <div className="earned-row">
        <div className="earned-left">
          <button
            className="earned-text"
            onClick={() => setDealsListOwner("aunty")}
            aria-label="Open Aunty's deals for today"
          >
            Aunty earned today <strong>{formatMoney(earnedAunty)}</strong>
          </button>
          <button className="cash-check-btn" onClick={() => setShowCashCheck(true)}>
            <Scale size={20} /> Cash check
          </button>
        </div>
        <button
          className="earned-text"
          onClick={() => setDealsListOwner("ahma")}
          aria-label="Open Ah Ma's deals for today"
        >
          Ah Ma earned today <strong>{formatMoney(earnedAhma)}</strong>
        </button>
      </div>

      {/* 4. Today's deals: all of today, newest first, thin dividers. */}
      <div className="today-deals">
        <h2>Today's deals</h2>
        {todayDeals.length === 0 ? (
          <p style={{ color: "var(--brown)", fontSize: 18 }}>No deals yet today.</p>
        ) : (
          todayDeals.map((deal) => {
            const auntyLines = deal.lines.filter((l) => l.owner === "aunty");
            const ahmaLines = deal.lines.filter((l) => l.owner === "ahma");
            const auntyTotal = auntyLines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
            const ahmaTotal = ahmaLines.reduce((s, l) => s + l.qty * l.unitPrice, 0);
            const total = auntyTotal + ahmaTotal;
            const isVoided = deal.voided;
            return (
              <div
                key={deal.id}
                className={`deal-row ${isVoided ? "deal-row-voided" : ""}`}
              >
                <div className="deal-row-main">
                  <span className="deal-time">{formatTime(new Date(deal.timestamp))}</span>
                  <span className="deal-part">
                    Aunty: {auntyLines.map((l) => `${l.qty}× ${l.itemName}`).join(", ") || "—"}{" "}
                    <b>{formatMoney(auntyTotal)}</b>
                  </span>
                  <span className="deal-part">
                    Ah Ma: {ahmaLines.map((l) => `${l.qty}× ${l.itemName}`).join(", ") || "—"}{" "}
                    <b>{formatMoney(ahmaTotal)}</b>
                  </span>
                  <span className="deal-total">Total: {formatMoney(total)}</span>
                </div>
                <div className="deal-row-sub">
                  <span className="deal-paidto">
                    Paid to: {deal.paidTo === "ahma" ? "Ah Ma" : "Aunty"}
                  </span>
                  {isVoided && <span className="void-tag">VOID</span>}
                  {/* UNDO only on the newest deal saved in this session. */}
                  {!isVoided && undoDeal && undoDeal.id === deal.id && (
                    <span className="deal-row-spacer" />
                  )}
                  {!isVoided && undoDeal && undoDeal.id === deal.id && (
                    <button className="deal-undo-btn" onClick={pressUndo}>
                      <Undo2 size={16} /> UNDO
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pop-ups. */}
      {showItemForm && (
        <ItemForm
          defaultOwner={formDefaultOwner}
          editing={editingItem}
          onClose={() => {
            setShowItemForm(false);
            setEditingItem(null);
          }}
          onSave={saveItem}
          onDelete={handleDeleteItem}
        />
      )}

      {dealsListOwner && (
        <TodayDealsModal
          owner={dealsListOwner}
          deals={todayDeals}
          onClose={() => setDealsListOwner(null)}
          onVoid={(id) => {
            if (window.confirm("Void this deal? It will be excluded from all totals.")) {
              setDeals((current) => voidDeal(current, id));
            }
          }}
        />
      )}

      {showCashCheck && (
        <CashCheck
          deals={deals.filter((d) => d.date === today)}
          onClose={() => setShowCashCheck(false)}
        />
      )}
    </div>
  );
}

/* ---------- One stall's item panel ---------- */

interface OwnerGridProps {
  owner: Owner;
  items: Item[];
  order: OrderLine[];
  onTap: (item: Item) => void;
  onEdit: (item: Item) => void;
  onAdd: () => void;
}

function OwnerGrid({ owner, items, order, onTap, onEdit, onAdd }: OwnerGridProps) {
  const isAunty = owner === "aunty";
  return (
    <div className={`owner-grid ${isAunty ? "owner-aunty" : "owner-ahma"}`}>
      <div className="owner-grid-header">
        <h2>{isAunty ? "Aunty" : "Ah Ma"}</h2>
        <button
          className="btn btn-field"
          style={{ minHeight: 48, minWidth: 48, padding: "0 12px" }}
          onClick={onAdd}
          aria-label={`Add ${isAunty ? "Aunty" : "Ah Ma"} item`}
        >
          <Plus size={22} />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="grid-empty">
          {/* Plain text only — no button, no leading "+". */}
          <p>Tap + to add your first item</p>
        </div>
      ) : (
        <div className="item-buttons">
          {items
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((item) => {
              const line = order.find((l) => l.itemId === item.id);
              const qty = line ? line.qty : 0;
              return (
                <div key={item.id} className="item-btn-wrap">
                  <button className="item-btn" onClick={() => onTap(item)}>
                    <span className="item-btn-name">{item.name}</span>
                    <span className="item-btn-price">{formatMoney(item.price)}</span>
                    {qty > 0 && <span className="item-badge">{qty}</span>}
                  </button>
                  <button
                    className="item-edit-btn"
                    onClick={() => onEdit(item)}
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

/* ---------- The order list, grouped by owner ---------- */

interface OrderGroupProps {
  owner: Owner;
  lines: OrderLine[];
  onChangeQty: (itemId: string, qty: number) => void;
  onRemove: (itemId: string) => void;
}

function OrderGroup({ owner, lines, onChangeQty, onRemove }: OrderGroupProps) {
  const groupLines = lines.filter((l) => l.owner === owner);
  if (groupLines.length === 0) return null;
  return (
    <div className={`order-group ${owner === "aunty" ? "order-group-aunty" : "order-group-ahma"}`}>
      <div className="order-group-title">{owner === "aunty" ? "Aunty" : "Ah Ma"}</div>
      {groupLines.map((line) => (
        <div key={line.itemId} className="order-line">
          <span className="order-line-name">{line.itemName}</span>
          <div className="qty-controls">
            <button
              className="qty-btn"
              onClick={() => onChangeQty(line.itemId, line.qty - 1)}
              aria-label="Minus one"
            >
              <Minus size={18} />
            </button>
            <input
              className="qty-input"
              value={line.qty}
              onChange={(e) => {
                const typed = parseInt(e.target.value, 10);
                if (!Number.isNaN(typed)) onChangeQty(line.itemId, typed);
              }}
              inputMode="numeric"
              aria-label={`Quantity of ${line.itemName}`}
            />
            <button
              className="qty-btn"
              onClick={() => onChangeQty(line.itemId, line.qty + 1)}
              aria-label="Plus one"
            >
              +
            </button>
          </div>
          <span className="order-line-price">{formatMoney(line.qty * line.unitPrice)}</span>
          <button
            className="order-remove-btn"
            onClick={() => onRemove(line.itemId)}
            aria-label={`Remove ${line.itemName}`}
          >
            <Trash2 size={18} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------- Today's deals modal (from earned-today taps) ---------- */

interface TodayDealsModalProps {
  owner: Owner;
  deals: Deal[]; // today's deals, newest first
  onClose: () => void;
  onVoid: (id: string) => void;
}

function TodayDealsModal({ owner, deals, onClose, onVoid }: TodayDealsModalProps) {
  const name = owner === "ahma" ? "Ah Ma" : "Aunty";
  const myDeals = deals.filter((d) => d.lines.some((l) => l.owner === owner));
  return (
    <Modal title={`Today's deals — ${name}`} onClose={onClose}>
      {myDeals.length === 0 ? (
        <p style={{ fontSize: 20 }}>No deals yet today.</p>
      ) : (
        <div className="deals-list">
          {myDeals.map((deal) => {
            const myLines = deal.lines.filter((l) => l.owner === owner);
            const myTotal = myLines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0);
            return (
              <div key={deal.id} className={`deal-row-modal ${deal.voided ? "voided" : ""}`}>
                <div className={`deal-row-main ${deal.voided ? "voided-main" : ""}`}>
                  <span className="deal-time">{formatTime(new Date(deal.timestamp))}</span>
                  <span className="deal-part" style={{ flex: 1 }}>
                    {myLines.map((l) => `${l.qty}× ${l.itemName}`).join(", ")}
                  </span>
                  <span className="deal-total">+{formatMoney(myTotal)}</span>
                </div>
                <div className="deal-row-sub">
                  <span>Paid to: {deal.paidTo === "ahma" ? "Ah Ma" : "Aunty"}</span>
                  {deal.voided ? (
                    <span className="void-tag">VOID</span>
                  ) : (
                    <button className="btn-danger-plain" onClick={() => onVoid(deal.id)}>
                      Void
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

/* ---------- Cash check ---------- */

interface CashCheckProps {
  deals: Deal[]; // today's deals only
  onClose: () => void;
}

function CashCheck({ deals, onClose }: CashCheckProps) {
  const earnedAunty = earnedFor(deals, "aunty");
  const earnedAhma = earnedFor(deals, "ahma");
  const cashAunty = cashReceivedFor(deals, "aunty");
  const cashAhma = cashReceivedFor(deals, "ahma");

  // Difference = cash received − earned.
  // Positive means that person is holding some of the other person's earnings.
  const diffAunty = cashAunty - earnedAunty;
  const diffAhma = cashAhma - earnedAhma;

  // One plain, neutral sentence.
  let sentence: string;
  if (diffAunty > 0) {
    sentence = `Aunty holds ${formatMoney(diffAunty)} of Ah Ma's earnings.`;
  } else if (diffAhma > 0) {
    sentence = `Ah Ma holds ${formatMoney(diffAhma)} of Aunty's earnings.`;
  } else if (diffAunty === 0 && diffAhma === 0) {
    sentence = "Everything is even.";
  } else {
    sentence = `Aunty holds ${formatMoney(diffAunty)} of Ah Ma's earnings and Ah Ma holds ${formatMoney(diffAhma)} of Aunty's earnings.`;
  }

  return (
    <Modal title="Cash check — today" onClose={onClose}>
      <table className="cashcheck-table">
        <thead>
          <tr>
            <th></th>
            <th>Aunty</th>
            <th>Ah Ma</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Earned</td>
            <td>+{formatMoney(earnedAunty)}</td>
            <td>+{formatMoney(earnedAhma)}</td>
          </tr>
          <tr>
            <td>Cash received</td>
            <td>+{formatMoney(cashAunty)}</td>
            <td>+{formatMoney(cashAhma)}</td>
          </tr>
          <tr>
            <td>Difference</td>
            <td>
              {diffAunty >= 0 ? "+" : ""}
              {formatMoney(diffAunty)}
            </td>
            <td>
              {diffAhma >= 0 ? "+" : ""}
              {formatMoney(diffAhma)}
            </td>
          </tr>
        </tbody>
      </table>

      <p className="cashcheck-sentence">{sentence}</p>

      <div className="modal-buttons">
        <button className="btn btn-field" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
