/*
  DataBanner (Phase 5): one warning banner shown at the top of EVERY
  screen while the saved data cannot be read (and saving is refused).

  Style: fill #FFF9EC, 2px solid #490B0C border, maroon text.
  Two buttons:
  - "Download unreadable data": the raw saved text, through the file
    helper (share sheet first, download link as fallback).
  - "Start fresh": confirmation first; copies the raw text to
    kirakuih:corrupted-copy, clears the data and saving works again.

  The "storage full" banner in main.tsx uses the same style (CSS class
  data-banner).
*/

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { getRawSavedText, startFresh } from "../storage";
import { saveTextFile } from "../files";
import { todayStr } from "../helpers";

export function DataBanner() {
  /* Once dismissed via "Start fresh", the app re-checks nothing — the
     parent only renders it while the read-failed flag is set. */
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function downloadRaw() {
    const raw = getRawSavedText() ?? "";
    const result = await saveTextFile(
      `kira-kuih-unreadable-${todayStr()}.txt`,
      raw,
      "text/plain",
    );
    if (result === "failed") setMessage("Could not save the file. Please try again.");
  }

  function pressStartFresh() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    startFresh();
    // Reload so every screen re-reads the (now empty) storage cleanly.
    window.location.reload();
  }

  return (
    <div className="data-banner" role="alert">
      <p className="data-banner-text">
        <AlertTriangle size={20} style={{ verticalAlign: "-4px", marginRight: 6 }} />
        Saved data could not be read, so nothing is being saved right now. Your old data
        has not been erased.
      </p>
      <div className="data-banner-buttons">
        <button className="btn btn-field" onClick={downloadRaw}>
          Download unreadable data
        </button>
        <button className="btn btn-field" onClick={pressStartFresh}>
          {confirming ? "Tap again to start fresh" : "Start fresh"}
        </button>
      </div>
      {message && <p className="data-banner-text">{message}</p>}
    </div>
  );
}
