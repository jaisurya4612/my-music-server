@echo off
title Music Server Launcher
echo ===================================================
echo             MUSIC SERVER WEB APPLICATION
echo ===================================================
echo.
echo Launching background server processes...
echo.

:: 1. Launch Backend API Server
echo [1/3] Starting Backend API Server (Port 3001)...
start "Music Server Backend" cmd /c "cd backend && npm start"

:: 2. Launch Frontend Dev Server
echo [2/3] Starting Frontend Dev Server (Port 5173)...
start "Music Server Frontend" cmd /c "cd frontend && npm run dev"

:: 3. Wait and open default web browser
echo [3/3] Waiting for servers to initialize...
timeout /t 5 >nul
echo Launching client web interface...
start http://localhost:5173

echo.
echo ===================================================
echo Music Server is now running!
echo  - Frontend Web UI: http://localhost:5173
echo  - Backend API:     http://localhost:3001
echo.
echo To shut down the servers, close the separate command 
echo windows that were launched, or close this console.
echo ===================================================
echo.
pause
