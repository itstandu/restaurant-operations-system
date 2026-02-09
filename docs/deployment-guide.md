# Deployment Guide

Hướng dẫn triển khai hệ thống Restaurant Operations System lên môi trường production.

## Mục lục

1. [Yêu cầu hệ thống](#yêu-cầu-hệ-thống)
2. [Chuẩn bị](#chuẩn-bị)
3. [Deploy API](#deploy-api)
4. [Deploy Admin UI](#deploy-admin-ui)
5. [Database Setup](#database-setup)
6. [Environment Variables](#environment-variables)
7. [SSL/TLS Configuration](#ssltls-configuration)
8. [Monitoring & Logging](#monitoring--logging)
9. [Backup & Recovery](#backup--recovery)
10. [Troubleshooting](#troubleshooting)

---

## Yêu cầu hệ thống

### Server Requirements

**API Server:**

- CPU: 2+ cores
- RAM: 4GB+
- Disk: 20GB+ SSD
- OS: Ubuntu 22.04 LTS hoặc tương đương

**Database Server:**

- CPU: 2+ cores
- RAM: 8GB+
- Disk: 100GB+ SSD
- OS: Ubuntu 22.04 LTS hoặc tương đương
- PostgreSQL 16+

**Admin UI Server:**

- CPU: 1+ core
- RAM: 2GB+
- Disk: 10GB+ SSD
- OS: Ubuntu 22.04 LTS hoặc tương đương

### Software Requirements

- Node.js >= 18
- pnpm >= 8.15.5
- Docker & Docker Compose (optional)
- Nginx (reverse proxy)
- PostgreSQL 16
- PM2 (process manager)

---

## Chuẩn bị

### 1. Clone Repository

```bash
git clone <repository-url>
cd restaurant-operations-system
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Build Applications

```bash
# Build all apps
pnpm run build

# Or build individually
cd apps/api && pnpm run build
cd apps/admin && pnpm run build
```

---

## Deploy API

### Option 1: Docker Deployment

#### 1. Build Docker Image

```bash
cd apps/api
docker build -t restaurant-api:latest .
```

#### 2. Run Container

```bash
docker run -d \
  --name restaurant-api \
  -p 8080:8080 \
  --env-file .env.production \
  restaurant-api:latest
```

### Option 2: PM2 Deployment

#### 1. Install PM2

```bash
npm install -g pm2
```

#### 2. Start API with PM2

```bash
cd apps/api
pm2 start dist/main.js --name restaurant-api \
  --instances 2 \
  --exec-mode cluster \
  --env production
```

#### 3. Save PM2 Configuration

```bash
pm2 save
pm2 startup
```

### Option 3: Systemd Service

#### 1. Create Service File

```bash
sudo nano /etc/systemd/system/restaurant-api.service
```

#### 2. Service Configuration

```ini
[Unit]
Description=Restaurant Operations System API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/restaurant-ops/apps/api
ExecStart=/usr/bin/node dist/main.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
EnvironmentFile=/opt/restaurant-ops/apps/api/.env.production

[Install]
WantedBy=multi-user.target
```

#### 3. Enable and Start Service

```bash
sudo systemctl daemon-reload
sudo systemctl enable restaurant-api
sudo systemctl start restaurant-api
sudo systemctl status restaurant-api
```

---

## Deploy Admin UI

### Option 1: Static Hosting (Vercel/Netlify)

#### 1. Build Static Files

```bash
cd apps/admin
pnpm run build
```

#### 2. Deploy to Vercel

```bash
vercel --prod
```

### Option 2: Nginx Static Hosting

#### 1. Build Admin UI

```bash
cd apps/admin
pnpm run build
```

#### 2. Copy Files to Server

```bash
scp -r .next/static user@server:/var/www/restaurant-admin/
scp -r .next/standalone user@server:/var/www/restaurant-admin/
scp -r public user@server:/var/www/restaurant-admin/
```

#### 3. Nginx Configuration

```nginx
server {
    listen 80;
    server_name admin.yourdomain.com;

    root /var/www/restaurant-admin;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /_next/static {
        alias /var/www/restaurant-admin/.next/static;
        expires 365d;
        add_header Cache-Control "public, immutable";
    }
}
```

### Option 3: Docker Deployment

```bash
cd apps/admin
docker build -t restaurant-admin:latest .
docker run -d \
  --name restaurant-admin \
  -p 3333:3333 \
  restaurant-admin:latest
```

---

## Database Setup

### 1. Install PostgreSQL

```bash
sudo apt update
sudo apt install postgresql-16 postgresql-contrib-16
```

### 2. Create Database and User

```bash
sudo -u postgres psql

CREATE DATABASE restaurant_db;
CREATE USER restaurant_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE restaurant_db TO restaurant_user;
\q
```

### 3. Run Migrations

```bash
cd apps/api
pnpm prisma:migrate deploy
pnpm prisma:generate
```

### 4. Seed Initial Data (Optional)

```bash
pnpm prisma:seed
```

### 5. Setup Read Replicas (Optional, for scaling)

#### Primary Database Configuration

```bash
sudo nano /etc/postgresql/16/main/postgresql.conf
```

```conf
wal_level = replica
max_wal_senders = 3
max_replication_slots = 3
```

```bash
sudo nano /etc/postgresql/16/main/pg_hba.conf
```

```
host replication replica_user 0.0.0.0/0 md5
```

#### Replica Database Setup

```bash
# On replica server
sudo -u postgres pg_basebackup -h primary-ip -D /var/lib/postgresql/16/main -U replica_user -P -W -R -S replica_slot
```

---

## Environment Variables

### API Environment Variables

Create `.env.production` in `apps/api/`:

```env
# Database
DATABASE_URL=postgresql://restaurant_user:password@db-host:5432/restaurant_db?schema=public

# API
API_PORT=8080
NODE_ENV=production

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=15m

# Cookie
COOKIE_SECRET=your-cookie-secret-change-this

# CORS
CORS_ORIGIN=https://admin.yourdomain.com

# WebSocket
WS_PORT=8081

# Monitoring
PROMETHEUS_ENABLED=true
```

### Admin UI Environment Variables

Create `.env.production` in `apps/admin/`:

```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_WS_URL=wss://api.yourdomain.com
```

---

## SSL/TLS Configuration

### Using Let's Encrypt (Certbot)

#### 1. Install Certbot

```bash
sudo apt install certbot python3-certbot-nginx
```

#### 2. Obtain SSL Certificate

```bash
sudo certbot --nginx -d api.yourdomain.com -d admin.yourdomain.com
```

#### 3. Auto-renewal

```bash
sudo certbot renew --dry-run
```

### Nginx SSL Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Monitoring & Logging

### 1. Setup Prometheus

```yaml
# prometheus.yml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'restaurant-api'
    static_configs:
      - targets: ['localhost:8080']
    metrics_path: '/metrics'
```

### 2. Setup Grafana

- Import Prometheus as data source
- Create dashboards for:
  - API metrics (request rate, response time, error rate)
  - Database metrics
  - System metrics (CPU, memory, disk)

### 3. Log Aggregation

#### Using Winston (already configured)

Logs are written to:

- Console (development)
- File: `logs/app.log` (production)

#### Using ELK Stack (Optional)

```bash
# Install Elasticsearch, Logstash, Kibana
docker-compose up -d elk-stack
```

### 4. Health Checks

API provides health check endpoint:

```bash
curl https://api.yourdomain.com/health
```

Setup monitoring to check this endpoint every 30 seconds.

---

## Backup & Recovery

### Database Backup

#### Automated Daily Backup

```bash
#!/bin/bash
# backup-db.sh

BACKUP_DIR="/backups/postgresql"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="restaurant_db"

mkdir -p $BACKUP_DIR

pg_dump -U restaurant_user -h localhost $DB_NAME | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete
```

#### Setup Cron Job

```bash
crontab -e

# Add:
0 2 * * * /path/to/backup-db.sh
```

### Application Backup

```bash
# Backup application files
tar -czf /backups/app/restaurant-ops_$(date +%Y%m%d).tar.gz \
  /opt/restaurant-ops/apps/api/dist \
  /opt/restaurant-ops/apps/admin/.next
```

### Recovery Procedure

#### Database Recovery

```bash
# Stop application
sudo systemctl stop restaurant-api

# Restore database
gunzip < backup_20240209_020000.sql.gz | psql -U restaurant_user -d restaurant_db

# Start application
sudo systemctl start restaurant-api
```

---

## Troubleshooting

### API không khởi động

1. Check logs:

```bash
sudo journalctl -u restaurant-api -n 50
```

2. Check environment variables:

```bash
cat apps/api/.env.production
```

3. Check database connection:

```bash
psql -U restaurant_user -h localhost -d restaurant_db
```

### Database connection errors

1. Check PostgreSQL status:

```bash
sudo systemctl status postgresql
```

2. Check firewall:

```bash
sudo ufw status
```

3. Check PostgreSQL logs:

```bash
sudo tail -f /var/log/postgresql/postgresql-16-main.log
```

### High memory usage

1. Check process memory:

```bash
pm2 monit
```

2. Restart application:

```bash
pm2 restart restaurant-api
```

### Slow API responses

1. Check database queries:

```bash
# Enable slow query log in PostgreSQL
```

2. Check API metrics:

```bash
curl https://api.yourdomain.com/monitoring/api-metrics
```

3. Scale horizontally:

```bash
pm2 scale restaurant-api 4
```

---

## Production Checklist

- [ ] Environment variables configured
- [ ] SSL/TLS certificates installed
- [ ] Database migrations run
- [ ] Initial data seeded
- [ ] Monitoring setup (Prometheus/Grafana)
- [ ] Logging configured
- [ ] Backup strategy implemented
- [ ] Health checks configured
- [ ] Firewall rules set
- [ ] Rate limiting configured
- [ ] CORS configured correctly
- [ ] Error tracking (Sentry) setup (optional)
- [ ] Documentation updated

---

## Support

For deployment issues, contact:

- **Email**: devops@restaurant-ops.com
- **Documentation**: https://docs.restaurant-ops.com
