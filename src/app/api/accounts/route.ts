import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { encrypt } from "@/lib/crypto";
import { requireUser } from "@/lib/auth";

// Bridge URL — in production on Vercel, set MT5_BRIDGE_URL to your external worker's URL.
// In dev (this sandbox), call the bridge directly on localhost:3001 (the bridge runs locally).
function bridgeUrl(path: string): string {
  const base = process.env.MT5_BRIDGE_URL;
  if (base) return `${base}${path}`;
  // Dev: bridge runs locally on port 3001
  return `http://localhost:3001${path}`;
}

// GET /api/accounts — list current user's MT5 accounts
export async function GET() {
  try {
    const user = await requireUser();
    const accounts = await db.mT5Account.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: "desc" },
    });

    // Never expose passwordCipher to the client
    const safe = accounts.map((a) => ({
      id: a.id,
      login: a.login,
      server: a.server,
      broker: a.broker,
      status: a.status,
      balance: a.balance,
      equity: a.equity,
      margin: a.margin,
      freeMargin: a.freeMargin,
      marginLevel: a.marginLevel,
      floatingPL: a.floatingPL,
      currency: a.currency,
      leverage: a.leverage,
      phase: a.phase,
      propFirm: a.propFirm,
      startingBalance: a.startingBalance,
      ruleSetId: a.ruleSetId,
      connectedAt: a.connectedAt,
      lastTickAt: a.lastTickAt,
      createdAt: a.createdAt,
    }));

    return NextResponse.json({ accounts: safe });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[accounts GET] error:", err);
    return NextResponse.json({ error: "Failed to fetch accounts" }, { status: 500 });
  }
}

// POST /api/accounts — link a new MT5 account (calls the external bridge to actually connect)
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const {
      login, password, server, broker,
      propFirm, phase, startingBalance, leverage, currency, ruleSetId,
    } = body as {
      login?: string;
      password?: string;
      server?: string;
      broker?: string;
      propFirm?: string;
      phase?: string;
      startingBalance?: number;
      leverage?: number;
      currency?: string;
      ruleSetId?: string;
    };

    if (!login || !password || !server) {
      return NextResponse.json(
        { error: "Login, password, and server are required" },
        { status: 400 }
      );
    }

    // Encrypt password at rest with AES-256-GCM
    const passwordCipher = encrypt(password);
    const startBal = startingBalance ?? 10000;
    const account = await db.mT5Account.create({
      data: {
        userId: user.userId,
        login: login.trim(),
        server: server.trim(),
        broker: (broker ?? "Custom Broker").trim(),
        passwordCipher,
        status: "SYNCING",
        balance: startBal,
        equity: startBal,
        margin: 0,
        freeMargin: startBal,
        marginLevel: 0,
        floatingPL: 0,
        currency: currency ?? "USD",
        leverage: leverage ?? 100,
        phase: phase ?? "PHASE_1",
        propFirm: propFirm ?? "CUSTOM",
        startingBalance: startBal,
        ruleSetId: ruleSetId ?? null,
        connectedAt: new Date(),
        lastTickAt: new Date(),
      },
    });

    // ---- Call the external MT5 bridge to actually connect ----
    // Per SRS §2.1, the persistent TCP connection to MT5 broker servers happens
    // in the external worker, NOT in this Vercel serverless function.
    let connectionResult:
      | { ok: true; status: string; mode: string; account: Record<string, number | string>; error?: string }
      | { ok: false; status: string; mode: string; error: string; account?: never };

    try {
      const bridgeRes = await fetch(bridgeUrl("/connect"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: account.id,
          login: login.trim(),
          password, // plain password sent to bridge over TLS; bridge doesn't store it
          server: server.trim(),
          broker: (broker ?? "Custom Broker").trim(),
          startingBalance: startBal,
          currency: currency ?? "USD",
          leverage: leverage ?? 100,
        }),
      });
      connectionResult = await bridgeRes.json() as typeof connectionResult;
    } catch (err) {
      console.error("[accounts POST] Bridge unreachable:", err);
      connectionResult = {
        ok: false,
        status: "ERROR",
        mode: "unknown",
        error: "MT5 bridge service is unreachable. Please try again in a moment.",
      };
    }

    if (connectionResult.ok) {
      // Update account with real data from the bridge
      const updated = await db.mT5Account.update({
        where: { id: account.id },
        data: {
          status: "CONNECTED",
          balance: Number(connectionResult.account.balance) || startBal,
          equity: Number(connectionResult.account.equity) || startBal,
          margin: Number(connectionResult.account.margin) || 0,
          freeMargin: Number(connectionResult.account.freeMargin) || startBal,
          marginLevel: Number(connectionResult.account.marginLevel) || 0,
          floatingPL: Number(connectionResult.account.floatingPL) || 0,
          lastTickAt: new Date(),
        },
      });

      await db.auditLog.create({
        data: {
          actorId: user.userId,
          actorEmail: user.email,
          action: "MT5_ACCOUNT_LINKED",
          target: `${login}@${server}`,
          ip: req.headers.get("x-forwarded-for") ?? "unknown",
          details: `Linked MT5 account ${login} on ${server} (mode: ${connectionResult.mode})`,
        },
      });

      return NextResponse.json({
        ok: true,
        mode: connectionResult.mode,
        account: {
          id: updated.id,
          login: updated.login,
          server: updated.server,
          broker: updated.broker,
          status: updated.status,
          balance: updated.balance,
          equity: updated.equity,
          currency: updated.currency,
          leverage: updated.leverage,
          phase: updated.phase,
          propFirm: updated.propFirm,
          startingBalance: updated.startingBalance,
        },
      });
    } else {
      // Bridge returned an error — update account status to ERROR and return the message
      await db.mT5Account.update({
        where: { id: account.id },
        data: { status: "ERROR" },
      });

      return NextResponse.json({
        ok: false,
        mode: connectionResult.mode,
        error: connectionResult.error,
        accountId: account.id,
      });
    }
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[accounts POST] error:", err);
    return NextResponse.json({ error: "Failed to link account" }, { status: 500 });
  }
}
