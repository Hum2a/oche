# CI/CD pipeline

```mermaid
flowchart LR
  PR["Pull request"] --> CI
  subgraph CI["ci.yml"]
    direction TB
    a[rules:check] --> b[typecheck] --> c[lint] --> d[coverage] --> e[build] --> f[size] --> g[e2e]
  end
  CI -->|merge| DEV[develop]
  DEV --> ST["deploy-staging.yml<br/>migrate staging → Worker+Pages"]
  ST --> STG(["oche-staging.humza-butt.space"])
  DEV -->|merge| MAIN[main]
  MAIN -->|tag v*| PRD["deploy-production.yml<br/>(reviewer gate)<br/>migrate prod → Worker+Pages"]
  PRD --> PROD(["oche.humza-butt.space"])
```
