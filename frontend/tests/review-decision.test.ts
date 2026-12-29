import { describe, expect, it } from "vitest";
import { COMMENT_MAX_LENGTH, decisionConfirmation, formatPercent, nextReviewClaim, reviewProgress, validateDecisionForm } from "@/features/reviews/decision";
import type { RefundClaim } from "@/features/claims/types";
import { claimIdFromReviewPath, reviewDetailHref } from "@/features/reviews/routes";
import type { ApprovalRecord, ReviewDetail, ReviewQueueClaim } from "@/features/reviews/types";
import { REVIEW_DETAIL } from "./support/review-fixtures";

function approval(reviewerId: string, decision: ApprovalRecord["decision"]): ApprovalRecord {
    return { claim_id: REVIEW_DETAIL.claim.id, reviewer_id: reviewerId, reviewer_name: `Reviewer ${reviewerId}`, decision, comment: "Synthetic decision comment." };
}

function review(overrides: { approvals?: ApprovalRecord[]; twoReviewers?: boolean; status?: ReviewDetail["claim"]["status"] } = {}): ReviewDetail {
    return {
        ...REVIEW_DETAIL,
        claim: { ...REVIEW_DETAIL.claim, status: overrides.status ?? "pending_approval" },
        assessment: { ...REVIEW_DETAIL.assessment, requires_two_reviewers: overrides.twoReviewers ?? false },
        approvals: overrides.approvals ?? [],
    };
}

function queueClaim(claim: RefundClaim, reviewerHasDecided = false): ReviewQueueClaim {
    return { ...claim, reviewer_has_decided: reviewerHasDecided };
}

describe("validateDecisionForm", () => {
    it("requires a decision and a comment", () => {
        expect(validateDecisionForm({ decision: "", comment: " " })).toEqual({ decision: expect.any(String), comment: expect.any(String) });
    });

    it("enforces the backend comment length limits", () => {
        expect(validateDecisionForm({ decision: "approve", comment: "ok" }).comment).toBeDefined();
        expect(validateDecisionForm({ decision: "approve", comment: "x".repeat(COMMENT_MAX_LENGTH + 1) }).comment).toBeDefined();
        expect(validateDecisionForm({ decision: "reject", comment: "Evidence does not match the order." })).toEqual({});
    });
});

describe("reviewProgress", () => {
    it("lets a reviewer decide a claim awaiting approval", () => {
        expect(reviewProgress(review(), "reviewer-a")).toMatchObject({ requiredApprovals: 1, canDecide: true, awaitingSecondReviewer: false, yourDecision: undefined });
    });

    it("waits for a second, different reviewer after one approval", () => {
        const progress = reviewProgress(review({ twoReviewers: true, approvals: [approval("reviewer-a", "approve")] }), "reviewer-b");
        expect(progress).toMatchObject({ requiredApprovals: 2, canDecide: true, awaitingSecondReviewer: true });
    });

    it("does not let the same reviewer decide twice", () => {
        const progress = reviewProgress(review({ twoReviewers: true, approvals: [approval("reviewer-a", "approve")] }), "reviewer-a");
        expect(progress.canDecide).toBe(false);
        expect(progress.yourDecision?.decision).toBe("approve");
    });

    it("closes decisions once the claim leaves pending approval", () => {
        expect(reviewProgress(review({ status: "rejected", approvals: [approval("reviewer-a", "reject")] }), "reviewer-b")).toMatchObject({ canDecide: false, awaitingSecondReviewer: false });
    });
});

describe("nextReviewClaim", () => {
    it("chooses the oldest pending claim after excluding the current claim", () => {
        const newer = queueClaim({ ...REVIEW_DETAIL.claim, id: "claim-newer", updated_at: "2026-01-05T12:00:00Z" });
        const older = queueClaim({ ...REVIEW_DETAIL.claim, id: "claim-older", updated_at: "2026-01-01T12:00:00Z" });

        expect(nextReviewClaim([newer, queueClaim(REVIEW_DETAIL.claim), older], REVIEW_DETAIL.claim.id)?.id).toBe(older.id);
    });

    it("returns no claim when the current claim is the only one pending", () => {
        expect(nextReviewClaim([queueClaim(REVIEW_DETAIL.claim)], REVIEW_DETAIL.claim.id)).toBeUndefined();
    });

    it("ignores claims that are no longer awaiting review", () => {
        const approved = { ...REVIEW_DETAIL.claim, id: "claim-approved", status: "approved" as const };

        expect(nextReviewClaim([queueClaim(approved)], REVIEW_DETAIL.claim.id)).toBeUndefined();
    });

    it("skips an older pending claim already decided by this reviewer", () => {
        const alreadyDecided = queueClaim({ ...REVIEW_DETAIL.claim, id: "claim-decided", updated_at: "2026-01-01T12:00:00Z" }, true);
        const available = queueClaim({ ...REVIEW_DETAIL.claim, id: "claim-available", updated_at: "2026-01-02T12:00:00Z" });

        expect(nextReviewClaim([alreadyDecided, available], REVIEW_DETAIL.claim.id)?.id).toBe(available.id);
    });
});

describe("decisionConfirmation", () => {
    it("shows a recorded decision after the review refresh, even after mutation success", () => {
        const progress = reviewProgress(review({ twoReviewers: true, approvals: [approval("reviewer-a", "approve")] }), "reviewer-a");

        expect(decisionConfirmation(progress, true)).toEqual({
            variant: "success",
            message: "You approved this claim. It now needs a decision from a second reviewer.",
        });
    });

    it("keeps the accepted confirmation while the review has not recorded the decision", () => {
        const progress = reviewProgress(review(), "reviewer-a");

        expect(decisionConfirmation(progress, true)).toEqual({
            variant: "info",
            message: "Your decision was sent. This page updates when the workflow records it.",
        });
    });
});

describe("review routes", () => {
    it("round-trips claim ids through review detail URLs", () => {
        expect(reviewDetailHref("claim test/001")).toBe("/review/claim%20test%2F001/");
        expect(claimIdFromReviewPath(reviewDetailHref("claim test/001"))).toBe("claim test/001");
    });

    it.each(["/review/", "/review/detail/", "/review/a/b/", "/claims/claim-test-001/", null])("rejects %s", (pathname) => {
        expect(claimIdFromReviewPath(pathname)).toBeUndefined();
    });
});

describe("formatPercent", () => {
    it("rounds and clamps fractions", () => {
        expect(formatPercent(0.874)).toBe("87%");
        expect(formatPercent(1.4)).toBe("100%");
        expect(formatPercent(undefined)).toBe("Not available");
    });
});
