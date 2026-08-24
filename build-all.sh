#!/usr/bin/env bash
# ParakeetAI - Complete Build & Deploy Script
# Runs everything: install, test, build, docker, mobile prep

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${BLUE}[$(date +'%H:%M:%S')]${NC} $1"; }
success() { echo -e "${GREEN}✓${NC} $1"; }
warn() { echo -e "${YELLOW}⚠${NC} $1"; }
error() { echo -e "${RED}✗${NC} $1"; exit 1; }

# Check prerequisites
check_cmd() {
    command -v "$1" >/dev/null 2>&1 || error "$1 not found. Please install $1 first."
    success "$1 found"
}

log "=== ParakeetAI Complete Build ==="

# 1. Prerequisites
log "Checking prerequisites..."
check_cmd node
check_cmd npm
check_cmd python3
check_cmd pip3
check_cmd docker

# 2. Environment
if [[ ! -f .env.local ]]; then
    warn ".env.local not found. Creating from template..."
    cp .env.example .env.local
    error "Please edit .env.local with NVIDIA_API_KEY and AUTH_SECRET, then re-run."
fi

# 3. Install dependencies
log "Installing npm dependencies..."
npm ci

# 4. Generate Prisma client
log "Generating Prisma client..."
npx prisma generate

# 5. Push database schema
log "Pushing database schema..."
npx prisma db push

# 6. Run tests
log "Running unit tests..."
npx jest --ci

# 5. Build Next.js app
log "Building Next.js application..."
npm run build

# 6. Build Docker images
log "Building Docker images..."
docker compose build

# 6. Mobile preparation (if on macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
    log "Preparing mobile builds..."
    NEXT_STATIC_EXPORT=true npm run build
    npx cap sync
    success "Mobile projects ready. Run 'npx cap open ios' or 'npx cap open android'"
fi

# 7. Summary
echo ""
success "=== BUILD COMPLETE ==="
echo ""
echo "Next steps:"
echo "  1. Development:    ./start.sh"
echo "  2. Docker:         docker compose up -d"
echo "  3. Mobile iOS:     npx cap open ios"
echo "  4. Mobile Android: npx cap open android"
echo "  5. Deploy:         git push origin main (triggers CI/CD)"
echo ""
echo "Health checks:"
echo "  App:      http://localhost:3000/api/health"
echo "  Sidecar:  http://localhost:8756/health"
echo ""
success "All done! 🚀"