/*
  The ItemForm pop-up: add or edit one item (kuih / mee hun).

  Rules from PROJECT_BRIEF.md:
  - Item name is required.
  - Prices are RM with up to 2 decimals, not negative.
  - Cost price is required for Ah Ma's items, optional for Aunty (default 0).
*/

import { useState } from "react";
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
  const [priceText, setPriceText] = useState(editing ? formatMoney(editing.price).replace("RM ", "") : "");
  const [costText, setCostText] = useState(editing && editing.cost > 0 ? formatMoney(editing.cost).replace("RM ", "") : "");
  const [error, setError] = useState("");

  function handleSave() {
    // Check name.
    if (name.trim() === "") {
      setError("Please type the item name.");
      return;
    }
    // Check selling price.
    const price = parseRmToSen(priceText);
    if (price === null) {
      setError("Selling price must be a number like 1.50");
      return;
    }
    // Check cost price: required for Ah Ma, optional for Aunty.
    let cost = 0;
    if (costText.trim() !== "") {
      const parsedCost = parseRmToSen(costText);
      if (parsedCost === null) {
        setError("Cost price must be a number like 0.80");
        return;
      }
      cost = parsedCost;
    } else if (owner === "ahma") {
      setError("Cost price is needed for Ah Ma's items (how much Ah Ma pays to make it).");
      return;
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

      <div className="field">
        <label>
          Cost price (RM){owner === "ahma" ? "" : " — optional for Aunty"}
        </label>
        <input
          value={costText}
          onChange={(e) => setCostText(e.target.value)}
          placeholder="e.g. 0.80"
          inputMode="decimal"
        />
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className="modal-buttons">
        {editing && onDelete && (
          <button className="btn btn-danger" onClick={handleDelete}>
            Delete
          </button>
        )}
        <button className="btn btn-blue" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-main" onClick={handleSave}>
          Save
        </button>
      </div>
    </Modal>
  );
}
