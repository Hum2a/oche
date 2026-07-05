# Tier 7 - Nice extras

Optional polish for interview “product thinking” questions. All features are **off or graceful** when env vars are unset.

---

## 7.1 PWA / offline read-only cache

| Piece          | Location                                                    |
| -------------- | ----------------------------------------------------------- |
| Service worker | `vite-plugin-pwa` → `apps/web/vite.config.ts`               |
| API GET cache  | Workbox `NetworkFirst` for `{API}/sessions*`                |
| Client cache   | React Query persist → `localStorage` key `oche-query-cache` |
| UX             | `OfflineBanner` when `navigator.onLine === false`           |

**Behaviour:** History list and session detail work from cache offline. Score bumps, uploads, and API key management require network.

**Try it:** Load `/history`, go offline (DevTools → Network → Offline), refresh - cached rows still render.

---

## 7.2 Export session scorecard

| Piece         | Location                                    |
| ------------- | ------------------------------------------- |
| Export helper | `apps/web/src/lib/export-scorecard.ts`      |
| UI            | “Export scorecard” on session detail header |

Opens a print-ready page (title, final scores, score event table). User saves as PDF via browser print dialog - no server round-trip, no extra bundle weight.

---

## 7.3 i18n (EN first)

| Piece   | Location                     |
| ------- | ---------------------------- |
| Config  | `apps/web/src/i18n/index.ts` |
| Strings | `apps/web/src/i18n/en.json`  |

Nav labels, session detail copy, and scorecard labels use `react-i18next`. Game guides and field tooltips remain in their content modules until a second locale is added.

**Adding a locale:** duplicate `en.json` → `fr.json`, register in `i18n/index.ts`, add a locale switcher.

---

## 7.4 Privacy-preserving analytics

Set **one** of these at build time (optional):

| Env                           | Provider                        |
| ----------------------------- | ------------------------------- |
| `VITE_PLAUSIBLE_DOMAIN`       | Plausible script                |
| `VITE_CF_WEB_ANALYTICS_TOKEN` | Cloudflare Web Analytics beacon |

Loaded once from `apps/web/src/lib/analytics.ts`. No session IDs, scores, or owner data sent as custom events.

---

## 7.5 OpenAPI docs at `/docs`

| Piece         | Location                                                      |
| ------------- | ------------------------------------------------------------- |
| Spec source   | `apps/api/src/openapi/spec.ts`                                |
| Static JSON   | `apps/web/public/openapi.json` (via `npm run export:openapi`) |
| Redoc UI      | `apps/web/public/docs/index.html` → `/docs/` on Pages         |
| Live endpoint | `GET {API}/openapi.json`                                      |

Build runs `export-openapi.mjs` before Vite so Pages ships a self-contained spec. Header link “API docs” opens `/docs/` in a new tab.

---

## 7.6 Arcade motion system

Shared **501 / Oche** motion vocabulary (bubbles, liquid, oche-green accents) across the SPA - not just the intro splash.

| Piece | Location |
| ----- | -------- |
| Motion tokens + tier | `apps/web/src/lib/motion-effects.ts`, `hooks/useMotionTier.ts` |
| Particle bursts | `components/motion/ParticleBurst.tsx`, `MotionBurstContext.tsx` |
| Score celebrations | `hooks/useScoreCelebration.ts`, `Overview.tsx` |
| Milestone banner (180 / 501 / bullseye) | `components/motion/MilestoneBanner.tsx` |
| Session lifecycle | `LiquidWipe.tsx`, `MiniIntroSplash.tsx` (end session + create success) |
| Ambient header bubbles | `AmbientBubbles.tsx` (live route, arcade tier) |
| FX intensity toggle | Header button **FX: Low / Med / Max** → `localStorage` key `oche-motion-tier` |

**Behaviour:** Score PATCH stays optimistic and instant; canvas bursts are decorative overlays capped at ~600ms. `prefers-reduced-motion` disables particles; tier **Low** skips bursts entirely.

**Try it:** Bump scores on `/` → bubble pop; hit 180 or 501 → milestone banner; end session → liquid wipe; create session → mini 501 flash; header **FX: Max** for ambient bubbles.

---

## 7.7 Operator UX (submission polish)

Lane-side workflows beyond the homework minimum.

| Feature | Location |
| ------- | -------- |
| Live + final analytics | `SessionAnalyticsPanel.tsx`, `session-analytics.ts`, SVG charts |
| Post-session completion | `SessionCompletePanel.tsx` → history link + export scorecard |
| Share board deep link | `ShareSessionButton.tsx`, `/?session={uuid}` on Overview |
| History filter + search | `GET /sessions?status=completed`, title search on History |
| Keyboard shortcuts | `useScoreKeyboard.ts`, `ScoreShortcutsHelp.tsx` (`1-9`, `+/-`, `u`, `?`) |
| Undo last visit | `score-undo.ts` - inverse delta PATCH (append-only audit trail) |
| Timeline video seek | Click score event → proportional seek in `SessionVideo` |

**Undo honesty:** does not delete `score_events`; appends a compensating event. Same production audit pattern.

**Video seek honesty:** proportional by visit order only; production would use frame markers or sidecar JSON.

---

## Commands

```bash
npm run export:openapi   # refresh public/openapi.json
npm run build:web:staging
# PWA only in production build - npm run build -w apps/web
```

---

Back to [ROADMAP.md](./ROADMAP.md) · [checklists/04-enhancements.md](./checklists/04-enhancements.md)
