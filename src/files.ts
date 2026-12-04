/*
  Saving files (Phase 5) — ONE helper used by backup, CSV and the
  unreadable-data copy.

  Order of attempts (so the iPad works best):
  1. navigator.share with files (the share sheet). On the iPad this lets
     Ah Ma (or you) pick "Save to Files". Checked with navigator.canShare
     first, because calling share() without file support throws.
  2. A normal download link (<a download>). Works on desktop browsers.
  3. If both fail: return false so the caller can show a clear message.

  Sharing must happen inside the user's tap (a short async gap is fine),
  so the callers call this directly from a click handler.
*/

/** True when this browser can share files through the share sheet. */
export function canShareFiles(): boolean {
  try {
    return typeof navigator.share === "function" && typeof navigator.canShare === "function";
  } catch {
    return false;
  }
}

/**
  Save (or share) one text file to the user.
  Returns "shared", "downloaded" or "failed" so the caller can message.
*/
export async function saveTextFile(
  fileName: string,
  text: string,
  mimeType: string,
): Promise<"shared" | "downloaded" | "failed"> {
  // Step 1: the share sheet with the file attached (iPad: "Save to Files").
  if (canShareFiles()) {
    try {
      const file = new File([text], fileName, { type: mimeType });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: fileName });
        return "shared";
      }
    } catch (error) {
      // The user cancelling the share sheet throws AbortError. That is
      // not a failure of saving — treat it as "nothing was saved" and
      // fall through to the download link so they still get the file.
      if (!isAbortError(error)) {
        // Some browsers advertise share but fail on real files: fall back.
      }
    }
  }

  // Step 2: classic download link (desktop Safari/Chrome/Firefox).
  try {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give the browser a moment to start the download before freeing it.
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return "downloaded";
  } catch {
    return "failed";
  }
}

/** True when an error is the user closing the share sheet. */
function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/* Common file names (local date from the ONE date helper). */
export function backupFileName(dateStr: string): string {
  return `kira-kuih-backup-${dateStr}.json`;
}

export function salesCsvFileName(dateStr: string): string {
  return `kira-kuih-sales-${dateStr}.csv`;
}

export function ordersCsvFileName(dateStr: string): string {
  return `kira-kuih-orders-${dateStr}.csv`;
}
