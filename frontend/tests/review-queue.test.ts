import { describe, expect, it } from "vitest";
import { formatWaitingTime } from "@/features/claims/format";
import type { RefundClaim } from "@/features/claims/types";
import { filterClaimsBySearch } from "@/features/reviews/queue-search";

function claim(id: string, orderId: string, customerEmail: string): RefundClaim {
    return { id, customer_id: "customer-test-001", customer_email: customerEmail, order_id: orderId, claim_type: "wrong_item", reason: "Synthetic test reason.", requested_amount: "10.00", currency: "CAD", status: "pending_approval", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" };
}

describe("formatWaitingTime", () => {
    const now = Date.parse("2026-01-10T12:00:00Z");

    it("rounds down to minutes, hours or days", () => {
        expect(formatWaitingTime("2026-01-10T11:59:30Z", now)).toBe("Under 1 min");
        expect(formatWaitingTime("2026-01-10T11:15:00Z", now)).toBe("45 min");
        expect(formatWaitingTime("2026-01-10T09:01:00Z", now)).toBe("2 h");
        expect(formatWaitingTime("2026-01-09T12:30:00Z", now)).toBe("23 h");
        expect(formatWaitingTime("2026-01-08T11:00:00Z", now)).toBe("2 d");
    });

    it("treats a timestamp slightly in the future as just arrived", () => {
        expect(formatWaitingTime("2026-01-10T12:00:20Z", now)).toBe("Under 1 min");
    });

    it("reports a missing or invalid timestamp as not available", () => {
        expect(formatWaitingTime(undefined, now)).toBe("Not available");
        expect(formatWaitingTime("not-a-date", now)).toBe("Not available");
    });
});

describe("filterClaimsBySearch", () => {
    const claims = [
        claim("claim-test-001", "order-test-100", "first.customer@example.test"),
        claim("claim-test-002", "order-test-200", "Second.Customer@Example.test"),
        claim("claim-test-003", "order-test-300", "third@example.test"),
    ];

    it("returns the list unchanged for a blank term", () => {
        expect(filterClaimsBySearch(claims, "")).toBe(claims);
        expect(filterClaimsBySearch(claims, "   ")).toBe(claims);
    });

    it("matches claim ID, order ID or customer email ignoring case and surrounding spaces", () => {
        expect(filterClaimsBySearch(claims, "CLAIM-TEST-002").map((value) => value.id)).toEqual(["claim-test-002"]);
        expect(filterClaimsBySearch(claims, " order-test-3 ").map((value) => value.id)).toEqual(["claim-test-003"]);
        expect(filterClaimsBySearch(claims, "second.customer").map((value) => value.id)).toEqual(["claim-test-002"]);
        expect(filterClaimsBySearch(claims, "customer@").map((value) => value.id)).toEqual(["claim-test-001", "claim-test-002"]);
    });

    it("does not match other claim fields", () => {
        expect(filterClaimsBySearch(claims, "wrong_item")).toEqual([]);
        expect(filterClaimsBySearch(claims, "Synthetic")).toEqual([]);
    });
});
