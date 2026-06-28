# Media handling

## Serving (in scope)

- R2 with immutable hashed keys + long cache; CDN delivery, zero egress.
- Photos: responsive AVIF/WebP (`srcset`/`sizes`), no-CLS dimensions, lazy/async.
- Video: poster + `preload="metadata"`; HTTP byte-range for seeking; HLS when present with MP4 fallback and Media Capabilities source selection.
- Private assets via signed, short-lived URLs.

## Transcoding

- **Free (default):** `scripts/transcode-local.mjs` runs FFmpeg locally → poster (AVIF/WebP) + one 720p H.264 HLS rendition → upload to R2 → set `video_poster` / `hls_url`.
- **Production design:** R2 upload event → Cloudflare Queue → FFmpeg in a Cloudflare Container → write HLS/poster to R2 → update DB, with idempotency, retries/DLQ, and multiple renditions. (Containers + Queues require the Workers Paid plan.)
