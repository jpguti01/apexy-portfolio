# Apexy Portfolio

Apexy is a full-stack health, fitness, nutrition, and professional marketplace platform built with Next.js, TypeScript, Supabase, AI assistants, payments, notifications, and multi-role product flows.

This repository is a public portfolio edition. It keeps the engineering surface visible while removing private environment files, internal planning documents, operational runbooks, demo datasets with personal-looking fixtures, build artifacts, and Git history from the original working project.

## What This Shows

- Multi-role SaaS architecture for patients, doctors, specialists, gyms, admins, and public marketplace visitors.
- App Router implementation with server components, route handlers, server actions, middleware, and localized UI copy.
- Supabase-backed data model with migrations, row-level-security-oriented features, billing flows, audit logs, notifications, and marketplace entities.
- AI-assisted product areas such as clinical context, coach workflows, content generation, semantic knowledge, and automation gates.
- Payment and revenue modules covering checkout, subscription status, split calculations, payouts, boleto/PIX/card-related flows, and webhook processing.
- Product-quality frontend work across dashboards, onboarding, pricing, patient cockpit, marketplace, rewards, mobile-first UI, and accessibility-oriented components.
- Testing across unit, integration, route, migration, and UI logic with Vitest and Playwright.

## Tech Stack

- Next.js 16, React 19, TypeScript
- Supabase SSR and Supabase JS
- Tailwind CSS, Framer Motion, Lucide, Recharts
- Vitest, Testing Library, Playwright
- Anthropic/OpenAI-ready AI integration points
- Sentry, Vercel Analytics, web push, email templates, webhook verification

## Repository Layout

```txt
src/app/        Next.js app routes, route handlers, layouts, product surfaces
src/components/ Shared UI and domain components
src/lib/        Domain logic, AI workflows, billing, integrations, security, tests
src/types/      Generated and shared TypeScript types
messages/       Localized UI messages
supabase/       Public schema migrations for review
tests/          Cross-cutting tests and e2e specs
docs/           Portfolio-safe architecture and security notes
```

## Sanitization Notes

This edition intentionally does not include:

- `.env.local`, production env vars, provider tokens, webhook secrets, or service-role keys.
- Original Git history and remotes.
- Internal strategy, pitch, pricing, outbound sales, recovery, and execution documents.
- Demo seed files and generated avatars that contained personal-looking synthetic fixtures.
- Local assistant state, deployment state, build output, caches, and large model artifacts.

See [docs/PORTFOLIO_AUDIT.md](docs/PORTFOLIO_AUDIT.md) for the sanitization checklist.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run typecheck
npm test
npm run dev
```

`npm run typecheck` generates the ignored derived files it needs before running `tsc`. The app needs a Supabase project and optional provider credentials for the integration-heavy features. The `.env.example` file documents placeholders only.

## Useful Scripts

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run check:migrations
```

## Architecture

Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for a guided overview of the main domains, data flow, security boundaries, and integration strategy.

## Security Posture

This project treats public code as portfolio evidence, not as a source of deployable production configuration. Secrets are loaded from environment variables, privileged Supabase access is server-only, and public docs avoid operational details that could weaken a real deployment.

See [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md).

## License

Source available for portfolio review. See [LICENSE](LICENSE).
