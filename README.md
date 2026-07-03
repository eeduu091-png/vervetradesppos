# Verve Trades (PropOS)

> A real-time Prop Firm Trading Operating System that answers one question: *"Am I still safe to trade this account?"*

Verve Trades connects directly to any MetaTrader 5 account, continuously monitors prop firm rule compliance, analyzes performance, predicts risk, and manages multiple funded accounts from a single institutional-grade command center.

## Features

- **Any MT5 broker** — connect unlimited accounts from FTMO, 5ers, IC Markets, Pepperstone, or any other MT5 broker. Free-text broker name, no vendor lock-in.
- **Prop Firm Rule Engine** — pre-built templates (FTMO-style, 5ers-style, Funding Pips-style) plus fully custom rule profiles. Real-time evaluation of daily loss, max loss, profit target, trading days, consistency, and trading restrictions.
- **Real-Time Risk Shield** — composite 0-100 health score, animated risk rings, decision-centric banners ("DAILY RISK: DANGER. $2,160 remaining. Reduce size.").
- **Automated Trade Journal** — auto-imported closed trades with full context, manual enrichment (tags, emotions, mistakes, notes, screenshots).
- **Trading DNA & AI Coach** — behavioral archetype identification, highest-edge setup detection, statistical weakness surfacing, daily morning/evening briefings. **The AI never generates trade signals or financial advice — it only analyzes execution and behavior.**
- **Admin Portal** — user management (suspend / activate / reset password / delete), MT5 bridge worker monitoring, prop firm template CRUD, billing (Stripe), immutable audit logs.
- **Institutional Security** — AES-256-GCM authenticated encryption for MT5 credentials at rest, mandatory email verification, optional TOTP 2FA, role-based access control, strict row-level isolation.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 with shadcn/ui (New York)
- **Database**: Prisma ORM (SQLite for dev, Postgres for production)
- **Auth**: NextAuth.js v4 (Credentials provider, JWT sessions, TOTP 2FA via otplib)
- **Crypto**: AES-256-GCM via Node.js `crypto` (no third-party deps)
- **Charts**: Recharts + custom SVG sparklines
- **Animation**: Framer Motion
- **State**: Zustand (client) + React Server Components (server)

## Architecture

Per SRS §2.1, the system uses a **hybrid Vercel-native architecture**:

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  Vercel Frontend │ HTTP│  MT5 Bridge      │ TCP │  MetaTrader 5    │
│  (Next.js)       │◄───►│  Service         │◄───►│  Broker Servers  │
│                  │     │  (Render/Railway)│     │  (via MetaApi)   │
└──────────────────┘     └──────────────────┘     └──────────────────┘
        │
        ▼
┌──────────────────┐
│  Postgres        │
│  (Neon/Supabase) │
└──────────────────┘
```

- The **Vercel-hosted Next.js app** handles all UI, auth, API routes, and database access.
- The **MT5 Bridge Service** (`mini-services/mt5-bridge/`) is the external persistent worker that maintains TCP connections to MT5 broker servers — something Vercel serverless cannot do. Deploy it separately to Render / Railway / Fly.io.
- The bridge uses [MetaApi.cloud](https://metaapi.cloud) SDK to connect to real MT5 brokers from any platform (no Windows required). Users register their MT5 account on the MetaApi dashboard, then this bridge proxies connection requests.
- **Two modes**:
  - **Real mode** (`METAAPI_API_KEY` set on the bridge): connects to real MT5 broker servers via MetaApi
  - **Simulation mode** (no API key): returns realistic data, clearly logged — useful for development and demos
- The Next.js app calls the bridge via HTTP: `POST /connect`, `GET /sync/:accountId`, `POST /disconnect`. Set `MT5_BRIDGE_URL` on Vercel to your bridge's public URL.

### MT5 Bridge Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Health check + mode (real/simulation) + active connection count |
| `POST` | `/connect` | Connect to MT5 broker — body: `{ accountId, login, password, server, broker, startingBalance, currency, leverage }` |
| `GET` | `/sync/:accountId` | Refresh account data (balance, equity, margin, positions) from MT5 |
| `POST` | `/disconnect` | Close the MT5 TCP connection — body: `{ accountId }` |

## Quick Start (Local Dev)

```bash
# 1. Install dependencies
bun install

# 2. Set up environment
cp .env.example .env
# Edit .env — at minimum set NEXTAUTH_SECRET and MT5_ENC_KEY to strong random values.
# Set METAAPI_API_KEY to connect to REAL MT5 brokers (optional — simulation mode works without it).

# 3. Push database schema
bun run db:push

# 4. Seed admin + demo users + prop firm templates
bun run db:seed

# 5. Start the MT5 bridge service (port 3001)
cd mini-services/mt5-bridge && bun install && cd ../..
bun run --filter mini-services/mt5-bridge dev
# (or: cd mini-services/mt5-bridge && bun run dev)

