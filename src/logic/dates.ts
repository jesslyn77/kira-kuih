/*
  Date helpers (pure functions, easy to test).

  A "day" is the normal calendar day, 00:00 to 23:59, on the DEVICE's
  own clock (the iPad is in Malaysia, so that is Malaysian time).
  We never convert to UTC: toISOString() would push early-morning
  sales (pasar time!) onto the previous day.
  We also never pin a fixed time zone, so the app follows the device.
*/

/** Date key (YYYY-MM-DD) of any Date, in the device's local time. */
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0"); // months start at 0
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Today's date key (YYYY-MM-DD) in the device's local time. */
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

/*
  Show a YYYY-MM-DD date as a day-popup title like "Thu, 3 Dec 2026".
  Used by Accounts for the day details popup.
*/
export function formatDayTitle(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Show any Date as a readable time like "7:05 AM" in the device's local time. */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en-MY", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}
