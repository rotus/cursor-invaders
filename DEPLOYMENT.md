# 🐳 Container Deployment Guide

## Recommended: Chainguard Static Image

For maximum security and minimal size, use **`chainguard/static`**:

```bash
# Build the container
docker build -t cursor-invaders .

# Run the container
docker run -p 8080:8080 cursor-invaders
```

## Alternative Chainguard Images

### 1. Nginx (More Features)
```bash
# Build with nginx
docker build -f Dockerfile.nginx -t cursor-invaders:nginx .
docker run -p 8080:8080 cursor-invaders:nginx
```

### 2. Caddy (Modern + Auto-HTTPS)
```bash
# Build with Caddy
docker build -f Dockerfile.caddy -t cursor-invaders:caddy .
docker run -p 8080:8080 cursor-invaders:caddy
```

## Docker Compose (Recommended)

```bash
# Start the service
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the service
docker-compose down
```

## Image Comparison

| Image | Size | Security Features | Use Case |
|-------|------|------------------|----------|
| **chainguard/static** | ~2MB | Distroless, non-root, minimal attack surface | **Recommended** - Pure static files |
| **chainguard/nginx** | ~15MB | Distroless, non-root, battle-tested | Need nginx features/modules |
| **chainguard/caddy** | ~25MB | Distroless, non-root, automatic HTTPS | Modern deployments, easy HTTPS |

## Security Features

All Chainguard images include:
- ✅ **Distroless** - No package manager, shell, or unnecessary tools
- ✅ **Non-root user** - Runs as user ID 65532
- ✅ **Minimal attack surface** - Only essential components
- ✅ **Regular updates** - Automated security patches
- ✅ **SBOM included** - Software Bill of Materials for compliance
- ✅ **Vulnerability scanning** - Pre-scanned for known CVEs

## Production Deployment

### Kubernetes
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: cursor-invaders
spec:
  replicas: 3
  selector:
    matchLabels:
      app: cursor-invaders
  template:
    metadata:
      labels:
        app: cursor-invaders
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 65532
        fsGroup: 65532
      containers:
      - name: cursor-invaders
        image: cursor-invaders:latest
        ports:
        - containerPort: 8080
        securityContext:
          allowPrivilegeEscalation: false
          capabilities:
            drop:
            - ALL
          readOnlyRootFilesystem: true
        resources:
          requests:
            memory: "16Mi"
            cpu: "10m"
          limits:
            memory: "64Mi"
            cpu: "100m"
---
apiVersion: v1
kind: Service
metadata:
  name: cursor-invaders-service
spec:
  selector:
    app: cursor-invaders
  ports:
  - port: 80
    targetPort: 8080
  type: LoadBalancer
```

### Docker Swarm
```bash
# Deploy as a service
docker service create \
  --name cursor-invaders \
  --publish 8080:8080 \
  --replicas 3 \
  cursor-invaders:latest
```

## Build & Push

```bash
# Build for multiple architectures
docker buildx build --platform linux/amd64,linux/arm64 -t your-registry/cursor-invaders:latest .

# Push to registry
docker push your-registry/cursor-invaders:latest
```

## Health Checks

Add to Dockerfile:
```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/ || exit 1
```
