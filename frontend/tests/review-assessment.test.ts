import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AssessmentPanel } from "@/features/reviews/assessment-panel";
import { REVIEW_DETAIL } from "./support/review-fixtures";

it("renders matched citations by document ID and leaves unknown IDs as text", () => {
    const { assessment, documents, claim } = REVIEW_DETAIL;
    const [criterion] = assessment.criteria;
    const [evidence] = documents;
    const markup = renderToStaticMarkup(createElement(AssessmentPanel, {
        assessment: {
            ...assessment,
            criteria: [{ ...criterion, evidence_document_ids: ["second-document", "missing-document", evidence.document.id] }],
        },
        currency: claim.currency,
        documents: [evidence, { ...evidence, document: { ...evidence.document, id: "second-document", file_name: "receipt.pdf" } }],
        onShowEvidence: vi.fn(),
    }));

    expect(markup).toMatch(/<button[^>]+aria-label="Show evidence receipt\.pdf"[^>]*>receipt\.pdf<\/button>, missing-document, <button[^>]+aria-label="Show evidence damage\.png"[^>]*>damage\.png<\/button>/);
});
