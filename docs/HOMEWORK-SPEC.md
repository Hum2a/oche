# Homework specification (501 Entertainment)

Reference copy of what 501 sent for the **Cloud Developer** role and the **technical take-home**. Use with [checklists/01-homework-rubric.md](./checklists/01-homework-rubric.md) to tick items off.

---

## Company context (job spec)

**501 Entertainment Limited** — social entertainment systems (darts, golf, etc.) for hospitality venues. Role: **Cloud Developer** building the customer-facing **501 Hub** with React UIs and REST APIs.

**Core skills they care about:**

- Web mastery — HTML, CSS, JavaScript, React
- **Know your formats** — image/video containers, codecs, transcoding for web
- **Security-minded** — cloud ops, protecting user data at scale
- Relational SQL, Git, cloud platforms (Azure/GCP/AWS or equivalent — we use **Cloudflare + Neon**)

---

## Technical task (verbatim requirements)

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

| Requirement        | Oche implementation                              | Status                                |
| ------------------ | ------------------------------------------------ | ------------------------------------- |
| React dashboard    | `apps/web` — Vite, React 19, TanStack Query      | Done                                  |
| Session ID         | `SessionId` component on Overview + Detail       | Done                                  |
| Players + scores   | `Overview.tsx`                                   | Done                                  |
| Player photo       | `PlayerAvatar` + ui-avatars in seed              | Done                                  |
| Status             | active/completed badge                           | Done                                  |
| Responsive UI      | Tailwind, mobile-friendly layout                 | Done                                  |
| Update scores      | PATCH + optimistic UI                            | Done                                  |
| Real-time          | WebSocket (Durable Object) + 5s polling fallback | Done                                  |
| Match history list | `History.tsx`                                    | Done                                  |
| Click → detail     | `/history/:id`                                   | Done                                  |
| Play video         | `SessionDetail.tsx` + seed MP4 URLs              | Done                                  |
| GET/POST/PATCH API | `apps/api` Hono routes                           | Done                                  |
| Database           | Neon Postgres + Drizzle + RLS                    | Done                                  |
| README sections    | [README.md](../README.md)                        | Done (some claims partial — see gaps) |

### Beyond the spec (defensible extras)

| Extra                           | Why it helps the interview    |
| ------------------------------- | ----------------------------- |
| RLS on every table + `test:rls` | Security-minded, multi-tenant |
| WebSocket Durable Object        | Real-time at scale story      |
| Staging + production            | Cloud / env isolation         |
| R2 media + signed URLs          | “Know your formats”           |
| OpenAPI, Zod strict, CI         | Production API hygiene        |
| Playwright + axe e2e            | Quality signal                |

---

## Graded README → where to read

| Topic                  | Primary doc                                                                    |
| ---------------------- | ------------------------------------------------------------------------------ |
| Frontend performance   | [README.md](../README.md) · [PERFORMANCE.md](./PERFORMANCE.md)                 |
| Images & video         | [README.md](../README.md) · [MEDIA.md](./MEDIA.md)                             |
| At scale               | [README.md](../README.md) · [PERFORMANCE.md](./PERFORMANCE.md)                 |
| Security               | [README.md](../README.md) · [SECURITY.md](../SECURITY.md) · [RLS.md](./RLS.md) |
| Production mitigations | [SECURITY.md](../SECURITY.md) · [DEPLOYMENT.md](./DEPLOYMENT.md)               |

---

**Next:** [ROADMAP.md](./ROADMAP.md) for status snapshot and enhancement tiers.
