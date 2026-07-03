import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { db } from "./db";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        totp: { label: "TOTP", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password are required");
        }

        const user = await db.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        });

        if (!user) {
          throw new Error("Invalid email or password");
        }

        if (user.status === "SUSPENDED") {
          throw new Error("Account suspended. Contact support.");
        }

        if (!user.passwordHash) {
          throw new Error("Account has no password set. Use OAuth instead.");
        }

        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) {
          throw new Error("Invalid email or password");
        }

        // 2FA check
        if (user.totpEnabled && user.totpSecret) {
          if (!credentials.totp) {
            throw new Error("2FA_REQUIRED");
          }
          // Lazy import to avoid bundling otplib client into client bundle
          const { authenticator } = await import("otplib");
          authenticator.options = { window: 1 };
          const isValid = authenticator.check(
            credentials.totp.replace(/\s/g, ""),
            user.totpSecret
          );
          if (!isValid) {
            throw new Error("Invalid 2FA code");
          }
        }

        if (!user.emailVerified) {
          throw new Error("EMAIL_NOT_VERIFIED");
        }

        // Update last login
        await db.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
          role: user.role,
          plan: user.plan,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  // No `pages` config — we use client-side routing (Zustand store) for all auth
  // screens (login, signup, verify). NextAuth's default JSON error responses
  // work perfectly with signIn("credentials", { redirect: false }) calls.
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role ?? "USER";
        token.plan = (user as { plan?: string }).plan ?? "FREE";
        token.userId = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { role?: string }).role = (token.role as string) ?? "USER";
        (session.user as { plan?: string }).plan = (token.plan as string) ?? "FREE";
        (session.user as { userId?: string }).userId = token.userId as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET ?? "verve-trades-dev-secret-please-change-in-production",
};

// Helper to get the current user server-side
export async function getCurrentUser(req?: Request) {
  const { getServerSession } = await import("next-auth");
  const session = await getServerSession(authOptions);
  return session?.user as
    | { email: string; name?: string; role: string; plan: string; userId: string }
    | null;
}

// Helper to require authentication
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  return user;
}

// Helper to require admin
export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new Response(JSON.stringify({ error: "Forbidden — admin only" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }
  return user;
}