# 6. Start the Next.js dev server (port 3000)
bun run dev
```

Open http://localhost:3000.

**To enable real MT5 connections** (instead of simulation mode):
1. Sign up at [metaapi.cloud](https://metaapi.cloud) (free tier available)
2. Register your MT5 account on the MetaApi dashboard — enter your MT5 login, password, server, and broker
3. Generate an API token at **Account → API tokens**
4. Set `METAAPI_API_KEY=your_token` in `mini-services/mt5-bridge/.env` (this file is gitignored — never commit API keys)
5. Restart the bridge — it will log `Mode: REAL (MetaApi.cloud)` on startup

> ⚠️ **Security**: Treat your `METAAPI_API_KEY` like a password. It grants full access to your MetaApi account (read your MT5 account data, create new provisioning profiles, etc.). Never commit it to source control. The `.env*` pattern is in `.gitignore` — keep it there. If a key is leaked, revoke it immediately at metaapi.cloud → Account → API tokens.

### Demo Credentials (from seed)

- **Admin**: `admin@verve.io` / `admin123`
- **User**: `demo@verve.io` / `demo1234`

Or sign up a fresh account — email verification is auto-completed for demo convenience (in production, the token would be sent via Resend).

## Deploy to Vercel

### 1. Database

Use a managed Postgres (recommended: [Neon](https://neon.tech) or [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres)). Grab the connection string.

### 2. Push schema to production DB

```bash
DATABASE_URL="postgresql://..." bun run db:push
DATABASE_URL="postgresql://..." bun run db:seed
```

### 3. Vercel Project

1. Push this repo to GitHub.
2. In Vercel, **New Project** → import the repo.
3. Framework preset: **Next.js** (auto-detected).
4. The `vercel.json` is already configured — no build settings to change.

### 4. Environment Variables (Vercel Dashboard → Settings → Environment Variables)

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | Postgres connection string |
| `NEXTAUTH_SECRET` | ✅ | `openssl rand -base64 32` |
| `NEXTAUTH_URL` | ✅ | `https://your-domain.vercel.app` |
| `MT5_ENC_KEY` | ✅ | `openssl rand -hex 32` — used to derive AES-256 key |
| `GOOGLE_CLIENT_ID` | optional | Enable Google OAuth |
| `GOOGLE_CLIENT_SECRET` | optional | Enable Google OAuth |
| `DISCORD_CLIENT_ID` | optional | Enable Discord OAuth |
| `DISCORD_CLIENT_SECRET` | optional | Enable Discord OAuth |
| `RESEND_API_KEY` | optional | Transactional email (verification tokens, alerts) |
| `STRIPE_SECRET_KEY` | optional | Live billing |
| `STRIPE_WEBHOOK_SECRET` | optional | Stripe webhook signature verification |
| `PUSHER_APP_ID` | optional | Real-time MT5 tick streaming |
| `PUSHER_KEY` | optional | Real-time MT5 tick streaming |
| `PUSHER_SECRET` | optional | Real-time MT5 tick streaming |
| `PUSHER_CLUSTER` | optional | Real-time MT5 tick streaming |
| `BLOB_READ_WRITE_TOKEN` | optional | Trade screenshot storage |

### 5. Deploy

Click **Deploy** in Vercel. The first build will take ~60 seconds.

### 6. MT5 Bridge Service (separate deployment)

The MT5 bridge is **not** part of the Vercel deploy — it runs on a persistent host that can maintain long-lived TCP connections to MT5 broker servers.

**Deploy `mini-services/mt5-bridge/` to Render / Railway / Fly.io:**

1. Create a new Web Service pointing to the `mini-services/mt5-bridge/` directory
2. Build command: `bun install`
3. Start command: `bun index.ts`
4. Set environment variables:
   - `METAAPI_API_KEY` — your MetaApi.cloud API token (required for real MT5 connections)
5. The bridge will listen on its assigned port (default 3001, or use `$PORT` on Render/Railway which auto-injects)

**Wire it to Vercel:**

Set `MT5_BRIDGE_URL=https://your-mt5-bridge.onrender.com` in Vercel env vars. The Next.js app will call the bridge at this URL for all MT5 operations (`/connect`, `/sync/:id`, `/disconnect`).

**Architecture flow:**
1. User links MT5 account → Next.js `/api/accounts` POST → calls bridge `/connect`
2. Bridge connects to MT5 broker via MetaApi SDK → returns real account data (balance, equity, margin)
3. Next.js stores the encrypted credentials + real account state in Postgres
4. User clicks "Re-sync" → Next.js `/api/accounts/[id]/sync` → calls bridge `/sync/:id` → returns refreshed data
5. User disconnects → Next.js calls bridge `/disconnect` → bridge closes the MT5 TCP connection

