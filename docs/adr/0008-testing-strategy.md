# 0008 — Testing strategy

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** A Cloud/Security role rewards demonstrable correctness, especially of the RLS backstop.
- **Decision:** Many focused unit tests + integration + an explicit RLS isolation test + e2e/a11y/visual; coverage thresholds in CI.
- **Consequences:** High confidence and a strong signal; the RLS test is the centrepiece; SPA coverage is good but not exhaustive.
