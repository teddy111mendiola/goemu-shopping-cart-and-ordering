#!/bin/sh
set -e

echo "[GoEmu Backend] Running Prisma migrations..."
node_modules/.bin/prisma migrate deploy

echo "[GoEmu Backend] Starting server..."
exec node apps/backend/dist/server.js
