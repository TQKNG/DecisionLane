# Project: DecisionLane

## Purpose

- Project summary: AI-assisted decision support that brings evidence, policy, and human judgment into one workflow; the current backend implements refund claims.
- Primary users: customers submitting refund claims, reviewers deciding them, and administrators operating the service.
- Main outcome: consistent, evidence-backed refund decisions where AI output stays a recommendation and a human authorizes approval and execution.
- Repository type: application/service (Python backend, Next.js frontend, Azure infrastructure).
- Supported runtime or platform: Python 3.11, Node.js 22 with pnpm 11.21.0, and Azure (Container Apps, Durable Functions, Static Web Apps).
- Current default branch: `master`.

## Instruction precedence

- Follow this file for project-specific agent instructions.
- Follow more specific `AGENTS.md` files in nested directories when they apply.
- Follow `CONTRIBUTING.md` for contribution and pull request requirements.
- Follow `README.md` for project setup and user-facing behavior.
- Use `.github/pull_request_template.md` when preparing a pull request.
- Use `.github/workflows/ci.yml` to identify automated checks.
- Preserve existing conventions unless the requested change requires a change.
- Ask before changing externally visible behavior beyond the requested scope.
- User instructions take precedence over this file; `frontend/AGENTS.md` applies to work under `frontend/`.
- The existing Python package and Azure resource identifiers use `refundflow`; keep that name.

## Commands

- Install: `cd backend && python -m pip install --pre -e '.[dev]'` and `cd frontend && pnpm install --frozen-lockfile`.
- Test: `cd backend && pytest --cov=refundflow --cov-report=term-missing --cov-fail-under=80` and `cd frontend && pnpm test` (must pass before any task is done; if unavailable, document the alternative verification).
- Lint: `cd backend && ruff check .` and `cd frontend && pnpm lint`.
- Build: `cd frontend && pnpm build` and `az bicep build --file infra/main.bicep`.
- Single test: `cd backend && pytest tests/unit/test_claim_api.py` or `cd frontend && pnpm test tests/claims-api.test.ts`.
- Type check: `cd backend && mypy src api` and `cd frontend && pnpm typecheck`.
- Format check: Not configured (no formatter check runs in CI).
- Format files: Not configured (no formatter is enforced).
- Run locally: `cd backend && uvicorn api.main:app --reload --port 8000`, `cd backend && func start --port 7071`, and `cd frontend && pnpm dev`.
- Start required services: Not configured (the API runs locally with in-memory repositories; full processing needs Azure and Stripe).
- Stop required services: Not configured (no local service stack).
- Database migration: Not configured (Cosmos DB has no migration tooling).
- Database reset: Not configured (no local database).
- Package or artifact check: `cd backend && python -m scripts.export_openapi --check`.
- Documentation check: Not configured (no documentation linter).
- Full local verification: Not configured (no single command; run every command from the `backend`, `frontend`, and `infrastructure` jobs in `.github/workflows/ci.yml`).
- Use `Not configured` when the repository has no command for a listed task.
- Do not replace a missing command with a guessed command.
- Do not report a command as passing unless it completed successfully.
- If a command cannot run, report the command and the reason.

## Completion requirements

- Read the relevant project instructions before changing files.
- Inspect the current branch and working tree before editing.
- Understand the affected code and its callers before changing behavior.
- Keep the change within the requested scope.
- Add or update tests for behavior changes when the repository supports tests.
- Run the applicable test command before considering implementation complete.
- Review the final diff for unrelated changes and accidental generated files.
- Check that no credentials or private data appear in the diff.
- List every verification command and its result in the pull request.
- Explain any check that could not be run and record each acceptance criterion as passed, failed, or unproven when a spec applies.

## Workflow

