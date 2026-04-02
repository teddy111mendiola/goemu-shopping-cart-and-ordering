# Database Scripts

This folder contains helper scripts to manage your PostgreSQL database in Docker.

## Prerequisites

- Docker Desktop installed and running
- PostgreSQL container configuration:
  - **Container Name:** goemu-postgres
  - **Database:** goemu_shopping
  - **User:** postgres
  - **Password:** goemu_dev_password
  - **Port:** 5432

## Available Scripts

### Windows (`.bat` files)

#### Start Database
```cmd
scripts\db-start.bat
```
Creates and starts the PostgreSQL container. If it already exists, it just starts it.

#### Stop Database
```cmd
scripts\db-stop.bat
```
Stops the running PostgreSQL container without deleting data.

#### Reset Database
```cmd
scripts\db-reset.bat
```
⚠️ **WARNING:** Deletes the container and all data. Use this to start fresh.

### Linux/Mac (`.sh` files)

#### Start Database
```bash
bash scripts/db-start.sh
```

#### Stop Database
```bash
bash scripts/db-stop.sh
```

#### Reset Database
```bash
bash scripts/db-reset.sh
```

## Quick Start

1. **Start Docker Desktop**
   - Open Docker Desktop app
   - Wait for it to fully start

2. **Start Database**
   ```cmd
   scripts\db-start.bat
   ```

3. **Run Migrations**
   ```cmd
   npx prisma migrate dev
   ```

4. **Generate Prisma Client**
   ```cmd
   npx prisma generate
   ```

5. **Open Prisma Studio** (Database viewer)
   ```cmd
   npx prisma studio
   ```

## Docker Commands Reference

### Manual Container Management

```bash
# Check if container is running
docker ps

# View all containers (including stopped)
docker ps -a

# Start container
docker start goemu-postgres

# Stop container
docker stop goemu-postgres

# Remove container (deletes all data!)
docker rm goemu-postgres

# View logs
docker logs goemu-postgres

# Follow logs in real-time
docker logs -f goemu-postgres

# Open PostgreSQL shell
docker exec -it goemu-postgres psql -U postgres -d goemu_shopping

# Check container status
docker inspect goemu-postgres
```

### Database Connection

**Connection String:**
```
postgresql://postgres:goemu_dev_password@localhost:5432/goemu_shopping
```

**Environment Variable (already in .env):**
```
DATABASE_URL="postgresql://postgres:goemu_dev_password@localhost:5432/goemu_shopping"
```

## Troubleshooting

### "Docker is not running"
- Open Docker Desktop and wait for it to start
- Check the system tray for Docker icon
- Once running, try the script again

### "Port 5432 is already in use"
- Another PostgreSQL instance is running on port 5432
- Stop the other instance or change the port in the scripts

### "Connection refused"
- Container may still be starting (wait a few seconds)
- Check container status: `docker ps`
- Check logs: `docker logs goemu-postgres`

### "Database does not exist"
- The container creates the database automatically
- If missing, reset and restart: `scripts\db-reset.bat` then `scripts\db-start.bat`

### Container won't start
1. Check Docker Desktop is running
2. Check for port conflicts: `netstat -an | findstr :5432`
3. View error logs: `docker logs goemu-postgres`
4. Reset container: `scripts\db-reset.bat` then `scripts\db-start.bat`

## Data Persistence

The database data is stored inside the Docker container. If you:
- **Stop** the container → Data is preserved
- **Restart** the container → Data is preserved
- **Remove** the container → **Data is deleted**

For persistent data across container deletions, use Docker volumes:
```bash
docker run --name goemu-postgres \
  -e POSTGRES_PASSWORD=goemu_dev_password \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_DB=goemu_shopping \
  -p 5432:5432 \
  -v goemu_pgdata:/var/lib/postgresql/data \
  -d postgres:15-alpine
```

## Production Note

These scripts are for **development only**. For production:
- Use managed PostgreSQL services (AWS RDS, Railway, Neon, Supabase)
- Use strong passwords
- Enable SSL connections
- Set up automated backups
- Configure connection pooling
- Monitor performance and logs
