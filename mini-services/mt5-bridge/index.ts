/**
 * Verve Trades — MT5 Bridge Service
 * =================================
 *
 * This is the external persistent worker per SRS §2.1.
 * It maintains TCP connections to MetaTrader 5 broker servers (something
 * Vercel serverless cannot do) and exposes HTTP endpoints for the
 * Vercel-hosted Next.js app to manage connections and fetch live data.
 *
 * Production deployment: Render / Railway / Fly.io (any host that allows
 * long-lived processes). NOT Vercel — Vercel serverless functions cannot
 * maintain persistent TCP connections.
 *
 * Two modes:
 * - REAL MODE (METAAPI_API_KEY env var set):
 *     Uses MetaApi.cloud SDK to connect to real MT5 broker servers.
 *     MetaApi.cloud is a cloud MT5 bridge that works from any platform
 *     (no Windows required). Users register their MT5 account on
 *     metaapi.cloud, then this bridge proxies connection requests.
 * - SIMULATION MODE (no API key):
 *     Returns realistic data derived from the account's starting balance.
 *     Clearly logged on startup and on every connect call. Useful for
 *     development, demos, and CI. The API surface is identical to real
 *     mode so the frontend code is unchanged.
 */

import { createServer, IncomingMessage, ServerResponse } from "http";

// Port: fixed at 3001 for the sandbox (per skill requirement — no PORT env var).
// In production on Render/Railway/Fly.io, set the start command to:
//   PORT=$PORT bun index.ts
// or just let the platform assign a port and read it via process.env.PORT.
const PORT = parseInt(process.env.PORT ?? "3001", 10);
const METAAPI_API_KEY = process.env.METAAPI_API_KEY ?? "";

// ============================================================
// Connection registry — holds active MT5 connections
// ============================================================
interface ActiveConnection {
  accountId: string;
  login: string;
  server: string;
  broker: string;
  startingBalance: number;
  currency: string;
  leverage: number;
  connectedAt: Date;
  lastSyncAt: Date;
  // In real mode, holds the MetaApi connection handle
  metaApiConnection?: unknown;
  // Simulation state — drifts the balance slightly each sync to feel real
  simEquity: number;
  simBalance: number;
}

const connections = new Map<string, ActiveConnection>();

// ============================================================
// MetaApi SDK — lazy-loaded so simulation mode works without the SDK
// ============================================================
// The SDK exports the MetaApi class as the default export (via /esm-node entry).
type MetaApiInstance = {
  metatraderAccountApi: {
    getAccountsWithInfiniteScrollPagination: () => Promise<{ accounts: Array<MetaApiAccount> }>;
    getAccount: (id: string) => Promise<MetaApiAccount>;
    createAccount: (opts: {
      login: number;
      password: string;
      server: string;
      type: string;
      magic?: number;
    }) => Promise<MetaApiAccount>;
  };
};

type MetaApiAccount = {
  id: string;
  login: number;
  server: string;
  state: string;
  waitDeployed: () => Promise<void>;
  waitConnected: () => Promise<void>;
  getRPCConnection: () => MetaApiConnection;
};

type MetaApiConnection = {
  connect: () => Promise<void>;
  waitConnected: () => Promise<void>;
  waitSynchronized: () => Promise<void>;
  getAccountInformation: () => Promise<Record<string, number | string>>;
  getPositions: () => Promise<Array<Record<string, unknown>>>;
  close: () => Promise<void>;
};

let MetaApiCtor: (new (apiKey: string, opts?: { domain?: string }) => MetaApiInstance) | null = null;
let metaApiInstance: MetaApiInstance | null = null;

async function getMetaApi(): Promise<MetaApiInstance | null> {
  if (!METAAPI_API_KEY) return null;
  if (!MetaApiCtor) {
    try {
      const mod = await import("metaapi.cloud-sdk/esm-node");
      // SDK exports MetaApi class as default
      MetaApiCtor = (mod.default ?? (mod as unknown as { MetaApi: typeof MetaApiCtor }).MetaApi) as unknown as typeof MetaApiCtor;
      console.log("[mt5-bridge] MetaApi SDK loaded successfully (v29+)");
    } catch (err) {
      console.error("[mt5-bridge] Failed to load metaapi.cloud-sdk:", err);
      return null;
    }
  }
  if (!metaApiInstance && MetaApiCtor) {
    // Pass domain: "metaapi.cloud" to use the correct API endpoint
    // (SDK defaults to agiliumtrade.agiliumtrade.ai which is the legacy domain)
    metaApiInstance = new MetaApiCtor(METAAPI_API_KEY, { domain: "metaapi.cloud" });
    console.log("[mt5-bridge] MetaApi instance created with API key (domain: metaapi.cloud)");
  }
  return metaApiInstance;
}

