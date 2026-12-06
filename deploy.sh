#!/usr/bin/env bash
# =============================================================================
#  BeeGoo Casino — Full VPS Deploy Script
#  Run as root or with sudo: sudo bash deploy.sh
#  Tested on Ubuntu 22.04 LTS
# =============================================================================

set -euo pipefail

# ─── Colors ──────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

log()    { echo -e "${GREEN}[✔]${NC} $1"; }
info()   { echo -e "${CYAN}[i]${NC} $1"; }
warn()   { echo -e "${YELLOW}[!]${NC} $1"; }
error()  { echo -e "${RED}[✘]${NC} $1"; exit 1; }
header() { echo -e "\n${BOLD}${CYAN}══════════════════════════════════════════${NC}"; \
           echo -e "${BOLD}${CYAN}  $1${NC}"; \
           echo -e "${BOLD}${CYAN}══════════════════════════════════════════${NC}"; }

# ─── Must run as root ─────────────────────────────────────────────────────────
[[ $EUID -ne 0 ]] && error "Please run as root: sudo bash deploy.sh"

# =============================================================================
#  STEP 0 — CHECK PORTS
# =============================================================================
header "STEP 0 — Scanning ports in use"

find_free_port() {
    local start=$1
    local port=$start
    while ss -tlnp | grep -q ":${port} "; do
        warn "Port $port is in use — trying $((port+1))"
        port=$((port+1))
    done
    echo $port
}

info "Current listening ports on this server:"
ss -tlnp | grep LISTEN | awk '{print $4, $6}' | column -t
echo ""

PORT_BACKEND=$(find_free_port 8080)
PORT_PLAYER=$(find_free_port 3000)
PORT_ADMIN=$(find_free_port $((PORT_PLAYER+1)))

# Make sure admin port doesn't clash with player
while [[ "$PORT_ADMIN" == "$PORT_PLAYER" ]]; do
    PORT_ADMIN=$((PORT_ADMIN+1))
done

log "Backend  → port $PORT_BACKEND"
log "Player   → port $PORT_PLAYER"
log "Admin    → port $PORT_ADMIN"

# =============================================================================
#  STEP 1 — CONFIGURATION (edit these before running)
# =============================================================================
header "STEP 1 — Configuration"

# ── Domains ──────────────────────────────────────────────────────────────────
DOMAIN_PLAYER="play.beegoo.app"
DOMAIN_ADMIN="slotadmojado.beegoo.app"

# ── Paths ─────────────────────────────────────────────────────────────────────
DIR_BACKEND="/var/www/slotopol-server"
DIR_FRONTEND="/var/www/casino-frontend"

# ── PostgreSQL ────────────────────────────────────────────────────────────────
PG_USER="slotadmin"
PG_PASS="$(openssl rand -hex 16)"
PG_DB="slotopol"

# ── JWT keys (auto-generated) ─────────────────────────────────────────────────
JWT_ACCESS_KEY="$(openssl rand -hex 32)"
JWT_REFRESH_KEY="$(openssl rand -hex 32)"

# ── Go version ────────────────────────────────────────────────────────────────
GO_VERSION="1.23.0"

info "Domains  : player=$DOMAIN_PLAYER  admin=$DOMAIN_ADMIN"
info "Backend  : $DIR_BACKEND"
info "Frontend : $DIR_FRONTEND"
info "DB       : $PG_DB @ localhost (user: $PG_USER)"

# =============================================================================
#  STEP 2 — SYSTEM PACKAGES
# =============================================================================
header "STEP 2 — Installing system packages"

apt-get update -qq
apt-get install -y -qq \
    nginx postgresql postgresql-contrib \
    curl git wget ufw openssl \
    build-essential gcc

log "System packages installed"

# =============================================================================
#  STEP 3 — NODE.JS 20
# =============================================================================
header "STEP 3 — Node.js 20"

if command -v node &>/dev/null && [[ "$(node -v)" == v20* ]]; then
    log "Node.js 20 already installed: $(node -v)"
else
    info "Installing Node.js 20..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - &>/dev/null
    apt-get install -y -qq nodejs
    log "Node.js installed: $(node -v)"
fi

# =============================================================================
#  STEP 4 — GO
# =============================================================================
header "STEP 4 — Go $GO_VERSION"

if command -v go &>/dev/null; then
    log "Go already installed: $(go version)"
else
    info "Installing Go $GO_VERSION..."
    ARCH=$(dpkg --print-architecture)
    [[ "$ARCH" == "amd64" ]] && GOARCH="amd64" || GOARCH="arm64"
    wget -q "https://go.dev/dl/go${GO_VERSION}.linux-${GOARCH}.tar.gz" -O /tmp/go.tar.gz
    rm -rf /usr/local/go
    tar -C /usr/local -xzf /tmp/go.tar.gz
    rm /tmp/go.tar.gz
    export PATH=$PATH:/usr/local/go/bin
    # Persist for all users
    echo 'export PATH=$PATH:/usr/local/go/bin' > /etc/profile.d/golang.sh
    log "Go installed: $(go version)"
