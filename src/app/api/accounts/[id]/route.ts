import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

function bridgeUrl(path: string): string {
  const base = process.env.MT5_BRIDGE_URL;
  if (base) return `${base}${path}`;
  return `http://localhost:3001${path}`;
}

// DELETE — disconnect an MT5 account (also notifies the bridge to close the TCP connection)
export async function DELETE(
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

    // Notify the bridge to close the MT5 connection (fire-and-forget)
    try {
      await fetch(bridgeUrl("/disconnect"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: account.id }),
      });
    } catch (err) {
      console.warn("[accounts DELETE] Bridge disconnect notification failed:", err);
      // Continue with DB deletion anyway
    }

    await db.mT5Account.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        actorId: user.userId,
        actorEmail: user.email,
        action: "MT5_ACCOUNT_DISCONNECTED",
        target: `${account.login}@${account.server}`,
        ip: req.headers.get("x-forwarded-for") ?? "unknown",
        details: `Disconnected MT5 account ${account.login}`,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[accounts DELETE] error:", err);
    return NextResponse.json({ error: "Failed to disconnect account" }, { status: 500 });
  }
}

// PATCH — update an MT5 account (ruleSetId, phase, etc.)
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();

    const account = await db.mT5Account.findUnique({ where: { id } });
    if (!account || account.userId !== user.userId) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    const allowed = ["ruleSetId", "phase", "propFirm"] as const;
    const data: Record<string, unknown> = {};
    for (const key of allowed) {
      if (body[key] !== undefined) data[key] = body[key];
    }

    const updated = await db.mT5Account.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, account: updated });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[accounts PATCH] error:", err);
    return NextResponse.json({ error: "Failed to update account" }, { status: 500 });
  }
}
