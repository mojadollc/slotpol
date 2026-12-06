# BeeGoo Casino Frontend

Two Next.js apps, same server deployment.

## Structure

```
frontend/
├── player/   → play.beegoo.app        (port 3000)
└── admin/    → slotadmojado.beegoo.app (port 3001)
```

## Development

```bash
# Player app
cd frontend/player
npm run dev          # http://localhost:3000

# Admin app
cd frontend/admin
npm run dev -- -p 3001   # http://localhost:3001
```

## Production Build

```bash
cd frontend/player && npm run build
cd frontend/admin  && npm run build
```

## Production Start

```bash
# Player
cd frontend/player && PORT=3000 npm start

# Admin
cd frontend/admin  && PORT=3001 npm start
```

## Nginx Config (same server)

```nginx
# play.beegoo.app
server {
    listen 80;
    server_name play.beegoo.app;
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}

# slotadmojado.beegoo.app
server {
    listen 80;
    server_name slotadmojado.beegoo.app;
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## Environment Variables

Both apps use `.env.local`:
```
NEXT_PUBLIC_API_URL=https://play.beegoo.app/api
BACKEND_URL=http://localhost:8080
```

The `next.config.ts` rewrites `/api/*` → Go backend on port 8080.

## Features

### Player (play.beegoo.app)
- Login / Register with JWT auth + auto token refresh
- Lobby: 353 games, search + filter by provider
- Game page: spin, bet selector, double-up, collect, win display
- Live wallet balance (polls every 10s)
- Framer Motion animations throughout

### Admin (slotadmojado.beegoo.app)
- Dashboard: server info, CPU/memory/disk usage with animated bars
- Users: search by email/UID, add coins, set access level, set RTP
- Clubs: view bank/fund/deposit, add/withdraw funds, rename
- Games: full catalog table with search + provider filter