fi

export PATH=$PATH:/usr/local/go/bin

# =============================================================================
#  STEP 5 — POSTGRESQL
# =============================================================================
header "STEP 5 — PostgreSQL setup"

systemctl enable postgresql --now

# Create user and DB (skip if already exists)
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='${PG_USER}'" | grep -q 1 && {
    warn "PostgreSQL user '${PG_USER}' already exists — skipping creation"
} || {
    sudo -u postgres psql -c "CREATE USER ${PG_USER} WITH PASSWORD '${PG_PASS}';"
    log "Created PostgreSQL user: $PG_USER"
}

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='${PG_DB}'" | grep -q 1 && {
    warn "Database '${PG_DB}' already exists — skipping creation"
} || {
    sudo -u postgres psql -c "CREATE DATABASE ${PG_DB} OWNER ${PG_USER};"
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE ${PG_DB} TO ${PG_USER};"
    log "Created database: $PG_DB"
}

# =============================================================================
#  STEP 6 — GO BACKEND
# =============================================================================
header "STEP 6 — Deploy Go backend"

mkdir -p "$DIR_BACKEND"

if [[ -d "$DIR_BACKEND/.git" ]]; then
    info "Repo exists — pulling latest..."
    git -C "$DIR_BACKEND" pull
else
    info "Cloning slotopol/server..."
    git clone https://github.com/slotopol/server.git "$DIR_BACKEND"
fi

cd "$DIR_BACKEND"
info "Downloading Go modules..."
go mod download
info "Building binary..."
go build -o slot_server ./main.go
log "Backend binary built: $DIR_BACKEND/slot_server"

# ── Write slot-config.yaml ────────────────────────────────────────────────────
info "Writing slot-config.yaml..."
cat > "$DIR_BACKEND/appdata/slot-config.yaml" <<YAML
authentication:
  access-ttl: 30m
  refresh-ttl: 336h
  access-key: ${JWT_ACCESS_KEY}
  refresh-key: ${JWT_REFRESH_KEY}
  grace-period: 15s
  nonce-timeout: 2m30s
  use-basic: false

activation:
  use-activation: false

web-server:
  trusted-proxies: 127.0.0.0/8
  port-http:
    - :${PORT_BACKEND}
  read-timeout: 15s
  read-header-timeout: 15s
  write-timeout: 15s
  idle-timeout: 60s
  max-header-bytes: 1048576
  shutdown-timeout: 15s

database:
  driver-name: postgres
  use-spin-log: true
  club-source-name: user=${PG_USER} password=${PG_PASS} dbname=${PG_DB} host=localhost sslmode=disable
  spin-source-name: user=${PG_USER} password=${PG_PASS} dbname=${PG_DB} host=localhost sslmode=disable
  sql-flush-tick: 2500ms
  club-update-buffer: 250
  club-insert-buffer: 250
  spin-insert-buffer: 250

gameplay:
  adjunct-limit: 100000
  min-jackpot: 10000
  max-spin-attempts: 300
YAML
log "slot-config.yaml written"

# ── Seed database ─────────────────────────────────────────────────────────────
info "Seeding database..."
# Start server briefly to auto-create tables, then stop it
timeout 5 "$DIR_BACKEND/slot_server" web || true
sleep 2

# Check if club table is empty before seeding
ROW_COUNT=$(sudo -u postgres psql -d "$PG_DB" -tc "SELECT COUNT(*) FROM club;" 2>/dev/null | tr -d ' ' || echo "0")
if [[ "$ROW_COUNT" == "0" ]]; then
    sudo -u postgres psql -d "$PG_DB" -f "$DIR_BACKEND/appdata/slot-dbinit.sql"
    log "Database seeded with default users"
else
    warn "Database already has data — skipping seed"
fi

# ── Systemd service ───────────────────────────────────────────────────────────
cat > /etc/systemd/system/slotopol.service <<SERVICE
[Unit]
Description=Slotopol Casino Backend
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=${DIR_BACKEND}
ExecStart=${DIR_BACKEND}/slot_server web
Restart=always
RestartSec=5
Environment=GIN_MODE=release

[Install]
WantedBy=multi-user.target
SERVICE

chown -R www-data:www-data "$DIR_BACKEND"
systemctl daemon-reload
systemctl enable slotopol
systemctl restart slotopol
sleep 2
systemctl is-active --quiet slotopol && log "Backend service running on port $PORT_BACKEND" \
    || error "Backend service failed to start — check: journalctl -u slotopol -n 50"

