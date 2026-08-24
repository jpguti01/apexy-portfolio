# Apexy Portfolio

[![Portfolio CI](https://github.com/jpguti01/apexy-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/jpguti01/apexy-portfolio/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)
![Portfolio Safe](https://img.shields.io/badge/Portfolio-sanitized-success)

Apexy is a public, portfolio-safe edition of a full-stack platform for health, fitness, nutrition, professional services, and marketplace workflows.

It demonstrates how I structure a real product surface with multi-role access, AI-assisted workflows, payments, notifications, Supabase-backed data modeling, tests, and security-conscious publication.

## Why This Project Matters

Recruiters and reviewers can use this repository to evaluate practical product engineering skills:

- Full-stack application architecture with **Next.js App Router**, **React**, **TypeScript**, and **Supabase**.
- Multi-role product surfaces for patients, professionals, admins, gyms, and marketplace visitors.
- AI/LLM integration points designed around guardrails, memory, context, review flows, and automation gates.
- Payment, subscription, payout, webhook, notification, and audit-log modules.
- Public repository preparation with removed secrets, sanitized data, rewritten docs, and safer CI.

This is not a toy CRUD app. It is a sanitized engineering snapshot of a larger real-world product system.

## Technical Highlights

| Area | Implementation |
| --- | --- |
| Frontend | Next.js 16, React 19, App Router, Server Components, Client Components |
| Language | TypeScript, typed domain models, generated Supabase types |
| Backend | Next.js Route Handlers, Server Actions, domain services under `src/lib` |
| Database | Supabase/PostgreSQL migrations, auth-aware data access, RLS-oriented design |
| UI | Tailwind CSS, Framer Motion, Lucide, Recharts, responsive product dashboards |
| AI | Anthropic/OpenAI-ready modules, coach flows, memory, knowledge, content assistants |
| Integrations | Payments, email, web push, messaging/webhooks, analytics, observability |
| Testing | Vitest, Testing Library, Playwright, migration/security-focused tests |
| Security | Env-only secrets, server-only privileged clients, webhook/cron verification |

## Core Features

- Patient portal with onboarding, daily cockpit, nutrition, workouts, progress, rewards, subscriptions, privacy, and specialist connections.
- Professional portal with patient management, cockpit views, approvals, plan generation, marketplace publishing, earnings, and settings.
- Admin surfaces for platform health, intelligence dashboards, specialists, clinics, verification, catalog review, and operational controls.
- Marketplace flows for public specialist discovery, doctor profiles, plan bundles, checkout, attribution, reviews, and shareable pages.
- Payment and revenue logic for checkout, subscription provisioning, split calculations, payouts, PIX/boleto/card-oriented flows, and webhooks.
- Notification systems for email, push, reminders, onboarding, invitations, support, and lifecycle events.
- Internationalized UI copy under `messages/`.

## AI And Automation Features

The AI layer is designed around practical workflow support instead of generic chat:

- Nutrition/coach assistant with patient context, history, memory recall, and tool-use style actions.
- Professional agent workflows for plan drafts, patient re-engagement, opportunity detection, campaigns, approvals, and weekly recaps.
- Knowledge indexing and semantic retrieval structures for product and clinical context.
- Content assistants for marketplace publication, recipes, workouts, media, chapters, and review queues.
- Guardrails for billing failures, safety-sensitive prompts, approval-required actions, and conservative draft generation.
- Audit trails for agent runs, approvals, memory changes, and automation outputs.

## Architecture Overview

```txt
Browser / PWA
  -> Next.js App Router
  -> Server Components, Client Components, Server Actions
  -> Route Handlers for APIs, webhooks, cron jobs, and callbacks
  -> Supabase SSR client or server-only admin client
  -> Domain services in src/lib
  -> External providers: AI, payments, email, push, messaging, analytics
```

Repository layout:

```txt
src/app/        Next.js routes, layouts, pages, APIs, webhooks, cron endpoints
src/components/ Shared UI and domain components
src/lib/        Domain logic, AI workflows, billing, integrations, security, tests
src/types/      Generated and shared TypeScript types
messages/       Localized UI messages
supabase/       Public schema migrations for review
tests/          Cross-cutting tests and e2e specs
docs/           Portfolio-safe architecture, security, and audit notes
```

More details:

- [Architecture](docs/ARCHITECTURE.md)
- [Security and Privacy](docs/SECURITY_AND_PRIVACY.md)
- [Portfolio Audit](docs/PORTFOLIO_AUDIT.md)

## Security And Sanitization

This public edition was reviewed before publication and intentionally excludes:

- `.env.local`, production environment files, provider tokens, webhook secrets, and service-role keys.
- Original Git history and remotes from the private working project.
- Internal planning, sales, pricing, recovery, execution, and operational documents.
- Demo seed files and generated avatars with personal-looking synthetic fixtures.
- Local assistant state, deployment state, build output, caches, and large local model artifacts.

The goal is to keep the engineering surface visible while avoiding exposure of private operational material.

## Running Locally

### Requirements

- Node.js 24+
- npm
- A new Supabase project if you want to exercise database-backed flows

### Setup

```bash
git clone https://github.com/jpguti01/apexy-portfolio.git
cd apexy-portfolio
npm install
cp .env.example .env.local
```

Fill only the providers you want to test in `.env.local`. The template uses empty values and non-sensitive placeholders.

Minimum variables for Supabase-backed flows:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Optional integrations include AI providers, payments, email, push, messaging, analytics, Sentry, media, and cron/webhook secrets.

### Development

```bash
npm run dev
```

The app runs on:

```txt
http://localhost:3000
```

### Verification

```bash
npm run typecheck
npm test
npm run check:migrations
```

`npm run typecheck` generates the ignored derived files it needs before running `tsc`.

For browser/e2e coverage:

```bash
npm run test:e2e
```

Some e2e tests require a configured Supabase project and service-role key.

## Useful Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Next.js dev server |
| `npm run build` | Build the production bundle |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
| `npm test` | Run Vitest test suite |
| `npm run test:e2e` | Run Playwright tests |
| `npm run check:migrations` | Validate migration ordering and conventions |

## Reviewer Notes

- This repository is intended for portfolio review, code reading, and technical discussion.
- It is not meant to be deployed as-is without creating fresh provider accounts, rotating secrets, configuring webhooks, and performing an environment-specific security review.
- Some tests contain synthetic emails, phone-like strings, document-number-like values, or fixture IDs to exercise validation logic.

## Author

**Joao Pedro Gutierrez**

- GitHub: [jpguti01](https://github.com/jpguti01)
- LinkedIn: [joaogutierrez-ai](https://www.linkedin.com/in/joaogutierrez-ai)

## License

Source available for portfolio review. See [LICENSE](LICENSE).
