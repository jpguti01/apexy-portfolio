# Portfolio Audit

Prepared from the original working project as a clean public repository.

## Removed

- Git history and remotes.
- `.env.local`, ignored env files, provider credentials, service-role keys, and local deployment state.
- `node_modules`, `.next`, graph outputs, local worktrees, caches, and temporary tool state.
- Internal docs under the original planning, strategy, superpowers, sales, recovery, and execution areas.
- Supabase seed files with personal-looking demo fixtures.
- Generated demo avatars and public demo seed assets.
- One large local model artifact from `assets/mediapipe`.

## Replaced

- Original README was replaced by a portfolio-focused project overview.
- Original `.env.example` was replaced by a provider-neutral placeholder template.
- Documentation was reduced to architecture, security/privacy, and this audit note.

## Kept

- Core source code.
- Migrations documenting the public schema design.
- Tests and configuration.
- Localization files.
- Product assets that are part of the application shell.

## Scan Summary

Initial scan of tracked and non-ignored files found no high-severity literal API keys in source-controlled files. Most findings were expected placeholders, synthetic test fixtures, public provider references, or internal docs/seeds that were removed from this edition.

Before publishing, run another scan from the portfolio repo:

```bash
npm run typecheck
npm test
```

Optionally run a dedicated secret scanner such as Gitleaks before making the GitHub repository public.
