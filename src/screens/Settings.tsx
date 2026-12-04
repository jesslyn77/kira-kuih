/*
  SETTINGS screen (Phase 5).

  Sections (top to bottom):
  a. Backup: download a JSON backup, "Last backup" line, restore from file.
  b. Spreadsheet export: sales CSV and orders CSV.
  c. Sample data: load / remove the built-in demo data.
  d. Use on iPad: the Home Screen steps.
  e. Delete everything: needs typing DELETE (after a divider).
  f. About: app name and version.

  Every button looks like the Cash check button (cream fill, brown
  border, icon + label, at least 56px high). No heavy outer boxes.

  Restoring keeps a SAFETY COPY of the current data first, so one
  "Undo last restore" is possible while that copy exists.
*/

import { useRef, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  Package,
  PackageX,
  Trash2,
  Smartphone,
  Undo2,
} from "lucide-react";
import { TopBar, Modal } from "../components";
import { backupFileName, ordersCsvFileName, saveTextFile, salesCsvFileName } from "../files";
import {
  buildSalesCsv,
  buildOrdersCsv,
} from "../logic/csv";
import {
  backupToJson,
  buildBackup,
  restoreSummary,
  validateBackupText,
  aboutVersionLine,
  type BackupFile,
} from "../logic/backup";
import {
  buildSampleData,
  countSampleRecords,
  hasSampleRecords,
  mergeSampleData,
  removeSampleData,
} from "../logic/sampleData";
import { formatDateWords, todayStr } from "../helpers";
import {
  clearSafetyCopy,
  currentDataVersion,
  deleteEverything,
  getLastBackupTime,
  hasSafetyCopy,
  keepSafetyCopy,
  loadData,
  loadSafetyCopy,
  saveData,
  setLastBackupTime,
  type AllData,
} from "../storage";

