/*
  Shared UI pieces used by every screen:
  - TopBar: Home button on the left, title, and room for buttons on the right.
  - Modal: a pop-up window for forms and confirmations.
  - KuihLogo: the cute app logo (inline SVG, no copyrighted characters).
*/

import { Home, X } from "lucide-react";
import type { ReactNode } from "react";

export function KuihLogo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="34" r="26" fill="#462E24" />
      <path d="M10 34a22 22 0 0 1 44 0Z" fill="#F3E5C2" />
      <path
        d="M32 12c-8 0-14 5-14 12 0 4 3 6 6 6 2 0 3-1 3-3 0-3 2-6 5-6s5 2 5 6c0 2 1 3 3 3 3 0 6-2 6-6 0-7-6-12-14-12Z"
        fill="#A4BCD4"
      />
      <circle cx="32" cy="44" r="5" fill="#F3E5C2" />
    </svg>
  );
}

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
