# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

## [1.0.0] — 2026-06

### Added

- Game Session Dashboard SPA (overview + editable live scores, match history + video).
- Hono REST API (`/sessions` CRUD subset) + SQLite Durable Object websockets.
- Neon Postgres schema with Row-Level Security on every table; `withPrincipal()` enforcement.
- Staging + production environments on Cloudflare with per-env Neon branches, R2 buckets, secrets.
- Test suite (unit, RLS isolation, e2e/a11y), docs hub, ADRs, diagrams, DX scripts.

[Unreleased]: https://github.com/humza-butt/oche/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/humza-butt/oche/compare/v0.0.0...v1.0.0
