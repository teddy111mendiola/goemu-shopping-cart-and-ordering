@echo off
REM ============================================================================
REM PostgreSQL Docker Container Management Script (Windows)
REM ============================================================================

SET CONTAINER_NAME=goemu-postgres
SET POSTGRES_PASSWORD=goemu_dev_password
SET POSTGRES_USER=postgres
SET POSTGRES_DB=goemu_shopping
SET POSTGRES_PORT=5432
SET POSTGRES_VERSION=15-alpine

echo.
echo ============================================
echo   GoEmu PostgreSQL Database Manager
echo ============================================
echo.

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running
    echo Please start Docker Desktop and try again
    exit /b 1
)

REM Check if container exists
docker ps -a --filter "name=%CONTAINER_NAME%" --format "{{.Names}}" | findstr /C:"%CONTAINER_NAME%" >nul
if %errorlevel% equ 0 (
    REM Container exists, check if running
    docker ps --filter "name=%CONTAINER_NAME%" --format "{{.Names}}" | findstr /C:"%CONTAINER_NAME%" >nul
    if %errorlevel% equ 0 (
        echo [SUCCESS] PostgreSQL container is already running
        echo.
        echo Connection: postgresql://%POSTGRES_USER%:%POSTGRES_PASSWORD%@localhost:%POSTGRES_PORT%/%POSTGRES_DB%
        echo.
        echo Management commands:
        echo   Stop:    docker stop %CONTAINER_NAME%
        echo   Restart: docker restart %CONTAINER_NAME%
        echo   Logs:    docker logs %CONTAINER_NAME%
    ) else (
        echo [INFO] Starting existing PostgreSQL container...
        docker start %CONTAINER_NAME%
        if %errorlevel% equ 0 (
            echo [SUCCESS] PostgreSQL container started!
            echo.
            echo Connection: postgresql://%POSTGRES_USER%:%POSTGRES_PASSWORD%@localhost:%POSTGRES_PORT%/%POSTGRES_DB%
        ) else (
            echo [ERROR] Failed to start container
            exit /b 1
        )
    )
) else (
    REM Container doesn't exist, create it
    echo [INFO] Creating new PostgreSQL container...
    docker run --name %CONTAINER_NAME% -e POSTGRES_PASSWORD=%POSTGRES_PASSWORD% -e POSTGRES_USER=%POSTGRES_USER% -e POSTGRES_DB=%POSTGRES_DB% -p %POSTGRES_PORT%:5432 -d postgres:%POSTGRES_VERSION%

    if %errorlevel% equ 0 (
        echo [SUCCESS] PostgreSQL container created and started!
        echo.
        echo Connection: postgresql://%POSTGRES_USER%:%POSTGRES_PASSWORD%@localhost:%POSTGRES_PORT%/%POSTGRES_DB%
        echo.
        echo Waiting for PostgreSQL to be ready...
        timeout /t 3 /nobreak >nul
        echo [SUCCESS] Database is ready!
    ) else (
        echo [ERROR] Failed to create container
        exit /b 1
    )
)

echo.
echo ============================================
echo   Next Steps
echo ============================================
echo   1. Run migrations:    npx prisma migrate dev
echo   2. Generate client:   npx prisma generate
echo   3. Open Prisma Studio: npx prisma studio
echo ============================================
echo.
