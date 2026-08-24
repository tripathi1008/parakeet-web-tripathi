#!/usr/bin/env bash
# ParakeetAI - Cross-platform startup script
# Works on Linux, macOS, and Windows (via Git Bash/WSL)

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

echo -e "${BLUE}=== ParakeetAI Startup ===${NC}"
echo -e "${BLUE}Project directory: ${PROJECT_DIR}${NC}"

# Check prerequisites
check_command() {
    if ! command -v "$1" &> /dev/null; then
        echo -e "${RED}✗ $1 not found. Please install $1 first.${NC}"
        return 1
    fi
    echo -e "${GREEN}✓ $1 found${NC}"
    return 0
}

echo -e "\n${BLUE}Checking prerequisites...${NC}"
check_command node || exit 1
check_command npm || exit 1
check_command python3 || exit 1
check_command pip3 || exit 1

# Check Node version
NODE_VERSION=$(node -v | sed 's/v//')
REQUIRED_NODE=20
if [ "${NODE_VERSION%%.*}" -lt "$REQUIRED_NODE" ]; then
    echo -e "${YELLOW}⚠ Node version ${NODE_VERSION} < ${REQUIRED_NODE}. May cause issues.${NC}"
fi

# Check Python version
PYTHON_VERSION=$(python3 -c 'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")')
REQUIRED_PYTHON="3.10"
if [ "$(printf '%s\n' "$REQUIRED_PYTHON" "$PYTHON_VERSION" | sort -V | head -n1)" != "$REQUIRED_PYTHON" ]; then
    echo -e "${YELLOW}⚠ Python version ${PYTHON_VERSION} < ${REQUIRED_PYTHON}. May cause issues.${NC}"
fi

# Install npm dependencies if needed
if [ ! -d "node_modules" ] || [ ! -f "node_modules/.package-lock.json" ]; then
    echo -e "\n${BLUE}Installing npm dependencies...${NC}"
    npm ci
fi

# Generate Prisma client
echo -e "\n${BLUE}Generating Prisma client...${NC}"
npx prisma generate

# Push database schema
echo -e "\n${BLUE}Pushing database schema...${NC}"
npx prisma db push

# Seed database if empty
echo -e "\n${BLUE}Seeding database...${NC}"
npm run db:seed 2>/dev/null || true

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo -e "\n${YELLOW}⚠ .env.local not found. Creating from template...${NC}"
    cp .env.example .env.local
    echo -e "${RED}Please edit .env.local with your NVIDIA_API_KEY and AUTH_SECRET${NC}"
    echo -e "${YELLOW}Generate AUTH_SECRET with: openssl rand -hex 32${NC}"
    exit 1
fi

# Check required env vars
source .env.local
if [ -z "${NVIDIA_API_KEY:-}" ]; then
    echo -e "\n${RED}✗ NVIDIA_API_KEY not set in .env.local${NC}"
    echo -e "Get your key from https://build.nvidia.com/"
    exit 1
fi

if [ -z "${AUTH_SECRET:-}" ] || [ ${#AUTH_SECRET} -lt 32 ]; then
    echo -e "\n${RED}✗ AUTH_SECRET not set or too short (< 32 chars) in .env.local${NC}"
    echo -e "Generate with: openssl rand -hex 32"
    exit 1
fi

echo -e "\n${GREEN}✓ Environment validated${NC}"

# Start sidecar in background
echo -e "\n${BLUE}Starting transcription sidecar...${NC}"
cd "$PROJECT_DIR"

# Kill any existing sidecar processes
pkill -f "stt-sidecar/server.py" 2>/dev/null || true
sleep 1

# Start sidecar with optimal settings
export STT_MODEL="${STT_MODEL:-small.en}"
export STT_DEVICE="${STT_DEVICE:-cpu}"
export STT_COMPUTE_TYPE="${STT_COMPUTE_TYPE:-int8}"
export STT_CPU_THREADS="$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)"

python3 stt-sidecar/server.py &
SIDECAR_PID=$!
echo -e "${GREEN}Sidecar started (PID: $SIDECAR_PID)${NC}"

# Wait for sidecar to be ready
echo -e "\n${BLUE}Waiting for sidecar model to load...${NC}"
for i in {1..120}; do
    if curl -s http://127.0.0.1:8756/health | grep -q '"loaded":true'; then
        echo -e "\n${GREEN}✓ Sidecar ready!${NC}"
        break
    fi
    if [ $i -eq 120 ]; then
        echo -e "\n${RED}✗ Sidecar failed to start within 4 minutes${NC}"
        kill $SIDECAR_PID 2>/dev/null
        exit 1
    fi
    printf "."
    sleep 2
done
echo ""

# Start Next.js app
echo -e "\n${BLUE}Starting Next.js app...${NC}"
npm run dev &
NEXT_PID=$!

# Cleanup function
cleanup() {
    echo -e "\n${YELLOW}Shutting down...${NC}"
    kill $NEXT_PID 2>/dev/null || true
    kill $SIDECAR_PID 2>/dev/null || true
    pkill -f "stt-sidecar/server.py" 2>/dev/null || true
    echo -e "${GREEN}Done.${NC}"
    exit 0
}

trap cleanup INT TERM

echo -e "\n${GREEN}=== ParakeetAI is running ===${NC}"
echo -e "${BLUE}App: http://localhost:3000${NC}"
echo -e "${BLUE}Sidecar health: http://127.0.0.1:8756/health${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}\n"

# Wait for processes
wait $NEXT_PID
wait $SIDECAR_PID