#!/bin/bash
# Auto-detect database provider and generate the correct Prisma Client.
#
# - If DATABASE_URL starts with "file:" → use SQLite schema (local dev)
# - If DATABASE_URL starts with "postgresql://" → use PostgreSQL schema (Vercel production)
#
# This runs as a postinstall hook, so the right client is always generated.

cd /home/z/my-project

DB_URL="${DATABASE_URL:-}"

if [[ "$DB_URL" == file:* ]]; then
  echo "[prisma:generate] DATABASE_URL is SQLite — using schema.local.prisma"
  bunx prisma generate --schema=prisma/schema.local.prisma
elif [[ "$DB_URL" == postgresql://* ]] || [[ "$DB_URL" == postgres://* ]]; then
  echo "[prisma:generate] DATABASE_URL is PostgreSQL — using schema.prisma"
  bunx prisma generate --schema=prisma/schema.prisma
else
  # Default to PostgreSQL (production) when DATABASE_URL is not set or format is unknown.
  # This ensures Vercel builds get a Postgres client even if DATABASE_URL is set
  # as a build-time-only env var that hasn't resolved yet.
  echo "[prisma:generate] DATABASE_URL not set or unrecognized — defaulting to PostgreSQL schema.prisma"
  bunx prisma generate --schema=prisma/schema.prisma
fi