# =============================================================================
#  STEP 7 — PLAYER FRONTEND
# =============================================================================
header "STEP 7 — Deploy Player frontend (port $PORT_PLAYER)"

mkdir -p "$DIR_FRONTEND/player"

# Copy from local source (script is run from project root on VPS after upload)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_SRC="$SCRIPT_DIR/frontend"

if [[ -d "$FRONTEND_SRC/player" ]]; then
    info "Copying player frontend from $FRONTEND_SRC/player..."
    rsync -a --exclude='.next' --exclude='node_modules' \
        "$FRONTEND_SRC/player/" "$DIR_FRONTEND/player/"
else
    warn "Frontend source not found at $FRONTEND_SRC/player"
    warn "Make sure you uploaded the project to the VPS first."
    warn "Skipping frontend deploy — re-run after uploading."
fi

if [[ -d "$DIR_FRONTEND/player" ]]; then
    cat > "$DIR_FRONTEND/player/.env.local" <<ENV
NEXT_PUBLIC_API_URL=https://${DOMAIN_PLAYER}/api
BACKEND_URL=http://localhost:${PORT_BACKEND}
ENV

    cd "$DIR_FRONTEND/player"
    npm install --silent
    npm run build
    cp -r .next/static .next/standalone/.next/static
    cp -r public .next/standalone/public
    log "Player frontend built"

    cat > /etc/systemd/system/casino-player.service <<SERVICE
[Unit]
Description=BeeGoo Casino Player Frontend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=${DIR_FRONTEND}/player/.next/standalone
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
Environment=PORT=${PORT_PLAYER}
Environment=NODE_ENV=production
Environment=HOSTNAME=0.0.0.0

[Install]
WantedBy=multi-user.target
SERVICE

    chown -R www-data:www-data "$DIR_FRONTEND/player"
    systemctl daemon-reload
    systemctl enable casino-player
    systemctl restart casino-player
    sleep 2
    systemctl is-active --quiet casino-player && log "Player frontend running on port $PORT_PLAYER" \
        || error "Player frontend failed — check: journalctl -u casino-player -n 50"
fi

# =============================================================================
#  STEP 8 — ADMIN FRONTEND
# =============================================================================
header "STEP 8 — Deploy Admin frontend (port $PORT_ADMIN)"

mkdir -p "$DIR_FRONTEND/admin"

if [[ -d "$FRONTEND_SRC/admin" ]]; then
    info "Copying admin frontend from $FRONTEND_SRC/admin..."
    rsync -a --exclude='.next' --exclude='node_modules' \
        "$FRONTEND_SRC/admin/" "$DIR_FRONTEND/admin/"
fi

if [[ -d "$DIR_FRONTEND/admin" ]]; then
    cat > "$DIR_FRONTEND/admin/.env.local" <<ENV
NEXT_PUBLIC_API_URL=https://${DOMAIN_PLAYER}/api
BACKEND_URL=http://localhost:${PORT_BACKEND}
ENV

    cd "$DIR_FRONTEND/admin"
    npm install --silent
    npm run build
    cp -r .next/static .next/standalone/.next/static
    cp -r public .next/standalone/public
    log "Admin frontend built"

    cat > /etc/systemd/system/casino-admin.service <<SERVICE
[Unit]
Description=BeeGoo Casino Admin Frontend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=${DIR_FRONTEND}/admin/.next/standalone
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
Environment=PORT=${PORT_ADMIN}
Environment=NODE_ENV=production
Environment=HOSTNAME=0.0.0.0

[Install]
WantedBy=multi-user.target
SERVICE

    chown -R www-data:www-data "$DIR_FRONTEND/admin"
    systemctl daemon-reload
    systemctl enable casino-admin
    systemctl restart casino-admin
    sleep 2
    systemctl is-active --quiet casino-admin && log "Admin frontend running on port $PORT_ADMIN" \
        || error "Admin frontend failed — check: journalctl -u casino-admin -n 50"
fi

# =============================================================================
#  STEP 9 — NGINX
# =============================================================================
header "STEP 9 — Nginx configuration"

cat > /etc/nginx/sites-available/beegoo <<NGINX
# ─── Player: ${DOMAIN_PLAYER} ───────────────────────────────────────────────
server {
    listen 80;
    server_name ${DOMAIN_PLAYER};

    location /api/ {
        rewrite ^/api/(.*) /\$1 break;
        proxy_pass http://127.0.0.1:${PORT_BACKEND};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 30s;
    }

    location / {
        proxy_pass http://127.0.0.1:${PORT_PLAYER};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_cache_bypass \$http_upgrade;
    }
}

