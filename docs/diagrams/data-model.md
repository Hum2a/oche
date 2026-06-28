# Data model

```mermaid
erDiagram
  SESSIONS ||--o{ PLAYERS : has
  PLAYERS ||--o{ SCORE_EVENTS : logs
  SESSIONS {
    uuid id PK
    uuid owner_id "RLS principal"
    text status "active|completed"
    text title
    text video_url
    text video_poster
    text hls_url
    timestamptz created_at
    timestamptz updated_at
  }
  PLAYERS {
    uuid id PK
    uuid session_id FK
    text name
    int score
    text photo_url
    int position
  }
  SCORE_EVENTS {
    uuid id PK
    uuid player_id FK
    int delta
    int new_score
    timestamptz created_at
  }
```
