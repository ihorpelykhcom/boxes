# 1,000,000 Checkboxes

A shared real-time grid of **1,000,000 checkboxes** (`1,000 × 1,000`) stored in **122 KB** (`Uint8Array(125_000)`), synchronized live for everyone on **Cloudflare Workers + SQLite Durable Objects + WebSocket Hibernation**, and rendered on a virtualized **60 FPS HTML5 Canvas**.

## Features
- **1,000,000 shared checkboxes** with instant optimistic toggles and live remote pulse ripples.
- **122 KB bitset architecture** — zero SQL rows per checkbox, zero D1 hammering.
- **SQLite-backed Durable Object** (`new_sqlite_classes`) compatible with the Cloudflare Workers **Free Plan**, persisting dirty chunks via `alarm()` every 15 seconds even if a user closes the tab immediately.
- **80 ms client micro-batching** + per-connection server rate limiting (`25 toggles/sec`).
- **Interactive 100×100 radar minimap** showing live density and click flashes.
- **Smooth pan, zoom, Jump-to-#, and Random** controls + `localStorage` personal click counter.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, HTML5 Canvas
- **Edge Backend:** Cloudflare Workers, Durable Objects (SQLite + WebSocket Hibernation)

## Quick Start
```bash
pnpm install
pnpm test
pnpm run typecheck
pnpm run build
```

## Deploy to Cloudflare Workers
1. Configure `wrangler.jsonc` route/domain.
2. Add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to **GitHub Actions Secrets** (or run `pnpm run deploy` locally).
3. Push to `main` — GitHub Actions builds and deploys automatically.

## Endpoints
- `GET /health` — health check JSON
- `GET /api/state` — raw `125,000`-byte binary bitset (`X-Boxes-Checked`, `X-Boxes-Online`)
- `GET /api/stats` — `{ total, checked, online }`
- `GET /ws` — real-time WebSocket stream

## License
MIT
