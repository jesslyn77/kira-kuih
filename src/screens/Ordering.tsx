/*
  ORDERING screen (Phase 3) — Ah Ma only.
  She records the kuih she orders from her supplier (through WhatsApp)
  so her spending is tracked.

  Same patterns as Selling: Ah Ma item panel with + and pencil,
  order list with typed quantities, sticky summary bar with SAVE ORDER,
  clickable "Spent on <date>" word, and a saved-orders list with UNDO
  on the newest order of the session.

  Item buttons show the COST price (what Ah Ma pays), not the selling price.
*/

import { useEffect, useRef, useState } from "react";
import { Plus, Pencil, Minus, Trash2, Undo2 } from "lucide-react";
import { TopBar, Modal } from "../components";
import { formatMoney, formatDateWords, formatTime, todayStr } from "../helpers";
import {
  addItem,
  addOrder,
  deleteItem,
  loadData,
  removeOrder,
  saveData,
  spentOn,
  updateItem,
  voidOrder,
  type KuihOrder,
  type Item,
} from "../storage";
import { ItemForm } from "./ItemForm";

/* One line in the current order: a copy of the item details. */
interface CurrentLine {
  itemId: string;
  itemName: string;
  qty: number;
  unitCost: number;
}

export function Ordering({ goHome }: { goHome: () => void }) {
  const [items, setItems] = useState<Item[]>(() => loadData().items);
  const [orders, setOrders] = useState<KuihOrder[]>(() => loadData().orders ?? []);

  const [order, setOrder] = useState<CurrentLine[]>([]);

  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [showSpentList, setShowSpentList] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  // UNDO: remembers the newest order saved in THIS session only.
  const [undoOrder, setUndoOrder] = useState<KuihOrder | null>(null);

  const savingRef = useRef(false); // guard against fast double taps
  const undoingRef = useRef(false); // UNDO too must never run twice

  // The order date is always the day the order is made (Malaysia time).
  const today = todayStr();

  useEffect(() => {
    // Items are shared with Selling, so we always save them together.
    saveData({ items, deals: loadData().deals, orders });
  }, [items, orders]);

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
      // Copy the item details NOW so later cost edits never change this order.
      return [
        ...current,
        { itemId: item.id, itemName: item.name, qty: 1, unitCost: item.cost },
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

  /* ---------- Save order + UNDO ---------- */

  function pressSave() {
    if (order.length === 0 || savingRef.current) return;
    savingRef.current = true;

    const lines = order.map((line) => ({ ...line }));
    const saved = addOrder(lines, today);
    setOrders((current) => [...current, saved]);
    setOrder([]);
    setUndoOrder(saved);
    setSavedNote(true);
    setTimeout(() => {
      setSavedNote(false);
      savingRef.current = false;
    }, 1500);
  }

  function pressUndo() {
    if (!undoOrder || undoingRef.current) return; // guard against fast double taps
    undoingRef.current = true;
    try {
      undo();
    } finally {
      undoingRef.current = false;
    }
  }

  function undo() {
    if (!undoOrder) return;

    if (order.length === 0) {
      // Empty current order: put the order back directly.
      // The lines are COPIES saved with the order, so an item that was
      // edited or deleted in the meantime cannot change the restore.
      setOrders((current) => removeOrder(current, undoOrder.id));
      setOrder(undoOrder.lines.map((line) => ({ ...line })));
      setUndoOrder(null);
    } else {
      // Ask first, then merge the quantities into the current order.
      const ok = window.confirm(
        "You are already adding a new order. Put the undone order back anyway? It will be added to the current order.",
      );
      if (!ok) return;
      setOrders((current) => removeOrder(current, undoOrder.id));
      // Merge WITHOUT changing existing line objects (React state must
      // not be mutated). Saved copies are used, so old costs are kept.
      setOrder((current) => {
        const merged = current.map((line) => ({ ...line }));
        for (const line of undoOrder.lines) {
          const existing = merged.find((l) => l.itemId === line.itemId);
          if (existing) {
            existing.qty = Math.min(999, existing.qty + line.qty);
          } else {
            merged.push({ ...line });
          }
        }
        return merged;
      });
      setUndoOrder(null);
    }
  }

  /* ---------- Item form (shared with Selling) ---------- */

  function openAddItem() {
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

  /* ---------- Totals and the chosen date's orders ---------- */

  const totalCost = order.reduce((sum, l) => sum + l.qty * l.unitCost, 0);
  const spent = spentOn(orders, today);

  // Today's orders, newest first.
  const dateOrders = orders
    .filter((o) => o.date === today)
    .slice()
    .sort((a, b) => b.timestamp - a.timestamp);

  const ahmaItems = items
    .filter((i) => i.owner === "ahma")
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);

  /* ---------- Render ---------- */

  return (
    <div className="page ordering-page">
      <TopBar title="Ordering" onHome={goHome} />

      {/* 1. Ah Ma's item panel — same look as Selling's Ah Ma panel,
             but each button shows the COST price. */}
      <div className="owner-grid owner-ahma ordering-panel">
        <div className="owner-grid-header">
          <h2>Ah Ma</h2>
          <button
            className="btn btn-field"
            style={{ minHeight: 48, minWidth: 48, padding: "0 12px" }}
            onClick={openAddItem}
            aria-label="Add Ah Ma item"
          >
            <Plus size={22} />
          </button>
        </div>

        {ahmaItems.length === 0 ? (
          <div className="grid-empty">
            <p>No kuih yet. Tap + to add your first item.</p>
          </div>
        ) : (
          <div className="item-buttons">
            {ahmaItems.map((item) => {
              const line = order.find((l) => l.itemId === item.id);
              const qty = line ? line.qty : 0;
              return (
                <div key={item.id} className="item-btn-wrap">
                  <button className="item-btn" onClick={() => tapItem(item)}>
                    {qty > 0 && <span className="item-badge">{qty}</span>}
                    <span className="item-btn-name">{item.name}</span>
                    <span className="item-btn-price">{formatMoney(item.cost)}</span>
                  </button>
                  <button
                    className="item-edit-btn"
                    onClick={() => openEditItem(item)}
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Current order: title, date field, Clear, inner box, sticky summary. */}
      <div className="order-area">
        <div className="order-topline">
          <h2>Order</h2>
          <button className="btn btn-field" onClick={clearOrder} disabled={order.length === 0}>
            <Trash2 size={20} /> Clear
          </button>
        </div>

        {/* The order date is just info: always the day the order is made. */}
        <p className="order-date-info">
          Order date: {formatDateWords(today)}
        </p>

        <div className="order-list-box">
          {order.length > 0 && (
            <div className="order-lines">
              {order.map((line) => (
                <div key={line.itemId} className="order-line">
                  <span className="order-line-name">{line.itemName}</span>
                  <div className="qty-controls">
                    <button
                      className="qty-btn"
                      onClick={() => changeQty(line.itemId, line.qty - 1)}
                      aria-label="Minus one"
                    >
                      <Minus size={18} />
                    </button>
                    <input
                      className="qty-input"
                      value={line.qty}
                      onChange={(e) => {
                        const typed = parseInt(e.target.value, 10);
                        if (!Number.isNaN(typed)) changeQty(line.itemId, typed);
                      }}
                      inputMode="numeric"
                      aria-label={`Quantity of ${line.itemName}`}
                    />
                    <button
                      className="qty-btn"
                      onClick={() => changeQty(line.itemId, line.qty + 1)}
                      aria-label="Plus one"
                    >
                      +
                    </button>
                  </div>
                  <span className="order-line-price">
                    {formatMoney(line.qty * line.unitCost)}
                  </span>
                  <button
                    className="order-remove-btn"
                    onClick={() => removeLine(line.itemId)}
                    aria-label={`Remove ${line.itemName}`}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sticky summary bar: Total left, SAVE ORDER right, "Saved" note. */}
        <div className="order-summary-bar">
          <div className="order-totals">
            <div className="order-grand-total">Total: {formatMoney(totalCost)}</div>
          </div>

          <div className="order-actions">
            <button
              className="btn btn-field deal-btn"
              onClick={pressSave}
              disabled={order.length === 0}
            >
              SAVE ORDER
            </button>
            {savedNote && <p className="saved-note">Saved</p>}
          </div>
        </div>
      </div>

      {/* 3. Spent word: opens today's orders in a popup (with VOID). */}
      <div className="spent-row">
        <button
          className="tap-word spent-text"
          onClick={() => setShowSpentList(true)}
          aria-label={`Open the orders for ${formatDateWords(today)}`}
        >
          <span className="earned-label">Spent on {formatDateWords(today)} </span>
          <span className="earned-amount spent-amount">{formatMoney(spent)}</span>
        </button>
      </div>

      {/* 4. Saved orders for today: newest first, thin dividers. */}
      <div className="today-deals">
        <h2>Orders on {formatDateWords(today)}</h2>
        {dateOrders.length === 0 ? (
          <p style={{ color: "var(--brown)", fontSize: "var(--fs-body)" }}>
            No orders for this date yet.
          </p>
        ) : (
          dateOrders.map((saved) => (
            <OrderRow
              key={saved.id}
              order={saved}
              canUndo={!!undoOrder && undoOrder.id === saved.id}
              onUndo={pressUndo}
            />
          ))
        )}
      </div>

      {/* Pop-ups. */}
      {showItemForm && (
        <ItemForm
          defaultOwner="ahma"
          editing={editingItem}
          onClose={() => {
            setShowItemForm(false);
            setEditingItem(null);
          }}
          onSave={saveItem}
          onDelete={handleDeleteItem}
        />
      )}

      {showSpentList && (
        <SpentListModal
          dateStr={today}
          orders={dateOrders}
          onClose={() => setShowSpentList(false)}
          onVoid={(id) => {
            if (window.confirm("Void this order? It will be excluded from all totals.")) {
              setOrders((current) => voidOrder(current, id));
            }
          }}
        />
      )}
    </div>
  );
}

/* ---------- One row in the "Orders on <date>" list ---------- */

interface OrderRowProps {
  order: KuihOrder;
  canUndo: boolean;
  onUndo: () => void;
}

function OrderRow({ order, canUndo, onUndo }: OrderRowProps) {
  return (
    <div className={`deal-row ${order.voided ? "deal-row-voided" : ""}`}>
      {/* Line 1: time (+ VOID tag), UNDO far right. */}
      <div className="deal-row-time-line">
        <span className="deal-time">{formatTime(new Date(order.timestamp))}</span>
        {order.voided && <span className="void-tag">VOID</span>}
        {canUndo && !order.voided && (
          <button className="deal-undo-btn" onClick={onUndo}>
            <Undo2 size={16} /> UNDO
          </button>
        )}
      </div>

      {/* One line with all the items, e.g. "2× kuih 5, 1× kuih 3". */}
      <div className="deal-owner-line">
        {order.lines.map((l) => `${l.qty}× ${l.itemName}`).join(", ")}
      </div>

      {/* Total cost at key size, bold. */}
      <div className="deal-total-line">Total: {formatMoney(order.totalCost)}</div>
    </div>
  );
}

/* ---------- Spent-on-date popup (from the spent word) ---------- */

interface SpentListModalProps {
  dateStr: string;
  orders: KuihOrder[]; // that date's orders, newest first
  onClose: () => void;
  onVoid: (id: string) => void;
}

function SpentListModal({ dateStr, orders, onClose, onVoid }: SpentListModalProps) {
  return (
    <Modal title={`Orders — ${formatDateWords(dateStr)}`} onClose={onClose}>
      {orders.length === 0 ? (
        <p style={{ fontSize: "var(--fs-body)" }}>No orders for this date yet.</p>
      ) : (
        <div className="deals-list">
          {orders.map((saved) => (
            <div key={saved.id} className="deal-row-modal">
              <div className={saved.voided ? "voided-main" : ""}>
                <span className="deal-time">{formatTime(new Date(saved.timestamp))}</span>
                {saved.voided && (
                  <span className="void-tag" style={{ marginLeft: 8 }}>
                    VOID
                  </span>
                )}
                <div className="deal-owner-line">
                  {saved.lines.map((l) => `${l.qty}× ${l.itemName}`).join(", ")}
                </div>
                <div className="deal-total-line">-{formatMoney(saved.totalCost)}</div>
              </div>
              <div className="deal-row-sub">
                <span>Spent</span>
                {saved.voided ? (
                  <span className="void-tag">VOID</span>
                ) : (
                  <button className="btn-danger-plain" onClick={() => onVoid(saved.id)}>
                    Void
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