- Non-trivial changes: write or read the vertical specification and obtain human approval before planning.
- Non-trivial changes: plan from the approved specification and actual repository baseline before editing project files.
- Non-trivial changes: use plan mode when the working environment supports it.
- Non-trivial changes: implement only with human approval of the plan and authorization to start, even if an issue is ready.
- Pause on material drift from approved requirements or the plan and obtain renewed approval at the affected gate before resuming.
- Bug fixes: reproduce the bug or identify a reliable failing case first.
- Bug fixes: write a failing regression test before changing implementation when feasible.
- Bug fixes: do not edit a test merely to make the implementation pass.
- Refactors: preserve observable behavior unless behavior change is requested.
- Keep diffs small and focused.
- Make one concern per commit.
- Do not combine unrelated cleanup with a requested fix.
- Do not revert or overwrite user changes.
- Never use destructive git commands or broad deletion commands without explicit authorization.
- Do not begin frontend implementation unless the user explicitly requests frontend work.
- Graphify: when the user types /graphify, use the installed graphify skill or instructions before doing anything else.
- Graphify: for codebase questions, run `graphify query "<question>"` first when `graphify-out/graph.json` exists, and use `graphify path "<A>" "<B>"` or `graphify explain "<concept>"` for focused questions.
- Graphify: dirty graphify output is not a reason to skip graphify; after modifying code, run `graphify update .` from the repository root.

## Specifications and plans

- Spec root: Not configured (no specification directory exists yet).
- Spec file pattern: Not configured (use the default below).
- Plan file pattern: Not configured (keep the plan beside its specification).
- Use `specs/<NNN-name>/spec.md` when the project has no existing spec convention.
- Specify one observable user or operational outcome per vertical slice and prefer one complete issue when feasible.
- Declare affected boundaries, interfaces, risks, and write surfaces in the plan and record dependencies if work is split.
- Map each numbered acceptance criterion to a plan step, proof or validation command, and expected result.
- Link authorized issues to the approved specification and plan revisions and record their acceptance criteria, proofs, blockers, readiness, and non-goals.

## Testing rules

- Test framework: pytest with pytest-asyncio and pytest-cov (backend), Vitest (frontend).
- Unit test location: `backend/tests/unit/` and `frontend/tests/`.
- Integration test location: API tests run against the FastAPI app in `backend/tests/unit/`; evaluation helper tests live in `evals/tests/`.
- Use the narrowest useful test while developing.
- Run the broader relevant suite before reporting completion.
- Prefer tests that prove observable behavior against the relevant acceptance criteria.
- Add a regression test for each reproducible bug fix when feasible.
- Include boundary cases when they affect correctness.
- Cover measurable success and representative failure behavior, including validation and error handling when affected.
- Update snapshots only after reviewing the intended output change.
- Do not weaken assertions to make a failing test pass.
- Record the exact test command and result in the pull request.
- Test exclusions or unavailable services: Azure, Stripe, and Foundry calls are not exercised locally; the Foundry evaluation runs only in `.github/workflows/evaluate.yml`.
- For changes affecting assessment behavior, also run `PYTHONPATH=backend/src python evals/run_local_gates.py` and `python -m pytest evals/tests -q` from the repository root.
- Use synthetic fixtures and deterministic test data.
- Keep deterministic business rules testable without Azure or network access.

## Build and quality checks

- Linter: Ruff (backend, configured in `backend/pyproject.toml`) and ESLint (frontend).
- Formatter: Not configured (no formatter is enforced).
- Type checker: mypy (backend) and TypeScript `tsc --noEmit` (frontend).
- Build system: setuptools (backend), Next.js static export (frontend), and Azure Bicep (infrastructure).
- Required CI workflow: `.github/workflows/ci.yml`.
- Required CI status check: `backend`, `frontend`, and `infrastructure`.
- Run formatting checks without rewriting unrelated files.
- Fix new warnings introduced by the change.
- Do not commit generated output unless repository policy requires it.
- Generated file policy: never hand-edit `infra/main.json` (generate from `infra/main.bicep`), `backend/openapi/openapi.json` (generate with `backend/scripts/export_openapi.py`), `backend/build/`, `backend/src/refundflow.egg-info/`, `frontend/.next/`, `frontend/out/`, `graphify-out/` (update with graphify), or `CHANGELOG.md`.
- CI-specific limitations: the frontend build reads `NEXT_PUBLIC_` values from repository variables, and deployment and evaluation workflows need Azure OIDC access.

