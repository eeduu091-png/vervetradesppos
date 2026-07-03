import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

// GET — current user's profile + notification prefs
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
      },
    });

    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const prefs = await db.notificationPreference.findUnique({
      where: { userId: user.userId },
    });

    return NextResponse.json({ profile, preferences: prefs });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[settings GET] error:", err);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

// PATCH — update profile and/or notification preferences
export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const { profile, preferences } = body as {
      profile?: {
        name?: string;
        baseCurrency?: string;
        timezone?: string;
        riskTolerance?: string;
      };
      preferences?: {
        dailyLoss80?: boolean;
        ruleViolation?: boolean;
        profitTarget?: boolean;
        mt5Disconnect?: boolean;
        highImpactNews?: boolean;
        emailChannel?: boolean;
        pushChannel?: boolean;
        inAppChannel?: boolean;
        morningBriefing?: boolean;
        eveningBriefing?: boolean;
      };
    };

    if (profile) {
      const allowed: Record<string, unknown> = {};
      if (profile.name !== undefined) allowed.name = profile.name;
      if (profile.baseCurrency !== undefined) allowed.baseCurrency = profile.baseCurrency;
      if (profile.timezone !== undefined) allowed.timezone = profile.timezone;
      if (profile.riskTolerance !== undefined) allowed.riskTolerance = profile.riskTolerance;
      await db.user.update({ where: { id: user.userId }, data: allowed });
    }

    if (preferences) {
      // Upsert notification preferences
      const existing = await db.notificationPreference.findUnique({
        where: { userId: user.userId },
      });
      if (existing) {
        await db.notificationPreference.update({
          where: { userId: user.userId },
          data: preferences,
        });
      } else {
        await db.notificationPreference.create({
          data: { userId: user.userId, ...preferences },
        });
      }
    }

    await db.auditLog.create({
      data: {
        actorId: user.userId,
        actorEmail: user.email,
        action: "SETTINGS_UPDATE",
        target: user.email,
        ip: req.headers.get("x-forwarded-for") ?? "unknown",
        details: `Updated ${profile ? "profile" : ""} ${preferences ? "preferences" : ""}`.trim(),
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[settings PATCH] error:", err);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
