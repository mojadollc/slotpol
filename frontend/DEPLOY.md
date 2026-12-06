# BeeGoo Casino — Full Deployment Guide

## Overview

| Component | Domain | Port |
|-----------|--------|------|
| Go backend (slotopol) | internal | 8080 |
| Player frontend | play.beegoo.app | 3000 |
| Admin frontend | slotadmojado.beegoo.app | 3001 |
| PostgreSQL | internal | 5432 |
| Nginx (reverse proxy) | 80 / 443 | — |

---

## Default Login Credentials

> ⚠️ **Change these immediately after first login.**

### Admin Account (full access — all rights)
| Field | Value |
|-------|-------|
| Email | `admin@example.org` |
| Password | `0YBoaT` |
| Access Level | 31 (member + dealer + booker + master + admin) |

### Dealer Account (game + user management)
| Field | Value |
|-------|-------|
| Email | `dealer@example.org` |
| Password | `LtpkAr` |
| Access Level | 3 (member + dealer) |

### Test Player Account
| Field | Value |
|-------|-------|
| Email | `player@example.org` |
| Password | `iVI05M` |
| Starting Wallet | 1000 coins |
| RTP | 98% |

### Access Level Reference
| Value | Role | Permissions |
|-------|------|-------------|
| 1 | member | Play games |
| 2 | dealer | Change game settings |
| 4 | booker | Manage user wallets |
| 8 | master | Manage club bank/fund/deposit |
| 16 | admin | Set access levels for other users |
| 31 | superadmin | All of the above |

---

## Step 1 — Server Requirements

```bash
# Minimum specs
CPU:  2 cores
RAM:  2 GB
Disk: 20 GB
OS:   Ubuntu 22.04 LTS (recommended)
```

Install required packages:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx postgresql postgresql-contrib curl git ufw
```

---

## Step 2 — Install Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # should show v20.x.x
npm -v    # should show 10.x.x
```

---

## Step 3 — Install Go (for the backend)

```bash
wget https://go.dev/dl/go1.23.0.linux-amd64.tar.gz
sudo tar -C /usr/local -xzf go1.23.0.linux-amd64.tar.gz
echo 'export PATH=$PATH:/usr/local/go/bin' >> ~/.bashrc
source ~/.bashrc
go version   # should show go1.23.x
```

---

## Step 4 — PostgreSQL Setup

```bash
sudo -u postgres psql
```

Inside psql, run:

```sql
CREATE USER slotadmin WITH PASSWORD 'CHANGE_THIS_PASSWORD';
CREATE DATABASE slotopol OWNER slotadmin;
GRANT ALL PRIVILEGES ON DATABASE slotopol TO slotadmin;
\q
```

---

## Step 5 — Deploy the Go Backend

```bash
# Clone and build
cd /var/www
git clone https://github.com/slotopol/server.git slotopol-server
cd slotopol-server
go mod download
go build -o slot_server ./main.go
```

### Configure the backend

Edit `/var/www/slotopol-server/appdata/slot-config.yaml`:

```yaml
authentication:
  access-ttl: 30m
  refresh-ttl: 336h
  # CHANGE THESE TWO KEYS — generate random 64-char strings
  access-key: REPLACE_WITH_YOUR_OWN_RANDOM_64_CHAR_STRING_HERE_AAABBBCCC
  refresh-key: REPLACE_WITH_YOUR_OWN_RANDOM_64_CHAR_STRING_HERE_XXXYYZZZ
  grace-period: 15s
  use-basic: false

activation:
  use-activation: false   # set true if you want email verification

web-server:
  trusted-proxies: 127.0.0.0/8
  port-http:
    - :8080

database:
  driver-name: postgres
  use-spin-log: true
  club-source-name: user=slotadmin password=CHANGE_THIS_PASSWORD dbname=slotopol host=localhost sslmode=disable
  spin-source-name: user=slotadmin password=CHANGE_THIS_PASSWORD dbname=slotopol host=localhost sslmode=disable
  sql-flush-tick: 2500ms
  club-update-buffer: 250
  club-insert-buffer: 250
  spin-insert-buffer: 250

gameplay:
  adjunct-limit: 100000
  min-jackpot: 10000
  max-spin-attempts: 300
```

