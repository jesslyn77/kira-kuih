/*
  HOME screen: three big cute buttons — SELLING, ORDERING, ACCOUNTS.
  Plus a small Settings gear. (Settings screen comes in Phase 5.)

  Phase 1.1: no tagline line and no small description lines under the
  buttons — just the icon and the title, re-centred.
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
        <h1 className="home-title" style={{ marginTop: 12 }}>Kira Kuih</h1>
      </div>

      <div className="home-buttons">
        <button className="home-btn" onClick={() => go("selling")}>
          <CookingPot size={56} />
          <span className="home-btn-label">SELLING</span>
        </button>
        <button className="home-btn" onClick={() => go("ordering")}>
          <BookOpenText size={56} />
          <span className="home-btn-label">ORDERING</span>
        </button>
        <button className="home-btn" onClick={() => go("accounts")}>
          <Calculator size={56} />
          <span className="home-btn-label">ACCOUNTS</span>
        </button>
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <button
          className="btn btn-plain"
          style={{ opacity: 0.5 }}
          onClick={() => go("settings")}
          title="Settings — coming in Phase 5"
          aria-label="Settings"
        >
          <Settings size={22} />
        </button>
      </div>
    </div>
  );
}
