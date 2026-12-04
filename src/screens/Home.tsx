/*
  HOME screen: three big cute buttons — SELLING, ORDERING, ACCOUNTS,
  plus a Settings gear at the top right (56px tap area, aria-label).

  The app name is a row of "Kira" + the ang ku kuih picture + "Kuih"
  (three times the old 44px size on big screens; it shrinks to fit).

  Phase 5 additions under the buttons (plain --fs-small text):
  - "Sample data is on." + clickable "Remove sample data" when sample
    records exist.
  - "New here? Load sample data" when the app has nothing at all.
*/

import { CookingPot, BookOpenText, Calculator, Settings } from "lucide-react";
import { useState } from "react";
import angKuKuihLogo from "../assets/ang-ku-kuih-logo.png";
import { loadData, saveData } from "../storage";
import {
  buildSampleData,
  hasSampleRecords,
  mergeSampleData,
  removeSampleData,
} from "../logic/sampleData";
import { todayStr } from "../helpers";

interface HomeProps {
  go: (page: "selling" | "ordering" | "accounts" | "settings") => void;
}

export function Home({ go }: HomeProps) {
  /* Loaded once when Home shows; changed only by the two lines below. */
  const [data, setData] = useState(() => loadData());

  const hasAnyData =
    data.items.length > 0 || data.deals.length > 0 || (data.orders ?? []).length > 0;
  const sampleOn = hasSampleRecords(data);

  function loadSample() {
    // If real data already exists, ask first (records are marked SAMPLE).
    const hasRealData =
      data.items.some((i) => !i.isSample) ||
      data.deals.some((d) => !d.isSample) ||
      (data.orders ?? []).some((o) => !o.isSample);
    if (hasRealData) {
      const ok = window.confirm(
        "This adds sample items and records, marked SAMPLE. You can remove them later.",
      );
      if (!ok) return;
    }
    const merged = mergeSampleData(data, buildSampleData(todayStr()));
    saveData(merged);
    setData(merged);
  }

  function removeSample() {
    const cleaned = removeSampleData(data);
    saveData(cleaned);
    setData(cleaned);
  }

  return (
    <div className="page" style={{ justifyContent: "center", position: "relative" }}>
      {/* Settings gear: top right of the Home screen (56px tap area). */}
      <div style={{ position: "absolute", top: 16, right: 16 }}>
        <button className="btn-icon" onClick={() => go("settings")} aria-label="Settings">
          <Settings size={24} />
        </button>
      </div>

      {/* App name row: "Kira" + kuih picture + "Kuih" on one line,
          all sitting on the text baseline. The picture is decorative
          (alt="") because the aria-label on the h1 already says the name. */}
      <div className="home-title-row">
        <h1 className="home-title" aria-label="Kira Kuih">
          <span>Kira</span>
          <img className="home-title-img" src={angKuKuihLogo} alt="" />
          <span>Kuih</span>
        </h1>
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

      {/* Small plain-text lines under the three mode buttons. */}
      <div style={{ textAlign: "center", marginTop: 20, fontSize: "var(--fs-small)" }}>
        {sampleOn ? (
          <p className="home-sample-line">
            Sample data is on.{" "}
            <button className="tap-word home-sample-word" onClick={removeSample}>
              Remove sample data
            </button>
          </p>
        ) : !hasAnyData ? (
          <button className="tap-word home-sample-word" onClick={loadSample}>
            New here? Load sample data
          </button>
        ) : null}
      </div>
    </div>
  );
}
