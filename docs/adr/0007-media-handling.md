# 0007 - Media handling & transcoding

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** The README grades efficient image/video handling; Containers/Queues cost money.
- **Decision:** Serve from R2 (byte-range, posters, responsive AVIF/WebP, signed URLs); transcode FFmpeg offline for free; document the Queue+Container pipeline as production.
- **Consequences:** Demonstrates real format/codec work at £0; the automated pipeline is described, not deployed, on the free tier.