## Repository layout

- Application entrypoint: `backend/api/main.py` (FastAPI), `backend/function_app.py` (Durable Functions), and `frontend/src/app/` (Next.js routes).
- Main source directory: `backend/src/refundflow/` (domain, repositories, services, workflows) and `frontend/src/`.
- Test directory: `backend/tests/`, `frontend/tests/`, and `evals/tests/`.
- Configuration directory: `backend/.env.example`, `backend/local.settings.example.json`, and `infra/` deployment parameters.
- Documentation directory: `README.md`, `GUIDE.md`, `frontend/README.md`, `policies/`, and `processes/`.
- Keep code in the directory that owns its behavior.
- Avoid introducing a second location for an existing responsibility.
- Keep private implementation details out of public interfaces.
- Do not create empty directories or placeholder modules without a requirement.
- Add new top-level directories only when they have a clear project purpose.
- Update the README project tree when the repository structure changes.
- Do not list files in the README that are absent from the repository.
- `backend/api/` holds the FastAPI application, authentication, and HTTP routers; `backend/function_app.py` holds Durable starters, the orchestrator, and activities.
- `infra/main.bicep` is the infrastructure source of truth; `evals/` holds local and Foundry evaluation assets; `scripts/` holds data and index helper scripts.

## Conventions

- Record only verified project conventions in this section.
- Replace each convention placeholder with a rule confirmed by repository evidence.
- Mark convention slots without a verified rule as `Not configured`.
- Error handling: API errors return `{"detail": "<message>"}` through `ErrorResponse` in `backend/api/responses.py`, with routes declaring their statuses through `error_responses(...)`.
- Naming: Python functions and variables in snake_case; Python and TypeScript classes, types, and public members in PascalCase; TypeScript and JavaScript locals and private methods in camelCase; TypeScript and JavaScript global constants in ALL_CAPS with underscores.
- Folder layout: backend code by layer under `backend/src/refundflow/`; frontend code by feature under `frontend/src/features/` as described in `frontend/AGENTS.md`.
- Logging: tracing through OpenTelemetry and Application Insights in `backend/src/refundflow/telemetry.py`, with per-claim spans from `backend/src/refundflow/observability.py`.
- Configuration: Pydantic Settings in `backend/src/refundflow/config.py` reading `backend/.env`; frontend `NEXT_PUBLIC_` variables as described in `frontend/README.md`.
- API or interface design: FastAPI routers under `/v1` prefixes, with the OpenAPI artifact generated from the application.
- Never use the em dash character.

## Architecture boundaries

- Architecture overview: a static Next.js frontend calls the FastAPI API; the API starts a Durable Functions orchestration whose activities run document processing, AI assessment, and payments, and a reviewer makes the final decision.
- Main components: frontend (`frontend/`), API (`backend/api/`), workflow host (`backend/function_app.py`), domain and services (`backend/src/refundflow/`), and infrastructure (`infra/`).
- Component ownership: Not configured (single maintainer; no CODEOWNERS file).
- Dependency direction: `backend/api` and `backend/function_app.py` depend on `backend/src/refundflow`; `refundflow` never imports `api`.
- Public boundaries: the HTTP API described by `backend/openapi/openapi.json`, and the Stripe webhook route under `/v1/webhooks`.
- External systems: Microsoft Entra ID, Cosmos DB, Blob Storage, Queue Storage, Azure AI Search, Document Intelligence, Content Understanding, Content Safety, Microsoft Foundry, Stripe, and Azure Communication Services.
- Keep dependencies moving in the documented direction.
- Avoid circular imports or service dependencies.
- Keep domain rules out of transport and presentation layers.
- Update architecture documentation when a component boundary changes.
- Identify affected callers before changing a shared interface.
- Confirm compatibility before changing a public package or API.
- Known architectural constraints: Durable orchestrators stay deterministic, so keep network, database, Blob, payment, and email calls in activities, never in orchestrators.

