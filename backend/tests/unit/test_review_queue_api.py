from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from api.auth import CurrentUser, get_current_user
from api.dependencies import get_claim_repository
from api.main import app
from refundflow.domain.models import ClaimAggregateItem, RefundClaim
from refundflow.repositories.claims import InMemoryClaimRepository


@pytest.fixture
def review_queue_client() -> Iterator[tuple[TestClient, InMemoryClaimRepository]]:
    repository = InMemoryClaimRepository()
    app.dependency_overrides[get_claim_repository] = lambda: repository
    app.dependency_overrides[get_current_user] = lambda: CurrentUser(
        user_id="reviewer-a",
        name="Reviewer A",
        email="reviewer-a@example.com",
        roles=frozenset({"Reviewer"}),
    )
    yield TestClient(app), repository
    app.dependency_overrides.clear()


def make_claim(claim_id: str) -> RefundClaim:
    return RefundClaim(
        id=claim_id,
        customer_id="customer-1",
        customer_email="customer@example.com",
        order_id=f"order-{claim_id}",
        claim_type="damaged_item",
        reason="The item arrived with damage.",
        requested_amount="10.00",
        status="pending_approval",
    )


async def test_review_queue_marks_claims_already_decided_by_current_reviewer(
    review_queue_client: tuple[TestClient, InMemoryClaimRepository],
) -> None:
    client, repository = review_queue_client
    await repository.create_claim(make_claim("claim-decided"))
    await repository.create_claim(make_claim("claim-available"))
    await repository.append_item(ClaimAggregateItem(
        id="approval:reviewer-a",
        claim_id="claim-decided",
        item_type="approval",
        payload={
            "claim_id": "claim-decided",
            "reviewer_id": "reviewer-a",
            "reviewer_name": "Reviewer A",
            "decision": "approve",
            "comment": "Synthetic prior decision.",
        },
    ))
    await repository.append_item(ClaimAggregateItem(
        id="approval:reviewer-b",
        claim_id="claim-available",
        item_type="approval",
        payload={
            "claim_id": "claim-available",
            "reviewer_id": "reviewer-b",
            "reviewer_name": "Reviewer B",
            "decision": "approve",
            "comment": "Synthetic decision from another reviewer.",
        },
    ))

    response = client.get("/v1/reviews/queue")

    assert response.status_code == 200, response.text
    claims = {item["id"]: item for item in response.json()}
    assert claims["claim-decided"]["reviewer_has_decided"] is True
    assert claims["claim-available"]["reviewer_has_decided"] is False
