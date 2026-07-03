# Media handling

## Serving (in scope)

- R2 with immutable hashed keys + long cache; CDN delivery, zero egress.
- Photos: responsive AVIF/WebP (`srcset`/`sizes`), no-CLS dimensions, lazy/async.
- Video: poster + `preload="metadata"`; HTTP byte-range for seeking; HLS when present with MP4 fallback and Media Capabilities source selection.
- Private assets via signed, short-lived URLs.

## Transcoding

- **Free (default):** `scripts/transcode-local.mjs` runs FFmpeg locally → poster (AVIF/WebP) + one 720p H.264 HLS rendition → upload to R2 → set `video_poster` / `hls_url`.
- **Production design:** R2 upload event → Cloudflare Queue → FFmpeg in a Cloudflare Container → write HLS/poster to R2 → update DB, with idempotency, retries/DLQ, and multiple renditions. (Containers + Queues require the Workers Paid plan.)

## Production queue + Container pipeline

End-to-end design for Tier 5 (not wired in take-home — explain in interview):

```mermaid
sequenceDiagram
  participant UI as SPA upload
  participant API as Worker API
  participant R2 as R2 bucket
  participant Q as Queue
  participant C as FFmpeg Container
  participant DB as Neon Postgres

  UI->>API: POST /media/upload (raw MP4)
  API->>R2: put immutable key
  API->>Q: enqueue { key, ownerId, sessionId }
  API-->>UI: 201 { key, url }

  Q->>C: consume job (retry + DLQ)
  C->>R2: read source object
  C->>C: transcode 720p HLS + poster AVIF/WebP
  C->>R2: write renditions (content-addressed)
  C->>API: PATCH /sessions/:id { hlsUrl, videoPoster } (service token)

  Note over Q,C: Idempotency key = source object hash<br/>DLQ for poison messages after N retries
```

**Operational notes:**

- **Idempotency:** job id = SHA-256 of source bytes; skip if renditions already exist in R2.
- **Retries:** exponential backoff; move to DLQ after 5 failures; alert on DLQ depth.
- **Renditions:** 720p H.264 + optional 1080p on paid tier; poster at upload time for fast LCP.
- **Cost:** Containers bill per CPU-ms; batch overnight transcodes off peak; keep free-tier local script for dev.