export function Settings({ goHome }: { goHome: () => void }) {
  /* Data is loaded once; every action below works on this snapshot and
     saves through storage.saveData, so other screens re-read on mount. */
  const [data, setData] = useState<AllData>(() => loadData());

  /* Status line text (one line under the section, small). */
  const [message, setMessage] = useState("");

  /* Pop-ups. */
  const [restoreCandidate, setRestoreCandidate] = useState<BackupFile | null>(null);
  const [showDeleteAll, setShowDeleteAll] = useState(false);

  /* The safety copy and the last-backup time: state so the lines refresh. */
  const [safetyExists, setSafetyExists] = useState(() => hasSafetyCopy());
  const [lastBackup, setLastBackup] = useState<number | null>(() => getLastBackupTime());

  /* Hidden file input for the restore file picker. */
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sampleOn = hasSampleRecords(data);

  /* ---------- Backup ---------- */

  async function downloadBackup() {
    const backup = buildBackup(data, currentDataVersion(), new Date().getTime());
    const dateStr = todayStr(); // local date for the file name
    const result = await saveTextFile(
      backupFileName(dateStr),
      backupToJson(backup),
      "application/json",
    );
    if (result === "failed") {
      setMessage("Could not save the backup. Please try again.");
      return;
    }
    setLastBackupTime(new Date().getTime());
    setLastBackup(getLastBackupTime());
    setMessage("Backup saved.");
  }

  function pickRestoreFile() {
    fileInputRef.current?.click();
  }

  async function onRestoreFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow picking the same file again later
    if (!file) return;
    const text = await file.text();
    const result = validateBackupText(text, currentDataVersion());
    if (!result.ok) {
      setMessage(result.reason); // nothing on the device was changed
      return;
    }
    // Valid: show the summary and ask before replacing.
    setMessage("");
    setRestoreCandidate(result.backup);
  }

  function confirmRestore() {
    if (!restoreCandidate) return;
    // 1. Safety copy of what is on the device now (one slot).
    keepSafetyCopy(loadData());
    // 2. Replace everything with the backup's data. (Older versions would
    //    run through the normal storage migration; today only version 1 exists.)
    const restored: AllData = {
      items: restoreCandidate.data.items,
      deals: restoreCandidate.data.deals,
      orders: restoreCandidate.data.orders ?? [],
    };
    saveData(restored);
    setData(restored);
    setRestoreCandidate(null);
    setSafetyExists(true);
    setMessage("Restore done. Your old data is kept as a safety copy.");
  }

  function undoRestore() {
    const safety = loadSafetyCopy();
    if (!safety) return;
    saveData(safety);
    setData(safety);
    clearSafetyCopy();
    setSafetyExists(false);
    setMessage("The last restore was undone.");
  }

  /* ---------- CSV export ---------- */

  async function downloadSalesCsv() {
    const result = await saveTextFile(
      salesCsvFileName(todayStr()),
      buildSalesCsv(data.deals),
      "text/csv",
    );
    if (result === "failed") setMessage("Could not save the CSV file. Please try again.");
  }

  async function downloadOrdersCsv() {
    const result = await saveTextFile(
      ordersCsvFileName(todayStr()),
      buildOrdersCsv(data.orders ?? []),
      "text/csv",
    );
    if (result === "failed") setMessage("Could not save the CSV file. Please try again.");
  }

  /* ---------- Sample data ---------- */

  function loadSample() {
    // If real data exists, ask first (sample records are marked SAMPLE).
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
    const sample = buildSampleData(todayStr()); // dates follow the device
    const merged = mergeSampleData(data, sample);
    saveData(merged);
    setData(merged);
    setMessage("Sample data loaded.");
  }

  function removeSample() {
    const cleaned = removeSampleData(data);
    saveData(cleaned);
    setData(cleaned);
    setMessage("Sample data removed.");
  }

  /* ---------- Delete all ---------- */

  function confirmDeleteAll() {
    deleteEverything();
    setShowDeleteAll(false);
    goHome(); // the app is empty now; back to Home
  }

  /* ---------- Last backup line ---------- */

  const lastBackupLine = lastBackup
    ? `Last backup: ${formatDateWords(dateKeyOf(lastBackup))}, ${new Intl.DateTimeFormat(
        "en-MY",
        { hour: "numeric", minute: "2-digit", hour12: true },
      ).format(lastBackup)}`
    : "Last backup: never";

  return (
    <div className="page">
      <TopBar title="Settings" onHome={goHome} />

      {/* a. Backup */}
      <section className="settings-section">
        <h2 className="settings-title">Backup</h2>
        <div className="settings-buttons">
          <button className="btn btn-field settings-btn" onClick={downloadBackup}>
            <Download size={20} /> Download backup
          </button>
          <p className="settings-note">{lastBackupLine}</p>
          <button className="btn btn-field settings-btn" onClick={pickRestoreFile}>
            <RotateCcw size={20} /> Restore from backup
          </button>
          {/* Hidden file picker: .json backups only. */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: "none" }}
            onChange={onRestoreFileChosen}
            aria-label="Choose a backup file"
          />
        </div>
      </section>

      {/* b. Spreadsheet export */}
      <section className="settings-section">
        <h2 className="settings-title">Spreadsheet export</h2>
        <div className="settings-buttons">
          <button className="btn btn-field settings-btn" onClick={downloadSalesCsv}>
            <FileSpreadsheet size={20} /> Download sales (CSV)
          </button>
          <button className="btn btn-field settings-btn" onClick={downloadOrdersCsv}>
            <FileSpreadsheet size={20} /> Download orders (CSV)
          </button>
        </div>
      </section>

      {/* c. Sample data */}
      <section className="settings-section">
        <h2 className="settings-title">Sample data</h2>
        <div className="settings-buttons">
          <button className="btn btn-field settings-btn" onClick={loadSample}>
            <Package size={20} /> Load sample data
          </button>
          <button
            className="btn btn-field settings-btn"
            onClick={removeSample}
            disabled={!sampleOn}
          >
            <PackageX size={20} /> Remove sample data
          </button>
          <p className="settings-note">Sample records: {countSampleRecords(data)}</p>
        </div>
      </section>

      {/* d. Use on iPad */}
      <section className="settings-section">
        <h2 className="settings-title">
          <Smartphone size={24} /> Use on iPad
        </h2>
        <ol className="settings-steps">
          <li>Open the app address in Safari.</li>
          <li>Tap the Share button.</li>
          <li>Tap "Add to Home Screen".</li>
        </ol>
        <p className="settings-note">
          Always open the app the same way, either from the Home Screen icon or from
          Safari, because each keeps its own data.
        </p>
      </section>

      {/* e. Delete everything — separated by a divider. */}
      <div className="settings-divider" role="presentation" />
      <section className="settings-section">
        <div className="settings-buttons">
          <button className="btn btn-field settings-btn" onClick={() => setShowDeleteAll(true)}>
            <Trash2 size={20} /> Delete all data
          </button>
        </div>
      </section>

      {/* f. About */}
      <section className="settings-section">
        <h2 className="settings-title">About</h2>
        <p className="settings-note">Kira Kuih — {aboutVersionLine()}</p>
      </section>

      {/* One status line for the actions above. */}
      {message && (
        <p className="settings-note settings-message" role="status">
          {message}
        </p>
      )}

      {/* Undo last restore: only while a safety copy exists. */}
      {safetyExists && (
        <button className="tap-word settings-undo" onClick={undoRestore}>
          <Undo2 size={18} /> Undo last restore
        </button>
      )}

      {/* Restore confirmation. */}
      {restoreCandidate && (
        <Modal title="Restore backup" onClose={() => setRestoreCandidate(null)}>
          <p style={{ fontSize: "var(--fs-body)" }}>{restoreSummary(restoreCandidate)}</p>
          <p style={{ fontSize: "var(--fs-body)", fontWeight: 700 }}>
            Restoring replaces everything saved on this device.
          </p>
          <div className="modal-buttons">
            <button className="btn btn-field" onClick={() => setRestoreCandidate(null)}>
              Cancel
            </button>
            <button className="btn btn-field" onClick={confirmRestore}>
              Replace
            </button>
          </div>
        </Modal>
      )}

      {/* Delete-all confirmation (must type DELETE). */}
      {showDeleteAll && (
        <DeleteAllModal
          onClose={() => setShowDeleteAll(false)}
          onDelete={confirmDeleteAll}
          onBackup={downloadBackup}
        />
      )}
    </div>
  );
}

