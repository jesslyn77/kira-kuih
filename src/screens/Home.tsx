/*
  HOME screen: three big cute buttons — SELLING, ORDERING, ACCOUNTS,
  plus a Settings gear at the top right (56px tap area, aria-label).

  The app name is a row of "Kira" + the ang ku kuih picture + "Kuih",
  in the chunky Bagel Fat One font, with a decorative magnifying glass
  over the kuih (it shrinks to fit one line).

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
    <div className="page home-page" style={{ justifyContent: "center", position: "relative" }}>
      {/* Settings gear: top right of the Home screen (56px tap area).
          z-index 3 keeps it above the magnifier's handle. */}
      <div style={{ position: "absolute", top: 16, right: 16, zIndex: 3 }}>
        <button className="btn-icon" onClick={() => go("settings")} aria-label="Settings">
          <Settings size={24} />
        </button>
      </div>

      {/* App name row: "Kira" + kuih picture + "Kuih" on one line, the words
          vertically centred on the kuih. A decorative magnifying glass sits
          over the kuih (hidden from screen readers, never tappable). The
          picture stays decorative (alt="") because the aria-label on the h1
          already says the name, so screen readers read "Kira Kuih" once. */}
      <div className="home-title-row">
        <h1 className="home-title" aria-label="Kira Kuih">
          <span className="home-title-word">Kira</span>
          <span className="brand-logo">
            <img className="home-title-img" src={angKuKuihLogo} alt="" />
            {/* Decorative magnifier: lens over the kuih, handle down-right
                behind the mode buttons. Colours are all theme colours. */}
            <svg
              className="brand-magnifier"
              viewBox="0 0 180 180"
              aria-hidden="true"
              focusable="false"
            >
              {/* handle: brown stroke with a maroon grip and a cream highlight.
                  Much shorter than the original (98,105)-(144,160) line: the
                  lens tucks behind the mode buttons, so a long handle would
                  peek through the gap between the buttons. This stub ends
                  just behind the top edge of the middle button. Angle ~54
                  degrees. */}
              <line x1="98" y1="105" x2="101.4" y2="109.6" stroke="#462E24" strokeWidth="12" strokeLinecap="round" />
              <line x1="99.9" y1="107.5" x2="101.4" y2="109.6" stroke="#490B0C" strokeWidth="13" strokeLinecap="round" />
              <line x1="98.8" y1="106.3" x2="101.2" y2="109.3" stroke="#F3E5C2" strokeWidth="2.5" strokeOpacity="0.35" strokeLinecap="round" />
              {/* glass */}
              <circle cx="62" cy="62" r="47" fill="#A4BCD4" fillOpacity="0.22" />
              {/* rim + inner thin rim */}
              <circle cx="62" cy="62" r="51.5" fill="none" stroke="#462E24" strokeWidth="9" />
              <circle cx="62" cy="62" r="46.5" fill="none" stroke="#F3E5C2" strokeOpacity="0.55" strokeWidth="1.5" />
              {/* shine */}
              <path d="M32 42 A36 36 0 0 1 50 28" fill="none" stroke="#FFF9EC" strokeOpacity="0.8" strokeWidth="5" strokeLinecap="round" />
              <circle cx="27" cy="55" r="2.5" fill="#FFF9EC" fillOpacity="0.8" />
            </svg>
          </span>
          <span className="home-title-word">Kuih</span>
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
