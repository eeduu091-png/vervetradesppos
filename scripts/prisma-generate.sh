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

cd /home/z/my-project

if [ "$VERCEL" = "1" ] || [ -n "$CI" ] || [ "$VERCEL_ENV" != "" ]; then
  echo "[prisma:generate] Vercel/CI environment detected — generating PostgreSQL client"
  bunx prisma generate --schema=prisma/schema.prisma
else
  echo "[prisma:generate] Local dev environment — generating SQLite client"
  bunx prisma generate --schema=prisma/schema.local.prisma
fi
