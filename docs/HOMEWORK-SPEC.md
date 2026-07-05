# Homework specification (501 Entertainment)

Reference for the **Cloud Developer** role and **technical take-home** at 501 Entertainment Limited. Use with [checklists/01-homework-rubric.md](./checklists/01-homework-rubric.md) to verify coverage before submit.

**Hand-in cover sheet:** [SUBMISSION.md](../SUBMISSION.md)

---

## Company & role context

**501 Entertainment Limited** - founded 2018; global leader in social entertainment systems for hospitality and leisure venues. Products turn traditional activities (darts, golf, and more) into digitally enhanced **competitive socialising** experiences, deployed across **40+ countries**.

**Role:** Cloud Developer - contribute to the customer-facing **501 Hub** (“do-everything” web app) by building REST APIs and React UIs, plus internal utilities where appropriate.

**Location:** Westmead, Aylesford (hybrid/on-site per job listing).

---

## Core skills 501 identifies

| Skill                    | What they mean                                                       |
| ------------------------ | -------------------------------------------------------------------- |
| **Mastery of the web**   | HTML, CSS, modern JavaScript; React and frameworks at scale          |
| **Know your formats**    | Image/video containers, codecs, transcoding and optimisation for web |
| **Wisdom in perpetuity** | Emerging standards and APIs - proactive learning                     |
| **Security-minded**      | Operational security in cloud; protecting player/venue data at scale |
| **Communicative**        | Explain ideas at technical and non-technical levels                  |
| **Trustworthy**          | Reasonable commitments, clear delivery                               |

**Minimum experience signals:** 5+ years HTML/CSS/JS · 3+ React · 2+ SQL · Git · cloud admin (Azure/GCP/AWS or equivalent).

Oche uses **Cloudflare + Neon** as the cloud platform - equivalent capability story to the hyperscalers, with edge-first deployment.

---

## Technical task (homework brief)

> Build a React application that displays a **Game Session Dashboard**.

### Session overview

- Session ID
- Players (names + scores)
- Player photo
- Status (active / completed)
- Clean, responsive UI
- **Update player scores**
- **Simulate real-time updates** (polling or websockets)

### Match history

- Show a list of previous sessions
- Clicking a session loads its data
- **Plays video of game**

### API

Create a simple API with endpoints such as:

- `GET /sessions`
- `GET /sessions/:id`
- `POST /sessions`
- `PATCH /sessions/:id`

Store data in **a database**.

### README (graded written answers)

Provide a short explanation covering:

1. Frontend performance optimisation
2. Efficient handling of images/video
3. What you would do differently at scale
4. What security concerns exist in your solution
5. How you would address them in production

> Be prepared to **walk through, explain and extend** your answers in a follow-up interview.

---

## How Oche maps to the spec

| Requirement        | Oche implementation                         | Verify                                 |
| ------------------ | ------------------------------------------- | -------------------------------------- |
| React dashboard    | `apps/web` - Vite, React 19, TanStack Query | Open `/`                               |
| Session ID         | `SessionId` on Overview + SessionDetail     | Copy button works                      |
| Players + scores   | `Overview.tsx`                              | Edit scores                            |
| Player photo       | `PlayerAvatar` + seed/upload                | Photos visible                         |
| Status             | active/completed badge + end session        | PATCH status                           |
| Responsive UI      | Tailwind, sticky header, mobile nav         | Resize browser                         |
| Update scores      | PATCH + optimistic UI                       | Reload persists                        |
| Real-time          | Durable Object WebSocket + polling fallback | Second tab                             |
| Match history list | `History.tsx` + `HistoryFiltersPanel`       | `/history` - search + refine filters   |
| Session cards      | `HistorySessionCard.tsx`                    | Tags, gradients, live badge            |
| Click → detail     | `/history/:id`                              | Session loads; Back returns to history |
| Play video         | `SessionDetail.tsx` + `<video>`             | Seek works; timeline click seeks       |
| Venue switch demo  | `OwnerSwitcher` + `VenueSwitchBridge`       | A/B isolation; no stale session 404    |
| GET/POST/PATCH API | `apps/api` Hono routes                      | curl / OpenAPI                         |
| Database           | Neon Postgres + Drizzle + RLS               | `db:prepare`                           |
| README sections    | [README.md](../README.md)                   | Five topics present                    |

### Beyond the spec (defensible extras)

| Extra                                     | Interview signal                     |
| ----------------------------------------- | ------------------------------------ |
| RLS on every table + `test:rls`           | Security-minded, multi-tenant venues |
| WebSocket Durable Object                  | Real-time at the edge                |
| Staging + production isolation            | Cloud ops maturity                   |
| R2 media + signed URLs + transcode script | “Know your formats”                  |
| OpenAPI, Zod strict, CI                   | Production API hygiene               |
| Playwright + axe                          | Customer-facing quality              |
| History filters + tagged cards            | Operator discovery at venue scale    |
| Multi-venue switcher + RLS demo           | Multi-tenant isolation story         |

---

## Graded README → where to read

| Topic                  | Primary doc                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------- |
| Frontend performance   | [README.md](../README.md) · [PERFORMANCE.md](./PERFORMANCE.md)                          |
| Images & video         | [README.md](../README.md) · [MEDIA.md](./MEDIA.md)                                      |
| At scale               | [README.md](../README.md) · [PERFORMANCE.md](./PERFORMANCE.md) · [SCALE.md](./SCALE.md) |
| Security               | [README.md](../README.md) · [SECURITY.md](../SECURITY.md) · [RLS.md](./RLS.md)          |
| Production mitigations | [SECURITY.md](../SECURITY.md) · [AUTH.md](./AUTH.md) · [DEPLOYMENT.md](./DEPLOYMENT.md) |

---

**Next:** [ROADMAP.md](./ROADMAP.md) for status snapshot · [INTERVIEW.md](./INTERVIEW.md) for walkthrough prep.
