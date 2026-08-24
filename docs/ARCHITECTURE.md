# Architecture

Apexy is structured as a multi-role product platform with isolated surfaces for patients, professionals, admins, gyms, public marketplace flows, API integrations, and background jobs.

## Product Domains

- Patient experience: onboarding, today view, nutrition, workouts, progress, rewards, subscriptions, privacy, and specialist connection.
- Professional experience: patient management, cockpit views, plan generation, approvals, profile, marketplace, earnings, and settings.
- Admin experience: platform configuration, user management, trust/verification, specialist operations, clinics, and internal dashboards.
- Marketplace: public discovery, doctor profiles, plan bundles, checkout, attribution, reviews, and share flows.
- AI layer: coach, clinical context, knowledge protocols, memory extraction, conflict resolution, content assistants, and automation approval gates.
- Integrations: Supabase, payment webhooks, email events, WhatsApp-like messaging, wearable data, web push, Sentry, analytics, and cron jobs.

## Application Shape

```txt
Browser / PWA
  -> Next.js App Router
  -> Server Components, Client Components, Server Actions
  -> Route Handlers for APIs, webhooks, cron, public callbacks
  -> Supabase SSR client or server-only admin client
  -> Domain services in src/lib
```

Most feature logic lives in `src/lib`, while `src/app` coordinates routing, authentication boundaries, and page composition. This keeps route handlers thinner and makes domain behavior easier to test.

## Data Model

The `supabase/migrations` directory documents the schema evolution: profiles, roles, marketplace entities, plans, payments, rewards, notifications, audit logs, doctor/patient workflows, AI memory, integrations, and security hardening. Demo seeds were removed from this portfolio edition because they contained personal-looking synthetic fixtures.

## Authentication And Authorization

The code separates:

- Public routes and marketing pages.
- Authenticated patient/professional/admin areas.
- Server-only privileged operations.
- API and webhook verification paths.
- Role checks and portal requirements in shared auth utilities.

Supabase service-role access is kept server-side only. Client-facing code uses public env vars and authenticated user context.

## Integration Strategy

Provider-specific code is kept behind small modules under `src/lib`, such as billing, webhooks, messaging, email, wearable data, notifications, and AI provider clients. Route handlers perform request verification, normalize provider payloads, and delegate business behavior to domain services.

## Testing Strategy

The project uses:

- Unit tests for pure domain logic.
- Integration-style tests for handlers and provider verification.
- Migration and security tests where schema behavior matters.
- Playwright specs for critical UI and visual flows.

This portfolio edition keeps the test surface visible because it is useful evidence of product engineering discipline.
