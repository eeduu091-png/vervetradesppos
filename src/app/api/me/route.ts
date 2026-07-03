import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

// GET /api/me — current user's full context (profile, accounts count, etc.)
export async function GET() {
  try {
    const user = await requireUser();
    const profile = await db.user.findUnique({
      where: { id: user.userId },
      select: {
        id: true,
        email: true,
        name: true,
        baseCurrency: true,
        timezone: true,
        riskTolerance: true,
        plan: true,
        role: true,
        totpEnabled: true,
        emailVerified: true,
        status: true,
        createdAt: true,
        lastLoginAt: true,
        _count: { select: { accounts: true, trades: true } },
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        ...profile,
        accountsCount: profile._count.accounts,
        tradesCount: profile._count.trades,
      },
    });
  } catch (err) {
    if (err instanceof Response) return err;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
