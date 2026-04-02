#!/bin/bash

# ============================================================================
# Stop PostgreSQL Docker Container
# ============================================================================

CONTAINER_NAME="goemu-postgres"

echo "🛑 Stopping PostgreSQL container..."

if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
    docker stop $CONTAINER_NAME
    echo "✅ PostgreSQL container stopped"
else
    echo "ℹ️  Container is not running"
fi
