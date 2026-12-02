/*
  The ItemForm pop-up: add or edit one item (kuih / mee hun).

  Phase 1.1 rules:
  - All buttons look the same: #FFF9EC fill, 2px brown border, dark text,
    brown icon. Delete = Trash2, Cancel = X, Save = Check.
  - Edit: Delete far left; Cancel and Save grouped on the right.
  - Aunty's items have NO cost price field at all (stored as cost 0).
  - Ah Ma's items keep Name, Selling price, Cost price.
*/

import { useState } from "react";
import { Trash2, X, Check } from "lucide-react";
import { Modal } from "../components";
import { formatMoney, parseRmToSen } from "../helpers";
import type { Item, Owner } from "../storage";

interface ItemFormProps {
  /** Which owner is pre-selected when adding a new item. */
  defaultOwner: Owner;
  /** The item being edited, or null when adding. */
  editing: Item | null;
  onClose: () => void;
  onSave: (item: Omit<Item, "id" | "sortOrder">) => void;
  onDelete?: (id: string) => void;
}

export function ItemForm({ defaultOwner, editing, onClose, onSave, onDelete }: ItemFormProps) {
  const [owner, setOwner] = useState<Owner>(editing ? editing.owner : defaultOwner);
  const [name, setName] = useState(editing ? editing.name : "");
  const [priceText, setPriceText] = useState(
    editing ? formatMoney(editing.price).replace("RM ", "") : "",
  );
  const [costText, setCostText] = useState(
    editing && editing.cost > 0 ? formatMoney(editing.cost).replace("RM ", "") : "",
  );
  const [error, setError] = useState("");

  function handleSave() {
    // Name is required.
    if (name.trim() === "") {
      setError("Please type the item name.");
      return;
    }
    // Selling price must be a valid RM amount.
    const price = parseRmToSen(priceText);
    if (price === null) {
      setError("Selling price must be a number like 1.50");
      return;
    }
    // Cost price: only for Ah Ma's items (required). Aunty's items are
    // always stored with cost 0 (even if old data had a cost).
    let cost = 0;
    if (owner === "ahma") {
      const parsedCost = parseRmToSen(costText);
      if (parsedCost === null) {
        setError("Cost price is needed for Ah Ma's items (how much Ah Ma pays to make it).");
        return;
      }
      cost = parsedCost;
    }

    onSave({ owner, name: name.trim(), price, cost });
  }

  function handleDelete() {
    // Confirmation before anything destructive.
    if (window.confirm(`Delete "${name}"? Old sales will not change.`)) {
      if (editing && onDelete) onDelete(editing.id);
    }
  }

  return (
    <Modal title={editing ? "Edit item" : "Add item"} onClose={onClose}>
      <div className="field">
        <label>Whose item?</label>
        <div className="owner-choice">
          <button
            type="button"
            className={owner === "aunty" ? "selected-aunty" : ""}
            onClick={() => setOwner("aunty")}
          >
            Aunty
          </button>
          <button
            type="button"
            className={owner === "ahma" ? "selected-ahma" : ""}
            onClick={() => setOwner("ahma")}
          >
            Ah Ma
          </button>
        </div>
      </div>

      <div className="field">
        <label>Item name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Kuih Lapis"
          autoCapitalize="words"
        />
      </div>

      <div className="field">
        <label>Selling price (RM)</label>
        <input
          value={priceText}
          onChange={(e) => setPriceText(e.target.value)}
          placeholder="e.g. 1.50"
          inputMode="decimal"
        />
      </div>

      {/* Cost price ONLY for Ah Ma. Aunty's items have no cost field at all. */}
      {owner === "ahma" && (
        <div className="field">
          <label>Cost price (RM)</label>
          <input
            value={costText}
            onChange={(e) => setCostText(e.target.value)}
            placeholder="e.g. 0.80"
            inputMode="decimal"
          />
        </div>
      )}

      {error && <p className="error-text">{error}</p>}

      {editing && onDelete ? (
        // Edit: Delete far left, Cancel + Save on the right.
        <div className="modal-buttons modal-buttons-spaced">
          <button className="btn btn-field" onClick={handleDelete}>
            <Trash2 size={20} /> Delete
          </button>
          <div className="modal-buttons-right">
            <button className="btn btn-field" onClick={onClose}>
              <X size={20} /> Cancel
            </button>
            <button className="btn btn-field" onClick={handleSave}>
              <Check size={20} /> Save
            </button>
          </div>
        </div>
      ) : (
        // Add: only Cancel and Save, styled the same way.
        <div className="modal-buttons">
          <button className="btn btn-field" onClick={onClose}>
            <X size={20} /> Cancel
          </button>
          <button className="btn btn-field" onClick={handleSave}>
            <Check size={20} /> Save
          </button>
        </div>
      )}
    </Modal>
  );
}
