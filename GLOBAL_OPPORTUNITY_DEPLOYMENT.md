# UrumSima Global Opportunity Monitoring Engine
## VPS Deployment, Operations & Production Runbook

---

## 1. System Requirements & Architecture

The UrumSima Opportunity Intelligence V2 platform is designed for autonomous, continuous operation on a Linux Virtual Private Server (VPS).

### Recommended VPS Specifications
- **Operating System:** Ubuntu 22.04 LTS or Ubuntu 24.04 LTS (x86_64)
- **CPU:** 2 vCPU cores (minimum 1 vCPU)
- **RAM:** 4 GB RAM (minimum 2 GB with 2 GB Swap enabled)
- **Storage:** 40 GB NVMe / SSD
- **Network:** Unrestricted outbound HTTPS access to public APIs, RSS feeds, and LLM endpoints

### Required System Software
1. **Node.js:** v20.x or v22.x LTS (`node -v`)
2. **Package Manager:** npm v10+
3. **Database:** PostgreSQL v15 or v16 with PostGIS extension (optional but recommended)
4. **Cache & Queues:** Redis v7.x (`redis-server -v`)
5. **Reverse Proxy:** Nginx or Caddy with SSL (Let's Encrypt)
6. **Process Manager:** Systemd (native Linux services) or PM2

---

## 2. Environment Variables Configuration

Create `/opt/urumsima/.env` on the VPS with the following variables:

```ini
# Node Environment
NODE_ENV=production
PORT=3000

# Application URLs
NEXTAUTH_URL=https://leads.yourdomain.com
NEXTAUTH_SECRET=generate-a-secure-random-64-char-string-here

# Database (PostgreSQL)
DATABASE_URL=postgresql://urumsima_user:SecurePassword123@127.0.0.1:5432/urumsima_db?schema=public&connection_limit=20

# Cache & Message Queues (Redis)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

# Artificial Intelligence (Gemini)
GEMINI_API_KEY=AIzaSyYourActualGoogleGeminiApiKeyHere
GEMINI_MODEL=gemini-3.5-flash-lite

# Telegram Immediate Alerts (Optional - for real-time notifications)
TELEGRAM_BOT_TOKEN=123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ
TELEGRAM_CHAT_ID=-1001234567890

# Email Alerts (Optional)
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@yourdomain.com
SMTP_PASS=YourSmtpPassword
NOTIFICATION_EMAIL_TO=alerts@yourdomain.com

# Opportunity Monitoring Configuration
ENABLE_PROJECT_MONITORING=true
PROJECT_MONITORING_INTERVAL_MS=60000
NOTIFICATION_MIN_SCORE=70
DAILY_REPORT_HOUR_TEHRAN=18
DAILY_REPORT_MINUTE_TEHRAN=0
STORAGE_DIR=/opt/urumsima/storage
```

---

## 3. Deployment Steps

### Step 1: Install Dependencies & PostgreSQL/Redis
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential postgresql postgresql-contrib redis-server nginx

# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

### Step 2: Configure PostgreSQL & Redis
```bash
# Setup PostgreSQL Database & User
sudo -u postgres psql -c "CREATE USER urumsima_user WITH PASSWORD 'SecurePassword123';"
sudo -u postgres psql -c "CREATE DATABASE urumsima_db OWNER urumsima_user;"
sudo -u postgres psql -d urumsima_db -c "GRANT ALL PRIVILEGES ON DATABASE urumsima_db TO urumsima_user;"

# Verify Redis
sudo systemctl enable redis-server
sudo systemctl start redis-server
redis-cli ping # Should return PONG
```

### Step 3: Clone Repository & Build Application
```bash
# Clone repository
sudo mkdir -p /opt/urumsima
sudo chown -R $USER:$USER /opt/urumsima
git clone -b feature/global-opportunity-monitoring-engine https://github.com/your-org/urumsima.git /opt/urumsima
cd /opt/urumsima

# Install NPM dependencies
npm ci

# Configure environment
cp .env.example .env
nano .env # Fill in actual values

# Run Prisma migrations & seed
npx prisma db push
npm run seed:sources

# Create storage directory for daily reports
mkdir -p storage/opportunity-reports
chmod -R 755 storage

# Build Next.js application
npm run build
```

---

## 4. Production Process Management (Systemd)

We configure two independent systemd services:
1. `urumsima-web.service`: Next.js web application and API server.
2. `urumsima-worker.service`: Background worker running BullMQ queues, continuous opportunity polling, and the 18:00 Asia/Tehran report scheduler.

### Service 1: Web Application (`/etc/systemd/system/urumsima-web.service`)
```ini
[Unit]
Description=UrumSima Web Application (Next.js)
After=network.target postgresql.service redis-server.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/urumsima
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal
SyslogIdentifier=urumsima-web

[Install]
WantedBy=multi-user.target
```

### Service 2: Background Monitoring Worker (`/etc/systemd/system/urumsima-worker.service`)
```ini
[Unit]
Description=UrumSima Background Monitoring Worker & Scheduler
After=network.target postgresql.service redis-server.service urumsima-web.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/urumsima
Environment=NODE_ENV=production
ExecStart=/usr/bin/npm run worker
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=urumsima-worker

[Install]
WantedBy=multi-user.target
```

### Enable & Start Services
```bash
sudo systemctl daemon-reload
sudo systemctl enable urumsima-web urumsima-worker
sudo systemctl start urumsima-web urumsima-worker

# Check service status
sudo systemctl status urumsima-web
sudo systemctl status urumsima-worker
```

---

## 5. Alternative Process Management: PM2

If preferred, PM2 can manage both processes using the included `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'urumsima-web',
      script: 'npm',
      args: 'start',
      cwd: '/opt/urumsima',
      instances: 1,
      autorestart: true,
      max_memory_restart: '1G',
      env: {
        PORT: 3000,
        NODE_ENV: 'production',
      },
    },
    {
      name: 'urumsima-worker',
      script: 'npm',
      args: 'run worker',
      cwd: '/opt/urumsima',
      instances: 1,
      autorestart: true,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

```bash
# Start with PM2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

## 6. Daily Report Timing & Asia/Tehran Clock Details

The UrumSima Global Opportunity Monitoring Engine automatically computes and generates the daily consolidated CSV report at **18:00:00 Asia/Tehran**.

### Timezone Mechanics
- **Standard Offset:** Iran Standard Time (IRST) is **UTC+3:30** (Iran permanently abolished Daylight Saving Time in 2022).
- **18:00:00 Asia/Tehran** corresponds to exactly **14:30:00 UTC**.
- **Daily Window:** All opportunities discovered between `00:00:00` and `18:00:00` Asia/Tehran are selected:
  $$\text{Window Start} = \text{Previous Day } 20:30:00 \text{ UTC}$$
  $$\text{Window End} = \text{Current Day } 14:30:00 \text{ UTC}$$

### Internal Autonomous Scheduler vs Crontab Fallback
The background worker (`GlobalOpportunityMonitoringEngine`) automatically computes the exact millisecond delay until the next 18:00 Asia/Tehran and sets an internal timer. Upon firing, it generates the report, saves it atomically, and schedules the next run.

**Optional VPS Crontab Safety Net (CLI Trigger):**
To ensure report generation even if the worker process is restarted exactly at 18:00, add this entry to the system crontab (`crontab -e`):
```cron
# 14:30 UTC = 18:00 Asia/Tehran
30 14 * * * cd /opt/urumsima && /usr/bin/npm run report:today >> /var/log/urumsima-report.log 2>&1
```

---

## 7. Health Checks & Verification

### Web & API Health Check
```bash
curl -f http://127.0.0.1:3000/api/health
```
Expected response:
```json
{
  "status": "healthy",
  "database": "connected",
  "redis": "connected",
  "queues": "operational"
}
```

### Engine Overview API
```bash
curl -f http://127.0.0.1:3000/api/projects/overview
```

### CLI Health Tool
```bash
npm run health
```

---

## 8. Backup & Maintenance Procedures

### Daily Database Backup
Add a cron job to take daily compressed dumps:
```bash
# Run daily at 02:00 UTC
0 2 * * * pg_dump -U urumsima_user -h 127.0.0.1 urumsima_db | gzip > /opt/urumsima/backups/db_$(date +\%F).sql.gz
```

### Report Storage Directory Backup
The generated CSV reports reside in `/opt/urumsima/storage/opportunity-reports/`. Back this directory up along with the database.

### Log Inspection
```bash
# View live web logs
sudo journalctl -u urumsima-web -f

# View live worker logs
sudo journalctl -u urumsima-worker -f --output=cat
```

