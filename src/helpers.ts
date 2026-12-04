/*
  Helpers — re-exported from src/logic/ so every screen keeps the same
  imports. The real code lives in the pure modules (tested with Vitest):
  - src/logic/money.ts  (sen parsing and "RM 12.50" display)
  - src/logic/dates.ts  (local date keys YYYY-MM-DD)
  - src/logic/selling.ts (earned / cash received / cash check)
*/

export { formatMoney, parseRmToSen } from "./logic/money";
export { formatDate, todayStr, formatDateWords, formatDayTitle, formatTime } from "./logic/dates";
export {
  earnedFor,
  cashReceivedFor,
  dealTotal,
  dealOwnerTotal,
  cashCheckSentence,
} from "./logic/selling";
export { makeId } from "./logic/id";
