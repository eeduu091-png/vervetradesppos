import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

// GET — list all global prop firm templates
export async function GET() {
  try {
    // Public: anyone can read templates
    const templates = await db.propRuleSet.findMany({
      where: { isGlobal: true },
      orderBy: { firm: "asc" },
    });

    if (templates.length === 0) {
      // Seed defaults
      const defaults = [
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

      for (const t of defaults) {
        await db.propRuleSet.upsert({
          where: { id: t.id },
          update: {},
          create: { ...t, isGlobal: true },
        });
      }

      const refreshed = await db.propRuleSet.findMany({
        where: { isGlobal: true },
        orderBy: { firm: "asc" },
      });
      return NextResponse.json({
        templates: refreshed.map((t) => ({
          ...t,
          config: JSON.parse(t.configJson),
        })),
      });
    }

    return NextResponse.json({
      templates: templates.map((t) => ({
        ...t,
        config: JSON.parse(t.configJson),
      })),
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[prop-templates GET] error:", err);
    return NextResponse.json({ error: "Failed to fetch templates" }, { status: 500 });
  }
}

// POST — create a new global template (admin only)
export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const { id, name, firm, config } = body as {
      id?: string;
      name?: string;
      firm?: string;
      config?: unknown;
    };

    if (!name || !firm || !config) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const created = await db.propRuleSet.create({
      data: {
        id: id ?? `tpl-${firm.toLowerCase()}-${Date.now()}`,
        name,
        firm,
        configJson: JSON.stringify(config),
        isGlobal: true,
      },
    });

    return NextResponse.json({ ok: true, template: created });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error("[prop-templates POST] error:", err);
    return NextResponse.json({ error: "Failed to create template" }, { status: 500 });
  }
}
