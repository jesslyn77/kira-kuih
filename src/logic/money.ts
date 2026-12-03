/*
  Money helpers (pure functions, easy to test).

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
