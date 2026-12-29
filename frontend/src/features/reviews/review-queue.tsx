"use client";

import { useEffect, useMemo, useState } from "react";
import { ApiErrorState } from "@/components/api-error-state";
import { Button } from "@/components/ui/button";
import { Field, SelectField } from "@/components/ui/field";
import { EmptyState, LoadingState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { ClaimsTable } from "@/features/claims/claims-table";
import { CLAIM_STATUS_PRESENTATION, sortClaimsByUpdated } from "@/features/claims/status";
import { CLAIM_STATUSES, type ClaimStatus } from "@/features/claims/types";
import { useListReviewClaimsQuery } from "@/features/reviews/api";
import { filterClaimsBySearch } from "@/features/reviews/queue-search";
import { reviewDetailHref } from "@/features/reviews/routes";
import styles from "./reviews.module.css";

const ALL_STATUSES = "all";
const QUEUE_POLL_INTERVAL_MS = 30_000;
const WAITING_CLOCK_INTERVAL_MS = 60_000;
const SEARCH_INPUT_ID = "review-queue-search";
const STATUS_OPTIONS = [
    { value: "pending_approval", label: "Awaiting review" },
    { value: ALL_STATUSES, label: "All statuses" },
    ...CLAIM_STATUSES.filter((status) => status !== "pending_approval").map((status) => ({ value: status, label: CLAIM_STATUS_PRESENTATION[status].label })),
];
export const STAFF_FORBIDDEN_MESSAGES = { forbidden: { title: "You do not have access", description: "Your account is not assigned the Reviewer or Admin role. Ask your administrator for access, or sign in with a different account." } };

function formatClaimCount(shown: number, total?: number): string {
    const noun = (total ?? shown) === 1 ? "claim" : "claims";
    return total === undefined ? `${shown} ${noun}` : `${shown} of ${total} ${noun}`;
}

export function ReviewQueue() {
    const [statusFilter, setStatusFilter] = useState<ClaimStatus | typeof ALL_STATUSES>("pending_approval");
    const { data, error, isLoading, isFetching, refetch } = useListReviewClaimsQuery(statusFilter === ALL_STATUSES ? undefined : { status: statusFilter }, { pollingInterval: QUEUE_POLL_INTERVAL_MS, skipPollingIfUnfocused: true });
    // Awaiting claims are oldest first so the longest waits are handled first; other views show the latest activity first.
    const claims = useMemo(() => {
        const sorted = sortClaimsByUpdated(data ?? []);
        return statusFilter === "pending_approval" ? [...sorted].reverse() : sorted;
    }, [data, statusFilter]);
    // Search state lives here, outside the query, so polling refreshes the list without clearing what the reviewer typed.
    const [searchTerm, setSearchTerm] = useState("");
    const visibleClaims = useMemo(() => filterClaimsBySearch(claims, searchTerm), [claims, searchTerm]);
    const isSearching = searchTerm.trim().length > 0;
    // A pending_approval claim's updated_at is when it entered the queue, so waiting time is only shown for that view.
    const isAwaitingView = statusFilter === "pending_approval";
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), WAITING_CLOCK_INTERVAL_MS);
        return () => window.clearInterval(timer);
    }, []);

    const clearSearch = () => {
        setSearchTerm("");
        document.getElementById(SEARCH_INPUT_ID)?.focus();
    };

    let content: React.ReactNode;
    if (isLoading) content = <LoadingState message="Loading claims..." />;
    else if (error && !data) content = <ApiErrorState error={error} messages={STAFF_FORBIDDEN_MESSAGES} onRetry={() => void refetch()} retrying={isFetching} />;
    else if (!claims.length) content = <EmptyState title={statusFilter === "pending_approval" ? "Nothing to review" : "No claims found"} description={statusFilter === "pending_approval" ? "Claims appear here when their assessment is ready for a reviewer decision. This list refreshes automatically." : "No claims match this status."} />;
    else content = <>
        {error && <Notice variant="warning" className={styles.stale}>We could not refresh the queue. The list below may be out of date.</Notice>}
        {visibleClaims.length
            ? <ClaimsTable claims={visibleClaims} hrefFor={reviewDetailHref} label="Claims for review" showCustomer waitingSince={isAwaitingView ? { now } : undefined} showReviewerMarker />
            : <EmptyState title={`No claims match "${searchTerm.trim()}"`} description="Search checks the claim ID, order ID and customer email of the claims in this status view." action={<Button type="button" variant="outline" onClick={clearSearch}>Clear search</Button>} />}
    </>;

    return <>
        <header className="dl-page-head"><div><h1>Review queue</h1><p>Check AI assessments and evidence, then approve or reject each claim.</p></div></header>
        <div className={styles.filters}>
            <SelectField label="Status" value={statusFilter} options={STATUS_OPTIONS} onChange={(event) => setStatusFilter(event.target.value as ClaimStatus | typeof ALL_STATUSES)} />
            <Field id={SEARCH_INPUT_ID} type="search" label="Search claims" placeholder="Claim ID, order ID or customer email" autoComplete="off" spellCheck={false} value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
            <p className={styles.count} aria-live="polite">{data ? formatClaimCount(visibleClaims.length, isSearching ? claims.length : undefined) : ""}</p>
        </div>
        <div aria-busy={isFetching}>{content}</div>
    </>;
}