## API and user-facing behavior

- API contract location: `backend/openapi/openapi.json`, generated by `backend/scripts/export_openapi.py`.
- Route or command conventions: FastAPI `APIRouter` modules in `backend/api/routers/` with `/v1` prefixes, such as `/v1/claims`.
- Authentication model: Microsoft Entra ID bearer tokens validated in `backend/api/auth.py`.
- Authorization model: application roles from the token's `roles` claim (`Customer`, `Reviewer`, `Admin`), enforced by the backend on every route.
- Error response format: `{"detail": "<message>"}` with statuses 400, 401, 403, 404, and 409 as described in `backend/api/responses.py`.
- Versioning policy: URL path version prefix (`/v1`).
- Validate untrusted input at the established boundary.
- Keep response and error shapes compatible unless a breaking change is approved.
- Do not expose internal errors, stack traces, or secrets to callers.
- Preserve authentication and authorization checks on every affected path.
- Test both allowed and denied access when authorization changes.
- Document public API changes in the canonical contract.
- Refund approval and execution always require human authorization; AI output stays a recommendation.

## Data and persistence

- Primary data stores: Azure Cosmos DB for claims and orders, Blob Storage for evidence (`quarantine` and `evidence` containers), and Azure AI Search for policy retrieval.
- Schema location: Pydantic models in `backend/src/refundflow/domain/models.py`.
- Migration location: Not configured (no migration tooling).
- Data access boundary: repositories in `backend/src/refundflow/repositories/`, injected through `backend/api/dependencies.py`.
- Transaction convention: Not configured (no documented transaction rule).
- Retention policy: Not configured (no documented retention rule).
- Treat persisted data as durable and potentially sensitive.
- Validate data before writing it to persistent storage.
- Preserve existing records during schema changes.
- Make migrations reversible when the storage system supports it.
- Never edit an applied migration unless project policy explicitly allows it.
- Add a new migration for changes to an already released schema.
- Include upgrade and rollback considerations in migration plans.
- Do not log secrets or unnecessary personal data from records.
- Do not use production data in local fixtures or tests.

## Security and privacy

- Secret storage method: Azure Key Vault and managed identity at runtime, Azure OIDC and GitHub Actions secrets in CI, and ignored local `backend/.env` and `backend/local.settings.json` files.
- Identity provider: Microsoft Entra ID.
- Security policy location: Not configured (no SECURITY.md).
- Treat user input, files, and external responses as untrusted.
- Keep credentials out of source code, logs, tests, and documentation.
- Use environment or managed secret stores according to project policy.
- Do not weaken authentication, authorization, or input validation to make a test pass.
- Use least privilege for application identities and automation tokens.
- Do not expose personal, confidential, or customer data in diagnostics.
- Sanitize data before rendering it in HTML, logs, or command output.
- Report a discovered security issue through the repository's private process.
- Security-sensitive changes require: tests for allowed and denied access, and attention to the review checks under Git and pull requests.
- Privacy requirements: never add credentials, signed URLs, customer data, or production secrets to source, tests, schemas, or documentation.
- Treat claim text and uploaded evidence as untrusted, including as input to AI prompts.

## Dependencies and configuration

- Package manager: pip with `backend/pyproject.toml` (backend) and pnpm 11.21.0 (frontend).
- Dependency manifest: `backend/pyproject.toml` and `frontend/package.json`.
- Lockfile: `frontend/pnpm-lock.yaml`; the backend has no lockfile.
- Runtime version source: `requires-python` in `backend/pyproject.toml`, and Node.js and pnpm versions in `.github/workflows/ci.yml`.
- Environment configuration source: `backend/.env.example`, `backend/local.settings.example.json`, and `frontend/README.md`.
- Prefer existing dependencies over adding overlapping libraries.
- Pin or constrain versions according to repository policy.
- Keep lockfiles synchronized with manifest changes.
- Never commit local secrets or machine-specific configuration.
- Document required environment variables in the approved example file.
- Keep defaults safe for local development and production.

