# Security And Privacy

This public edition was prepared so recruiters can inspect the engineering work without exposing private operational material.

## Boundaries

- No `.env.local` or production environment files are included.
- No original Git history, remotes, deployment state, local assistant state, or build caches are included.
- Provider credentials are represented only by empty placeholders in `.env.example`.
- Internal strategy and operational runbooks were removed.
- Demo seed data and generated avatars were removed because they contained personal-looking synthetic fixtures.

## Application Controls Represented In Code

- Server-only Supabase admin access.
- Route-level role checks for protected areas.
- Webhook signature verification helpers.
- Cron secret checks.
- Token, invitation, and OAuth callback flows.
- Audit and deletion/LGPD-oriented data flows.
- Tests around billing, tokens, invitations, webhooks, and security-sensitive parsing.

## Notes For Reviewers

This repository is not meant to be deployed as-is. A real deployment requires a fresh Supabase project, provider accounts, rotated secrets, configured webhook endpoints, and environment-specific security review.

Some tests and UI placeholders include synthetic emails, phone-like strings, or document-number-like values to exercise validators. They are not production records.
