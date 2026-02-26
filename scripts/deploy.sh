#!/usr/bin/env bash
# Deployment script for Restaurant Operations System
# Usage: ./scripts/deploy.sh [staging|production]

set -e

ENV="${1:-staging}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "==> Deploying to $ENV..."

cd "$ROOT_DIR"

echo "==> Installing dependencies..."
pnpm install --frozen-lockfile

echo "==> Generating Prisma client..."
pnpm prisma:generate

echo "==> Running database migrations..."
pnpm prisma:migrate:deploy

echo "==> Building API..."
pnpm --filter api build

echo "==> Building Admin..."
pnpm --filter admin build

echo "==> Deploy complete. Next: start services (e.g. docker-compose -f docker-compose.prod.yml up -d)"
