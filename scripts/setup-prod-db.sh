#!/bin/bash
# ============================================================
# Verve Trades — Production Database Setup Script
# ============================================================
# Run this AFTER setting up your Postgres database on Vercel.
#
# Prerequisites:
#   1. Create a Postgres database (Neon / Vercel Postgres / Supabase)
#   2. Set DATABASE_URL in your .env to the Postgres connection string
#      e.g. postgresql://user:pass@ep-xxx.neon.tech/verve?sslmode=require
#
# This script will:
#   1. Generate the Postgres Prisma client
#   2. Push the schema to create all tables
#   3. Seed the database with admin + demo users + prop firm templates
# ============================================================

set -e

# Use the script's own directory as the project root — works on any machine
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

echo "=".repeat(60)
echo "  Verve Trades — Production Database Setup"
echo "=".repeat(60)
echo ""
echo "DATABASE_URL: ${DATABASE_URL:0:30}..."
echo ""

# Verify DATABASE_URL is Postgres
if [[ ! "$DATABASE_URL" =~ ^postgresql:// ]] && [[ ! "$DATABASE_URL" =~ ^postgres:// ]]; then
  echo "❌ ERROR: DATABASE_URL must be a PostgreSQL connection string."
  echo "   Current value: $DATABASE_URL"
  echo ""
  echo "   Get a free Postgres database at:"
  echo "   - Neon:      https://neon.tech"
  echo "   - Supabase:  https://supabase.com"
  echo "   - Vercel:    https://vercel.com/docs/storage/vercel-postgres"
  echo ""
  echo "   Then set DATABASE_URL in your .env file:"
  echo "   DATABASE_URL=postgresql://user:pass@host:5432/verve?sslmode=require"
  exit 1
fi

echo "✓ DATABASE_URL is PostgreSQL"
echo ""

echo "Step 1/3: Generating Postgres Prisma Client..."
bunx prisma generate --schema=prisma/schema.prisma
echo ""

echo "Step 2/3: Pushing schema to Postgres (creating tables)..."
bunx prisma db push --schema=prisma/schema.prisma
echo ""

echo "Step 3/3: Seeding database with admin + demo users..."
bun run scripts/seed.ts
echo ""

echo "=".repeat(60)
echo "  ✅ Production database setup complete!"
echo "=".repeat(60)
echo ""
echo "Login credentials:"
echo "  Admin:  admin@verve.io / admin123"
echo "  User:   demo@verve.io / demo1234"
echo ""
echo "Next steps:"
echo "  1. Deploy to Vercel (push to GitHub)"
echo "  2. Set these env vars in Vercel → Settings → Environment Variables:"
echo "     - DATABASE_URL (same Postgres URL)"
echo "     - NEXTAUTH_SECRET (run: openssl rand -base64 32)"
echo "     - NEXTAUTH_URL (https://your-project.vercel.app)"
echo "     - MT5_ENC_KEY (run: openssl rand -hex 32)"
echo "     - MT5_BRIDGE_URL (https://your-bridge.onrender.com — optional)"
echo ""
