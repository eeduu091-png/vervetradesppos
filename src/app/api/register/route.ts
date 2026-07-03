import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "@/lib/db";
import { generateToken } from "@/lib/crypto";

const JWT_SECRET = process.env.NEXTAUTH_SECRET ?? "verve-trades-dev-secret-please-change-in-production";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password, name } = body as {
      email?: string;
      password?: string;
      name?: string;
    };

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existing = await db.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await db.user.create({
      data: {
        email: normalizedEmail,
        name: name?.trim() || null,
        passwordHash,
        role: "USER",
        plan: "FREE",
        status: "TRIALING",
        emailVerified: false,
      },
    });

    // Create default notification preferences
    await db.notificationPreference.create({
      data: { userId: user.id },
    });

    // Generate email verification token
    const token = generateToken(32);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h
    await db.emailVerification.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    // In production, send via Resend/SendGrid. For this functional demo, we return the token.
    const verificationUrl = `/?auth=verify&token=${token}`;

    return NextResponse.json({
      ok: true,
      userId: user.id,
      email: user.email,
      verificationToken: token, // exposed for demo only — production sends via email
      verificationUrl,
      message: "Account created. Check your email for verification link.",
    });
  } catch (err) {
    console.error("[register] error:", err);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
