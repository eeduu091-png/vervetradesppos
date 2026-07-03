import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
    const workers = await db.mT5BridgeWorker.findMany({
      orderBy: { name: "asc" },
    });

    // Return real workers from DB. Empty array if none registered — the admin
    // UI shows a proper empty state prompting admin to register external workers.
    return NextResponse.json({
      workers: workers.map((w) => ({
        id: w.id,
        name: w.name,
        region: w.region,
        status: w.status,
        connections: w.connections,
        maxConnections: w.maxConnections,
        cpuPct: w.cpuPct,
        memPct: w.memPct,
        uptimeHrs: w.uptimeHrs,
      })),
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[admin/workers GET] error:", err);
    return NextResponse.json({ error: "Failed to fetch workers" }, { status: 500 });
  }
}
