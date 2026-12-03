/*
  Selling calculations (pure functions, easy to test).

  PROJECT_BRIEF.md section 5:
  - "Earned" by a person = sum of that person's lines on non-voided deals.
  - "Cash received" by a person = sum of whole-deal totals where paidTo
    is that person (non-voided).
  - Voided deals are excluded from every total but stay in the lists.
*/

import type { Deal, Owner } from "../storage";
import { formatMoney } from "./money";

/** Total sen of a whole deal (all lines, qty × unitPrice). */
export function dealTotal(deal: Deal): number {
  return deal.lines.reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
}

/** Total sen of one owner's lines inside one deal. */
export function dealOwnerTotal(deal: Deal, owner: Owner): number {
  return deal.lines
    .filter((line) => line.owner === owner)
    .reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
}

/** "Earned" by a person = sum of lines owned by them, on non-voided deals. */
export function earnedFor(deals: Deal[], owner: Owner, date?: string): number {
  return deals
    .filter((d) => !d.voided && (date === undefined || d.date === date))
    .flatMap((d) => d.lines)
    .filter((line) => line.owner === owner)
    .reduce((sum, line) => sum + line.qty * line.unitPrice, 0);
}

/** "Cash received" = sum of whole-deal totals where paidTo is that person (non-voided). */
export function cashReceivedFor(deals: Deal[], owner: Owner, date?: string): number {
  return deals
    .filter((d) => !d.voided && (date === undefined || d.date === date))
    .filter((d) => d.paidTo === owner)
    .reduce((sum, d) => sum + dealTotal(d), 0);
}

/*
  The Cash check sentence (one plain, neutral sentence).

  The two differences always add up to 0, so both can never be positive
  at the same time: cash received − earned is +x for one person and -x
  for the other. If both are 0, everything is even.
  The safe fallback (mixed case) is kept anyway so a wrong sentence can
  never appear if the maths ever changes.
*/
export function cashCheckSentence(
  diffAunty: number,
  diffAhma: number,
): string {
  if (diffAunty === 0 && diffAhma === 0) {
    return "Everything is even.";
  }
  if (diffAunty > 0) {
    return `Aunty holds ${formatMoney(diffAunty)} of Ah Ma's earnings.`;
  }
  if (diffAhma > 0) {
    return `Ah Ma holds ${formatMoney(diffAhma)} of Aunty's earnings.`;
  }
  return `Aunty owes ${formatMoney(-diffAunty)} to Ah Ma and Ah Ma owes ${formatMoney(
    -diffAhma,
  )} to Aunty.`;
}
