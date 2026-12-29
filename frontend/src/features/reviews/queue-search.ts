import type { RefundClaim } from "@/features/claims/types";

/** Keeps claims whose ID, order ID or customer email contains the search term, ignoring case and surrounding spaces. */
export function filterClaimsBySearch(claims: readonly RefundClaim[], term: string): readonly RefundClaim[] {
    const needle = term.trim().toLowerCase();
    if (!needle) return claims;
    return claims.filter((claim) => [claim.id, claim.order_id, claim.customer_email].some((value) => value.toLowerCase().includes(needle)));
}
