
<div align="center">

<img src="./banner.png" width="100%" alt="Talsko AI Recruitment Platform"/>

# TALSKO

### Intelligent Recruitment. Connected Expertise.

An open-source, self-hostable AI recruitment and expert matchmaking platform built to unify talent discovery, screening, hiring and professional engagements.

<br/>

<img src="https://img.shields.io/badge/DEVELOPMENT-13_MONTHS-192e2a?style=for-the-badge&logo=github&logoColor=efb786"/>
<img src="https://img.shields.io/badge/EDITION-FINAL-267D8D?style=for-the-badge"/>
<img src="https://img.shields.io/badge/LICENSE-MIT-65B8AD?style=for-the-badge"/>
<img src="https://img.shields.io/badge/OPEN_SOURCE-YES-FFB86B?style=for-the-badge"/>

<br/>

<img src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs"/>
<img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react"/>
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white"/>
<img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white"/>
<img src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma"/>
<img src="https://img.shields.io/badge/OpenAI-Optional-412991?style=flat-square&logo=openai"/>

<br/><br/>

[Quick Start](#quick-start) ·
[Features](#core-capabilities) ·
[Architecture](#system-architecture) ·
[Documentation](#technical-documentation) ·
[Development](#development-history) ·
[Report Issue](https://github.com/adarsharyamaan15/ai-recruitment-dashboard/issues)

<br/>

Designed and developed by **[Adarsh Aryamaan](https://github.com/adarsharyamaan15)**

</div>

---

## > SYSTEM.OVERVIEW

Talsko is the culmination of 13 months of independent software development, experimentation and engineering.

Originally developed as a commercial recruitment product, Talsko brings together AI-assisted talent discovery, structured expert vetting, conversational screening, job aggregation and complete engagement management within a unified platform.

Instead of treating recruitment as a collection of disconnected tools, Talsko connects the entire lifecycle: from discovering the right expert to managing the work that follows.

This repository represents the final open-source edition of the project, released under the MIT License with synthetic demonstration data and independently configurable infrastructure.

<div align="center">

<table>
<tr>
<td align="center" width="25%">
<h2>13</h2>
Months of Development
</td>
<td align="center" width="25%">
<h2>441</h2>
Original Git Commits
</td>
<td align="center" width="25%">
<h2>205</h2>
API Route Handlers
</td>
<td align="center" width="25%">
<h2>3</h2>
Role-Based Dashboards
</td>
</tr>
<tr>
<td align="center">
<h2>117</h2>
Active Development Days
</td>
<td align="center">
<h2>4</h2>
Remote Job Sources
</td>
<td align="center">
<h2>1</h2>
Independent Developer
</td>
<td align="center">
<h2>MIT</h2>
Open Source
</td>
</tr>
</table>

</div>

---

## > THE.PROBLEM

Hiring specialised expertise is unnecessarily fragmented.

Traditional job boards produce long lists of unvetted applicants. Screening is repetitive, matching is often superficial, and the actual work that follows is scattered across messaging applications, spreadsheets, contracts and payment systems.

Talsko was built to explore a different approach:

- Translate natural-language requirements into structured hiring criteria.
- Discover relevant experts using hybrid intelligent matching.
- Standardise screening and expert verification.
- Connect recruitment with the complete engagement lifecycle.
- Reduce dependency on disconnected external tools.

---

## Core Capabilities

<table>
<tr>
<td width="50%" valign="top">

### 01 / AI Talent Matching

Hybrid matchmaking combining deterministic filtering, profile scoring and optional OpenAI-powered ranking.

Includes saved sessions, conversational refinement, query insights and individual match explanations.

</td>
<td width="50%" valign="top">

### 02 / Intelligent Screening

AI-powered conversational interviews with text and voice interaction, speech recognition, voice synthesis, relevance checks and cheating guardrails.

Interview summaries support the expert review process.

</td>
</tr>
<tr>
<td valign="top">

### 03 / Expert Vetting

Structured multi-step applications covering expertise, availability, rates, engagement preferences, professional links and CV uploads.

Includes administrative approval and AI-assisted CV parsing.

</td>
<td valign="top">

### 04 / Remote Job Aggregation

A unified jobs hub combining internal job postings with external remote opportunities from Remotive, Jobicy, Arbeitnow and Remote OK.

</td>
</tr>
<tr>
<td valign="top">

### 05 / Engagement Management

Project proposals, counter-offers, contracts, real-time conversations, file sharing, timesheets, worksheets, deliverables and feedback.

</td>
<td valign="top">

### 06 / Financial Infrastructure

Optional Razorpay integration supporting security deposits, held funds, payments, expert payouts, platform fees and Indian tax calculations.

</td>
</tr>
<tr>
<td valign="top">

### 07 / Role-Based Workspaces

Three independent dashboards designed around the workflows of clients, experts and administrators.

Each workspace has dedicated functionality and access controls.

</td>
<td valign="top">

### 08 / Self-Hosted Architecture

Run the core platform locally with PostgreSQL.

AI, email, real-time messaging and payment integrations are independently configurable and optional.

</td>
</tr>
</table>

---

## > APPLICATION.WORKSPACES

### Client Dashboard

`/consumer-dashboard`

| Module | Functionality |
| --- | --- |
| AI Matchmaking | Natural-language expert discovery and ranked recommendations |
| Expert Directory | Browse, search and save approved experts |
| Job Management | Draft, review, publish and close job postings |
| Applications | Review applications to client-posted roles |
| Proposals | Send offers, negotiate and accept engagements |
| Messaging | Conversations and file sharing |
| Work Management | Timesheets, worksheets, deliverables and extensions |
| Payments | Payment history and engagement payments |
| Support | Notifications, support tickets and reviews |

### Expert Dashboard

`/provider-dashboard`

| Module | Functionality |
| --- | --- |
| Expert Profile | Professional information, expertise and availability |
| Vetting | Structured three-step expert application |
| AI Interview | Conversational text and voice screening |
| CV Processing | Admin-triggered AI-assisted profile extraction |
| Jobs Hub | Internal and aggregated remote opportunities |
| Engagements | Manage active professional projects |
| Work Tracking | Timesheets, worksheets and deliverables |
| Calendar | Availability management |
| Earnings | Payment records, payouts and referrals |

### Administration Dashboard

`/admin-dashboard`

| Module | Functionality |
| --- | --- |
| Expert Approvals | Approve, reject, archive and review profiles |
| User Management | Oversee clients, experts and accounts |
| Project Management | Monitor platform engagements |
| Job Administration | Oversee job listings and activity |
| Analytics | Landing-search analytics and CSV exports |
| Email Centre | Templates, broadcasts and blacklist management |
| Financial Oversight | Payment administration |
| Support | Support requests and admin-initiated conversations |

---

## > INTELLIGENCE.ENGINE

### Hybrid AI Matchmaking

Talsko does not rely exclusively on a language model to discover suitable experts.

The matching system combines structured profile data, deterministic scoring and optional language-model intelligence.

```mermaid
flowchart TD
    A["Natural Language Project Brief"] --> B["Requirement Processing"]
    B --> C["Approved Expert Database"]
    C --> D["Deterministic Filtering"]
    D --> E["Profile Scoring"]
    E --> F{"OpenAI Configured?"}
    F -->|Yes| G["AI Ranking and Explanations"]
    F -->|No| H["Deterministic Ranking"]
    G --> I["Ranked Expert Shortlist"]
    H --> I
    I --> J["Conversational Refinement"]
    J --> B

    classDef core fill:#192e2a,stroke:#65b8ad,color:#ffffff
    classDef accent fill:#267d8d,stroke:#65b8ad,color:#ffffff
    class A,B,C,D,E,H,J core
    class F,G,I accent
```

The matching workspace supports:

- Natural-language project descriptions.
- Structured requirement interpretation.
- Approved expert filtering.
- Profile relevance scoring.
- AI-assisted ranking and explanations.
- Saved matchmaking sessions.
- Follow-up conversational refinement.
- Query insights and pricing summaries.

The deterministic matching engine remains functional without an OpenAI API key.

### AI Screening Pipeline

```mermaid
flowchart LR
    A["Expert Application"] --> B["Profile and CV"]
    B --> C["AI Interview"]
    C --> D["Text or Voice"]
    D --> E["Response Evaluation"]
    E --> F["Interview Summary"]
    F --> G["Administrative Review"]
    G --> H["Approved Expert"]

    classDef node fill:#192e2a,stroke:#65b8ad,color:#ffffff
    class A,B,C,D,E,F,G,H node
```

The screening engine includes question generation, interview state management, relevance checks, off-topic detection, cheating guardrails and structured interview summaries.

Final expert approval remains an administrative decision.

---

## > JOB.AGGREGATION

Talsko integrates multiple public remote job feeds into a unified discovery workspace.

<div align="center">

| Job Source | Integration |
| :---: | :--- |
| [Remotive](https://remotive.com/) | Remote job feed |
| [Jobicy](https://jobicy.com/) | Remote job feed |
| [Arbeitnow](https://www.arbeitnow.com/) | Job listings API |
| [Remote OK](https://remoteok.com/) | Remote job feed |
| Talsko | Internal client-posted jobs |

</div>

```mermaid
flowchart LR
    A["Remotive"] --> E["Job Aggregator"]
    B["Jobicy"] --> E
    C["Arbeitnow"] --> E
    D["Remote OK"] --> E
    E --> F["PostgreSQL"]
    G["Internal Job Postings"] --> F
    F --> H["Unified Jobs Hub"]

    classDef node fill:#192e2a,stroke:#65b8ad,color:#ffffff
    class A,B,C,D,E,F,G,H node
```

Job synchronisation can be triggered by an administrator or a configured scheduler.

External listings remain subject to the respective providers' terms and attribution requirements.

---

## System Architecture

Talsko uses a unified Next.js application architecture with PostgreSQL persistence and modular external service integrations.

```mermaid
flowchart TD
    subgraph FRONTEND["APPLICATION LAYER"]
        A["Client Dashboard"]
        B["Expert Dashboard"]
        C["Admin Dashboard"]
        D["Public Website"]
    end

    subgraph SERVER["NEXT.JS SERVER"]
        E["Role-Based Middleware"]
        F["API Route Handlers"]
        G["NextAuth Authentication"]
        H["Matching Engine"]
        I["Interview Engine"]
        J["Job Aggregator"]
        K["Payment Services"]
    end

    L[("PostgreSQL / Prisma")]

    subgraph SERVICES["OPTIONAL INTEGRATIONS"]
        M["OpenAI"]
        N["Resend"]
        O["Pusher"]
        P["Razorpay"]
        Q["Public Job APIs"]
    end

    A & B & C & D --> E
    E --> F
    F --> G & H & I & J & K
    G & H & I & J & K --> L
    F --> L
    H & I -.-> M
    F -.-> N & O
    K -.-> P
    J -.-> Q

    classDef node fill:#192e2a,stroke:#65b8ad,color:#ffffff
    classDef accent fill:#267d8d,stroke:#65b8ad,color:#ffffff
    class A,B,C,D,E,F,G,H,I,J,K,M,N,O,P,Q node
    class L accent
```

### Engineering Principles

- **Modular integrations:** external providers are optional and independently configurable.
- **Graceful degradation:** core matching works without AI credentials.
- **Role-based access:** server-side authorisation separates client, expert and administrative operations.
- **Unified persistence:** Prisma provides the database access layer.
- **Configurable branding:** deployment branding and contact information can be changed through configuration.
- **Self-hostability:** the platform can operate without proprietary hosted infrastructure.

---

## > ENGAGEMENT.LIFECYCLE

```mermaid
sequenceDiagram
    autonumber
    actor Expert
    actor Admin
    actor Client
    participant Talsko
    participant AI as OpenAI (Optional)

    Expert->>Talsko: Register and complete vetting
    opt AI Screening
        Expert->>Talsko: Complete interview
        Talsko->>AI: Process interview responses
    end
    Admin->>Talsko: Review and approve expert
    Client->>Talsko: Describe project requirements
    Talsko->>Talsko: Filter and score experts
    opt AI Ranking
        Talsko->>AI: Rank and explain matches
    end
    Talsko-->>Client: Ranked expert shortlist
    Client->>Expert: Send project proposal
    Expert->>Client: Accept or counter proposal
    loop Active Engagement
        Expert->>Talsko: Submit work and timesheets
        Client->>Talsko: Review and approve
        Talsko->>Talsko: Calculate fees and payouts
    end
    Client->>Talsko: Submit feedback
```

---

## > TECHNOLOGY.INVENTORY

<div align="center">

<img src="https://skillicons.dev/icons?i=nextjs,react,ts,nodejs,postgres,prisma,tailwind,github&perline=8"/>

</div>

<br/>

| Layer | Technologies |
| --- | --- |
| Application | Next.js 15, React 19, TypeScript |
| Interface | Tailwind CSS 3, Radix UI, shadcn/ui |
| Animation | Framer Motion |
| Visualisation | Recharts |
| Icons | Lucide |
| State and Forms | Zustand, React Hook Form, Zod |
| Database | PostgreSQL |
| ORM | Prisma 6 |
| Authentication | NextAuth 4, JWT, bcryptjs |
| Artificial Intelligence | OpenAI Chat Completions |
| Voice Processing | Whisper STT, OpenAI TTS |
| Document Processing | pdf-parse, pdf2json, Mammoth |
| Email | Resend |
| Real-Time Communication | Pusher Channels |
| Payments | Razorpay Orders and Route |
| Testing | Vitest |
| Code Quality | ESLint 9, Prettier |
| CI | GitHub Actions |

---

## Quick Start

> The core application requires no paid API subscriptions. PostgreSQL and Node.js are sufficient to explore the seeded demo and deterministic matching engine.

### Requirements

- Node.js 20.9 or newer
- npm 10 or newer
- PostgreSQL 14 or newer
- Git

### 01 / Clone

```bash
git clone https://github.com/adarsharyamaan15/ai-recruitment-dashboard.git

cd ai-recruitment-dashboard
```

### 02 / Install

```bash
npm ci
```

### 03 / Configure

```bash
cp .env.example .env
```

Generate an authentication secret:

```bash
openssl rand -base64 32
```

Configure the required values in `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/talsko"
NEXTAUTH_SECRET="YOUR_GENERATED_SECRET"
NEXTAUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_DEMO_MODE="true"
```

Create the PostgreSQL database before running migrations.

### 04 / Initialise Database

```bash
npm run db:migrate
npm run db:seed
```

### 05 / Launch

```bash
npm run dev
```

Open:

**http://localhost:3000**

Use the Live Demo menu to explore the client, expert or administrator workspace.

---

## > DEMO.ACCESS

The repository includes a synthetic demonstration dataset with 12 experts, 5 jobs and three demo accounts.

| Role | Demo Account | Entry Point |
| --- | --- | --- |
| Client | `client@demo.test` | `/login` |
| Expert | `expert@demo.test` | `/login` |
| Administrator | `admin@demo.test` | `/login/admin` |

Default demo password:

```text
demo-password
```

With demo mode enabled, the Live Demo menu allows one-click sign-in.

> [!WARNING]
> Demo accounts are intended for isolated demonstration environments only. Disable demo mode and do not seed demo accounts on deployments containing real user data. The demo administrator has full administrative permissions.

### Explore the Application

| Workspace | Route |
| --- | --- |
| AI Matchmaking | `/consumer-dashboard/ai-match` |
| Expert Workspace | `/provider-dashboard` |
| Administration | `/admin-dashboard` |
| Jobs Hub | `/jobs` |
| Expert Walkthrough | `/expert-demo` |
| Platform Walkthrough | `/how-it-works` |

### Example Matchmaking Query

```text
We need a senior platform architect to scale our
Node.js and PostgreSQL payments API on AWS for
enterprise customers, around 100 USD per hour,
for a three-month engagement.
```

The platform returns a ranked expert shortlist. With AI configured, it can additionally generate intelligent ranking and match explanations.

---

## Technical Documentation

The following sections provide configuration, infrastructure and development details for contributors and self-hosted deployments.

<details>
<summary><b>01 / Environment Variables</b></summary>

<br/>

The complete configuration reference is available in [`.env.example`](.env.example).

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection |
| `NEXTAUTH_SECRET` | Yes | Session signing |
| `NEXTAUTH_URL` | Yes | Authentication base URL |
| `NEXT_PUBLIC_APP_URL` | Yes | Public application URL |
| `NEXT_PUBLIC_DEMO_MODE` | No | Enable demo sign-in |
| `OPENAI_API_KEY` | No | AI functionality |
| `TTS_*`, `STT_*` | No | Voice processing configuration |
| `RESEND_API_KEY` | No | Email delivery |
| `EMAIL_FROM` | No | Email sender |
| `PUSHER_*` | No | Real-time communication |
| `NEXT_PUBLIC_PUSHER_*` | No | Browser-side Pusher configuration |
| `RAZORPAY_*` | No | Payment infrastructure |
| `ADMIN_CODE` | No | Administrative self-registration |
| `CRON_SECRET` | No | Scheduled job synchronisation |
| `ALERTS_EMAIL` | No | Operational alerts |
| `META_*` | No | Meta integrations |
| `NEXT_PUBLIC_META_PIXEL_ID` | No | Meta Pixel |
| `NEXT_PUBLIC_EXPERT_ALLOWED_REGIONS` | No | Expert registration regions |
| `PLATFORM_FEE_PERCENT` | No | Platform fee configuration |
| `PLATFORM_FEE_GST_PERCENT` | No | GST calculation |
| `TDS_RATE_PERCENT` | No | TDS calculation |

Never commit production credentials or private environment files.

</details>

<details>
<summary><b>02 / Optional API Integrations</b></summary>

<br/>

| Service | Enables | Behaviour Without Credentials |
| --- | --- | --- |
| OpenAI | AI ranking, CV parsing, screening and voice | Deterministic matching remains available |
| Resend | Verification, password reset and email | Development verification codes appear on screen; production verification and reset are disabled |
| Pusher | Live messages and notifications | Updates appear on refresh or subsequent polling |
| Razorpay | Payments, deposits and payouts | Payment operations are unavailable |

### OpenAI

Create an API key at [platform.openai.com](https://platform.openai.com).

```env
OPENAI_API_KEY="YOUR_KEY"
```

The documented implementation uses `gpt-4o-mini`, `tts-1` and `whisper-1`.

Compatible voice endpoints can be configured through `TTS_URL`, `TTS_NAME`, `STT_URL` and `STT_NAME`.

### Resend

Create an API key at [resend.com](https://resend.com).

```env
RESEND_API_KEY="YOUR_KEY"
EMAIL_FROM="Talsko <no-reply@your-domain.com>"
```

Verify your sending domain before delivering emails to real users.

### Pusher

Create a Channels application at [dashboard.pusher.com](https://dashboard.pusher.com).

```env
PUSHER_APP_ID=""
PUSHER_KEY=""
PUSHER_SECRET=""
PUSHER_CLUSTER=""
NEXT_PUBLIC_PUSHER_KEY=""
NEXT_PUBLIC_PUSHER_CLUSTER=""
```

Never expose the Pusher secret through a public environment variable.

### Razorpay

Configure test-mode credentials at [dashboard.razorpay.com](https://dashboard.razorpay.com).

```env
RAZORPAY_KEY_ID=""
RAZORPAY_KEY_SECRET=""
RAZORPAY_PLATFORM_ACCOUNT_ID=""
```

Razorpay Route activation is required for expert payouts.

Checkout signatures are verified server-side. The webhook secret is reserved for the documented webhook signature helper.

External services may incur usage charges.

</details>

<details>
<summary><b>03 / Database and Migrations</b></summary>

<br/>

```bash
# Apply migrations
npm run db:migrate

# Seed synthetic demo data
npm run db:seed

# Create a development migration
npm run db:migrate:dev -- --name your_change

# Reset the local database
npm run db:reset
```

The public repository uses a consolidated baseline migration under `prisma/migrations/0_init`.

The database schema is defined in `prisma/schema.prisma`.

The seed refuses to run in production unless `ALLOW_PRODUCTION_SEED=true` is explicitly configured.

`SEED_DEMO_PASSWORD` can override the default demo password.

> [!CAUTION]
> The database reset command deletes existing database contents. Only use it against disposable local databases.

</details>

<details>
<summary><b>04 / Development Commands</b></summary>

<br/>

```bash
# Development
npm run dev

# Production build
npm run build

# Production server
npm start

# Linting
npm run lint

# TypeScript checks
npm run typecheck

# Unit tests
npm test

# Formatting checks
npm run format:check
```

CI uses Node.js 22. An `.nvmrc` is included.

Unit tests cover payout calculations, rate normalisation, validation, sanitisation, interview guardrails and security helpers.

Formatting is not currently enforced in CI.

</details>

<details>
<summary><b>05 / API Reference</b></summary>

<br/>

The backend consists of 205 documented Next.js API route handlers.

The following table summarises the major API groups rather than listing every individual endpoint.

| API Group | Responsibility |
| --- | --- |
| `/api/auth/*` | Authentication and verification |
| `/api/consumer/*` | Client dashboard and matching |
| `/api/client/*` | Client operations |
| `/api/provider/*` | Expert profiles and engagements |
| `/api/admin/*` | Administrative operations |
| `/api/ai/*` | AI processing |
| `/api/ai-matchmaking/*` | Matchmaking |
| `/api/interview/*` | AI screening |
| `/api/jobs/*` | Job management and sync |
| `/api/remote-jobs/*` | External job listings |
| `/api/projects/*` | Project management |
| `/api/project-proposals/*` | Proposals and negotiations |
| `/api/deliverables/*` | Work deliverables |
| `/api/timesheet*` | Time tracking |
| `/api/worksheet` | Worksheet management |
| `/api/payments/*` | Payment operations |
| `/api/conversations` | Conversations |
| `/api/messages/*` | Messaging |
| `/api/notifications/*` | Notification management |

Protected endpoints use NextAuth session authentication and return `401` or `403` when access is denied.

There is no separately versioned public API.

### Create Matchmaking Session

```http
POST /api/consumer/ai-match-sessions
Content-Type: application/json

{
  "title": "Scale payments API"
}
```

### Send Matchmaking Message

```http
POST /api/consumer/ai-match-sessions/{sessionId}/message
Content-Type: application/json

{
  "text": "Senior platform architect for Node.js and PostgreSQL"
}
```

The response includes matches, query insights, pricing information and the updated conversation.

See [matching system documentation](docs/ai-matchmaking-system.md) for additional details.

### Synchronise Remote Jobs

```bash
curl -X POST http://localhost:3000/api/jobs/sync \
  -H "Authorization: Bearer $CRON_SECRET"
```

</details>

<details>
<summary><b>06 / Repository Structure</b></summary>

<br/>

```text
ai-recruitment-dashboard/
│
├── app/
│   ├── (auth)/
│   ├── admin-dashboard/
│   ├── consumer-dashboard/
│   ├── provider-dashboard/
│   ├── expert-vetting/
│   ├── interview/
│   └── api/
│
├── components/
│   └── ui/
│
├── lib/
│   ├── brand.ts
│   ├── api-auth.ts
│   ├── simple-hybrid-matchmaking.ts
│   ├── ai-matchmaking.ts
│   ├── interview/
│   ├── jobs/
│   └── services/
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── public/
├── tests/
│   └── unit/
├── docs/
├── assets/
├── .env.example
├── banner.png
├── README.md
└── LICENSE
```

</details>

<details>
<summary><b>07 / External Services and Operating Costs</b></summary>

<br/>

Talsko itself is free and open source.

| Service | Cost Model |
| --- | --- |
| OpenAI | Usage-based AI and audio charges |
| Resend | Free tier and paid plans |
| Pusher | Free sandbox and paid plans |
| Razorpay | Transaction fees |
| Remote Job APIs | Public feeds, subject to provider terms |
| PostgreSQL Hosting | Depends on hosting provider |
| Application Hosting | Depends on deployment provider |

No paid third-party integration is required to explore the core seeded demonstration locally.

</details>

---

## > SECURITY.AND.PRIVACY

The public edition was prepared separately from the original private commercial repository.

According to the release preparation documentation:

- Production secrets were excluded from publication.
- Environment files are ignored except `.env.example`.
- Gitleaks was used to scan the repository before publication.
- Demonstration records are synthetic.
- The original private Git history was not published.

### Application Security

- Password hashing through bcrypt.
- JWT-based authentication.
- Server-side role checks.
- Non-admin account lockout after three failed login attempts.
- Verification codes expire after ten minutes.
- Verification codes are invalidated after five incorrect attempts.
- Production verification endpoints fail closed without an email provider.
- Service worker caching is limited to static assets.

The hidden administrative URL parameter is not an authentication or authorisation boundary.

### Deployment Responsibilities

Operators are responsible for securing their deployment, managing personal data, configuring consent and retention policies, and replacing template legal documents.

When configured, external AI providers may process CV text, interview answers and project briefs.

Report security concerns privately using [SECURITY.md](SECURITY.md).

---

## > KNOWN.LIMITATIONS

This repository represents the final edition of the original project, not a claim of complete production hardening.

<details>
<summary><b>View engineering limitations and deployment considerations</b></summary>

<br/>

- End-to-end dashboard and API tests have not been implemented.
- Email verification is enforced by the signup interface but not by every signup endpoint.
- The public text-to-speech endpoint lacks rate limiting.
- Payments are designed around Razorpay and Indian tax requirements.
- Several dashboard components remain large and would benefit from modularisation.
- The original release documentation records 43 ESLint warnings, primarily related to React hook dependencies.
- Real-time messaging requires Pusher for instant updates.
- Marketing pages contain placeholder content and illustrative figures.
- ESLint uses the legacy Next.js configuration compatibility layer.

Before deploying with real user data, address server-side verification enforcement, rate limiting, demo-account removal and deployment-specific security requirements.

</details>

---

## Development History

<div align="center">

### 13 Months. One Developer. One Complete Platform.

</div>

Talsko was developed independently, beginning with database architecture and evolving into a complete recruitment and professional engagement platform.

The project went through multiple iterations across matchmaking, authentication, vetting, messaging, job discovery, financial infrastructure and administrative tooling.

```mermaid
timeline
    title Talsko Development Journey
    May 2025 : Initial database architecture
    June 2025 : First Git commit
    June - September 2025 : Marketplace development
                          : Expert vetting
                          : Matching and messaging
                          : Timesheets
    October 2025 : Repository recovery
    November 2025 : Razorpay integration
    December 2025 : AI screening interviews
                  : Interview guardrails
    January - March 2026 : Platform refinements
                         : AI matchmaking workspace
    June 2026 : Remote job aggregation
              : Final original development commit
    December 2026 : Open-source preparation
                  : Sanitisation and documentation
```

### Original Engineering Record

| Metric | Value |
| --- | --- |
| Earliest database migration | 23 May 2025 |
| First original Git commit | 5 June 2025 |
| Final original development commit | 4 June 2026 |
| Original commits | 441 |
| Distinct development days | 117 |
| Commits during June to September 2025 | 234 |
| Original authors | 1 |
| API route handlers | 205 |

The overall development effort spans approximately 13 months, including initial work outside the recorded Git history.

The original repository's recorded commit history covers approximately twelve months.

The public repository begins with a clean history because the original private repository contained sensitive commercial information.

---

## > FUTURE.EXTENSIONS

The original Talsko development cycle is complete.

The following areas are potential extensions for independent developers and open-source contributors, rather than promised future releases.

- [ ] Playwright end-to-end testing
- [ ] Server-side email verification enforcement
- [ ] API rate limiting
- [ ] Dashboard component modularisation
- [ ] Additional payment providers
- [ ] Additional email providers
- [ ] Docker Compose deployment
- [ ] In-house candidate pipeline management
- [ ] Internationalisation

---

## > OPEN.SOURCE

Talsko is released to allow developers to explore, learn from, modify and extend the platform.

Contributions, forks and independent deployments are welcome.

Read [CONTRIBUTING.md](CONTRIBUTING.md) for development conventions and contribution guidelines.

- [Report a bug](https://github.com/adarsharyamaan15/ai-recruitment-dashboard/issues)
- [Explore the source](https://github.com/adarsharyamaan15/ai-recruitment-dashboard)
- [Security policy](SECURITY.md)

### License

Released under the [MIT License](LICENSE).

Third-party dependencies retain their respective licences, including the documented LGPL-3.0 libvips binaries associated with `sharp` and the MPL-2.0 `@vercel/analytics` dependency.

---

## > AUTHOR

<div align="center">

<a href="https://github.com/adarsharyamaan15">
<img src="https://github.com/adarsharyamaan15.png" width="90" alt="Adarsh Aryamaan"/>
</a>

### Adarsh Aryamaan

Independent Developer

Artificial Intelligence · Autonomous Systems · Software Engineering

<a href="https://github.com/adarsharyamaan15">
<img src="https://img.shields.io/badge/GitHub-192e2a?style=for-the-badge&logo=github&logoColor=efb786"/>
</a>

<a href="https://www.linkedin.com/in/adarsh-aryamaan">
<img src="https://img.shields.io/badge/LinkedIn-267D8D?style=for-the-badge&logo=linkedin&logoColor=white"/>
</a>

<br/><br/>

<sub>13 MONTHS OF BUILDING, BREAKING, LEARNING AND REBUILDING.</sub>

<br/><br/>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:192e2a,50:267D8D,100:65B8AD&height=120&section=footer" width="100%"/>

</div>
