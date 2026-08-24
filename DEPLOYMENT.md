# ParakeetAI - Production Deployment Guide

## Overview

This guide covers deploying ParakeetAI to production environments. The application consists of:

1. **Next.js Web App** (Port 3000) - Main application
2. **Transcription Sidecar** (Port 8756) - Python faster-whisper service

## Prerequisites

- **Node.js** 20+
- **Python** 3.10+
- **Docker** 24+ (for containerized deployment)
- **Docker Compose** 2.20+
- **NVIDIA API Key** from [build.nvidia.com](https://build.nvidia.com/)
- **PostgreSQL** 15+ (recommended for production) or SQLite (development)

## Quick Start (Development)

```bash
# 1. Clone and install
git clone <repo>
cd parakeet-web
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your NVIDIA_API_KEY and AUTH_SECRET

# 3. Start everything
./start.sh  # Linux/macOS
.\start.ps1  # Windows PowerShell
```

## Production Deployment

### Option 1: Docker Compose (Recommended)

```bash
# 1. Create production environment file
cp .env.example .env.production
# Edit .env.production with production values

# 2. Build and start
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# 3. Verify
curl http://localhost:3000/api/health
curl http://localhost:8756/health
```

### Option 2: Manual Server Deployment

#### Server Requirements
- Ubuntu 22.04+ / Debian 12+ / RHEL 9+
- 4+ CPU cores, 8GB+ RAM
- 50GB+ disk space
- NVIDIA GPU (optional, for faster transcription)

#### Setup Steps

```bash
# 1. Install dependencies
sudo apt update && sudo apt install -y nodejs npm python3 python3-pip nginx certbot

# 2. Clone and build
git clone <repo> /opt/parakeetai
cd /opt/parakeetai
npm ci
npm run build

# 3. Configure systemd services
sudo cp deploy/parakeetai.service /etc/systemd/system/
sudo cp deploy/parakeetai-sidecar.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now parakeetai parakeetai-sidecar

# 4. Configure Nginx reverse proxy
sudo cp deploy/nginx.conf /etc/nginx/sites-available/parakeetai
sudo ln -s /etc/nginx/sites-available/parakeetai /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# 5. SSL with Let's Encrypt
sudo certbot --nginx -d your-domain.com
```

### Option 3: Kubernetes (Advanced)

```yaml
# k8s/parakeetai.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: parakeetai-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: parakeetai-app
  template:
    spec:
      containers:
      - name: app
        image: parakeetai/app:latest
        ports:
        - containerPort: 3000
        envFrom:
        - secretRef:
            name: parakeetai-secrets
        resources:
          limits:
            memory: "1Gi"
            cpu: "1000m"
---
apiVersion: v1
kind: Service
metadata:
  name: parakeetai-app
spec:
  selector:
    app: parakeetai-app
  ports:
  - port: 3000
    targetPort: 3000
```

## Environment Variables

### Required
| Variable | Description | Example |
|----------|-------------|---------|
| `NVIDIA_API_KEY` | NVIDIA API key from build.nvidia.com | `nvapi-...` |
| `AUTH_SECRET` | 32+ char random string for JWT signing | `openssl rand -hex 32` |

### Optional
| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `file:./dev.db` | SQLite or PostgreSQL connection string |
| `NVIDIA_BASE_URL` | `https://integrate.api.nvidia.com/v1` | NVIDIA API endpoint |
| `NVIDIA_MODEL_FAST` | `nvidia/nemotron-3.5-lightning-30b-a3b` | Fast model for live answers |
| `NVIDIA_MODEL_DEEP` | `nvidia/nemotron-3-ultra-550b-a55b` | Deep model for AI Notes |
| `NVIDIA_MODEL_EMBED` | `nvidia/nemotron-3-embed-1b` | Embedding model |
| `STT_SIDECAR_URL` | `http://127.0.0.1:8756` | Transcription sidecar URL |
| `LOG_LEVEL` | `info` | Log level (debug, info, warn, error) |

## Database Setup

### SQLite (Development)
```bash
npx prisma db push
npm run db:seed
```

### PostgreSQL (Production)
```bash
# Create database
createdb parakeetai

# Run migrations
DATABASE_URL="postgresql://user:pass@localhost:5432/parakeetai" npx prisma migrate deploy

# Seed (optional)
DATABASE_URL="postgresql://user:pass@localhost:5432/parakeetai" npm run db:seed
```

## Transcription Sidecar

### CPU Only (Default)
```bash
cd stt-sidecar
pip install -r requirements.txt
python server.py
```

### GPU Accelerated (NVIDIA GPU)
```bash
# Install CUDA-enabled PyTorch
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121

# Run with GPU
STT_DEVICE=cuda STT_COMPUTE_TYPE=float16 STT_MODEL=small.en python server.py
```

### Model Selection
| Model | Size | Speed | Accuracy | Use Case |
|-------|------|-------|----------|----------|
| `base.en` | 74 MB | Fast | Good | Default |
| `small.en` | 244 MB | Medium | Better | Recommended |
| `medium.en` | 769 MB | Slow | Best | High accuracy |

## SSL/TLS Configuration

### Let's Encrypt (Automatic)
```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### Manual SSL
```nginx
# /etc/nginx/sites-available/parakeetai
server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /api/health {
        proxy_pass http://localhost:3000;
    }
}
```

## Monitoring & Health Checks

### Health Endpoints
- **App**: `GET /api/health` - Returns service status
- **Sidecar**: `GET http://localhost:8756/health` - Returns transcription service status

