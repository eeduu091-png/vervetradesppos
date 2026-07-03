import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { token } = (await req.json()) as { token?: string };
    if (!token) {
      return NextResponse.json({ error: "Token required" }, { status: 400 });
    }

    const record = await db.emailVerification.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record) {
      return NextResponse.json({ error: "Invalid token" }, { status: 404 });
    }

    if (record.usedAt) {
      return NextResponse.json({ error: "Token already used" }, { status: 410 });
    }

    if (record.expiresAt < new Date()) {
      return NextResponse.json({ error: "Token expired" }, { status: 410 });
    }

    await db.$transaction([
      db.user.update({
        where: { id: record.userId },
        data: { emailVerified: true, status: "ACTIVE" },
      }),
      db.emailVerification.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      db.auditLog.create({
        data: {
          actorId: record.userId,
          actorEmail: record.user.email,
          action: "EMAIL_VERIFIED",
          target: record.user.email,
          ip: req.headers.get("x-forwarded-for") ?? "unknown",
          details: "Email verified successfully",
        },
      }),
    ]);

    return NextResponse.json({ ok: true, email: record.user.email });
  } catch (err) {
    console.error("[verify-email] error:", err);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
