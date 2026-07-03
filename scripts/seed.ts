// Verve Trades — Seed script
// Creates a default admin user + a demo user so the app is immediately usable.
// Run with: bun run db:seed

import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { encrypt } from "../src/lib/crypto";

const db = new PrismaClient();

async function main() {
  console.log("Seeding Verve Trades database...");

  // ===== Admin user =====
  const adminPassword = await bcrypt.hash("admin123", 12);
  const admin = await db.user.upsert({
    where: { email: "admin@verve.io" },
    update: {},
    create: {
      email: "admin@verve.io",
      name: "Verve Admin",
      passwordHash: adminPassword,
      role: "ADMIN",
      plan: "ENTERPRISE",
      status: "ACTIVE",
      emailVerified: true,
      baseCurrency: "USD",
      timezone: "UTC",
      riskTolerance: "MODERATE",
    },
  });
  console.log("  ✓ Admin user:", admin.email);

  await db.notificationPreference.upsert({
    where: { userId: admin.id },
    update: {},
    create: { userId: admin.id },
  });

  // ===== Demo user =====
  const demoPassword = await bcrypt.hash("demo1234", 12);
  const demo = await db.user.upsert({
    where: { email: "demo@verve.io" },
    update: {},
    create: {
      email: "demo@verve.io",
      name: "Alex Chen",
      passwordHash: demoPassword,
      role: "USER",
      plan: "PRO",
      status: "ACTIVE",
      emailVerified: true,
      baseCurrency: "USD",
      timezone: "Asia/Jakarta",
      riskTolerance: "MODERATE",
    },
  });
  console.log("  ✓ Demo user:", demo.email);

  await db.notificationPreference.upsert({
    where: { userId: demo.id },
    update: {},
    create: { userId: demo.id },
  });

  // ===== Demo MT5 account =====
  // Encrypt a placeholder password using the real AES-256-GCM crypto util so the
  // demo account is fully functional (the password is never used for real MT5 login,
  // but storing it through the same encryption path proves the crypto pipeline works).
  const existingAccount = await db.mT5Account.findFirst({
    where: { userId: demo.id, login: "51248873" },
  });
  if (!existingAccount) {
    const demoCipher = encrypt("demo-mt5-password-not-real");
    await db.mT5Account.create({
      data: {
        userId: demo.id,
        login: "51248873",
        server: "FTMO-Server2",
        broker: "FTMO",
        passwordCipher: demoCipher,
        status: "CONNECTED",
        balance: 100000,
        equity: 102847.32,
        margin: 12480.5,
        freeMargin: 90366.82,
        marginLevel: 823.4,
        floatingPL: 2847.32,
        currency: "USD",
        leverage: 100,
        phase: "FUNDED",
        propFirm: "FTMO",
        startingBalance: 100000,
        ruleSetId: "tpl-ftmo-100k",
        connectedAt: new Date("2026-06-12"),
        lastTickAt: new Date(),
      },
    });
    console.log("  ✓ Demo MT5 account: 51248873@FTMO-Server2 (password AES-256 encrypted)");
  }

  // ===== Prop firm templates =====
  const templates = [
    {
      id: "tpl-ftmo-100k",
      name: "FTMO Challenge — $100K Funded",
      firm: "FTMO",
      configJson: JSON.stringify({
        drawdownRules: [
          { type: "DAILY_LOSS_PCT", limit: 5, unit: "%" },
          { type: "MAX_LOSS_PCT", limit: 10, unit: "%" },
        ],
        targetRules: { profitTargetPct: 10, minTradingDays: 4, maxTradingDays: 30 },
        consistencyRules: { maxDailyProfitPctOfTotal: 40 },
        tradingRestrictions: {
          weekendHolding: false, newsTradingAllowed: true, minLotSize: 0.01,
          maxLotSize: 50, maxOpenPositions: 50, prohibitedSymbols: [],
        },
      }),
    },
    {
      id: "tpl-5ers-50k",
      name: "5ers Bootcamp — $50K",
      firm: "5ERS",
      configJson: JSON.stringify({
        drawdownRules: [
          { type: "DAILY_LOSS_USD", limit: 1000, unit: "$" },
          { type: "MAX_LOSS_USD", limit: 2500, unit: "$" },
        ],
        targetRules: { profitTargetPct: 6, minTradingDays: 3, maxTradingDays: 60 },
        consistencyRules: { maxDailyProfitPctOfTotal: 30 },
        tradingRestrictions: {
          weekendHolding: false, newsTradingAllowed: false, minLotSize: 0.01,
          maxLotSize: 10, maxOpenPositions: 20, prohibitedSymbols: ["Crypto", "Exotics"],
        },
      }),
    },
    {
      id: "tpl-fundingpips-25k",
      name: "Funding Pips — $25K Phase 2",
      firm: "FUNDING_PIPS",
      configJson: JSON.stringify({
        drawdownRules: [
          { type: "DAILY_LOSS_PCT", limit: 5, unit: "%" },
          { type: "MAX_LOSS_PCT", limit: 8, unit: "%" },
        ],
        targetRules: { profitTargetPct: 8, minTradingDays: 3, maxTradingDays: 30 },
        consistencyRules: { maxDailyProfitPctOfTotal: 40 },
        tradingRestrictions: {
          weekendHolding: false, newsTradingAllowed: true, minLotSize: 0.01,
          maxLotSize: 25, maxOpenPositions: 30, prohibitedSymbols: [],
        },
      }),
    },
  ];
  for (const t of templates) {
    await db.propRuleSet.upsert({
      where: { id: t.id },
      update: { configJson: t.configJson, name: t.name },
      create: { ...t, isGlobal: true },
    });
  }
  console.log(`  ✓ ${templates.length} prop firm templates`);

  // ===== Audit log entries =====
  await db.auditLog.createMany({
    data: [
      {
        actorId: admin.id,
        actorEmail: admin.email,
        action: "SYSTEM_SEED",
        target: "database",
        ip: "127.0.0.1",
        details: "Database seeded with admin, demo user, templates",
      },
    ],
  });

  console.log("Seed complete.");
  console.log("");
  console.log("Login credentials:");
  console.log("  Admin:  admin@verve.io / admin123");
  console.log("  Demo:   demo@verve.io / demo1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
