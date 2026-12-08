# AI Recruitment Dashboard

An open-source, self-hostable platform for matching clients with vetted experts: AI-assisted matchmaking, structured expert vetting, AI screening interviews, a jobs board and a shared engagement workspace, with separate dashboards for clients, experts and administrators.

Designed and built by **[Adarsh Aryamaan](https://github.com/adarsharyamaan15)**.

![AI Recruitment Dashboard](assets/cover.png)

[Quick start](#quick-start) · [Features](#implemented-features) · [Architecture](#system-architecture) · [API keys](#api-keys) · [Installation](#local-installation) · [API](#api-overview) · [Security](#security-and-privacy) · [Roadmap](#roadmap) · [Contributing](#contributing)

## Quick start

You only need Node.js 20.9+ and PostgreSQL. No API keys are required to try it.

```bash
git clone https://github.com/adarsharyamaan15/ai-recruitment-dashboard.git
cd ai-recruitment-dashboard
npm ci
cp .env.example .env        # set DATABASE_URL and NEXTAUTH_SECRET
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000, hover **Live demo** in the navigation bar and pick **Client**, **Expert** or **Admin** to sign in with sample data in one click.

---

## Overview

AI Recruitment Dashboard is a Next.js application backed by PostgreSQL. A client describes the work they need in plain language; the platform ranks approved experts against that brief, explains each match, and then carries the engagement through proposals, chat, timesheets, deliverables and (optionally) payments. Experts apply through a multi-step vetting flow and an optional AI screening interview, and administrators approve profiles and oversee activity from a single console.

The project began as a commercial product and has been rebranded, sanitised and released under the MIT License. Everything runs locally with only PostgreSQL; AI, email, real-time chat and payment providers are optional integrations.

## Problem statement

Hiring specialised, short-term expertise is slow and noisy. Generic job boards return long lists of unvetted profiles, recruiters re-screen the same candidates by hand, and the work that follows (scoping, contracts, time tracking, payouts) is scattered across email and spreadsheets.

This project explores a single workflow that:

- turns an unstructured brief into a structured requirement and a ranked, explained shortlist;
- applies consistent screening (vetting form, AI interview, admin approval) before a profile is shown to clients;
- keeps the engagement itself (proposal, chat, timesheets, deliverables, payments) in the same system as the match.

## Implemented features

Everything listed here exists in the codebase today. Planned work is listed separately under [Roadmap](#roadmap).

**Clients (`/consumer-dashboard`)**
- AI matchmaking workspace with saved sessions, follow-up refinement, query insights and per-expert match reasons (`/consumer-dashboard/ai-match`).
- Browse and search approved experts, save matches, view expert profiles.
- Post jobs (draft, review, publish, close) and review applications.
- Project proposals with counter-offers and acceptance, real-time chat with file sharing.
- Timesheet and worksheet approval, deliverables, extension requests, feedback and reviews.
- Notifications, support tickets, payment history.

**Experts (`/provider-dashboard`)**
- Three-step vetting application: capabilities and sub-specialities, engagement preferences, availability, rates, links and CV upload.
- AI screening interview with text or voice (speech-to-text and text-to-speech), off-topic and cheating guardrails, and a stored summary (`/interview`).
- Admin-triggered CV parsing that pre-fills profile fields.
- Jobs hub combining client-posted roles with remote jobs aggregated from Remotive, Jobicy, Arbeitnow and Remote OK.
- Engagements, timesheets, worksheets, calendar availability, earnings, payouts and referral pages.

**Administrators (`/admin-dashboard`)**
- Approval queue for expert profiles (approve, reject, archive, remind), profile editing and CV management.
- User, client, project, job and payment oversight; landing-search analytics with CSV export.
- Email centre with templates and broadcasts, email blacklist, support queries, admin-initiated chats.

**Platform**
- Role-based authentication (NextAuth credentials, JWT sessions) with email verification codes, password reset, login lockout after repeated failures and blacklist checks.
- Hybrid matching engine: deterministic filtering and scoring over profile data, optionally combined with OpenAI ranking and explanations. Works without an API key.
- Payments through Razorpay (security deposit, timesheet and deliverable payments, held funds, payouts via Razorpay Route, TDS and GST calculations).
- Public marketing pages, sitemap, robots, Open Graph metadata and a web manifest.
- Synthetic demo dataset and a development fallback that shows verification codes on screen when email is not configured.

## Screenshots and demo

The repository ships without screenshots of real user data. To explore the interface:

1. Follow [Local installation](#local-installation), including `npm run db:seed`.
2. Open **Live demo** in the top navigation (or the buttons on `/login`) and choose a role, or sign in with one of the [demo accounts](#demo-accounts). Then visit:
   - `/consumer-dashboard/ai-match` - describe a project and run AI matchmaking.
   - `/admin-dashboard` - approve the pending demo expert.
   - `/provider-dashboard` - the expert workspace.
   - `/jobs` - client-posted and aggregated remote jobs.

Static walkthroughs are also available without signing in at `/expert-demo` and on `/how-it-works`.

## Technology stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 3, Radix UI primitives (shadcn/ui), Framer Motion, Recharts, Lucide icons |
| Forms and state | React Hook Form, Zod, Zustand |
| Data | PostgreSQL, Prisma ORM 6 |
| Auth | NextAuth 4 (credentials provider, JWT sessions), bcryptjs |
| AI (optional) | OpenAI Chat Completions, Whisper speech-to-text, TTS |
| Documents | pdf-parse, pdf2json, Mammoth (DOCX) for CV text extraction |
| Email (optional) | Resend |
| Real-time (optional) | Pusher Channels |
| Payments (optional) | Razorpay Orders and Route |
| Tooling | ESLint 9, Prettier, Vitest, GitHub Actions |

## System architecture

The application is a single Next.js deployment: React Server and Client Components render the three dashboards and public pages, and 205 route handlers under `app/api` implement the backend. Prisma is the only data-access layer. External providers are called from server code only, and each one is optional.

```mermaid
flowchart LR
    subgraph Browser
        UI["Next.js pages<br/>client / expert / admin dashboards"]
        PJS["pusher-js<br/>(optional)"]
    end

    subgraph NextApp["Next.js server"]
        MW["middleware.ts<br/>role-based routing"]
        API["Route handlers<br/>app/api/*"]
        AUTH["NextAuth<br/>JWT sessions"]
        MATCH["Matching engine<br/>lib/simple-hybrid-matchmaking"]
        INT["Interview engine<br/>lib/interview"]
        JOBS["Job aggregator<br/>lib/jobs"]
        PAY["Payments<br/>lib/services"]
    end

    DB[("PostgreSQL<br/>Prisma")]

    subgraph Optional["Optional external services"]
        OAI["OpenAI"]
        RES["Resend"]
        PUS["Pusher Channels"]
        RZP["Razorpay"]
        FEEDS["Public job feeds"]
    end

    UI --> MW --> API
    API --> AUTH
    API --> MATCH & INT & JOBS & PAY
    AUTH --> DB
    MATCH --> DB
    INT --> DB
    JOBS --> DB
    PAY --> DB
    API --> DB
    MATCH -. ranking and reasons .-> OAI
    INT -. questions, STT, TTS .-> OAI
    API -. verification and alerts .-> RES
    API -. events .-> PUS
    PUS -. live updates .-> PJS
    PAY -. orders and payouts .-> RZP
    JOBS -. sync .-> FEEDS
```

Key design points:

- **Optional providers degrade instead of failing.** Without OpenAI the matcher uses its deterministic scores; without Pusher, events are skipped and pages show new data on the next fetch; without Resend, development servers display verification codes on screen (production refuses to issue codes).
- **Authorisation** is enforced in route handlers through `getServerSession` and role checks, with shared helpers in `lib/api-auth.ts`. `middleware.ts` handles redirects between dashboards.
- **Branding and contact details** come from `lib/brand.ts` and environment variables, so a deployment can be renamed without code changes.

## Recruitment workflow

```mermaid
sequenceDiagram
    autonumber
    actor Expert
    actor Admin
    actor Client
    participant App as AI Recruitment Dashboard
    participant AI as OpenAI (optional)

    Expert->>App: Sign up and verify email
    Expert->>App: Complete vetting form and upload CV
    opt Screening interview
        Expert->>App: Answer interview questions (text or voice)
        App->>AI: Generate questions, check relevance, summarise
    end
    Admin->>App: Review profile and approve
    Client->>App: Describe project in AI matchmaking
    App->>App: Filter and score approved experts
    App->>AI: Rank shortlist and explain matches
    App-->>Client: Ranked experts with match reasons
    Client->>App: Save expert, open chat, send proposal
    Expert->>App: Accept or counter the proposal
    loop During the engagement
        Expert->>App: Submit timesheets and deliverables
        Client->>App: Approve work
        App->>App: Calculate fees and payout (Razorpay, optional)
    end
    Client->>App: Leave feedback
```

## Prerequisites

- **Node.js 20.9 or newer** (CI runs on Node 22; an `.nvmrc` is included).
- **npm 10 or newer.** npm 11 blocks dependency install scripts unless they are approved; the required approvals are already recorded in `package.json` under `allowScripts`.
- **PostgreSQL 14 or newer**, running locally or reachable over the network.
- Optional accounts: OpenAI, Resend, Pusher, Razorpay (see [API keys](#api-keys)).

## Local installation

```bash
git clone https://github.com/adarsharyamaan15/ai-recruitment-dashboard.git
cd ai-recruitment-dashboard
npm ci
```

Create the configuration file and set at least `DATABASE_URL` and `NEXTAUTH_SECRET`:

```bash
cp .env.example .env
openssl rand -base64 32   # paste the output into NEXTAUTH_SECRET
```

`.env` is read by both Next.js and the Prisma CLI. You can additionally use `.env.local` for values that only Next.js should see.

## API keys

The app runs fully without any third-party keys. Each key below switches on an extra capability. Put the values in `.env` and restart `npm run dev`.

| Feature | Key(s) | Needed for | Without it |
| --- | --- | --- | --- |
| **AI** | `OPENAI_API_KEY` | Match explanations and AI ranking, brief insights, intake suggestions, CV auto-fill, AI screening interviews (questions, speech-to-text, text-to-speech), landing search classification | Matching still works with deterministic scoring; AI-only screens report that AI is not configured |
| **Email** | `RESEND_API_KEY`, `EMAIL_FROM` | Sign-up verification codes, password reset, approval and rejection emails, admin broadcasts, alerts | In development, codes are shown on screen; in production, verification and password reset are disabled |
| **Real-time** | `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`, `NEXT_PUBLIC_PUSHER_KEY`, `NEXT_PUBLIC_PUSHER_CLUSTER` | Instant chat messages, typing and notification updates | Chat works; new messages appear on refresh or the next poll |
| **Payments** | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_PLATFORM_ACCOUNT_ID` | Security deposit checkout, timesheet and deliverable payments, expert payouts | Payment actions return a "credentials missing" error; everything else works |

### How to get each key

**OpenAI** (pay as you go)
1. Sign in at [platform.openai.com](https://platform.openai.com) and add billing.
2. Open **API keys**, create a secret key, and set `OPENAI_API_KEY`.
3. The code uses `gpt-4o-mini` for most calls, plus `tts-1` and `whisper-1` for voice interviews. `TTS_URL`, `TTS_NAME`, `STT_URL` and `STT_NAME` can point to any OpenAI-compatible endpoint.

**Resend** (free tier available)
1. Create an account at [resend.com](https://resend.com) and open **API Keys** to create a key for `RESEND_API_KEY`.
2. For testing, leave `EMAIL_FROM` empty. The shared `onboarding@resend.dev` sender then delivers only to the address that owns the Resend account.
3. For real users, verify a domain under **Domains** and set `EMAIL_FROM="AI Recruitment Dashboard <no-reply@your-domain.com>"`.

**Pusher Channels** (free sandbox tier)
1. Create a **Channels** app at [dashboard.pusher.com](https://dashboard.pusher.com).
2. From **App Keys**, copy `app_id`, `key`, `secret` and `cluster` into the four `PUSHER_*` variables.
3. Copy `key` and `cluster` again into `NEXT_PUBLIC_PUSHER_KEY` and `NEXT_PUBLIC_PUSHER_CLUSTER`. These two are sent to the browser, so never put the secret there.

**Razorpay** (India; per-transaction fees)
1. Create an account at [dashboard.razorpay.com](https://dashboard.razorpay.com) and switch to **Test Mode**.
2. Under **Account & Settings → API Keys**, generate `RAZORPAY_KEY_ID` (`rzp_test_...`) and `RAZORPAY_KEY_SECRET`.
3. Payments are confirmed by verifying the checkout signature server-side (`POST /api/payments/verify`), so no webhook endpoint is required. `RAZORPAY_WEBHOOK_SECRET` is read only by a signature helper in `lib/services/razorpay.ts` for future webhook handling and can stay empty.
4. Payouts to experts use **Razorpay Route**, which must be activated on your account; `RAZORPAY_PLATFORM_ACCOUNT_ID` is the linked account that receives the platform's share.

**No key required:** remote job listings come from the free public APIs of Remotive, Jobicy, Arbeitnow and Remote OK.

## Environment variables

`.env.example` documents every variable the code reads, grouped by feature, with the behaviour when a value is missing. Summary:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Yes | Signs session tokens |
| `NEXTAUTH_URL`, `NEXT_PUBLIC_APP_URL` | Yes | Public base URL (auth callbacks, email links, metadata) |
| `NEXT_PUBLIC_DEMO_MODE` | No | `true` enables the one-click **Live demo** sign-in for the seeded accounts |
| `ALERTS_EMAIL` | No | Private inbox for operational alerts (never shown on the site) |
| `ADMIN_CODE` | No | Required to self-register an admin account; empty disables it |
| `CRON_SECRET` | No | Bearer token for scheduled `POST /api/jobs/sync` |
| `OPENAI_API_KEY`, `TTS_*`, `STT_*` | No | AI matching explanations, suggestions, CV parsing, interviews |
| `RESEND_API_KEY`, `EMAIL_FROM` | No | Verification codes, approvals, broadcasts |
| `PUSHER_*`, `NEXT_PUBLIC_PUSHER_*` | No | Real-time chat and notifications |
| `RAZORPAY_*`, `PLATFORM_FEE_PERCENT`, `PLATFORM_FEE_GST_PERCENT`, `TDS_RATE_PERCENT` | No | Payments, fees and tax calculation |
| `NEXT_PUBLIC_META_PIXEL_ID`, `META_*` | No | Meta Pixel and Conversions API (production only) |
| `NEXT_PUBLIC_EXPERT_ALLOWED_REGIONS` | No | Restrict the Indian states experts can select |

## Database setup

Apply the schema and load the synthetic demo data:

```bash
npm run db:migrate   # prisma migrate deploy: applies prisma/migrations
npm run db:seed      # creates demo accounts, 12 experts and 5 jobs
```

The migration history starts from a single baseline (`prisma/migrations/0_init`) generated from `prisma/schema.prisma`. When you change the schema, create a new migration with `npm run db:migrate:dev -- --name <change>`. `npm run db:reset` drops and recreates the local database.

### Demo accounts

`npm run db:seed` creates the following accounts. All names, companies and addresses are fictional and use the reserved `.test` domain. The password is `demo-password` unless you set `SEED_DEMO_PASSWORD` before seeding.

| Role | Email | Sign in at |
| --- | --- | --- |
| Admin | `admin@demo.test` | `/login/admin` |
| Client | `client@demo.test` | `/login` |
| Expert | `expert@demo.test` | `/login` |

With `NEXT_PUBLIC_DEMO_MODE="true"` (the default in `.env.example`) you do not need the password at all: the **Live demo** menu in the navigation bar and the buttons on `/login` sign you straight into each account.

The seed refuses to run when `NODE_ENV=production` unless `ALLOW_PRODUCTION_SEED=true` is set. On a public deployment that stores real data, set `NEXT_PUBLIC_DEMO_MODE="false"` and do not seed these accounts: the demo admin has full administrator rights.

## Running the application

```bash
npm run dev          # development server on http://localhost:3000
npm run build        # production build (runs prisma generate first)
npm start            # serve the production build
```

Quality checks:

```bash
npm run lint         # ESLint
npm run typecheck    # TypeScript, no emit
npm test             # Vitest unit tests
npm run format:check # Prettier (formatting is not enforced in CI yet)
```

## Example usage

**Find an expert for a project.** Sign in as the demo client, open **Match** on the dashboard and describe the work, for example:

> We need a senior platform architect to scale our Node.js and PostgreSQL payments API on AWS for enterprise customers, around 100 USD per hour, for three months.

The workspace returns ranked experts with match percentages and reasons. With the demo data and no OpenAI key, the platform architect profile ranks first. Save an expert, start a chat and send a project proposal.

**Approve an expert.** Sign in as the demo admin at `/login/admin`. The pending profile (Daniel Novak) appears in **Pending Approvals**; approving it makes the profile visible in client search.

**Sync remote jobs.** As an admin, or from a scheduler with `CRON_SECRET` set:

```bash
curl -X POST http://localhost:3000/api/jobs/sync -H "Authorization: Bearer $CRON_SECRET"
```

## Project structure

```
.
├── app/                     Next.js App Router
│   ├── (auth)/              Login and sign-up screens (client, expert, admin)
│   ├── admin-dashboard/     Admin console
│   ├── consumer-dashboard/  Client workspace (AI match, jobs, chats, timesheets, payments)
│   ├── provider-dashboard/  Expert workspace (engagements, jobs, earnings, settings)
│   ├── expert-vetting/      Multi-step expert application
│   ├── interview/           AI screening interview
│   ├── api/                 Route handlers (205 endpoints)
│   └── ...                  Public and marketing pages
├── components/              Shared UI (ui/ holds shadcn primitives)
├── lib/                     Domain logic
│   ├── brand.ts             Product name, URLs and contact settings
│   ├── api-auth.ts          Admin / cron authorisation helpers
│   ├── simple-hybrid-matchmaking.ts, ai-matchmaking.ts, ai-match-*.ts   Matching engine
│   ├── interview/           Interview state, prompts, guardrails, extraction
│   ├── jobs/                Remote job feed adapters and sync
│   └── services/            Payments, payouts, deliverables, billing validation
├── prisma/                  schema.prisma, migrations, seed.ts
├── public/                  Static assets, demo avatars, service worker
├── tests/unit/              Vitest unit tests
├── docs/                    Subsystem notes (matching, interviews, payments)
└── assets/                  Repository artwork
```

## API overview

All endpoints are Next.js route handlers under `/api`. They exchange JSON, authenticate with the NextAuth session cookie, and return `401` or `403` when the caller is not allowed. There is no separate public API or versioning yet.

| Group | Endpoints | Access | Responsibility |
| --- | --- | --- | --- |
| `/api/auth/*` | 7 | Public | Sign-up, email codes, verification, password reset, NextAuth |
| `/api/consumer/*`, `/api/client/*` | 30 | Client | Dashboard data, AI match sessions, projects, matches, timesheets |
| `/api/provider/*` | 32 | Expert | Profile, vetting steps, projects, calendar, earnings, payouts |
| `/api/admin/*` | 37 | Admin | Approvals, users, CVs, jobs, payments, email centre, support |
| `/api/ai/*`, `/api/ai-matchmaking/*`, `/api/match` | 9 | Mixed | Landing search, suggestions, match previews and runs |
| `/api/interview/*` | 8 | Expert | Interview questions, turns, relevance checks, STT and TTS |
| `/api/jobs/*`, `/api/remote-jobs/*` | 12 | Mixed | Job CRUD, applications, browsing, feed sync |
| `/api/projects/*`, `/api/project-proposals/*`, `/api/deliverables/*` | 14 | Client / expert | Proposals, contracts, deliverables, security deposit |
| `/api/timesheet*`, `/api/worksheet` | 9 | Client / expert | Time tracking and approvals |
| `/api/payments/*` | 3 | Client / admin | Razorpay verification and fund release |
| `/api/conversations`, `/api/messages/*`, `/api/send-message`, `/api/get-messages`, `/api/chat-files/*`, `/api/pusher/auth` | 8 | Signed in | Chat, attachments, real-time channel auth |
| `/api/notifications/*`, `/api/client-notifications/*` | 8 | Signed in | Notification feeds and preferences |

Example: create an AI match session and send a brief as a signed-in client.

```http
POST /api/consumer/ai-match-sessions
Content-Type: application/json

{ "title": "Scale payments API" }
```

```http
POST /api/consumer/ai-match-sessions/{sessionId}/message
Content-Type: application/json

{ "text": "Senior platform architect to scale a Node.js and PostgreSQL API on AWS" }
```

The second call responds with `matches`, `queryInsights`, `pricingSummary` and the updated conversation. See `docs/ai-matchmaking-system.md` for scoring details.

## Security and privacy

- **Secrets** live only in environment variables. `.env*` files are git-ignored except `.env.example`, and the repository was scanned with Gitleaks before publication.
- **Authentication:** passwords are hashed with bcrypt; non-admin accounts lock for 30 minutes after three failed logins; verification codes expire after 10 minutes and are invalidated after five wrong attempts.
- **Email verification fails closed:** in production, the code endpoints return `503` if no email provider is configured instead of exposing codes.
- **Admin access** requires an `ADMIN` role checked on the server. The `?key=` query parameter on the hidden admin pages is UI obscurity only and is not a security boundary.
- **Personal data:** the platform stores CVs (including file contents in the database), phone numbers, rates and chat messages. Operators are responsible for consent, retention and deletion policies, and for replacing the template Terms and Privacy pages.
- **Caching:** the service worker caches only static assets, never pages or API responses.
- **Third-party processing:** when configured, CV text, interview answers and project briefs are sent to OpenAI, and emails to Resend.

Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## External services and costs

The software is free. These optional providers bill separately under their own terms:

| Service | Used for | Cost model |
| --- | --- | --- |
| OpenAI | Matching explanations, suggestions, CV parsing, interviews, TTS and STT | Pay per token / per audio minute |
| Resend | Transactional and broadcast email | Free tier, then paid plans |
| Pusher Channels | Real-time chat and notifications | Free sandbox tier, then paid plans |
| Razorpay | Payments and payouts (India) | Per-transaction fees |
| Remotive, Jobicy, Arbeitnow, Remote OK | Remote job listings | Free public APIs, subject to each provider's terms and attribution rules |
| PostgreSQL hosting, Vercel or other hosting | Running the app | Depends on provider |

## Known limitations

- **No end-to-end tests yet.** Unit tests cover payout maths, rate normalisation, validators, sanitisers, interview guardrails and the security helpers, but the dashboards and API flows have no automated coverage.
- **Email verification is enforced by the sign-up UI, not by the sign-up endpoints.** Accounts can be created through the API without a verified address.
- **The public text-to-speech endpoint (`/api/public/tts`) has no rate limiting**, so an exposed deployment with an OpenAI key can incur costs.
- Payments target Razorpay and Indian tax rules (TDS, GST); other gateways and regions need new adapters.
- Several dashboard pages are very large single components (the admin dashboard page alone is about 6,500 lines) and would benefit from being split.
- ESLint reports 43 warnings, mostly `react-hooks/exhaustive-deps`, left in place to avoid behaviour changes.
- Without Pusher, chat updates appear on refresh or the page's next fetch rather than instantly.
- Marketing pages contain placeholder copy, sample testimonials and illustrative figures that deployers should replace.
- `next lint` has been replaced by the ESLint CLI, but `eslint-config-next` is still loaded through the legacy compatibility layer.

## Development history

The figures below come from the Git history and migration files of the original private repository.

| Period | Activity |
| --- | --- |
| 23 May 2025 | Earliest database migration timestamp (schema work before the first commit in the repository) |
| 5 Jun 2025 | First commit |
| Jun - Sep 2025 | Most intensive build-out: 234 commits across marketplace, vetting, matching, chat and timesheets |
| 22 Oct 2025 | Repository re-initialised after Git corruption and merged with the remote history |
| Nov 2025 | Razorpay payment integration added |
| Dec 2025 | Job posting workflow changes; AI interview endpoints and interview guardrail engine added |
| Jan - Mar 2026 | Continued fixes and the AI matchmaking session workspace (March 2026) |
| 4 Jun 2026 | Last commit; remote job aggregation and sync added |
| Dec 2026 | Open-source preparation: rebranding, sanitisation, security fixes, tests, documentation |

In total the original repository has 441 commits on 117 distinct days over about twelve months (5 June 2025 to 4 June 2026), all by one author. Because the history was re-initialised in October 2025, earlier commits are kept separately and file-level dates before then are not reliable. The public repository starts with a fresh history; the original history is not published because it contains private data.

## Roadmap

Planned work, not yet implemented:

- End-to-end tests (Playwright) for sign-up, vetting, matching and proposal flows.
- Server-side enforcement of email verification at sign-up.
- Rate limiting for public AI endpoints and authentication routes.
- Splitting the largest dashboard pages into smaller components.
- Pluggable payment and email providers (Stripe, SMTP).
- Docker Compose setup for one-command local start.
- Candidate pipeline views (stages, interview scheduling) for in-house recruiting teams.
- Internationalisation of the UI.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow, coding conventions and pull request checklist, and use the issue templates for bugs and feature requests.

## License

Released under the [MIT License](LICENSE). Third-party dependencies keep their own licences. Notably, the `sharp` image library installs LGPL-3.0 libvips binaries, and `@vercel/analytics` is MPL-2.0. Neither is vendored in this repository.

## Author and acknowledgements

**AI Recruitment Dashboard** was designed and built by **Adarsh Aryamaan**.

- GitHub: [@adarsharyamaan15](https://github.com/adarsharyamaan15)
- Questions and bug reports: [GitHub Issues](https://github.com/adarsharyamaan15/ai-recruitment-dashboard/issues)

Thanks to the maintainers of Next.js, Prisma, Radix UI, shadcn/ui, Tailwind CSS and the other open-source libraries this project depends on, and to Remotive, Jobicy, Arbeitnow and Remote OK for their public job APIs.
