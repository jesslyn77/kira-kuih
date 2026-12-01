/*
  SELLING screen — used by Ah Ma and Aunty all morning.

  Layout (PROJECT_BRIEF.md section 6):
  - Top two thirds: item buttons. LEFT = Aunty (blue), RIGHT = Ah Ma (brown).
  - Bottom third: the current customer's order.
  - Big DEAL button saves the deal, with UNDO for 8 seconds.
  - Bottom corners: earned today for each person; tap to see today's deals.
  - Cash check: a neutral summary of who holds whose money today.
*/

import { useEffect, useRef, useState } from "react";
import { Plus, Pencil, Minus, Trash2, Undo2, Scale } from "lucide-react";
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

/* One item in the order: kept as a copy in state until Deal is pressed. */
interface OrderLine {
  itemId: string;
  itemName: string;
  owner: Owner;
  qty: number;
  unitPrice: number;
  unitCost: number;
}

export function Selling({ goHome }: { goHome: () => void }) {
  // All saved data lives here; saved to the device on every change.
  const [items, setItems] = useState<Item[]>(() => loadData().items);
  const [deals, setDeals] = useState<Deal[]>(() => loadData().deals);

  // The current customer's order.
  const [order, setOrder] = useState<OrderLine[]>([]);
  const [paidTo, setPaidTo] = useState<Owner>("ahma"); // resets to Ah Ma after each deal

  // Pop-ups.
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formDefaultOwner, setFormDefaultOwner] = useState<Owner>("ahma");
  const [dealsListOwner, setDealsListOwner] = useState<Owner | null>(null); // today's deals list
  const [showCashCheck, setShowCashCheck] = useState(false);

  // "Saved" message + undo timer.
  const [savedDeal, setSavedDeal] = useState<Deal | null>(null);
  const [undoSecondsLeft, setUndoSecondsLeft] = useState(0);
  const undoTimer = useRef<ReturnType<typeof setInterval> | null>(null);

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
        // Already in the order: add one more (max 999 per brief rules).
        if (existing.qty >= 999) return current;
        return current.map((line) =>
          line.itemId === item.id ? { ...line, qty: line.qty + 1 } : line,
        );
      }
      // New line: copy the item details NOW, so later edits never change this order.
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
    // Quantity must be a whole number from 1 to 999.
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
      // Confirmation before anything destructive.
      if (window.confirm("Clear this order?")) {
        setOrder([]);
      }
    }
  }

  /* ---------- Deal handling ---------- */

  function pressDeal() {
    if (order.length === 0 || savingRef.current) return;
    savingRef.current = true; // block fast double taps

    const lines: DealLine[] = order.map((line) => ({ ...line })); // copies
    const deal = addDeal(lines, paidTo);
    setDeals((current) => [...current, deal]);
    setOrder([]);
    setPaidTo("ahma"); // always resets to Ah Ma after every deal
    setSavedDeal(deal);
    setUndoSecondsLeft(8);

    // Count down the 8-second undo window.
    if (undoTimer.current) clearInterval(undoTimer.current);
    undoTimer.current = setInterval(() => {
      setUndoSecondsLeft((s) => {
        if (s <= 1) {
          if (undoTimer.current) clearInterval(undoTimer.current);
          setSavedDeal(null);
          savingRef.current = false;
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  function pressUndo() {
    if (!savedDeal) return;
    if (undoTimer.current) clearInterval(undoTimer.current);
    setDeals((current) => removeDeal(current, savedDeal.id));
    // Put the lines back so Ah Ma does not have to tap everything again.
    setOrder(savedDeal.lines.map((line) => ({ ...line })));
    setSavedDeal(null);
    setUndoSecondsLeft(0);
    savingRef.current = false;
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

  /* ---------- Render ---------- */

  return (
    <div className="selling-page">
      <TopBar
        title="Selling"
        onHome={goHome}
        right={
          <button className="btn btn-main" onClick={() => openAddItem("ahma")}>
            <Plus size={24} /> Add item
          </button>
        }
      />

      <button className="btn btn-blue cash-check-btn" onClick={() => setShowCashCheck(true)}>
        <Scale size={22} /> Cash check
      </button>

      {/* Top two thirds: the two stalls' item grids. */}
      <div className="selling-grids">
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

      {/* Bottom third: the current customer's order. */}
      <div className="order-area card">
        <div className="order-topline">
          <h2 style={{ fontSize: 24 }}>Order</h2>
          <button
            className="btn btn-plain"
            style={{ minHeight: 44 }}
            onClick={clearOrder}
            disabled={order.length === 0}
          >
            <Trash2 size={20} /> Clear
          </button>
        </div>

        {order.length === 0 ? (
          <p className="order-empty">Tap the item buttons above to start this customer's order.</p>
        ) : (
          <div className="order-lines">
            <OrderGroup owner="aunty" lines={order} onChangeQty={changeQty} onRemove={removeLine} />
            <OrderGroup owner="ahma" lines={order} onChangeQty={changeQty} onRemove={removeLine} />
          </div>
        )}

        <div className="order-footer">
          <div className="order-totals">
            {order.length > 0 && (
              <div className="order-subtotals" style={{ fontSize: 18 }}>
                Aunty: RM {(subtotalAunty / 100).toFixed(2)}
                {"   "}·{"   "}
                Ah Ma: RM {(subtotalAhma / 100).toFixed(2)}
              </div>
            )}
            <div className="order-grand-total">Total: {formatMoney(grandTotal)}</div>
          </div>

          <div className="order-actions">
            <button
              className="btn btn-blue"
              style={{ fontSize: 22 }}
              onClick={() => setPaidTo(paidTo === "ahma" ? "aunty" : "ahma")}
            >
              Paid to: {paidTo === "ahma" ? "Ah Ma" : "Aunty"}
            </button>

            {savedDeal ? (
              <button className="btn btn-blue" style={{ fontSize: 24 }} onClick={pressUndo}>
                <Undo2 size={26} /> UNDO ({undoSecondsLeft}s)
              </button>
            ) : (
              <button
                className="btn btn-main deal-btn"
                style={{ fontSize: 26 }}
                onClick={pressDeal}
                disabled={order.length === 0}
              >
                DEAL
              </button>
            )}
          </div>
        </div>

        {savedDeal && (
          <p className="saved-note">
            Saved ✓ — tap UNDO within {undoSecondsLeft}s if this is wrong.
          </p>
        )}
      </div>

      {/* Bottom corners: earned today. */}
      <div className="earned-corners">
        <button className="earned-chip earned-aunty" onClick={() => setDealsListOwner("aunty")}>
          Aunty earned today: <strong>{formatMoney(earnedAunty)}</strong>
        </button>
        <button className="earned-chip earned-ahma" onClick={() => setDealsListOwner("ahma")}>
          Ah Ma earned today: <strong>{formatMoney(earnedAhma)}</strong>
        </button>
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
        <TodayDeals
          owner={dealsListOwner}
          deals={deals.filter((d) => d.date === today)}
          onClose={() => setDealsListOwner(null)}
          onVoid={(id) => {
            // Confirmation before anything destructive.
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

/* ---------- One stall's item grid ---------- */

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
          className="btn btn-plain"
          style={{ minHeight: 44 }}
          onClick={onAdd}
          title={`Add ${isAunty ? "Aunty" : "Ah Ma"} item`}
        >
          <Plus size={20} />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="grid-empty">
          <p>No items yet.</p>
          <button className="btn btn-blue" onClick={onAdd}>
            <Plus size={22} /> Tap + to add your first item
          </button>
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

/* ---------- Today's deals for one person ---------- */

interface TodayDealsProps {
  owner: Owner;
  deals: Deal[];
  onClose: () => void;
  onVoid: (id: string) => void;
}

function TodayDeals({ owner, deals, onClose, onVoid }: TodayDealsProps) {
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
              <div key={deal.id} className={`deal-row ${deal.voided ? "deal-voided" : ""}`}>
                <div className="deal-row-main">
                  <span className="deal-time">{formatTime(new Date(deal.timestamp))}</span>
                  <span className="deal-items">
                    {myLines
                      .map((l) => `${l.qty}× ${l.itemName}`)
                      .join(", ")}
                  </span>
                  <span className="deal-amount">+{formatMoney(myTotal)}</span>
                </div>
                <div className="deal-row-sub">
                  <span>Paid to: {deal.paidTo === "ahma" ? "Ah Ma" : "Aunty"}</span>
                  {deal.voided ? (
                    <span className="void-mark">VOID</span>
                  ) : (
                    <button className="btn btn-danger" style={{ minHeight: 44 }} onClick={() => onVoid(deal.id)}>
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

  // Difference = cash received − earned. Positive means that person
  // is holding some of the other person's earnings.
  const diffAunty = cashAunty - earnedAunty; // + means Aunty holds Ah Ma's money
  const diffAhma = cashAhma - earnedAhma; // + means Ah Ma holds Aunty's money

  // One plain, neutral sentence.
  let sentence: string;
  if (diffAunty > 0) {
    sentence = `Aunty holds ${formatMoney(diffAunty)} of Ah Ma's earnings.`;
  } else if (diffAhma > 0) {
    sentence = `Ah Ma holds ${formatMoney(diffAhma)} of Aunty's earnings.`;
  } else if (diffAunty === 0 && diffAhma === 0) {
    sentence = "Everything is even.";
  } else {
    // Split in both directions the same day — show the bigger side.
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
            <td>{diffAunty >= 0 ? "+" : ""}{formatMoney(diffAunty)}</td>
            <td>{diffAhma >= 0 ? "+" : ""}{formatMoney(diffAhma)}</td>
          </tr>
        </tbody>
      </table>

      <p className="cashcheck-sentence">{sentence}</p>

      <div className="modal-buttons">
        <button className="btn btn-main" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
