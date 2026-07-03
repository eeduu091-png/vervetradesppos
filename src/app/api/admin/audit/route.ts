import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
    const logs = await db.auditLog.findMany({
      orderBy: { timestamp: "desc" },
      take: 100,
    });

    const safe = logs.map((l) => ({
      id: l.id,
      timestamp: l.timestamp,
      actor: l.actorEmail,
      action: l.action,
      target: l.target,
      ip: l.ip,
      details: l.details,
    }));

    return NextResponse.json({ logs: safe });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[admin/audit GET] error:", err);
    return NextResponse.json({ error: "Failed to fetch audit logs" }, { status: 500 });
  }
}
