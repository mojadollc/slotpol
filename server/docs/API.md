# Slotopol Server — API Documentation

Base URL: `http://<host>:<port>`

All endpoints accept and return **JSON** by default. Content negotiation is supported — set `Accept` header to `application/xml`, `application/yaml`, or `application/toml` for other formats.

Auth-protected endpoints require a Bearer JWT token in the `Authorization` header:
```
Authorization: Bearer <access_token>
```

---

## System

### `ANY /ping`
Health check. No auth required.

**Response:** `200 pong`

---

### `ANY /authping`
Health check with auth validation.

**Auth:** required

**Response:** `200 pong`

---

### `GET /servinfo`
Static server info (build version, OS, CPU, paths).

**Response:**
```json
{
  "buildvers": "1.0.0",
  "buildtime": "2024-01-01T00:00:00Z",
  "started": "2024-01-01T00:00:00Z",
  "govers": "go1.22",
  "os": "linux",
  "arch": "amd64",
  "indocker": false,
  "terminal": "tty",
  "maxprocs": 4,
  "cpubrand": "Intel Core i7",
  "cpuvend": "GenuineIntel",
  "cpuphys": 4,
  "cpulogic": 8,
  "cpufreq": 3600000000,
  "cpufeat": "SSE,SSE2,AVX",
  "exepath": "/usr/bin/slot",
  "cfgpath": "/etc/slot",
  "sqlpath": "/var/slot"
}
```

---

### `GET /memusage`
Runtime memory usage stats.

**Response:**
```json
{
  "running": "2h30m",
  "heapalloc": 1048576,
  "heapsys": 2097152,
  "totalalloc": 5242880,
  "nextgc": 4194304,
  "numgc": 12,
  "pausetotalns": 500000,
  "gccpufraction": 0.001
}
```

---

### `GET /diskusage`
Disk usage for the database path.

**Response:**
```json
{
  "size": 107374182400,
  "used": 10737418240,
  "free": 96636764160,
  "available": 96636764160,
  "usage": 0.1
}
```

---

## Authentication

### `ANY /signis`
Check if an email is already registered.

**Query/Body:**
| Field | Type | Required |
|-------|------|----------|
| email | string | yes |

**Response `200`:**
```json
{ "uid": 1, "email": "user@example.com", "name": "John" }
```

**Response `404`:** Email not found.

---

### `GET /sendcode`
Send a 6-digit verification code to the user's email.

**Query:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | required if no email |
| email | string | required if no uid |

**Response:** `204 No Content`

---

### `GET /activate`
Activate a user account using the verification code.

**Auth:** optional (admin can activate without code)

**Query:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | required if no email |
| email | string | required if no uid |
| code | uint32 | yes (unless admin) |

**Response:** `204 No Content`

---

### `POST /signup`
Register a new user account.

**Auth:** optional (admin can register without activation flow)

**Body:**
| Field | Type | Required |
|-------|------|----------|
| email | string | yes |
| secret | string | yes (min 6 chars) |
| name | string | no |

**Response `200`:**
```json
{ "uid": 1, "email": "user@example.com" }
```

---

### `POST /signin`
Sign in and get JWT access + refresh tokens.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | required if no email |
| email | string | required if no uid |
| secret | string | required if no hs256 |
| hs256 | string | HMAC-SHA256 of secret (alternative to secret) |
| sigtime | string | RFC3339 timestamp (required with hs256) |
| code | uint32 | required if account has sign-code flag |

**Response `200`:**
```json
{
  "uid": 1,
  "sid": 100,
  "email": "user@example.com",
  "access": "<jwt_access_token>",
  "refrsh": "<jwt_refresh_token>",
  "expire": "2024-01-01T01:00:00Z",
  "period": "2024-01-08T00:00:00Z"
}
```

---

### `POST /token`
Refresh access token using a refresh token.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| refrsh | string | yes |

**Response `200`:** Same as `/signin`

---

### `POST /signout`
Revoke a session.

**Auth:** required

