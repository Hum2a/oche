# 0002 — Neon Postgres + Hyperdrive over D1

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** The role values relational SQL; we need branchable environments and a real RLS story.
- **Decision:** Use Neon Postgres (branch per env) accessed through Cloudflare Hyperdrive; Drizzle for schema/migrations.
- **Consequences:** Strong relational + RLS signal and free edge pooling/caching; one external dependency (Neon) vs the all-Cloudflare D1 path.
