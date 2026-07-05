# 0001 - Vite SPA over SSR/Next

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** The deliverable is an authenticated, highly interactive dashboard, not a content/SEO page.
- **Decision:** Ship a Vite + React SPA on Cloudflare Pages; keep the API a separate Worker.
- **Consequences:** Simple mental model and small bundle; SEO/first-paint are non-goals here. SSR/streaming noted as the at-scale option in the README perf section.