/* ---------- Delete-all modal ---------- */

interface DeleteAllModalProps {
  onClose: () => void;
  onDelete: () => void;
  onBackup: () => void;
}

function DeleteAllModal({ onClose, onDelete, onBackup }: DeleteAllModalProps) {
  const [typed, setTyped] = useState("");
  const matches = typed === "DELETE";
  return (
    <Modal title="Delete all data" onClose={onClose}>
      <p style={{ fontSize: "var(--fs-body)" }}>
        This removes ALL items, deals, orders, sample data and safety copies on this
        device. It cannot be undone.
      </p>
      <div className="settings-buttons">
        <button className="btn btn-field" onClick={onBackup}>
          <Download size={20} /> Download backup
        </button>
      </div>
      <div className="settings-delete-field">
        <label className="settings-delete-label" htmlFor="delete-confirm-input">
          Type DELETE to confirm
        </label>
        <input
          id="delete-confirm-input"
          className="settings-delete-input"
          value={typed}
          onChange={(e) => setTyped(e.target.value.trim())}
          autoCapitalize="characters"
          autoComplete="off"
        />
      </div>
      <div className="modal-buttons">
        <button className="btn btn-field" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-field" onClick={onDelete} disabled={!matches}>
          <Trash2 size={20} /> Delete
        </button>
      </div>
    </Modal>
  );
}

/* Local YYYY-MM-DD key of a timestamp (for the "Last backup" line). */
function dateKeyOf(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}
