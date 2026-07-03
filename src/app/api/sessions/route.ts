import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

// GET — list current user's sessions
export async function GET() {
  try {
    const user = await requireUser();
    const sessions = await db.session.findMany({
      where: { userId: user.userId, active: true },
      orderBy: { lastActiveAt: "desc" },
    });

    return NextResponse.json({ sessions });
  } catch (err) {
    if (err instanceof Response) return err;
    return NextResponse.json({ error: "Failed to fetch sessions" }, { status: 500 });
  }
}

// DELETE — revoke a session by id
export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("id");
    if (!sessionId) {
      return NextResponse.json({ error: "Session id required" }, { status: 400 });
    }

    const session = await db.session.findUnique({ where: { id: sessionId } });
    if (!session || session.userId !== user.userId) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    await db.session.update({
      where: { id: sessionId },
      data: { active: false, revokedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    return NextResponse.json({ error: "Failed to revoke session" }, { status: 500 });
  }
}
