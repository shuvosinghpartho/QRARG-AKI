#!/usr/bin/env bash
# =============================================================================
#  AKI Project — Stop All Services
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$SCRIPT_DIR/logs"

BACKEND_PORT=5001
WORKER_PORT=8000
UI_PORT=5173

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[OK]${NC}  $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
log()  { echo -e "${CYAN}[AKI]${NC} $*"; }

echo -e "\n${BOLD}${CYAN}═══ Stopping AKI Project Services ═══${NC}\n"

kill_port() {
    local port=$1
    local name=$2
    local pids
    pids=$(lsof -ti tcp:"$port" 2>/dev/null || true)
    if [ -n "$pids" ]; then
        echo "$pids" | xargs kill -9 2>/dev/null || true
        ok "Stopped $name (port $port)"
    else
        warn "$name was not running on port $port"
    fi
}

# Kill by port
kill_port "$BACKEND_PORT" "Node.js Backend"
kill_port "$WORKER_PORT"  "Python Worker"
kill_port "$UI_PORT"      "Vue/Vite Frontend"

# Kill by process name (catch any strays)
pkill -f "nodemon server.js"          2>/dev/null && ok "Killed stray nodemon"  || true
pkill -f "node server.js"             2>/dev/null && ok "Killed stray node"     || true
pkill -f "AKI_Python_Worker/main.py"  2>/dev/null && ok "Killed stray Python worker" || true
pkill -f "vite"                       2>/dev/null && ok "Killed stray Vite"     || true

# Clean up PID files
for svc in backend worker frontend; do
    pid_file="$LOG_DIR/${svc}.pid"
    if [ -f "$pid_file" ]; then
        pid=$(cat "$pid_file")
        kill "$pid" 2>/dev/null && ok "Killed $svc (PID $pid)" || true
        rm -f "$pid_file"
    fi
done

echo ""
ok "All AKI services stopped."
echo ""
