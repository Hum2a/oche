# 0004 - Row-Level Security on every table

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** Multi-tenant data + personal data; an application bug should never cross owner boundaries.
- **Decision:** Enable + FORCE RLS on all tables; app connects as a NOBYPASSRLS role; access keyed on a per-request GUC; score_events append-only.
- **Consequences:** Database-level isolation backstop (proven by test:rls); some added complexity; GUC is a take-home stand-in for JWT auth in production.
