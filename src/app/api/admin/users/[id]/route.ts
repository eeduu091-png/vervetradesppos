import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { generateToken } from "@/lib/crypto";

// PATCH — update user status (suspend/activate), reset password, etc.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const { action } = body as { action?: string };

    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let details = "";
    let newStatus = target.status;

    if (action === "suspend") {
      newStatus = "SUSPENDED";
      details = `Suspended by ${admin.email}`;
    } else if (action === "activate") {
      newStatus = "ACTIVE";
      details = `Re-activated by ${admin.email}`;
    } else if (action === "reset_password") {
      // Generate a temp password and hash it
      const tempPassword = generateToken(8);
      const hash = await bcrypt.hash(tempPassword, 12);
      await db.user.update({
        where: { id },
        data: { passwordHash: hash },
      });
      await db.auditLog.create({
        data: {
          actorId: admin.userId,
          actorEmail: admin.email,
          action: "PASSWORD_RESET",
          target: target.email,
          ip: req.headers.get("x-forwarded-for") ?? "unknown",
          details: `Admin-initiated password reset. Temp password: ${tempPassword}`,
        },
      });
      return NextResponse.json({ ok: true, tempPassword });
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    await db.user.update({
      where: { id },
      data: { status: newStatus },
    });

    await db.auditLog.create({
      data: {
        actorId: admin.userId,
        actorEmail: admin.email,
        action: action === "suspend" ? "USER_SUSPEND" : "USER_ACTIVATE",
        target: target.email,
        ip: req.headers.get("x-forwarded-for") ?? "unknown",
        details,
      },
    });

    return NextResponse.json({ ok: true, status: newStatus });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[admin/users PATCH] error:", err);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}

// DELETE — delete a user account
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;

    const target = await db.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await db.user.delete({ where: { id } });

    await db.auditLog.create({
      data: {
        actorId: admin.userId,
        actorEmail: admin.email,
        action: "USER_DELETE",
        target: target.email,
        ip: req.headers.get("x-forwarded-for") ?? "unknown",
        details: `Deleted user ${target.email}`,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[admin/users DELETE] error:", err);
    return NextResponse.json({ error: "Failed to delete user" }, { status: 500 });
  }
}
