# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-12-07

First public release of AI Recruitment Dashboard. The application was previously developed as a private commercial product (June 2025 to June 2026). This release rebrands and sanitises it for open-source use.

### Added
- Client, expert and administrator dashboards with role-based authentication.
- Hybrid AI matchmaking with saved sessions, query insights and per-expert match reasons; works without an OpenAI key.
- Multi-step expert vetting, CV parsing and an AI screening interview with guardrails.
- Jobs board combining client-posted roles with remote listings from four public job APIs.
- Proposals, real-time chat, timesheets, worksheets, deliverables, feedback and notifications.
- Optional Razorpay payments and payouts with platform fee, GST and TDS calculation.
- `lib/brand.ts` for product name, URLs and contact details configured through environment variables.
- Synthetic demo seed (`npm run db:seed`) and a documented `.env.example`.
- One-click demo sign-in for the seeded client, expert and admin accounts from a **Live demo** navigation menu and the login page, controlled by `NEXT_PUBLIC_DEMO_MODE`.
- Vitest unit tests, ESLint flat config, Prettier and EditorConfig, and a GitHub Actions CI workflow.
- README, contributing guide, security policy, issue and pull request templates.

### Changed
- Replaced the commercial branding with a minimal monoline mark, favicons and Open Graph image that follow the app's dark, coral-accented style.
- Removed all support email addresses and phone numbers from the site; help links point to GitHub Issues and the creator's profile.
- Consolidated the database migration history into a single baseline that matches the Prisma schema.
- Made OpenAI and Pusher clients optional at runtime instead of failing at import time.
- Implemented the client-side password policy (previously a stub) and aligned the server minimum at 8 characters.
- Limited the service worker to static assets.

### Security
- Restricted landing-search lead exports and AI insights to administrators.
- Required an admin session or `CRON_SECRET` for remote job synchronisation.
- Limited admin bootstrap to development servers with no existing admin.
- Invalidated email verification codes after five wrong attempts.
- Stopped exposing verification codes in production when no email provider is configured.
- Removed hard-coded contact details, personal email addresses, debug telemetry calls and uploaded documents.

[Unreleased]: https://github.com/adarsharyamaan15/ai-recruitment-dashboard/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/adarsharyamaan15/ai-recruitment-dashboard/releases/tag/v0.1.0