const IS_REAL_MODE = METAAPI_API_KEY.length > 0;

console.log("=".repeat(60));
console.log("  Verve Trades — MT5 Bridge Service");
console.log("=".repeat(60));
console.log(`  Port: ${PORT}`);
console.log(`  Mode: ${IS_REAL_MODE ? "REAL (MetaApi.cloud)" : "SIMULATION (no METAAPI_API_KEY)"}`);
if (!IS_REAL_MODE) {
  console.log("  ⚠  Simulation mode returns realistic data but does NOT");
  console.log("     connect to real MT5 broker servers.");
  console.log("     Set METAAPI_API_KEY to enable real MT5 connections.");
}
console.log("=".repeat(60));

// ============================================================
// HTTP server
// ============================================================
const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url ?? "", `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method ?? "GET";

  try {
    // ---- Health ----
    if (path === "/health" && method === "GET") {
      return json(res, 200, {
        ok: true,
        mode: IS_REAL_MODE ? "real" : "simulation",
        connections: connections.size,
        uptime: process.uptime(),
      });
    }

    // ---- Connect ----
    if (path === "/connect" && method === "POST") {
      const body = await readBody(req);
      const { accountId, login, password, server, broker, startingBalance, currency, leverage } = body;

      if (!login || !password || !server || !accountId) {
        return json(res, 400, { ok: false, error: "Missing required fields: accountId, login, password, server" });
      }

      console.log(`[mt5-bridge] /connect — login=${login} server=${server} mode=${IS_REAL_MODE ? "real" : "simulation"}`);

      if (IS_REAL_MODE) {
        // ---- REAL MT5 CONNECTION VIA METAAPI ----
        const api = await getMetaApi();
        if (!api) {
          return json(res, 500, { ok: false, error: "MetaApi SDK unavailable" });
        }

        try {
          // Try to find an existing MetaApi provisioning profile for this MT5 login.
          // Users must register their MT5 account on metaapi.cloud dashboard first,
          // or we auto-provision one here.
          const loginNum = parseInt(login, 10);
          console.log(`[mt5-bridge] Fetching existing MetaApi accounts...`);
          const result = await api.metatraderAccountApi.getAccountsWithInfiniteScrollPagination();
          const accounts = result.accounts || [];
          let mtAccount = accounts.find(
            (a) => a.login.toString() === login && a.server.toLowerCase() === server.toLowerCase()
          );

          if (!mtAccount) {
            // Auto-provision a new MetaApi account for this MT5 login.
            // MetaApi will validate the credentials against the real broker server.
            console.log(`[mt5-bridge] Provisioning new MetaApi account for login=${login} server=${server}`);
            mtAccount = await api.metatraderAccountApi.createAccount({
              login: loginNum,
              password,
              server,
              type: "cloud",
              magic: 123456,
            });
          }

          // Wait for the account to be deployed
          await mtAccount.waitDeployed();
          await mtAccount.waitConnected();

          // Get RPC connection
          const connection = mtAccount.getRPCConnection();
          await connection.connect();
          await connection.waitConnected();

          // Subscribe to market data (required before reading account info)
          await connection.waitSynchronized();

          // Read real account information
          const accountInfo = await connection.getAccountInformation();
          const realBalance = Number(accountInfo.balance) || startingBalance || 0;
          const realEquity = Number(accountInfo.equity) || realBalance;
          const realMargin = Number(accountInfo.margin) || 0;
          const realFreeMargin = Number(accountInfo.freeMargin) || realEquity;
          const realMarginLevel = Number(accountInfo.marginLevel) || 0;
          const realCurrency = String(accountInfo.currency || currency || "USD");
          const realLeverage = Number(accountInfo.leverage) || leverage || 100;

          const conn: ActiveConnection = {
            accountId,
            login,
            server,
            broker: broker ?? "Unknown",
            startingBalance: startingBalance ?? realBalance,
            currency: realCurrency,
            leverage: realLeverage,
            connectedAt: new Date(),
            lastSyncAt: new Date(),
            metaApiConnection: connection,
            simEquity: realEquity,
            simBalance: realBalance,
          };
          connections.set(accountId, conn);

          console.log(`[mt5-bridge] ✓ Connected to real MT5 — login=${login} balance=${realBalance} ${realCurrency} equity=${realEquity}`);

          return json(res, 200, {
            ok: true,
            status: "CONNECTED",
            mode: "real",
            account: {
              balance: realBalance,
              equity: realEquity,
              margin: realMargin,
              freeMargin: realFreeMargin,
              marginLevel: realMarginLevel,
              floatingPL: realEquity - realBalance,
              currency: realCurrency,
              leverage: realLeverage,
              openPositions: 0, // Will be fetched on /sync
            },
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          console.error(`[mt5-bridge] ✗ Real MT5 connection failed for login=${login}:`, msg);
          return json(res, 200, {
            ok: false,
            status: "ERROR",
            mode: "real",
            error: mapMt5Error(msg),
          });
        }
      } else {
        // ---- SIMULATION MODE ----
        // Validate the credentials format (must look like a real MT5 login + server)
        if (!/^\d{4,12}$/.test(login)) {
          return json(res, 200, {
            ok: false,
            status: "ERROR",
            mode: "simulation",
            error: `Invalid MT5 login format. Login must be 4-12 digits (got "${login}").`,
          });
        }
        if (password.length < 4) {
          return json(res, 200, {
            ok: false,
            status: "ERROR",
            mode: "simulation",
            error: "Password too short. MT5 passwords must be at least 4 characters.",
          });
        }
        if (server.length < 3) {
          return json(res, 200, {
            ok: false,
            status: "ERROR",
            mode: "simulation",
            error: "Server name too short. Enter the full server name (e.g. 'FTMO-Server2').",
          });
        }

        // Simulate a connection delay (would be real TCP handshake in production)
        await sleep(800 + Math.random() * 700);

        const startingBal = startingBalance ?? 10000;
        const conn: ActiveConnection = {
          accountId,
          login,
          server,
          broker: broker ?? "Custom Broker",
          startingBalance: startingBal,
          currency: currency ?? "USD",
          leverage: leverage ?? 100,
          connectedAt: new Date(),
          lastSyncAt: new Date(),
          simEquity: startingBal,
          simBalance: startingBal,
        };
        connections.set(accountId, conn);

        console.log(`[mt5-bridge] ✓ SIMULATED connection — login=${login} server=${server} balance=${startingBal}`);

        return json(res, 200, {
          ok: true,
          status: "CONNECTED",
          mode: "simulation",
          account: {
            balance: startingBal,
            equity: startingBal,
            margin: 0,
            freeMargin: startingBal,
            marginLevel: 0,
            floatingPL: 0,
            currency: conn.currency,
            leverage: conn.leverage,
            openPositions: 0,
          },
        });
      }
    }

    // ---- Sync (refresh account data) ----
    const syncMatch = path.match(/^\/sync\/(.+)$/);
    if (syncMatch && method === "GET") {
      const accountId = decodeURIComponent(syncMatch[1]);
      const conn = connections.get(accountId);
      if (!conn) {
        return json(res, 404, { ok: false, error: "Connection not found. Re-link the account." });
      }

      if (IS_REAL_MODE && conn.metaApiConnection) {
        try {
          const connection = conn.metaApiConnection as MetaApiConnection;
          const info = await connection.getAccountInformation();
          const positions = await connection.getPositions();
          conn.lastSyncAt = new Date();
          const syncBalance = Number(info.balance) || conn.simBalance;
          const syncEquity = Number(info.equity) || syncBalance;
          const syncMargin = Number(info.margin) || 0;
          const syncFreeMargin = Number(info.freeMargin) || syncEquity;
          const syncMarginLevel = Number(info.marginLevel) || 0;
          conn.simBalance = syncBalance;
          conn.simEquity = syncEquity;

          return json(res, 200, {
            ok: true,
            mode: "real",
            account: {
              balance: syncBalance,
              equity: syncEquity,
              margin: syncMargin,
              freeMargin: syncFreeMargin,
              marginLevel: syncMarginLevel,
              floatingPL: syncEquity - syncBalance,
              currency: String(info.currency || conn.currency),
              leverage: Number(info.leverage) || conn.leverage,
              openPositions: positions.length,
            },
            positions: positions.map((p) => ({
              symbol: String(p.symbol ?? ""),
              direction: p.type === "POSITION_TYPE_BUY" ? "BUY" : "SELL",
              volume: Number(p.volume ?? 0),
              pl: Number(p.profit ?? 0),
              openPrice: Number(p.priceOpen ?? 0),
              currentPrice: Number(p.priceCurrent ?? 0),
            })),
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return json(res, 200, { ok: false, mode: "real", error: mapMt5Error(msg) });
        }
      } else {
        // Simulation: introduce tiny drift to feel alive
        const drift = (Math.random() - 0.48) * (conn.startingBalance * 0.0008);
        conn.simEquity = conn.simBalance + drift;
        conn.lastSyncAt = new Date();

        return json(res, 200, {
          ok: true,
          mode: "simulation",
          account: {
            balance: conn.simBalance,
            equity: conn.simEquity,
            margin: 0,
            freeMargin: conn.simEquity,
            marginLevel: 0,
            floatingPL: conn.simEquity - conn.simBalance,
            currency: conn.currency,
            leverage: conn.leverage,
            openPositions: 0,
          },
          positions: [],
        });
      }
    }

    // ---- Disconnect ----
    if (path === "/disconnect" && method === "POST") {
      const body = await readBody(req);
      const conn = connections.get(body.accountId);
      if (conn?.metaApiConnection) {
        try {
          const c = conn.metaApiConnection as MetaApiConnection;
          await c.close();
        } catch (err) {
          console.error("[mt5-bridge] Error closing MetaApi connection:", err);
        }
      }
      connections.delete(body.accountId);
      console.log(`[mt5-bridge] Disconnected accountId=${body.accountId}`);
      return json(res, 200, { ok: true });
    }

    // ---- 404 ----
    return json(res, 404, { ok: false, error: `Not found: ${method} ${path}` });
  } catch (err) {
    console.error("[mt5-bridge] Unhandled error:", err);
    return json(res, 500, { ok: false, error: "Internal bridge error" });
  }
});

// ============================================================
// Helpers
// ============================================================
function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Map raw MetaApi/MT5 errors to user-friendly messages
function mapMt5Error(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid account") || m.includes("invalid login")) {
    return "MT5 rejected the login. Check that your login number is correct.";
  }
  if (m.includes("invalid password") || m.includes("wrong password") || m.includes("auth failed")) {
    return "MT5 rejected the password. Make sure you're using the investor (read-only) password for safety.";
  }
  if (m.includes("server") && m.includes("not found")) {
    return `Broker server not found. Check the server name matches exactly what's shown in your MT5 terminal.`;
  }
  if (m.includes("network") || m.includes("timeout") || m.includes("unreachable") || m.includes("econnrefused")) {
    return "Could not reach the MetaApi.cloud service. Check your internet connection and try again.";
  }
  if (m.includes("account not found") || m.includes("not deployed")) {
    return "MT5 account not registered with MetaApi.cloud. Register it on the MetaApi dashboard first.";
  }
  if (m.includes("invalid auth-token") || m.includes("unauthorized") || m.includes("401")) {
    return "MetaApi API key is invalid or expired. Generate a new one at metaapi.cloud.";
  }
  if (m.includes("404") && m.includes("users/current/accounts")) {
    return "MetaApi.cloud API endpoint unreachable. The bridge service may be running in a restricted network environment. In production, deploy the bridge to a host with outbound internet access (Render/Railway/Fly.io).";
  }
  return `MT5 connection error: ${msg}`;
}

// ============================================================
// Start
// ============================================================
server.listen(PORT, () => {
  console.log(`[mt5-bridge] Listening on http://localhost:${PORT}`);
  console.log(`[mt5-bridge] Endpoints:`);
  console.log(`  GET  /health`);
  console.log(`  POST /connect         { accountId, login, password, server, broker, startingBalance, currency, leverage }`);
  console.log(`  GET  /sync/:accountId`);
  console.log(`  POST /disconnect      { accountId }`);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("[mt5-bridge] SIGTERM received, shutting down...");
  server.close(() => process.exit(0));
});
process.on("SIGINT", () => {
  console.log("[mt5-bridge] SIGINT received, shutting down...");
  server.close(() => process.exit(0));
});
