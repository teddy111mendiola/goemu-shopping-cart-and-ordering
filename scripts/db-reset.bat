@echo off
REM ============================================================================
REM Reset PostgreSQL Database (WARNING: Deletes all data!)
REM ============================================================================

SET CONTAINER_NAME=goemu-postgres

echo.
echo ============================================
echo   WARNING: DATABASE RESET
echo ============================================
echo This will delete ALL database data!
echo.
set /p CONFIRM="Are you sure you want to continue? (yes/no): "

if /i "%CONFIRM%"=="yes" (
    echo.
    echo [INFO] Stopping and removing PostgreSQL container...
    docker stop %CONTAINER_NAME% 2>nul
    docker rm %CONTAINER_NAME% 2>nul
    echo [SUCCESS] Database container removed
    echo.
    echo [INFO] To create a fresh database, run: scripts\db-start.bat
) else (
    echo [INFO] Cancelled
)

echo.
