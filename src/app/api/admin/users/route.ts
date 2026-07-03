import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// GET — list all users (admin only)
export async function GET() {
  try {
    await requireAdmin();
    const users = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        name: true,
        plan: true,
        role: true,
        status: true,
        emailVerified: true,
        lastLoginAt: true,
        lastLoginIp: true,
        createdAt: true,
        _count: { select: { accounts: true } },
      },
    });

    const safe = users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      plan: u.plan,
      role: u.role,
      status: u.status,
      emailVerified: u.emailVerified,
      lastLogin: u.lastLoginAt,
      lastLoginIp: u.lastLoginIp,
      joinedAt: u.createdAt,
      accountsLinked: u._count.accounts,
    }));

    return NextResponse.json({ users: safe });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[admin/users GET] error:", err);
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}
