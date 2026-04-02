#!/bin/bash

# ============================================================================
# Reset PostgreSQL Database (WARNING: Deletes all data!)
# ============================================================================

CONTAINER_NAME="goemu-postgres"

echo "⚠️  WARNING: This will delete ALL database data!"
echo "Are you sure you want to continue? (yes/no)"
read -r response

if [ "$response" = "yes" ]; then
    echo "🗑️  Stopping and removing PostgreSQL container..."
    docker stop $CONTAINER_NAME 2>/dev/null
    docker rm $CONTAINER_NAME 2>/dev/null
    echo "✅ Database container removed"
    echo ""
    echo "🎯 To create a fresh database, run: ./scripts/db-start.sh"
else
    echo "❌ Cancelled"
fi
