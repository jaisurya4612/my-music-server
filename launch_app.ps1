# PowerShell launcher script for Music Server App
# Starts backend and frontend in the background if they are not already running,
# and then opens the installed PWA (Edge app).

function Test-PortOpen ($port) {
    $tcp = New-Object System.Net.Sockets.TcpClient
    try {
        $tcp.Connect('127.0.0.1', $port)
        $tcp.Close()
        return $true
    } catch {
        return $false
    }
}

# Resolve directory of this script
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (-not $scriptDir) { $scriptDir = "E:\music_server" }

$backendPort = 5000
$frontendPort = 5173

# 1. Start Backend if not already running
if (-not (Test-PortOpen $backendPort)) {
    Start-Process -FilePath "cmd" -ArgumentList "/c npm start" -WorkingDirectory "$scriptDir\backend" -WindowStyle Hidden
}

# 2. Start Frontend if not already running
if (-not (Test-PortOpen $frontendPort)) {
    Start-Process -FilePath "cmd" -ArgumentList "/c npm run dev" -WorkingDirectory "$scriptDir\frontend" -WindowStyle Hidden
}

# 3. Wait for ports to become active
$timeout = 10
while ($timeout -gt 0) {
    if ((Test-PortOpen $backendPort) -and (Test-PortOpen $frontendPort)) {
        break
    }
    Start-Sleep -Seconds 1
    $timeout--
}

# 4. Launch the Edge app
Start-Process -FilePath "C:\Program Files (x86)\Microsoft\Edge\Application\msedge_proxy.exe" -ArgumentList "--profile-directory=Default", "--app-id=idemibpphagihbobmgmaojhjfidlfpdl", "--app-url=http://localhost:5173/", "--app-launch-source=4"
