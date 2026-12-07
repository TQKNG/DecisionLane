# DecisionLane

DecisionLane is an AI-powered decision support application that brings evidence, policy, and human judgment into a unified workflow, enabling consistent, transparent, and evidence-based business decisions.

<img width="840" height="1260" alt="DecisionLane-LandingPage" src="https://github.com/user-attachments/assets/2c11f644-2c23-4be8-8619-f9082fee4e49" />


## Use Cases
### Current
- Refund Processing Workflow

### Future
- Vendor Onboarding Workflow
- Supply Chain Purchase Order Approval Workflow
- Other Policy-Driven Business Processes


## How It Works

| 1. Case Management | 2. Claim Submission & Processing | 3. AI Assessment & Human Review |
| :---: | :---: | :---: |
| ![Refund Cases](https://github.com/user-attachments/assets/cefa7e64-3ce5-41fa-9887-1f5b1de1471a) | ![New Claim](https://github.com/user-attachments/assets/af6c6a8c-e3bf-4ddd-aa67-5689cf6509a2) | ![Assessment](https://github.com/user-attachments/assets/6caa6dc4-02e2-4145-90cf-949a14be1f71) |
| Manage refund cases, track statuses, and monitor workflow progress. | Submit claims and supporting evidence for automated validation, classification, and policy retrieval. | Review evidence-backed AI recommendations and make informed human decisions. |

> [!IMPORTANT]
> AI provides recommendations only. Refund approval and execution require human authorization.

## High-Level Architecture
DecisionLane follows a layered, Azure-based architecture that separates
document processing, AI-assisted decision intelligence, and human approval,
with governance embedded throughout the workflow.

<img width="5820" height="2708" alt="systemArchitecture" src="https://github.com/user-attachments/assets/dc5f8749-4ddc-4cab-b5c3-848890fd05a6" />

### Assessment agent graph

The refund assessment workflow validates evidence, retrieves policy passages, asks the model for an assessment, and checks the result before returning it to the Durable Functions workflow.
The graph below is generated from [`build_assessment_workflow`](backend/src/refundflow/workflows/assessment.py) using Microsoft Agent Framework's `WorkflowViz(workflow).to_mermaid()`.

```mermaid
flowchart TD
  validate_evidence["validate_evidence (Start)"];
  retrieve_policy["retrieve_policy"];
  assess_claim["assess_claim"];
  guard_assessment["guard_assessment"];
  validate_evidence --> retrieve_policy;
  retrieve_policy --> assess_claim;
  assess_claim --> guard_assessment;
```

Only `assess_claim` invokes the AI agent; the other executors perform input checks, policy retrieval, and output safeguards.
This graph shows executor connections, while validation failures and checks inside each executor are defined in the linked implementation.
Human approval and refund execution remain outside the assessment graph and are coordinated by Durable Functions.

## Technology Stack
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Azure](https://img.shields.io/badge/Microsoft_Azure-0078D4?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js, React, TypeScript, Tailwind CSS, Redux Toolkit |
| Backend | Python, FastAPI, Pydantic |
| Agentic AI | Microsoft Agent Framework, Microsoft Foundry |
| Workflow | Azure Durable Functions |
| Document Intelligence | Azure AI Document Intelligence, Azure AI Content Understanding |
| Data & Retrieval | Azure Cosmos DB, Azure AI Search, Azure Blob Storage, Queue Storage |
| Security | Microsoft Entra ID, Key Vault, Managed Identity, Content Safety, Defender for Storage |
| Integrations | Stripe, Azure Communication Services |
| Cloud & DevOps | Azure Container Apps, Static Web Apps, Azure Bicep, Docker, GitHub Actions, Azure Container Registry |
| Observability & Quality | Application Insights, OpenTelemetry, Pytest, Vitest, Foundry Evaluation |

## Repository layout
| Path | Purpose |
| --- | --- |
| `backend/api/` | FastAPI application and HTTP routes |
| `backend/function_app.py` | Durable Functions orchestration and activities |
| `backend/src/refundflow/` | Domain rules, repositories, services, and workflows |
| `backend/tests/` | Backend tests |
| `frontend/` | Next.js application |
| `infra/` | Azure infrastructure and deployment parameters |
| `evals/` | Local and Foundry evaluation assets |
| `GUIDE.md` | Detailed build and deployment guide |

## Getting Started

### Prerequisites

| Tool | Version |
| --- | --- |
| [Python](https://www.python.org/downloads/) | 3.11 |
| [Node.js](https://nodejs.org/) | 22 |
| [pnpm](https://pnpm.io/installation) | 11.21.0 |
| [Azure Functions Core Tools](https://learn.microsoft.com/en-us/azure/azure-functions/functions-run-local) | v4 |

### 1. Clone the Repository

```bash
git clone https://github.com/TQKNG/DecisionLane.git
cd DecisionLane
```

### 2. Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python3.11 -m venv .venv
source .venv/bin/activate

# Install dependencies
python -m pip install --pre -e '.[dev]'

# Configure environment variables
cp .env.example .env
```

Configure the required environment variables before starting the API.

```bash
uvicorn api.main:app --reload --port 8000
```

### 3. Workflow Setup

Open a separate terminal from the repository root.

```bash
cd backend
source .venv/bin/activate

# Configure local settings
cp local.settings.example.json local.settings.json
```

Update the required Azure Functions settings, then start the workflow host.

```bash
func start --port 7071
```

### 4. Frontend Setup

Open a separate terminal from the repository root.

```bash
cd frontend

# Install dependencies
pnpm install --frozen-lockfile
```

Configure the `NEXT_PUBLIC_` variables as described in the [Frontend README](frontend/README.md).

```bash
pnpm dev
```

### Local Service Endpoints

| Service | URL |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |
| Durable Functions | http://localhost:7071 |

> [!NOTE]
> The API can run without cloud credentials. Full claim processing requires configured [Microsoft Azure](https://azure.microsoft.com/) and [Stripe](https://stripe.com/) services. 

## Testing & Code Quality
### Backend
Run from `backend/` with the virtual environment activated.

```bash
ruff check .
mypy src api
python -m scripts.export_openapi --check
pytest --cov=refundflow --cov-report=term-missing --cov-fail-under=80
```

### Frontend
Run from `frontend/`.

```bash
pnpm lint
pnpm typecheck
pnpm build
```


## CI/CD and Deployment

![CI](https://github.com/TQKNG/DecisionLane/actions/workflows/ci.yml/badge.svg)
![Application Deployment](https://github.com/TQKNG/DecisionLane/actions/workflows/deploy-dev.yml/badge.svg)
![AI Evaluation](https://github.com/TQKNG/DecisionLane/actions/workflows/evaluate.yml/badge.svg)

DecisionLane uses GitHub Actions to automate code validation,
Azure infrastructure provisioning, application deployment,
and AI quality evaluation.

| Workflow | Trigger |
| --- | --- |
| [Continuous Integration](.github/workflows/ci.yml) | Pull request / Push |
| [Infrastructure Deployment](.github/workflows/deploy-infra-dev.yml) | Manual |
| [Application Deployment](.github/workflows/deploy-dev.yml) | Manual |
| [AI Evaluation](.github/workflows/evaluate.yml) | Weekly / Manual |

Infrastructure is provisioned using Azure Bicep, with deployment
authentication through Azure OIDC and runtime secrets managed
by Azure Key Vault.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a change.

## Code of Conduct

The [Code of Conduct](CODE_OF_CONDUCT.md) describes participation
expectations and maintainer contact details.

## Release Management

The release process, including how the changelog is generated,
is described in [RELEASING.md](RELEASING.md).

## License

Licensing terms are in [LICENSE](LICENSE).
