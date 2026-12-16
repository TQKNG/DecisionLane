# DecisionLane agent instructions

These instructions apply to Codex agents working in this repository.
More specific instructions in nested AGENTS.md files take precedence for files below their directory.
User instructions take precedence over this file.

## Repository map

DecisionLane is a decision support application whose current backend implements refund claims.
The existing Python package and Azure resource identifiers use `refundflow`.
The backend is Python 3.11 with FastAPI, Azure Durable Functions, Cosmos DB, Blob Storage, Azure AI services, Microsoft Foundry, and Stripe.
The frontend is Next.js with static-export compatibility, MSAL, Redux Toolkit, and RTK Query.

- backend/api: FastAPI application, authentication, and HTTP routers.
- backend/function_app.py: Durable Functions starters, orchestrator, and activities.
- backend/src/refundflow: domain contracts, services, repositories, policies, and workflows.
- backend/tests: backend unit and API tests.
- frontend/src: customer, reviewer, and operations experiences.
- frontend/tests: frontend data-boundary tests.
- infra/main.bicep: infrastructure source of truth.
- backend/openapi/openapi.json: generated OpenAPI artifact.
- GUIDE.md: broad sequential build and deployment guide.
- graphify-out/: generated knowledge graph and navigation artifacts.

## Always-on rules

- Never use the em dash character.
- Preserve unrelated dirty changes.
- Inspect git status before editing.
- Never use destructive git commands or broad deletion commands without explicit authorization.
- Use apply_patch for local file edits.
- Do not manually edit CHANGELOG.md files or generated files.
- Do not add credentials, signed URLs, customer data, or production secrets to source, tests, schemas, or documentation.
- Use synthetic fixtures and deterministic test data.
- Keep Python functions and variables in snake_case.
- Keep Python and TypeScript classes, types, and public members in PascalCase.
- Keep TypeScript and JavaScript locals and private methods in camelCase.
- Use ALL_CAPS with underscores for TypeScript and JavaScript global constants.
- Keep deterministic business rules testable without Azure or network access.
- Keep network, database, Blob, payment, and email calls out of Durable orchestrators.
- Do not begin frontend implementation unless the user explicitly requests frontend work.

## Generated artifacts

Never hand-edit these files or directories:

- infra/main.json: generate from infra/main.bicep.
- backend/openapi/openapi.json: generate with backend/scripts/export_openapi.py.
- backend/build/.
- backend/src/refundflow.egg-info/.
- frontend/.next/ and frontend/out/.
- graphify-out/: update with graphify.

## Graphify

When the user types /graphify, use the installed graphify skill or instructions before doing anything else.
For codebase questions, run graphify query "<question>" first when graphify-out/graph.json exists.
Use graphify path "<A>" "<B>" and graphify explain "<concept>" for focused questions.
Dirty graphify output is not a reason to skip graphify.
After modifying code, run graphify update . from the repository root.

## Review guidelines

Report only problems the change introduces or worsens, with the file, the trigger, the impact, and a suggested fix.
Rank each finding:

- P1: unauthorized access, data exposure, data corruption, wrong refunds or payments, outage, or a broken critical workflow. Fix before merge.
- P2: incorrect behavior or a security weakness under realistic conditions. Fix before merge unless the maintainer accepts it.
- P3: minor edge case or maintainability defect. Does not block the merge.

Check in particular:

- Refund approval and execution still require human authorization; AI output stays a recommendation.
- Authentication and role checks are enforced by the backend on every affected route.
- Claim text and uploaded evidence are treated as untrusted input, including as input to AI prompts.
- Payment, email, and webhook handling stays correct under retries and duplicate delivery.
- Durable orchestrators stay deterministic, with no network, database, Blob, payment, or email calls.
- Secrets, signed URLs, and customer data do not appear in code, logs, tests, or documentation.
- Workflow and infrastructure changes keep least privilege and do not expose credentials or private files.
- Behavior changes have tests, and generated files are updated through their generators.