**Body:**
| Field | Type | Required |
|-------|------|----------|
| sid | uint64 | no (uses token's session if omitted) |

**Response:** `204 No Content`

---

### `POST /sessions`
List active sessions for a user.

**Auth:** required

**Body:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | no (uses token's user if omitted) |

**Response `200`:**
```json
{
  "sessions": [
    { "sid": 100, "uid": 1, "status": 1, "ctime": "...", "utime": "..." }
  ]
}
```

---

## Game (Common)

All endpoints in this group require **Auth**.

### `GET /game/algs`
Returns the full list of available game algorithms.

**Response `200`:** Array of algorithm descriptors.

---

### `GET /game/list`
List available games with optional filters.

**Query:**
| Field | Type | Description |
|-------|------|-------------|
| inc | string | Include filter (e.g. `all`, `novomatic`, `slot`) |
| exc | string | Exclude filter |
| sort | bool | Sort by provider then name |

**Response `200`:**
```json
{
  "list": [
    { "alias": "novomatic/bookofradeluxe", "name": "Book of Ra Deluxe", "prov": "Novomatic", ... }
  ],
  "algnum": 179,
  "prvnum": 11
}
```

---

### `POST /game/new`
Create a new game instance for a user at a club.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | yes |
| alias | string | yes (game identifier, e.g. `novomatic/bookofradeluxe`) |

**Response `200`:**
```json
{ "gid": 500, "game": { ... }, "wallet": 1000.0 }
```

---

### `POST /game/join`
Join (resume) an existing game instance.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | yes |
| gid | uint64 | yes |

**Response `200`:**
```json
{ "gid": 500, "game": { ... }, "wallet": 1000.0 }
```

---

### `POST /game/info`
Get full info of a game scene including current state and wallet.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{
  "gid": 500,
  "alias": "novomatic/bookofradeluxe",
  "cid": 1,
  "uid": 1,
  "slid": 9900,
  "game": { ... },
  "wallet": 1000.0
}
```

---

### `POST /game/rtp/get`
Get the master RTP and nearest available RTP for a game session.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{ "mrtp": 95.0, "rtp": 95.13 }
```

---

## Slot

All endpoints require **Auth**.

### `POST /slot/bet/get`
Get current bet value for a slot game.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{ "bet": 1.0 }
```

---

### `POST /slot/bet/set`
Set bet value for a slot game.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| bet | float64 | yes |

**Response:** `204 No Content`

---

### `POST /slot/sel/get`
Get selected bet lines bitset.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{ "sel": 31 }
```

---

### `POST /slot/sel/set`
Set selected bet lines bitset.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| sel | int | yes |

**Response:** `204 No Content`

---

### `POST /slot/mode/set`
Change game mode (e.g. switch between normal/bonus modes).

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| n | int | no (default 0) |

**Response:** `204 No Content`

---

### `POST /slot/spin`
Execute a spin. Deducts bet from wallet, calculates win, updates club bank.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| bet | float64 | no (uses current bet if omitted) |
| sel | int | no (uses current sel if omitted) |

**Response `200`:**
```json
{
  "slid": 9901,
  "game": { ... },
  "wins": [ { "line": 1, "symbol": 7, "count": 5, "pay": 100.0 } ],
  "wallet": 1100.0,
  "jpfund": 50000.0
}
```

---

### `POST /slot/doubleup`
Gamble current gain on a double-up (risk game).

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| mult | float64 | yes (1 < mult <= 10) |
| half | bool | no (gamble half the gain if true) |

**Response `200`:**
```json
{
  "mlid": 200,
  "win": true,
  "risk": 50.0,
  "gain": 100.0,
  "wallet": 1150.0
}
```

---

### `POST /slot/collect`
Collect (reset) current gain to zero, ending the double-up opportunity.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:** `null`

---

## Keno

All endpoints require **Auth**.

### `POST /keno/bet/get`
Get current bet for a keno game.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{ "bet": 1.0 }
```

---

### `POST /keno/bet/set`
Set bet for a keno game.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| bet | float64 | yes |

**Response:** `204 No Content`

---

### `POST /keno/sel/get`
Get selected numbers as a bitset.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{ "sel": 1234567 }
```

---

### `POST /keno/sel/set`
Set selected numbers as a bitset.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| sel | bitset | yes |

**Response:** `204 No Content`

---

### `POST /keno/sel/getslice`
Get selected numbers as an array of integers.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |

**Response `200`:**
```json
{ "sel": [3, 7, 15, 22, 40] }
```

---

### `POST /keno/sel/setslice`
Set selected numbers as an array of integers.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| sel | []int | yes |

**Response:** `204 No Content`

---

### `POST /keno/spin`
Execute a keno draw. Deducts bet, calculates matches and payout.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| gid | uint64 | yes |
| bet | float64 | no |
| sel | []int | no |

**Response `200`:**
```json
{
  "slid": 9902,
  "game": { ... },
  "wins": { "pay": 5.0, "matches": 3 },
  "wallet": 1005.0
}
```

---

## Properties (User at Club)

All endpoints require **Auth**.

### `POST /prop/get`
Get all properties (wallet, access level, RTP) for a user at a club.

**Auth required level:** self or `ALbooker`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | yes |

**Response `200`:**
```json
{ "wallet": 1000.0, "access": 1, "mrtp": 95.0 }
```

---

### `POST /prop/wallet/get`
Get wallet balance for a user at a club.

**Auth required level:** self or `ALbooker`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | yes |

**Response `200`:**
```json
{ "wallet": 1000.0 }
```

---

### `POST /prop/wallet/add`
Add or subtract coins from a user's wallet. Use negative sum to deduct (cashout).

**Auth required level:** `ALbooker`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | yes |
| sum | float64 | yes (negative to deduct) |

**Response `200`:**
```json
{ "wallet": 1500.0 }
```

---

### `POST /prop/al/get`
Get access level for a user at a club.

**Auth required level:** self or `ALbooker`/`ALadmin`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | no |
| uid | uint64 | yes |
| all | bool | no (include global access level if true) |

**Response `200`:**
```json
{ "access": 3 }
```

Access level bitmask:
| Bit | Name | Description |
|-----|------|-------------|
| 1 | ALmember | Can play at the club |
| 2 | ALdealer | Can change game settings and manage gameplay |
| 4 | ALbooker | Can manage user wallets and properties |
| 8 | ALmaster | Can manage club bank, fund, deposit |
| 16 | ALadmin | Can manage access levels |

---

### `POST /prop/al/set`
Set access level for a user at a club.

**Auth required level:** `ALadmin`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | yes |
| access | AL (int) | yes |

**Response:** `204 No Content`

---

### `POST /prop/rtp/get`
Get personal master RTP for a user at a club.

**Auth required level:** self or `ALbooker`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| uid | uint64 | no |
| all | bool | no (return effective RTP including club/default fallback) |

**Response `200`:**
```json
{ "mrtp": 95.0 }
```

---

### `POST /prop/rtp/set`
Set personal master RTP for a user at a club.

**Auth required level:** `ALbooker`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | no |
| uid | uint64 | no |
| mrtp | float64 | yes |

**Response:** `204 No Content`

---

## User

All endpoints require **Auth**.

### `POST /user/is`
Look up users by UID or email (batch).

**Body:**
```json
{
  "list": [
    { "uid": 1 },
    { "email": "user@example.com" }
  ]
}
```

**Response `200`:**
```json
{
  "list": [
    { "uid": 1, "email": "user@example.com", "name": "John" }
  ]
}
```

---

### `POST /user/rename`
Change a user's display name.

**Auth required level:** self or `ALbooker`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | yes |
| name | string | yes |

**Response:** `204 No Content`

---

### `POST /user/secret`
Change a user's password.

**Auth required level:** self (with old password) or `ALadmin`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | yes |
| oldsecret | string | yes |
| newsecret | string | yes (min 6 chars) |

**Response:** `204 No Content`

---

### `POST /user/vtime`
Update the token validation time, effectively revoking all existing tokens.

**Auth required level:** self or `ALbooker`/`ALadmin`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | yes |
| vtime | string | no (RFC3339, defaults to now) |
| format | string | no (custom time format) |

**Response:** `204 No Content`

---

### `POST /user/delete`
Delete a user account. Remaining wallet coins are moved to club deposits.

**Auth required level:** self (with password) or `ALadmin`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| uid | uint64 | yes |
| secret | string | yes (unless admin) |

**Response `200`:**
```json
{ "wallets": { "1": 250.0, "2": 0.0 } }
```

---

## Club

All endpoints require **Auth**.

### `POST /club/list`
List all clubs.

**Response `200`:**
```json
{
  "list": [
    { "cid": 1, "name": "Main Club" }
  ]
}
```

---

### `POST /club/is`
Look up clubs by CID or name (batch).

**Body:**
```json
{
  "list": [
    { "cid": 1 },
    { "name": "Main Club" }
  ]
}
```

**Response `200`:**
```json
{
  "list": [
    { "cid": 1, "name": "Main Club" }
  ]
}
```

---

### `POST /club/info`
Get full club financial state (bank, fund, deposit, RTP, rate).

**Auth required level:** `ALmaster`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |

**Response `200`:**
```json
{
  "cid": 1,
  "name": "Main Club",
  "bank": 50000.0,
  "fund": 5000.0,
  "depos": 10000.0,
  "rate": 2.5,
  "mrtp": 95.0,
  "ctime": "2024-01-01T00:00:00Z",
  "utime": "2024-06-01T00:00:00Z"
}
```

---

### `POST /club/jpfund`
Get current jackpot fund value for a club.

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |

**Response `200`:**
```json
{ "jpfund": 5000.0 }
```

---

### `POST /club/rename`
Rename a club.

**Auth required level:** `ALmaster`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| name | string | yes |

**Response:** `204 No Content`

---

### `POST /club/cashin`
Add or withdraw coins from club bank, jackpot fund, or deposit. This is the main entry point for real-money deposits into the club.

**Auth required level:** `ALmaster`

**Body:**
| Field | Type | Required |
|-------|------|----------|
| cid | uint64 | yes |
| banksum | float64 | no (positive = deposit, negative = withdraw) |
| fundsum | float64 | no |
| deposum | float64 | no |

**Response `200`:**
```json
{
  "bid": 42,
  "bank": 55000.0,
  "fund": 5500.0,
  "depos": 10500.0
}
```

---

## Error Response Format

All errors return a consistent JSON body:

```json
{
  "what": "error message here",
  "code": 1001,
  "uid": 1
}
```

| HTTP Status | Meaning |
|-------------|---------|
| 400 | Bad request / invalid parameters |
| 401 | Unauthorized / invalid or expired token |
| 403 | Forbidden / insufficient access level or business rule violation |
| 404 | Resource not found |
| 500 | Internal server error |
