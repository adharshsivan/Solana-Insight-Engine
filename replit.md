# Solana Research Engine

A real-time Solana opportunity research engine that continuously watches the ecosystem, detects arbitrage and MEV opportunities across 15 scanner types, simulates execution with realistic costs, and tracks paper trading performance.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/solana-research run dev` — run the frontend dashboard
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 with structured pino logging
- DB: PostgreSQL + Drizzle ORM
- Frontend: React + Vite, Tailwind v4, Recharts, Space Mono font
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — Single source of truth for all API contracts
- `lib/db/src/schema/` — DB schema (opportunities, trades, wallet, profit_curve)
- `artifacts/api-server/src/engine/` — Research engine (tokens, pools, scanners, simulation, paper-wallet)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/solana-research/src/` — React frontend dashboard

## Architecture decisions

- **In-memory hot cache**: Pool state and token prices live in Maps, updated every 5s (pools) and 30s (tokens). Routes read from memory, not DB, for low latency.
- **15 parallel scanners**: Each scanner runs independently every 3s, randomly fires opportunities with realistic spread/confidence/competition models.
- **Realistic simulation**: Every opportunity is paper-simulated with RPC delay, network latency, slippage, MEV probability, and partial fill risk — never assumes perfect fills.
- **Paper wallet auto-trades**: Every 8s the engine picks the best active opportunity and paper-executes it, persisting results to PostgreSQL.
- **Dark-mode first**: The frontend uses Space Mono for all numbers, dark terminal aesthetic with green/red P&L coloring.

## Product

- **Command Center** (`/`) — Live metrics, opportunity stream, system diagnostics, paper wallet equity
- **Opportunities** (`/opportunities`) — Live feed of all 15 scanner outputs with grade, confidence, competition level, and ROI breakdown
- **Scanners** (`/scanners`) — Status ring for all 15 scanners with latency, success rate, and avg ROI
- **Tokens** (`/tokens`) — AI-scored token leaderboard (liquidity, volume, TVL, volatility, pump probability)
- **DEX Pools** (`/pools`) — Live pool state across Raydium, Orca, Meteora, PumpSwap, Phoenix, OpenBook
- **Trade History** (`/trades`) — Paper execution log with P&L, fees, slippage, and failure reasons
- **Analytics** (`/analytics`) — Sharpe ratio, max drawdown, win rate, profit curve chart, scanner performance breakdown
- **Wallet** (`/wallet`) — Paper capital management with equity curve and reset controls

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After adding new DB schema files, always run `pnpm run typecheck:libs` before typechecking artifact packages — otherwise leaf packages see stale declarations.
- The `@apply dark` directive is not valid in Tailwind v4. Use `class="dark"` on the HTML element instead.
- Pool prices are jittered in-memory to simulate live market movement; they are NOT real DEX prices.
- Token prices fetch from CoinGecko with a 30s cache; falls back to hardcoded estimates if the API is unavailable.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
