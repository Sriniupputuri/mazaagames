// The earnings terms shown to developers. The amounts are worked out by the API:
// keep backend/src/utils/earnings.ts the same.
export const DEVELOPER_SHARE_PERCENT = 50;
export const MIN_PAYOUT_USD = 100;
export const REFERRAL_PERCENT = 5;
export const REFERRAL_MONTHS = 12;

export const formatMoney = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

/** "2026-12" → "December 2026" */
export const formatMonth = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
