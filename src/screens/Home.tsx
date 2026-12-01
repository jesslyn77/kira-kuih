/*
  HOME screen: three big cute buttons — SELLING, ORDERING, ACCOUNTS.
  Plus a small Settings gear. (Settings screen comes in Phase 5.)
*/

import { CookingPot, BookOpenText, Calculator, Settings } from "lucide-react";
import { KuihLogo } from "../components";

interface HomeProps {
  go: (page: "selling" | "ordering" | "accounts" | "settings") => void;
}

export function Home({ go }: HomeProps) {
  return (
    <div className="page" style={{ justifyContent: "center" }}>
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <KuihLogo size={90} />
        <h1 style={{ fontSize: 44, marginTop: 12 }}>Kira Kuih</h1>
        <p style={{ fontSize: 20, color: "var(--brown)", margin: "8px 0 0" }}>
          Kira jualan, kira duit.
        </p>
      </div>

      <div className="home-buttons">
        <button className="home-btn" onClick={() => go("selling")}>
          <CookingPot size={56} />
          <span className="home-btn-label">SELLING</span>
          <span className="home-btn-sub">Jual kuih</span>
        </button>
        <button className="home-btn" onClick={() => go("ordering")}>
          <BookOpenText size={56} />
          <span className="home-btn-label">ORDERING</span>
          <span className="home-btn-sub">Tempah kuih</span>
        </button>
        <button className="home-btn" onClick={() => go("accounts")}>
          <Calculator size={56} />
          <span className="home-btn-label">ACCOUNTS</span>
          <span className="home-btn-sub">Kira untung</span>
        </button>
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <button
          className="btn btn-plain"
          style={{ opacity: 0.5 }}
          onClick={() => go("settings")}
          title="Settings — coming in Phase 5"
        >
          <Settings size={22} />
        </button>
      </div>
    </div>
  );
}
