@echo off
title Shut Down Music Server
echo ===================================================
echo           STOPPING MUSIC SERVER PROCESSES
echo ===================================================
echo.
echo Stopping backend server (Port 5000) and frontend server (Port 5173)...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -Command "$bPid = (Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue).OwningProcess; $fPid = (Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue).OwningProcess; if ($bPid) { Stop-Process -Id $bPid -Force; Write-Host 'Successfully stopped backend server (PID' $bPid ')' -ForegroundColor Green } else { Write-Host 'Backend server is not running.' -ForegroundColor Gray }; if ($fPid) { Stop-Process -Id $fPid -Force; Write-Host 'Successfully stopped frontend server (PID' $fPid ')' -ForegroundColor Green } else { Write-Host 'Frontend server is not running.' -ForegroundColor Gray }"

echo.
echo ===================================================
echo Music Server has been shut down successfully.
echo ===================================================
echo.
timeout /t 3