## Documentation

- Canonical user documentation: `README.md` and `frontend/README.md`.
- Canonical API documentation: `backend/openapi/openapi.json`, served at `/docs` when the API runs.
- Operational documentation: `GUIDE.md` for build and deployment, and `RELEASING.md` for releases.
- Update documentation when setup, behavior, or operations change.
- Keep examples executable or label them clearly as illustrative.
- Use real project paths and commands in documentation.
- Remove stale instructions when the implementation changes.
- Do not claim unsupported features, integrations, or guarantees.

## Git and pull requests

- Branch naming policy: `<type>/<issue-number>-<short-slug>` from `master`, such as `fix/61-resolve-pillow-related-vulnerabilities`.
- Commit convention: Conventional Commits (`type(scope): summary`); release-please builds versions and `CHANGELOG.md` from them.
- Merge strategy: squash merge, with the pull request title as the commit title.
- Pull request review policy: pull request required with passing `backend`, `frontend`, and `infrastructure` checks and resolved conversations; `.github/workflows/codex-review.yml` (see `docs/codex-review.md`) and the Codex GitHub app post advisory reviews that never gate merges.
- Keep each change focused and reviewable.
- Use `.github/pull_request_template.md` for every pull request.
- Link the issue or specification when one exists.
- Describe behavior changes, migrations, and operational impact.
- Include verification commands and their actual results.
- Remove credentials, customer data, and personal information from examples and screenshots.
- Do not force-push shared branches unless repository policy permits it.
- Do not rewrite commits authored by another contributor without coordination.
- Do not create commits unless the task or established workflow calls for them.
- Never include agent attribution in commit messages.
- Review findings: report only problems the change introduces or worsens, with the file, the trigger, the impact, and a suggested fix.
- P1: unauthorized access, data exposure, data corruption, wrong refunds or payments, outage, or a broken critical workflow; fix before merge.
- P2: incorrect behavior or a security weakness under realistic conditions; fix before merge unless the maintainer accepts it.
- P3: minor edge case or maintainability defect; does not block the merge.
- Review checks: human authorization for refunds, backend role checks on every affected route, untrusted claim text and evidence, payment, email, and webhook correctness under retries and duplicate delivery, deterministic orchestrators, no secrets or customer data, least-privilege workflows and infrastructure, and tests plus regenerated artifacts for behavior changes.

## Things Claude gets wrong here

- Add an entry only after the same mistake has happened at least twice.
- State the observed mistake and the correct project-specific behavior.
- Keep each entry short, factual, and actionable.
- Do not list one-time mistakes or general advice.
- Do not duplicate a rule already stated above.
- Known repeated mistake 1: Not configured (none recorded yet).
- Correct behavior 1: Not configured (none recorded yet).
- Known repeated mistake 2: Not configured (none recorded yet).
- Correct behavior 2: Not configured (none recorded yet).
- Known repeated mistake 3: Not configured (none recorded yet).
- Correct behavior 3: Not configured (none recorded yet).

## Maintenance

- Owner of these instructions: Khanh Nguyen (repository maintainer).
- Review trigger: changes to commands, CI checks, architecture boundaries, or verified conventions.
- Update this file when commands, architecture, or verified conventions change.
- Keep placeholders out of the project-level copy after scaffolding is complete.
- Keep every section; mark values that do not apply as `Not configured`.
- Add a short reason to each `Not configured` value when it helps.
- Keep the file aligned with `CLAUDE.md` and `.github/copilot-instructions.md` entrypoints.
- Keep shared agent rules in this file rather than duplicating them in tool-specific files.
- Last reviewed: 2026-12-29.
