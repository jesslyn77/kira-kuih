/*
  Helpers for money and time.

  Money rule (PROJECT_BRIEF.md section 3):
  - Money is ALWAYS stored as whole sen (RM 12.50 = 1250).
  - We never use decimal maths for money; only whole numbers (sen),
    so the amounts can never go wrong by tiny rounding mistakes.
*/

/** Show sen as "RM 12.50". Always 2 decimal places. */
export function formatMoney(sen: number): string {
  const ringgit = Math.floor(Math.abs(sen) / 100);
  const sisa = Math.abs(sen) % 100;
  const sign = sen < 0 ? "-" : "";
  const sisaText = sisa < 10 ? `0${sisa}` : `${sisa}`;
  return `${sign}RM ${ringgit}.${sisaText}`;
}

/*
  Turn typed RM text like "12.5" or "12" or "0.30" into whole sen (1250, 1200, 30).
  Returns null if the text is empty or not a valid price.
*/
export function parseRmToSen(text: string): number | null {
  const trimmed = text.trim().replace(/^RM\s*/i, ""); // allow people to type "RM 12.50" too
  if (trimmed === "") return null;
  // Only digits and at most one dot, max 2 decimals: e.g. 12, 12.5, 12.50
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [ringgitPart, senPart = ""] = trimmed.split(".");
  const ringgit = parseInt(ringgitPart, 10);
  const sen = senPart === "" ? 0 : parseInt(senPart.padEnd(2, "0"), 10);
  return ringgit * 100 + sen;
}

/*
  Time helpers.
  The brief says: always use Malaysia local time (Asia/Kuala_Lumpur),
  and "today" means the local date, written YYYY-MM-DD.
*/

const KL_TIME_ZONE = "Asia/Kuala_Lumpur";

/** Format any Date as a YYYY-MM-DD string in Malaysia time. */
export function formatDate(date: Date): string {
  // en-CA gives exactly YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: KL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Today's date (YYYY-MM-DD) in Malaysia time. */
export function todayStr(): string {
  return formatDate(new Date());
}

/** Show a YYYY-MM-DD date as words like "3 Dec 2026". Safe in any time zone. */
export function formatDateWords(dateStr: string): string {
  // Parse and format in UTC so the calendar date never shifts.
  const date = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Format any Date as a readable time like "7:05 AM" in Malaysia time. */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en-MY", {
    timeZone: KL_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** Make a fresh id: a long random string, good enough for this app. */
export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
