# Codex pull request review

The separate [Codex review workflow](../.github/workflows/codex-review.yml) provides advisory feedback on ready, same-repository pull requests targeting the branches configured in the workflow.
The existing CI workflow remains responsible for application validation.
Do not add Codex review as a required merge check.
Drafts, fork pull requests, Dependabot-triggered runs and the release-please release pull request (opened by `github-actions[bot]`) are excluded.
Other actors must pass the Codex Action's default repository write-access check; no extra users or bots are allowed.

This setup is based on [Portfolio PR #51](https://github.com/TQKNG/Portfolio/pull/51).

## Central instructions

Review policy is maintained only in [TQKNG/khanh-agent-workspace](https://github.com/TQKNG/khanh-agent-workspace/tree/main/docs/reviews):

- `docs/reviews/CODE_REVIEW.md`
- `docs/reviews/REVIEW_REPORTING.md`
- `docs/reviews/SECURITY_REVIEW.md`
- `docs/coding-standards.md`

Each run resolves the Home Repo's `main` branch through the Git reference endpoint, and verifies regular file modes through the Git tree before it downloads only these four files through the GitHub Contents API.
The preparation job checks the review policies' local Markdown links against this allowlist and preserves the directory layout for required relative references.
General navigation links in the coding standards to the Home Repo's agent instructions, glossary and decisions are outside the review bundle and must not be followed.
Policy updates on `main` apply to subsequent reviews without copying instructions into DecisionLane.
The feedback links the exact policy commit and identifies the reviewed application commit.
A missing required file or an unapproved review-policy dependency fails the review instead of silently falling back to another policy.

The download runs on a separate runner with no target repository checkout or Codex execution.
It creates a fresh isolated directory and verifies that it contains exactly the four allowed regular files, with no Git metadata, symlinks or unrelated documents.
Only this verified bundle is transferred to the Codex runner as an artifact, retained for one day.
The Codex runner checks the file and directory allowlists again before reviewing.
Unrelated Home Repo content and its Git history are never downloaded or transferred.

## Setup

Codex sends review context to the OpenAI API and can incur usage charges.
Confirm the repository owner permits that use before enabling the review.

Add these repository secrets under **Settings > Secrets and variables > Actions**:

| Secret | Required access |
| --- | --- |
| `OPENAI_API_KEY` | An OpenAI API key for the review workload |
| `CODEX_REVIEW_INSTRUCTIONS_TOKEN` | A fine-grained GitHub personal access token with access only to `TQKNG/khanh-agent-workspace` and **Contents: read-only** |

The Home Repo is private, and the target repository's built-in `GITHUB_TOKEN` cannot read another private repository.
Keep the instruction token scoped to that repository, set an expiration and rotate it before it expires.
GitHub Contents permissions are repository-wide, not file-scoped; the token can read other Home Repo files but is used only by the preparation job and is never passed to the Codex job.
The four-file allowlist controls what is fetched, and Codex's read-only permission profile prevents network access to retrieve additional private content.
Never put either credential in workflow files or PR comments.
Missing credentials produce an explicit setup error.

## Behavior and boundaries

New commits cancel older runs for the same PR.
The review reads the exact PR head commit and compares it with the event's base revision using the merge-base diff.
Codex runs with read-only filesystem access and the action's `drop-sudo` protection, without dependency installation or execution of PR code.
It must disclose that it did not run application checks; consult the separate CI run for their results.
The workflow selects GPT-6 Sol (`gpt-6-sol`) through the Codex Action's `model` input.
The OpenAI API project used by the workflow needs access to this model and available quota.

A separate job with `pull-requests: write` publishes the final response, with no repository checkout.
It updates one marked conversation comment and skips feedback if the PR has closed, become a draft or changed head/base revision.
It does not submit a formal approval or request-changes review, modify application files or merge pull requests.
Oversized reports fail publication rather than silently truncating required reporting fields.

## Verify after setup

Run `node --test .github/tests/codex-policy.cjs` to verify policy materialization, dependency restrictions, unexpected-file rejection and job credential separation with synthetic inputs.

1. Open a same-repository pull request against a configured target branch, or mark a draft ready for review.
2. Confirm all three workflow jobs succeed and one comment contains the reviewed commit, policy commit and shared reporting format.
3. Push another commit and verify the existing comment updates to the new reviewed commit.
4. Confirm normal application validation still runs in the separate CI workflow.

These checks use the OpenAI API and post feedback on the test pull request.
