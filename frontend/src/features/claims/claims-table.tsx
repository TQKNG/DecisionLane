import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { ClaimStatusBadge } from "@/features/claims/claim-status-badge";
import { formatAmount, formatClaimType, formatDateTime, formatWaitingTime } from "@/features/claims/format";
import { claimDetailHref } from "@/features/claims/routes";
import type { RefundClaim } from "@/features/claims/types";

/**
 * Lists claims as a table on wide screens and as stacked cards on narrow screens.
 * Detail links are plain anchors: /claims/<id>/ is served by a host rewrite, so it has no client-side route payload.
 */
export interface ClaimsTableProps {
    claims: readonly RefundClaim[];
    /** Builds each claim's link. Defaults to the customer claim detail page. */
    hrefFor?: (claimId: string) => string;
    label?: string;
    /** Adds the customer's email for staff views that list claims across customers. */
    showCustomer?: boolean;
    /** Adds a "Waiting" column measured from the last update to `now`, for queues where `updated_at` marks when the claim started waiting. */
    waitingSince?: { now: number };
    /** Shows a "2 reviewers" badge on claims whose assessment requires two reviewer approvals. */
    showReviewerMarker?: boolean;
}

function ReviewerMarker({ claim }: { claim: RefundClaim }) {
    return claim.requires_two_reviewers === true ? <Badge variant="accent" title="This claim needs approval from two reviewers.">2 reviewers</Badge> : null;
}

function WaitingTime({ claim, now }: { claim: RefundClaim; now: number }) {
    return <time dateTime={claim.updated_at} title={`Waiting since ${formatDateTime(claim.updated_at)}`}>{formatWaitingTime(claim.updated_at, now)}</time>;
}

export function ClaimsTable({ claims, hrefFor = claimDetailHref, label = "Your refund claims", showCustomer = false, waitingSince, showReviewerMarker = false }: ClaimsTableProps) {
    return <>
        <DataTable className="dl-claims-table" aria-label={label}>
            <thead><tr><th scope="col">Claim</th>{showCustomer && <th scope="col">Customer</th>}<th scope="col">Order</th><th scope="col">Reason</th><th scope="col">Amount</th><th scope="col">Status</th>{waitingSince && <th scope="col">Waiting</th>}<th scope="col">Updated</th></tr></thead>
            <tbody>
                {claims.map((claim) => <tr key={claim.id}>
                    <th scope="row" className="dl-claims-id"><a className="dl-claims-link" href={hrefFor(claim.id)}>{claim.id}</a></th>
                    {showCustomer && <td className="dl-claims-muted">{claim.customer_email}</td>}
                    <td className="dl-claims-muted">{claim.order_id}</td>
                    <td>{formatClaimType(claim.claim_type)}</td>
                    <td>{formatAmount(claim.requested_amount, claim.currency)}</td>
                    <td><span className="dl-claims-badges"><ClaimStatusBadge status={claim.status} />{showReviewerMarker && <ReviewerMarker claim={claim} />}</span></td>
                    {waitingSince && <td className="dl-claims-muted"><WaitingTime claim={claim} now={waitingSince.now} /></td>}
                    <td className="dl-claims-muted"><time dateTime={claim.updated_at}>{formatDateTime(claim.updated_at)}</time></td>
                </tr>)}
            </tbody>
        </DataTable>
        <ul className="dl-claims-cards" aria-label={label}>
            {claims.map((claim) => <li key={claim.id} className="dl-card dl-claims-card">
                <div className="dl-claims-card-head"><a className="dl-claims-id dl-claims-link" href={hrefFor(claim.id)}>{claim.id}</a><span className="dl-claims-badges"><ClaimStatusBadge status={claim.status} />{showReviewerMarker && <ReviewerMarker claim={claim} />}</span></div>
                <dl>
                    {showCustomer && <div><dt>Customer</dt><dd>{claim.customer_email}</dd></div>}
                    <div><dt>Order</dt><dd>{claim.order_id}</dd></div>
                    <div><dt>Reason</dt><dd>{formatClaimType(claim.claim_type)}</dd></div>
                    <div><dt>Amount</dt><dd>{formatAmount(claim.requested_amount, claim.currency)}</dd></div>
                    {waitingSince && <div><dt>Waiting</dt><dd><WaitingTime claim={claim} now={waitingSince.now} /></dd></div>}
                    <div><dt>Updated</dt><dd><time dateTime={claim.updated_at}>{formatDateTime(claim.updated_at)}</time></dd></div>
                </dl>
            </li>)}
        </ul>
    </>;
}
