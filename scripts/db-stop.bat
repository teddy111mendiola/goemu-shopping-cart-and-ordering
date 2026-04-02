@echo off
REM ============================================================================
REM Stop PostgreSQL Docker Container (Windows)
REM ============================================================================

SET CONTAINER_NAME=goemu-postgres

echo.
echo [INFO] Stopping PostgreSQL container...

docker ps --filter "name=%CONTAINER_NAME%" --format "{{.Names}}" | findstr /C:"%CONTAINER_NAME%" >nul
if %errorlevel% equ 0 (
    docker stop %CONTAINER_NAME%
    echo [SUCCESS] PostgreSQL container stopped
) else (
    echo [INFO] Container is not running
)

echo.
