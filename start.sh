#!/usr/bin/env bash
# =============================================================================
#  AKI Project — Stop & Start All Services
#  Services: MongoDB | Node.js Backend (5001) | Python Worker (8000) | Vue UI (5173)
# =============================================================================

set -euo pipefail

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/AKI_Backend"
WORKER_DIR="$SCRIPT_DIR/AKI_Python_Worker"
UI_DIR="$SCRIPT_DIR/AKI_new_ui"
LOG_DIR="$SCRIPT_DIR/logs"

# ── Ports used by each service ─────────────────────────────────────────────────
BACKEND_PORT=5001
WORKER_PORT=8000
UI_PORT=5173

# ── Colors ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

log()    { echo -e "${CYAN}[AKI]${NC} $*"; }
ok()     { echo -e "${GREEN}[OK]${NC}  $*"; }
warn()   { echo -e "${YELLOW}[WARN]${NC} $*"; }
err()    { echo -e "${RED}[ERR]${NC} $*"; }
header() { echo -e "\n${BOLD}${CYAN}═══ $* ═══${NC}"; }

# =============================================================================
#  STOP PHASE — Kill any existing processes on our ports / process names
# =============================================================================

header "Stopping existing services"

kill_port() {
    local port=$1
    local name=$2
    local pids
    pids=$(lsof -ti tcp:"$port" 2>/dev/null || true)
    if [ -n "$pids" ]; then
        echo "$pids" | xargs kill -9 2>/dev/null || true
        ok "Killed $name (port $port) — PIDs: $pids"
    else
        warn "$name not running on port $port"
    fi
}

# Kill services by port
kill_port "$BACKEND_PORT" "Node.js Backend"
kill_port "$WORKER_PORT"  "Python Worker"
kill_port "$UI_PORT"      "Vue/Vite Frontend"

# Also kill any stray nodemon / vite / python worker processes by name
pkill -f "nodemon server.js"   2>/dev/null && ok "Killed stray nodemon"   || true
pkill -f "node server.js"      2>/dev/null && ok "Killed stray node"      || true
pkill -f "AKI_Python_Worker/main.py" 2>/dev/null && ok "Killed stray Python worker" || true
pkill -f "vite"                2>/dev/null && ok "Killed stray Vite"      || true

sleep 1   # brief pause to let ports free

# =============================================================================
#  MONGODB — ensure it's running
# =============================================================================

header "Starting MongoDB"

if brew services list 2>/dev/null | grep -q "mongodb-community.*started"; then
    ok "MongoDB already running via Homebrew"
elif pgrep -x mongod &>/dev/null; then
    ok "MongoDB (mongod) already running"
else
    # Try to start via Homebrew (most common macOS setup)
    if brew services start mongodb-community 2>/dev/null; then
        ok "MongoDB started via Homebrew"
    elif command -v mongod &>/dev/null; then
        mkdir -p /tmp/aki_mongo_data
        mongod --dbpath /tmp/aki_mongo_data --port 27017 --fork \
               --logpath /tmp/aki_mongo.log 2>/dev/null \
            && ok "MongoDB started (standalone)" \
            || { err "Failed to start MongoDB — please start it manually"; exit 1; }
    else
        err "MongoDB not found. Install via: brew install mongodb-community"
        err "Then re-run this script."
        exit 1
    fi
fi

# Wait up to 5 s for Mongo to accept connections
for i in {1..5}; do
    if mongosh --quiet --eval "db.runCommand({ping:1})" &>/dev/null 2>&1 || \
       mongo   --quiet --eval "db.runCommand({ping:1})" &>/dev/null 2>&1; then
        ok "MongoDB is accepting connections"
        break
    fi
    [ "$i" -eq 5 ] && warn "MongoDB ping timed out — continuing anyway"
    sleep 1
done

# =============================================================================
#  PREPARE LOG DIRECTORY
# =============================================================================

mkdir -p "$LOG_DIR"
log "Logs will be written to: $LOG_DIR"

# =============================================================================
#  NODE.JS BACKEND  (port 5001)
# =============================================================================

header "Starting Node.js Backend"

(
    cd "$BACKEND_DIR"
    if [ ! -d node_modules ]; then
        log "Installing backend npm dependencies…"
        npm install --silent
    fi
    nohup node server.js > "$LOG_DIR/backend.log" 2>&1 &
    echo $! > "$LOG_DIR/backend.pid"
    ok "Backend started (PID $!) — log: logs/backend.log"
)

# =============================================================================
#  PYTHON WORKER  (port 8000)
# =============================================================================

header "Starting Python Worker"

(
    cd "$WORKER_DIR"
    PYTHON_BIN=""

    # Prefer venv if available
    if [ -f "venv/bin/python" ]; then
        PYTHON_BIN="venv/bin/python"
    elif command -v python3 &>/dev/null; then
        PYTHON_BIN="python3"
    elif command -v python &>/dev/null; then
        PYTHON_BIN="python"
    else
        err "Python not found. Install Python 3 to run the worker."
        exit 1
    fi

    log "Using Python: $PYTHON_BIN ($($PYTHON_BIN --version 2>&1))"

    # Install requirements if venv not set up
    if [ ! -f "venv/bin/python" ]; then
        warn "No venv found — installing requirements globally (consider using a venv)"
        "$PYTHON_BIN" -m pip install -r requirements.txt -q
    fi

    nohup "$PYTHON_BIN" main.py > "$LOG_DIR/worker.log" 2>&1 &
    echo $! > "$LOG_DIR/worker.pid"
    ok "Python Worker started (PID $!) — log: logs/worker.log"
)

# =============================================================================
#  VUE/VITE FRONTEND  (port 5173)
# =============================================================================

header "Starting Vue/Vite Frontend"

(
    cd "$UI_DIR"
    if [ ! -d node_modules ]; then
        log "Installing frontend npm dependencies…"
        npm install --silent
    fi
    nohup npm run dev -- --host > "$LOG_DIR/frontend.log" 2>&1 &
    echo $! > "$LOG_DIR/frontend.pid"
    ok "Frontend started (PID $!) — log: logs/frontend.log"
)

# =============================================================================
#  HEALTH CHECK — wait a few seconds then verify ports are listening
# =============================================================================

header "Health Check"

sleep 4

check_port() {
    local port=$1
    local name=$2
    if lsof -ti tcp:"$port" &>/dev/null; then
        ok "$name is UP on port $port"
    else
        warn "$name may not be ready yet on port $port — check logs/$3.log"
    fi
}

check_port "$BACKEND_PORT" "Node.js Backend"  "backend"
check_port "$WORKER_PORT"  "Python Worker"    "worker"
check_port "$UI_PORT"      "Vue/Vite Frontend" "frontend"

# =============================================================================
#  SUMMARY
# =============================================================================

echo ""
echo -e "${BOLD}${GREEN}╔══════════════════════════════════════════╗${NC}"
echo -e "${BOLD}${GREEN}║       AKI Project — All Services Up      ║${NC}"
echo -e "${BOLD}${GREEN}╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${CYAN}Frontend${NC}       →  http://localhost:${UI_PORT}"
echo -e "  ${CYAN}Backend API${NC}    →  http://localhost:${BACKEND_PORT}"
echo -e "  ${CYAN}Python Worker${NC}  →  http://localhost:${WORKER_PORT}"
echo -e "  ${CYAN}MongoDB${NC}        →  mongodb://localhost:27017"
echo ""
echo -e "  Logs: ${LOG_DIR}"
echo ""
echo -e "  To stop all services, run:  ${YELLOW}./stop.sh${NC}"
echo ""
