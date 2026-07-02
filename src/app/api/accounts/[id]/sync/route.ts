import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

function bridgeUrl(path: string): string {
  const base = process.env.MT5_BRIDGE_URL;
  if (base) return `${base}${path}`;
  return `http://localhost:3001${path}`;
}

// POST /api/accounts/[id]/sync — refresh account data from the MT5 bridge
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;

    const account = await db.mT5Account.findUnique({ where: { id } });
    if (!account || account.userId !== user.userId) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    // Call the bridge to refresh account data
    let syncResult:
      | { ok: true; mode: string; account: Record<string, number | string>; positions?: Array<Record<string, unknown>> }
      | { ok: false; mode: string; error: string };

    try {
      const bridgeRes = await fetch(bridgeUrl(`/sync/${encodeURIComponent(id)}`), {
        method: "GET",
      });
      syncResult = await bridgeRes.json() as typeof syncResult;
    } catch (err) {
      console.error("[sync] Bridge unreachable:", err);
      return NextResponse.json({
        ok: false,
        error: "MT5 bridge service is unreachable",
      }, { status: 502 });
    }

    if (syncResult.ok) {
      const updated = await db.mT5Account.update({
        where: { id },
        data: {
          status: "CONNECTED",
          balance: Number(syncResult.account.balance) || account.balance,
          equity: Number(syncResult.account.equity) || account.equity,
          margin: Number(syncResult.account.margin) || 0,
          freeMargin: Number(syncResult.account.freeMargin) || account.freeMargin,
          marginLevel: Number(syncResult.account.marginLevel) || 0,
          floatingPL: Number(syncResult.account.floatingPL) || 0,
          lastTickAt: new Date(),
        },
      });

      return NextResponse.json({
        ok: true,
        mode: syncResult.mode,
        account: {
          id: updated.id,
          login: updated.login,
          server: updated.server,
          broker: updated.broker,
          status: updated.status,
          balance: updated.balance,
          equity: updated.equity,
          margin: updated.margin,
          freeMargin: updated.freeMargin,
          marginLevel: updated.marginLevel,
          floatingPL: updated.floatingPL,
          currency: updated.currency,
          leverage: updated.leverage,
          phase: updated.phase,
          propFirm: updated.propFirm,
          startingBalance: updated.startingBalance,
          lastTickAt: updated.lastTickAt,
        },
        positions: syncResult.positions ?? [],
      });
    } else {
      // Mark account as ERROR if the bridge reports an error
      await db.mT5Account.update({
        where: { id },
        data: { status: "ERROR" },
      });
      return NextResponse.json({
        ok: false,
        error: syncResult.error,
      });
    }
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[sync] error:", err);
    return NextResponse.json({ error: "Failed to sync account" }, { status: 500 });
  }
}

// GET /api/accounts/[id]/sync — convenience GET alias
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return POST(req, { params });
}
