from __future__ import annotations

import json
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

import run_foundry_eval


@pytest.mark.asyncio
async def test_failed_evaluator_is_reported_without_failing_or_stopping_the_run(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.chdir(tmp_path)
    dataset = tmp_path / "evals" / "datasets" / "refund-cases-v1.jsonl"
    dataset.parent.mkdir(parents=True)
    dataset.write_text('{"case_id":"refund-001"}\n{"case_id":"refund-002"}\n')
    monkeypatch.setenv("EVAL_CASE_COUNT", "2")
    monkeypatch.setenv("EVAL_OFFSET", "0")

    def result(case_id: str, failed: int) -> SimpleNamespace:
        return SimpleNamespace(
            provider="foundry",
            eval_id=f"eval-{case_id}",
            run_id=f"run-{case_id}",
            status="completed",
            passed=1 - failed,
            failed=failed,
            total=1,
            report_url=f"https://example.test/{case_id}",
            error=None,
            per_evaluator={"groundedness": {"passed": 1 - failed, "failed": failed}},
        )

    fake_evals = SimpleNamespace(
        evaluate=AsyncMock(side_effect=[result("refund-001", 1), result("refund-002", 0)])
    )
    eval_factory = MagicMock(
        RELEVANCE="relevance",
        GROUNDEDNESS="groundedness",
        COHERENCE="coherence",
        HATE_UNFAIRNESS="hate_unfairness",
        return_value=fake_evals,
    )
    fake_services = SimpleNamespace(policy_search=object(), close=AsyncMock())
    fake_client = SimpleNamespace(close=AsyncMock())
    workflow_result = SimpleNamespace(get_outputs=lambda: [object()])

    monkeypatch.setattr(run_foundry_eval, "FoundryEvals", eval_factory)
    monkeypatch.setattr(run_foundry_eval, "ActivityServices", lambda: fake_services)
    monkeypatch.setattr(run_foundry_eval, "DefaultAzureCredential", lambda: fake_client)
    monkeypatch.setattr(run_foundry_eval, "AIProjectClient", lambda *_: fake_client)
    monkeypatch.setattr(run_foundry_eval, "FoundryChatClient", lambda **_: fake_client)
    monkeypatch.setattr(
        run_foundry_eval,
        "get_settings",
        lambda: SimpleNamespace(foundry_project_endpoint="project", foundry_evaluation_model="model"),
    )
    monkeypatch.setattr(run_foundry_eval, "make_evidence", lambda row: SimpleNamespace(claim=object()))
    monkeypatch.setattr(run_foundry_eval, "make_eval_item", lambda *_: object())
    monkeypatch.setattr(run_foundry_eval, "make_eval_context", lambda *_: "context")
    monkeypatch.setattr(run_foundry_eval, "retrieve_policy_passages", AsyncMock(return_value=[object()]))
    monkeypatch.setattr(
        run_foundry_eval,
        "build_assessment_workflow",
        lambda *_: SimpleNamespace(run=AsyncMock(return_value=workflow_result)),
    )

    await run_foundry_eval.main()

    report = next((tmp_path / "evals" / "results").glob("foundry-*.json"))
    rows = json.loads(report.read_text())
    assert [(row["case_id"], row["failed"]) for row in rows] == [
        ("refund-001", 1),
        ("refund-002", 0),
    ]
    assert fake_evals.evaluate.await_count == 2
