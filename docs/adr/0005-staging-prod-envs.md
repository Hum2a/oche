# 0005 — Staging + production isolation

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** Consistent, safe evaluation and a realistic ops story.
- **Decision:** develop→staging, tag→production; per-env Neon branch, Worker env, R2 bucket, secrets; single-level CNAMEs for free SSL.
- **Consequences:** Clean isolation and previewable changes; a little more config; deeper subdomains avoided to stay on free Universal SSL.
