# 0003 - SQLite Durable Object for realtime

- **Status:** Accepted
- **Date:** 2026-06
- **Context:** The brief allows polling or websockets; we want the idiomatic, free-tier real-time primitive.
- **Decision:** Use a SQLite-backed Durable Object (new_sqlite_classes) with hibernatable WebSockets and a simulate alarm.
- **Consequences:** Free-tier eligible, idle rooms cost nothing, idiomatic on Cloudflare; polling remains the documented fallback.