### Expected Response
```json
{
  "status": "healthy",
  "checks": { "database": true },
  "latencyMs": 5,
  "version": "0.1.0"
}
```

### Monitoring Stack (Optional)
```yaml
# docker-compose.monitoring.yml
services:
  prometheus:
    image: prom/prometheus
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
    ports:
      - "9090:9090"

  grafana:
    image: grafana/grafana
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin
    ports:
      - "3001:3000"
```

## Backup & Recovery

### Database Backup
```bash
# SQLite
sqlite3 data/dev.db ".backup backup-$(date +%F).sqlite"

# PostgreSQL
pg_dump parakeetai > backup-$(date +%F).sql
```

### Restore
```bash
# SQLite
sqlite3 data/dev.db ".restore backup-2024-01-15.sqlite"

# PostgreSQL
psql parakeetai < backup-2024-01-15.sql
```

## Scaling Considerations

### Horizontal Scaling
- Run multiple app instances behind load balancer
- Use Redis for session storage (configure `SESSION_REDIS_URL`)
- Sidecar can be scaled independently

### Resource Limits
| Component | CPU | Memory | Disk |
|-----------|-----|--------|------|
| Next.js App | 1-2 cores | 1-2 GB | 2 GB |
| Sidecar (CPU) | 2-4 cores | 2-4 GB | 5 GB |
| Sidecar (GPU) | 1 GPU | 8-16 GB | 10 GB |
| PostgreSQL | 2 cores | 4 GB | 50 GB+ |

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| "Could not reach transcription sidecar" | Check sidecar is running on port 8756, verify `STT_SIDECAR_URL` |
| "NVIDIA_API_KEY not set" | Add key to `.env.local` or environment |
| "AUTH_SECRET too short" | Generate 32+ char secret: `openssl rand -hex 32` |
| Database locked | Check for multiple processes, use PostgreSQL |
| Sidecar model not loading | Check disk space, model downloads on first run |

### Logs
```bash
# App logs
docker logs parakeetai-app

# Sidecar logs
docker logs parakeetai-sidecar

# Systemd
journalctl -u parakeetai -f
journalctl -u parakeetai-sidecar -f
```

## Security Checklist

- [ ] Use strong `AUTH_SECRET` (32+ chars)
- [ ] Restrict database access (firewall, VPC)
- [ ] Enable HTTPS/TLS
- [ ] Set secure headers (CSP, HSTS)
- [ ] Rotate `NVIDIA_API_KEY` periodically
- [ ] Monitor failed login attempts
- [ ] Regular security updates
- [ ] Backup encryption at rest

## Rollback Procedure

```bash
# Docker
docker compose down
docker compose pull  # Pull previous version
docker compose up -d

# Manual
git checkout <previous-tag>
npm run build
systemctl restart parakeetai
```

## Support

- **Documentation**: `/docs`
- **Issues**: GitHub Issues
- **Logs**: Check `/var/log/parakeetai/` or Docker logs