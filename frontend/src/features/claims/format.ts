import type { ClaimType } from "@/features/claims/types";

export const CLAIM_TYPE_LABELS: Record<ClaimType, string> = {
    delayed_delivery: "Delayed delivery",
    non_delivery: "Not delivered",
    damaged_item: "Damaged item",
    wrong_item: "Wrong item",
};

export function formatClaimType(claimType: string): string {
    return CLAIM_TYPE_LABELS[claimType as ClaimType] ?? claimType.replace(/_/g, " ");
}

export function formatAmount(amount: string, currency: string): string {
    const value = Number(amount);
    if (!Number.isFinite(value)) return `${amount} ${currency}`;
    try {
        return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(value);
    } catch {
        return `${amount} ${currency}`;
    }
}

export function formatDateTime(value: string | undefined): string {
    const time = value ? Date.parse(value) : Number.NaN;
    if (Number.isNaN(time)) return "Not available";
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(time);
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Short elapsed time such as "45 min", "3 h" or "2 d", rounded down so a claim never looks older than it is. */
export function formatWaitingTime(since: string | undefined, now: number): string {
    const time = since ? Date.parse(since) : Number.NaN;
    if (Number.isNaN(time)) return "Not available";
    const elapsed = Math.max(0, now - time);
    if (elapsed < MINUTE_MS) return "Under 1 min";
    if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)} min`;
    if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)} h`;
    return `${Math.floor(elapsed / DAY_MS)} d`;
}