### Initialize the database with default users

```bash
# The server auto-creates tables on first run.
# Then seed default users by running the init SQL:
sudo -u postgres psql -d slotopol -f /var/www/slotopol-server/appdata/slot-dbinit.sql
```

### Test the backend runs

```bash
cd /var/www/slotopol-server
./slot_server web
# Should print: Listening on :8080
# Press Ctrl+C to stop
```

### Create systemd service for the backend

```bash
sudo nano /etc/systemd/system/slotopol.service
```

Paste:

```ini
[Unit]
Description=Slotopol Casino Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/slotopol-server
ExecStart=/var/www/slotopol-server/slot_server web
Restart=always
RestartSec=5
Environment=GIN_MODE=release

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable slotopol
sudo systemctl start slotopol
sudo systemctl status slotopol   # should show: active (running)
```

---

## Step 6 — Deploy the Player Frontend

```bash
cd /var/www
# Copy your frontend folder from your local machine, or clone your repo
# Assuming you've uploaded the frontend/ folder to /var/www/casino-frontend/

cd /var/www/casino-frontend/player
```

### Set environment variables

```bash
nano .env.local
```

Paste:

```env
NEXT_PUBLIC_API_URL=https://play.beegoo.app/api
BACKEND_URL=http://localhost:8080
```

### Build and install

```bash
npm install
npm run build
```

### Create systemd service for player frontend

```bash
sudo nano /etc/systemd/system/casino-player.service
```

Paste:

```ini
[Unit]
Description=BeeGoo Casino Player Frontend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/casino-frontend/player
ExecStart=/usr/bin/node .next/standalone/server.js
Restart=always
RestartSec=5
Environment=PORT=3000
Environment=NODE_ENV=production
Environment=HOSTNAME=0.0.0.0

[Install]
WantedBy=multi-user.target
```

```bash
# Copy static assets for standalone build
cp -r /var/www/casino-frontend/player/.next/static /var/www/casino-frontend/player/.next/standalone/.next/static
cp -r /var/www/casino-frontend/player/public /var/www/casino-frontend/player/.next/standalone/public

sudo systemctl daemon-reload
sudo systemctl enable casino-player
sudo systemctl start casino-player
sudo systemctl status casino-player
```

---

## Step 7 — Deploy the Admin Frontend

```bash
cd /var/www/casino-frontend/admin
```

### Set environment variables

```bash
nano .env.local
```

Paste:

```env
NEXT_PUBLIC_API_URL=https://play.beegoo.app/api
BACKEND_URL=http://localhost:8080
```

### Build and install

```bash
npm install
npm run build
```

### Create systemd service for admin frontend

```bash
sudo nano /etc/systemd/system/casino-admin.service
```

Paste:

```ini
[Unit]
Description=BeeGoo Casino Admin Frontend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/casino-frontend/admin
ExecStart=/usr/bin/node .next/standalone/server.js
Restart=always
RestartSec=5
Environment=PORT=3001
Environment=NODE_ENV=production
Environment=HOSTNAME=0.0.0.0

[Install]
WantedBy=multi-user.target
```

```bash
cp -r /var/www/casino-frontend/admin/.next/static /var/www/casino-frontend/admin/.next/standalone/.next/static
cp -r /var/www/casino-frontend/admin/public /var/www/casino-frontend/admin/.next/standalone/public

sudo systemctl daemon-reload
sudo systemctl enable casino-admin
sudo systemctl start casino-admin
sudo systemctl status casino-admin
```

---

## Step 8 — Nginx Configuration

```bash
sudo nano /etc/nginx/sites-available/beegoo
```

Paste the full config:

