#!/bin/bash

# ============================================================================
# PostgreSQL Docker Container Management Script
# ============================================================================
# This script manages the PostgreSQL database container for GoEmu development
# ============================================================================

CONTAINER_NAME="goemu-postgres"
POSTGRES_PASSWORD="goemu_dev_password"
POSTGRES_USER="postgres"
POSTGRES_DB="goemu_shopping"
POSTGRES_PORT="5432"
POSTGRES_VERSION="15-alpine"

echo "🐳 GoEmu PostgreSQL Database Manager"
echo "===================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Error: Docker is not running"
    echo "Please start Docker Desktop and try again"
    exit 1
fi

# Check if container already exists
if [ "$(docker ps -aq -f name=$CONTAINER_NAME)" ]; then
    # Container exists, check if it's running
    if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
        echo "✅ PostgreSQL container is already running"
        echo "📊 Connection: postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:$POSTGRES_PORT/$POSTGRES_DB"
        echo ""
        echo "🔧 Management commands:"
        echo "  Stop:    docker stop $CONTAINER_NAME"
        echo "  Restart: docker restart $CONTAINER_NAME"
        echo "  Logs:    docker logs $CONTAINER_NAME"
        echo "  Shell:   docker exec -it $CONTAINER_NAME psql -U $POSTGRES_USER -d $POSTGRES_DB"
    else
        echo "🔄 Starting existing PostgreSQL container..."
        docker start $CONTAINER_NAME
        if [ $? -eq 0 ]; then
            echo "✅ PostgreSQL container started successfully!"
            echo "📊 Connection: postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:$POSTGRES_PORT/$POSTGRES_DB"
        else
            echo "❌ Failed to start container"
            exit 1
        fi
    fi
else
    # Container doesn't exist, create it
    echo "🚀 Creating new PostgreSQL container..."
    docker run --name $CONTAINER_NAME \
        -e POSTGRES_PASSWORD=$POSTGRES_PASSWORD \
        -e POSTGRES_USER=$POSTGRES_USER \
        -e POSTGRES_DB=$POSTGRES_DB \
        -p $POSTGRES_PORT:5432 \
        -d postgres:$POSTGRES_VERSION

    if [ $? -eq 0 ]; then
        echo "✅ PostgreSQL container created and started!"
        echo "📊 Connection: postgresql://$POSTGRES_USER:$POSTGRES_PASSWORD@localhost:$POSTGRES_PORT/$POSTGRES_DB"
        echo ""
        echo "⏳ Waiting for PostgreSQL to be ready..."
        sleep 3
        echo "✅ Database is ready!"
    else
        echo "❌ Failed to create container"
        exit 1
    fi
fi

echo ""
echo "🎯 Next steps:"
echo "  1. Run migrations: npx prisma migrate dev"
echo "  2. Generate client: npx prisma generate"
echo "  3. Open Prisma Studio: npx prisma studio"