**Real MT5 connection requires:**
- A [MetaApi.cloud](https://metaapi.cloud) account (free tier: 1 MT5 account, paid tiers for more)
- Your MT5 account registered on the MetaApi dashboard
- The `METAAPI_API_KEY` env var set on the bridge service

Without `METAAPI_API_KEY`, the bridge runs in **simulation mode** — it returns realistic data but does NOT actually connect to broker servers. This is clearly logged on bridge startup and in every `/connect` response (`mode: "simulation"`).

## API Reference

### Auth
- `POST /api/auth/register` — create account (returns verification token)
- `POST /api/auth/verify-email` — verify email with token
- `GET/POST /api/auth/[...nextauth]` — NextAuth handler (login, logout, session)

### MT5 Accounts
- `GET /api/accounts` — list current user's MT5 accounts
- `POST /api/accounts` — link a new MT5 account (password AES-256 encrypted at rest)
- `PATCH /api/accounts/[id]` — update account (ruleSetId, phase)
- `DELETE /api/accounts/[id]` — disconnect account

### User
- `GET /api/me` — current user context
- `GET/PATCH /api/settings` — profile + notification preferences
- `GET/DELETE /api/sessions` — list / revoke active sessions

### Admin (ADMIN role only)
- `GET /api/admin/users` — list all users
- `PATCH /api/admin/users/[id]` — suspend / activate / reset_password
- `DELETE /api/admin/users/[id]` — delete user
- `GET /api/admin/audit` — immutable audit log (most recent 100)
- `GET /api/admin/workers` — MT5 bridge worker status

### Prop Firm Templates
- `GET /api/prop-templates` — list global templates
- `POST /api/prop-templates` — create new template (admin only)

## Security

- **MT5 passwords**: AES-256-GCM authenticated encryption at rest. Format `iv:tag:ciphertext` (base64). Any tampering with stored ciphertext is detected.
- **User passwords**: bcrypt with 12 rounds.
- **Sessions**: JWT, 30-day maxAge, httpOnly cookies.
- **2FA**: TOTP via otplib (Google Authenticator / Authy compatible).
- **Row-level isolation**: every API route enforces `userId` scoping via `requireUser()` / `requireAdmin()` helpers.
- **Audit logs**: immutable, append-only. Every admin action (suspend, activate, reset password, delete, settings update, MT5 link) is recorded with actor, target, IP, and timestamp.

## Project Structure

```
├── prisma/schema.prisma          # Full database schema
├── scripts/seed.ts               # Seeds admin + demo users + templates
├── src/
│   ├── app/
│   │   ├── api/                  # 9 API route handlers
│   │   ├── layout.tsx            # Inter + JetBrains Mono fonts, dark mode
│   │   ├── page.tsx              # SPA router using useSession + Zustand
│   │   └── globals.css           # Verve Trades theme
│   ├── components/
│   │   ├── auth/                 # Landing, Login, Signup, VerifyEmail, Onboarding
│   │   ├── settings/             # SettingsScreen (4 tabs)
│   │   ├── ui/                   # shadcn/ui components
│   │   └── verve/                # Signature HCI widgets + views
│   │       ├── RiskRing.tsx
│   │       ├── PropShield.tsx
│   │       ├── HealthScore.tsx
│   │       ├── Sparkline.tsx
│   │       ├── DecisionBanner.tsx
│   │       ├── StatusDot.tsx
│   │       ├── Sidebar.tsx
│   │       ├── CommandBar.tsx
│   │       └── views/
│   │           ├── DashboardView.tsx     # Command Center
│   │           ├── AccountsView.tsx      # MT5 account management
│   │           ├── RulesView.tsx         # Prop firm rule engine
│   │           ├── JournalView.tsx       # Trade journal
│   │           ├── AnalyticsView.tsx     # Trading DNA + segmentation
│   │           ├── CoachView.tsx         # AI Coach (no trade signals)
│   │           └── AdminView.tsx         # Admin portal (5 tabs)
│   ├── lib/
│   │   ├── auth.ts               # NextAuth config + role helpers
│   │   ├── crypto.ts             # AES-256-GCM encryption
│   │   ├── db.ts                 # Prisma client
│   │   ├── store.ts              # Zustand store for client routing
│   │   ├── types.ts              # Domain types
│   │   ├── mock-data.ts          # Demo content (rule templates, sparklines)
│   │   └── utils.ts              # cn() helper
│   └── types/next-auth.d.ts      # NextAuth type augmentation
├── .env.example                  # All env vars documented
├── vercel.json                   # Vercel deployment config
└── package.json
```

## AI Coach Constraint

Per SRS §3.7, the AI Trading Coach **only analyzes execution and behavior**. It will never generate:
- Trade signals (entry / exit / stop loss)
- Position size recommendations
- Financial advice
- Market predictions

It only surfaces patterns ("You increase position size after 2 consecutive losses"), strengths ("London Breakout is your highest-edge setup"), weaknesses ("Win rate drops 40% after 18:00 UTC"), and behavioral adjustments ("Cap daily trade count at 5").

## License

Proprietary. © 2026 Verve Trades.