```nginx
# ─── Player App: play.beegoo.app ───────────────────────────────────────────
server {
    listen 80;
    server_name play.beegoo.app;

    # Proxy API calls to Go backend
    location /api/ {
        rewrite ^/api/(.*) /$1 break;
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }

    # Proxy to Next.js player app
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}

# ─── Admin App: slotadmojado.beegoo.app ────────────────────────────────────
server {
    listen 80;
    server_name slotadmojado.beegoo.app;

    # Proxy API calls to Go backend
    location /api/ {
        rewrite ^/api/(.*) /$1 break;
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 30s;
    }

    # Proxy to Next.js admin app
    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/beegoo /etc/nginx/sites-enabled/
sudo nginx -t          # should say: syntax is ok
sudo systemctl reload nginx
```

---

## Step 9 — SSL with Let's Encrypt (HTTPS)

```bash
sudo apt install -y certbot python3-certbot-nginx

sudo certbot --nginx -d play.beegoo.app -d slotadmojado.beegoo.app

# Certbot will automatically update your nginx config for HTTPS.
# Test auto-renewal:
sudo certbot renew --dry-run
```

---

## Step 10 — Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

---

## Step 11 — Change Default Passwords

After everything is running, log into the admin panel at `https://slotadmojado.beegoo.app` with:

```
Email:    admin@example.org
Password: 0YBoaT
```

Then immediately change passwords via the API (or add a change-password UI). Using curl:

```bash
# Change admin password
curl -X POST https://play.beegoo.app/api/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.org","secret":"0YBoaT"}' \
  | jq .access

# Use the returned token to change password
curl -X POST https://play.beegoo.app/api/user/secret \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"uid":1,"oldsecret":"0YBoaT","newsecret":"YOUR_NEW_STRONG_PASSWORD"}'
```

Repeat for dealer (uid: 2) and player (uid: 3) accounts.

---

## Step 12 — Change JWT Secret Keys

In `/var/www/slotopol-server/appdata/slot-config.yaml`, replace both keys with new random strings:

```bash
# Generate two random keys
openssl rand -hex 32   # use output for access-key
openssl rand -hex 32   # use output for refresh-key
```

Then restart the backend:

```bash
sudo systemctl restart slotopol
```

> ⚠️ Changing JWT keys will invalidate all existing sessions — all users will need to log in again.

---

## Verify Everything is Running

```bash
# Check all services
sudo systemctl status slotopol
sudo systemctl status casino-player
sudo systemctl status casino-admin
sudo systemctl status nginx
sudo systemctl status postgresql

# Quick API health check
curl https://play.beegoo.app/api/ping
# Expected response: pong
```

---

## File Structure on Server

```
/var/www/
├── slotopol-server/          ← Go backend
│   ├── slot_server           ← compiled binary
│   └── appdata/
│       └── slot-config.yaml  ← main config
└── casino-frontend/
    ├── player/               ← play.beegoo.app (port 3000)
    └── admin/                ← slotadmojado.beegoo.app (port 3001)
```

---

## Useful Commands

```bash
# View backend logs
sudo journalctl -u slotopol -f

# View player frontend logs
sudo journalctl -u casino-player -f

# View admin frontend logs
sudo journalctl -u casino-admin -f

# Restart everything after config change
sudo systemctl restart slotopol casino-player casino-admin

# Rebuild and redeploy player frontend
cd /var/www/casino-frontend/player
npm run build
cp -r .next/static .next/standalone/.next/static
sudo systemctl restart casino-player

# Rebuild and redeploy admin frontend
cd /var/www/casino-frontend/admin
npm run build
cp -r .next/static .next/standalone/.next/static
sudo systemctl restart casino-admin
```

---

## Security Checklist

- [ ] Changed `admin@example.org` password from `0YBoaT`
- [ ] Changed `dealer@example.org` password from `LtpkAr`
- [ ] Changed `player@example.org` password from `iVI05M`
- [ ] Replaced `access-key` in slot-config.yaml
- [ ] Replaced `refresh-key` in slot-config.yaml
- [ ] Changed PostgreSQL password from `CHANGE_THIS_PASSWORD`
- [ ] SSL certificates installed via certbot
- [ ] Firewall enabled (ufw)
- [ ] Backend port 8080 NOT exposed publicly (only Nginx proxies to it)
