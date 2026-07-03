#!/bin/bash
# ============================================================
# Smart Prisma Client Generator
# ============================================================
# This script runs as a postinstall hook. It detects the environment
# and generates the correct Prisma Client:
#
# - On Vercel (VERCEL=1 env var is set by Vercel automatically):
#     Uses schema.prisma (PostgreSQL) — required because Vercel's
#     serverless filesystem is ephemeral and cannot use SQLite.
#
# - In local dev (no VERCEL env var):
#     Uses schema.local.prisma (SQLite) — works without installing
#     PostgreSQL locally.
#
# The vercel-build script also explicitly runs prisma generate with
# schema.prisma as a belt-and-suspenders measure.
# ============================================================

# Use the script's own directory as the project root — works on both
# the sandbox (/home/z/my-project) and Vercel (/vercel/path0/ or similar).
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR" || exit 1

if [ "$VERCEL" = "1" ] || [ -n "$CI" ] || [ "$VERCEL_ENV" != "" ]; then
  echo "[prisma:generate] Vercel/CI environment detected — generating PostgreSQL client"
  bunx prisma generate --schema=prisma/schema.prisma
else
  echo "[prisma:generate] Local dev environment — generating SQLite client"
  bunx prisma generate --schema=prisma/schema.local.prisma
fi
