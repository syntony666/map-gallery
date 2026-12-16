# Map Gallery

> **Archived** — project completed and frozen as of December 2026; kept for reference.

[![License: PolyForm Noncommercial](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Hono](https://img.shields.io/badge/Hono-4-E36002?logo=hono&logoColor=white)](https://hono.dev)

A personal photo gallery organized by geography — photos are grouped by area on an interactive map of Taiwan, with collections, a paginated photo grid, and photo management. npm workspaces monorepo: `apps/web` is a React SPA, `apps/api` is a small REST API backed by SQLite, `packages/shared` carries the shared types.

## Features

- Interactive Taiwan map (SVG, svg-pan-zoom + Hammer gestures) — pan, zoom, and select regions to browse areas
- Photo grid per area with pagination, batch selection, and manage toolbars
- Collections — group photos into named sets within each area (many-to-many)
- Photo detail viewer and editor with collection tagging
- Area covers and descriptions
- Challenge tours — checkpointed events with GPS check-ins, monthly cadence, and auto-generated stamp albums
- Photo upload — admin-token-gated; client-side compression to ≤1024px WebP (WASM fallback for Safari/Firefox)
- Bilingual intro page (zh/en toggle)

## Stack

- **Web** — React 19, Vite, Tailwind CSS 4, React Router, svg-pan-zoom / hammerjs
- **API** — Hono on Node.js, Drizzle ORM, better-sqlite3
- **Repo** — npm workspaces, shared TypeScript types in `packages/shared`

## Requirements

- Node.js (LTS) + npm — developed and deployed on Node 22
- `better-sqlite3` runs `node-gyp rebuild` at install: either have a toolchain
  (`build-essential` + `python3`), or use `npm install --ignore-scripts` to fall
  back to the bundled prebuilt binary

## Usage

```bash
npm install         # install workspaces
npm run init        # migrate DB + seed areas + build all workspaces

npm run dev         # web on :5173 (proxies /api) + api on :8787

# production-style: API serves the built SPA on :8787
npm run prepare:production && npm start
```

Other commands:

```bash
npm run build          # build all workspaces
npm run typecheck      # typecheck all workspaces
npm run db:seed:demo   # load the demo dataset (a prod DB snapshot, including
                       # demo check-ins) and copy apps/api/seed-photos/ into
                       # data/uploads/
npm run lint --workspace=@map-gallery/web
```

SQLite data lives in `apps/api/data/`; migrations are managed by drizzle-kit (`apps/api/drizzle/`).

## License

[PolyForm Noncommercial 1.0.0](LICENSE) — free to use and modify for noncommercial purposes with attribution. Commercial use requires a separate paid license — contact me@syntony666.com.
