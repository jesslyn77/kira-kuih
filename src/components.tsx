/*
  Shared UI pieces used by every screen:
  - TopBar: Home button on the left, title, and room for buttons on the right.
  - Modal: a pop-up window for forms and confirmations.
*/

import { Home, X } from "lucide-react";
import type { ReactNode } from "react";

interface TopBarProps {
  title: string;
  onHome: () => void;
  /** Extra buttons shown on the right (e.g. the + Add item button). */
  right?: ReactNode;
}

export function TopBar({ title, onHome, right }: TopBarProps) {
  return (
    <div className="page-topbar">
      {/* Icon only — no visible word, but screen readers still hear "Home". */}
      <button className="btn btn-icon" onClick={onHome} aria-label="Home">
        <Home size={24} />
      </button>
      <h1 className="page-title">{title}</h1>
      {right}
    </div>
  );
}

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* Stop taps inside the box from closing it. */}
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
          <h2 style={{ flex: 1 }}>{title}</h2>
          <button
            className="btn btn-plain"
            style={{ minHeight: 48, minWidth: 48, padding: "0 12px" }}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