# ─── Admin: ${DOMAIN_ADMIN} ─────────────────────────────────────────────────
server {
    listen 80;
    server_name ${DOMAIN_ADMIN};

    location /api/ {
        rewrite ^/api/(.*) /\$1 break;
        proxy_pass http://127.0.0.1:${PORT_BACKEND};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 30s;
    }

    location / {
        proxy_pass http://127.0.0.1:${PORT_ADMIN};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_cache_bypass \$http_upgrade;
    }
}
NGINX

# Enable site
ln -sf /etc/nginx/sites-available/beegoo /etc/nginx/sites-enabled/beegoo

# Remove default site if it exists
[[ -f /etc/nginx/sites-enabled/default ]] && rm /etc/nginx/sites-enabled/default

nginx -t && systemctl reload nginx && log "Nginx configured and reloaded" \
    || error "Nginx config test failed — check: nginx -t"

# =============================================================================
#  STEP 10 — SSL (Let's Encrypt)
# =============================================================================
header "STEP 10 — SSL certificates"

if ! command -v certbot &>/dev/null; then
    apt-get install -y -qq certbot python3-certbot-nginx
fi

info "Requesting SSL certificates for $DOMAIN_PLAYER and $DOMAIN_ADMIN..."
certbot --nginx \
    -d "$DOMAIN_PLAYER" \
    -d "$DOMAIN_ADMIN" \
    --non-interactive \
    --agree-tos \
    --email "admin@beegoo.app" \
    --redirect && log "SSL certificates installed" \
    || warn "SSL failed — make sure DNS for both domains points to this server's IP first"

# =============================================================================
#  STEP 11 — FIREWALL
# =============================================================================
header "STEP 11 — Firewall (ufw)"

ufw --force reset &>/dev/null
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
log "Firewall enabled"

# =============================================================================
#  STEP 12 — SAVE CREDENTIALS
# =============================================================================
header "STEP 12 — Saving credentials"

CREDS_FILE="/root/casino-credentials.txt"
cat > "$CREDS_FILE" <<CREDS
==============================================
  BeeGoo Casino — Deployment Credentials
  Generated: $(date)
==============================================

PORTS ASSIGNED
--------------
Backend  (Go)    : $PORT_BACKEND
Player frontend  : $PORT_PLAYER
Admin frontend   : $PORT_ADMIN

DOMAINS
-------
Player : https://$DOMAIN_PLAYER
Admin  : https://$DOMAIN_ADMIN

POSTGRESQL
----------
User     : $PG_USER
Password : $PG_PASS
Database : $PG_DB

JWT KEYS
--------
access-key  : $JWT_ACCESS_KEY
refresh-key : $JWT_REFRESH_KEY

DEFAULT LOGIN ACCOUNTS (CHANGE THESE NOW!)
------------------------------------------
Admin  : admin@example.org  / 0YBoaT   (access level 31)
Dealer : dealer@example.org / LtpkAr   (access level 3)
Player : player@example.org / iVI05M   (access level 1)

SERVICES
--------
sudo systemctl status slotopol
sudo systemctl status casino-player
sudo systemctl status casino-admin

LOGS
----
sudo journalctl -u slotopol -f
sudo journalctl -u casino-player -f
sudo journalctl -u casino-admin -f

REDEPLOY COMMANDS
-----------------
# Rebuild player frontend:
cd $DIR_FRONTEND/player && npm run build && cp -r .next/static .next/standalone/.next/static && sudo systemctl restart casino-player

# Rebuild admin frontend:
cd $DIR_FRONTEND/admin && npm run build && cp -r .next/static .next/standalone/.next/static && sudo systemctl restart casino-admin

# Rebuild backend:
cd $DIR_BACKEND && go build -o slot_server ./main.go && sudo systemctl restart slotopol
==============================================
CREDS

chmod 600 "$CREDS_FILE"
log "Credentials saved to $CREDS_FILE (chmod 600)"

# =============================================================================
#  DONE
# =============================================================================
header "DEPLOYMENT COMPLETE"

echo -e "${GREEN}"
echo "  Player  → https://$DOMAIN_PLAYER"
echo "  Admin   → https://$DOMAIN_ADMIN"
echo ""
echo "  Backend port  : $PORT_BACKEND"
echo "  Player port   : $PORT_PLAYER"
echo "  Admin port    : $PORT_ADMIN"
echo -e "${NC}"
echo -e "${YELLOW}⚠️  IMPORTANT — Change default passwords immediately!${NC}"
echo -e "   admin@example.org  / 0YBoaT"
echo -e "   dealer@example.org / LtpkAr"
echo -e "   player@example.org / iVI05M"
echo ""
echo -e "   Full credentials saved to: ${BOLD}$CREDS_FILE${NC}"
echo ""
