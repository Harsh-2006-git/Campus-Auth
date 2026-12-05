# CampusAuthMits — Institute Wi-Fi Authentication Platform (Captive Portal + FreeRADIUS)

A centralized authentication and Wi-Fi access management platform for **Madhav Institute of Technology and Science (MITS), Gwalior**, built on the MERN stack + PostgreSQL + FreeRADIUS + Docker.

---

## 1. Architecture

```
Student Device (Windows / Android / iOS / macOS)
   │
   ▼  Connects to Campus Wi-Fi SSID (DHCP + Walled Garden)
Wi-Fi Gateway / Router (MikroTik RouterOS / OpenWrt / Generic HTTP)
   │
   ├──▶ Redirects unauthenticated HTTP/CNA probe to Captive Portal (captive-portal/)
   │
   ├──▶ Approach A (Preferred): Gateway RADIUS Client ──(UDP 1812/1813)──▶ FreeRADIUS
   │                                                                         │
   └──▶ Approach B (Portal API): Captive Portal ──▶ Node.js Backend ─────────┤
                                                       │                     ▼
                                                       │               PostgreSQL (radcheck /
                                                       │               radreply / radacct /
                                                       │               radpostauth)
                                                       ▼
                                                 MongoDB (Users, StudentProfiles,
                                                 WifiAccounts [Argon2id], WifiDevices,
                                                 WifiSessions, AuthLogs, SystemSettings)
```

- **Google OAuth & Identity Parsing**: `POST /api/auth/google` verifies Google ID tokens, parses two-part MITS display names (e.g. `BTIT24O1058 Harsh Manmode` -> `enrollmentNumber` + `fullName` + `email` + `picture`), issues a 256-bit HMAC-SHA256-hashed **Authorized Passkey**, and automatically provisions unique Wi-Fi credentials.
- **Credential Hashing Compatibility**:
  - **MongoDB (`WifiAccount.wifiPasswordHash`)**: Hashed with **Argon2id** (`select: false`). Plaintext passwords are never stored.
  - **PostgreSQL (`radcheck`)**: Provisioned with `Password-With-Header` using **`{SSHA256}`** (`rlm_pap` with `normalise = yes`, verified directly against FreeRADIUS 3.2.11).
- **Fail-Closed Design**: If FreeRADIUS or the configured Wi-Fi gateway is unreachable, unconfigured, suspended, blocked, revoked, or expired, access is denied (`Access-Reject` / HTTP `401`/`403`/`502`/`503`).

---

## 2. Project Structure

- `backend/` — Express 5 + Mongoose + PostgreSQL `pg` + Argon2id + RFC 2865 RADIUS UDP client + Gateway adapters (`MikroTikAdapter`, `OpenWrtAdapter`, `GenericHttpGatewayAdapter`)
- `frontend/` — React 19 + Vite + Tailwind CSS (Login, Student Profile + Wi-Fi credentials/devices/sessions/logs, Admin Dashboard)
- `captive-portal/` — Standalone responsive Captive Portal (desktop + Android/iOS CNA compatible)
- `radius/` — Persistent FreeRADIUS 3.2.11 Docker setup (`Dockerfile`, `clients.conf.template`, `mods-enabled/sql.template`, `mods-enabled/pap`, `sites-enabled/default`, `sql/schema.sql`, `entrypoint.sh`)
- `infrastructure/nginx/nginx.conf` — Production HTTPS reverse proxy
- `docker-compose.yml` & `docker-compose.dev.yml` — Production and Windows local development orchestration

---

## 3. Environment Variables

Copy `.env.example` to `.env` (and configure `backend/.env`, `frontend/.env`, `captive-portal/.env`):

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB connection string (`mongodb://127.0.0.1:27017/hmsnew` local dev) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL` | Google OAuth verification & admin email list |
| `JWT_SECRET`, `PASSKEY_SECRET` | Strong 64-byte secrets (`openssl rand -hex 32`) |
| `REQUIRE_INSTITUTE_DOMAIN` | `true` in production to enforce `@mitsgwl.ac.in` for students |
| `REQUIRE_RADIUS_SQL` | `true` so credential provisioning rolls back if PostgreSQL sync fails |
| `RADIUS_DB_HOST`, `RADIUS_DB_PORT`, `RADIUS_DB_NAME`, `RADIUS_DB_USER`, `RADIUS_DB_PASSWORD` | PostgreSQL connection for FreeRADIUS SQL tables |
| `RADIUS_HOST`, `RADIUS_AUTH_PORT`, `RADIUS_SHARED_SECRET` | FreeRADIUS UDP server (`127.0.0.1` from Windows host, `freeradius` inside Docker) |
| `GATEWAY_TYPE` | `generic-http`, `mikrotik`, `openwrt`, `unifi`, `omada`, or `none` |
| `MIKROTIK_HOST`, `MIKROTIK_USER`, `MIKROTIK_PASSWORD` | MikroTik RouterOS v7 REST API credentials |
| `OPENWRT_HOST`, `OPENWRT_RPC_USER`, `OPENWRT_RPC_PASSWORD`, `OPENNDS_FAS_KEY` | OpenWrt ubus / openNDS FAS credentials |
| `GATEWAY_API_URL`, `GATEWAY_API_SECRET` | Generic HTTP HMAC-signed gateway configuration |
| `PORTAL_ALLOWED_REDIRECT_HOSTS`, `CORS_ORIGINS` | Open-redirect & CORS allowlists |

---

## 4. Docker Installation & Starting FreeRADIUS (Windows PowerShell)

### Local Development (Node.js on Windows + Docker FreeRADIUS & PostgreSQL)
Note: If Windows already runs PostgreSQL on port `5432`, `docker-compose.dev.yml` exposes the container PostgreSQL on `127.0.0.1:5433`.

```powershell
# 1. Start MongoDB Windows service (Run PowerShell as Administrator if stopped)
Start-Service MongoDB

# 2. Set strong local dev secrets and start PostgreSQL + FreeRADIUS containers
$env:RADIUS_DB_PASSWORD = "replace-with-strong-postgres-password"
$env:RADIUS_SHARED_SECRET = "replace-with-strong-radius-secret"
$env:RADIUS_GATEWAY_SECRET = "replace-with-gateway-radius-secret"
$env:RADIUS_PG_PORT = "5433"
$env:RADIUS_HOST_PORT = "1812"
$env:RADIUS_ACCT_HOST_PORT = "1813"
$env:GOOGLE_CLIENT_ID = "your-google-client-id"
$env:JWT_SECRET = "replace-with-64-byte-secret"
$env:PASSKEY_SECRET = "replace-with-64-byte-secret"

docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build radius-postgres freeradius
docker logs campusauthmits-freeradius-1 --tail 25
```

### Starting Backend, Frontend & Captive Portal Locally (Windows PowerShell)
```powershell
# Backend (port 3031)
cd backend
npm install
npm run dev

# Frontend (port 3030) - new terminal
cd frontend
npm install
npm run dev

# Captive Portal (port 3032) - new terminal
cd captive-portal
npm install
npm run dev
```

---

## 5. Running Automated Tests (Windows PowerShell)

### Unit & Simulated Integration Tests (no external DB required)
```powershell
node --test backend/tests/wifiAuth.test.js
```

### Real End-to-End Integration Test (Real MongoDB + Real PostgreSQL + Real Docker FreeRADIUS)
```powershell
$env:RUN_REAL_RADIUS_INTEGRATION = "true"
$env:MONGO_URI = "mongodb://127.0.0.1:27017/campusauth_radius_test"
$env:RADIUS_DB_HOST = "127.0.0.1"
$env:RADIUS_DB_PORT = "5433"
$env:RADIUS_DB_NAME = "radius_db"
$env:RADIUS_DB_USER = "radius"
$env:RADIUS_DB_PASSWORD = "replace-with-strong-postgres-password"
$env:RADIUS_HOST = "127.0.0.1"
$env:RADIUS_AUTH_PORT = "1812"
$env:RADIUS_SHARED_SECRET = "replace-with-strong-radius-secret"
$env:REQUIRE_RADIUS_SQL = "true"

node --test backend/tests/radiusIntegration.test.js
```

### Manual FreeRADIUS Container Check (`radtest`)
```powershell
docker exec -it campusauthmits-freeradius-1 radtest <WIFI_USERNAME> <WIFI_PASSWORD> 127.0.0.1 0 $env:RADIUS_SHARED_SECRET
```

---

## 6. Student Account & Credential Workflow

1. Student opens the CampusAuth web portal (`http://localhost:3030/login`) and signs in with their `@mitsgwl.ac.in` Google account.
2. Backend verifies Google token ownership, parses `BTIT24O1058 Harsh Manmode`, issues an authorized passkey (`ca_pk_...`), and auto-provisions unique Wi-Fi credentials (`POST /api/wifi/credentials/generate` or automatically on login).
3. On `/profile`, the student sees their Wi-Fi Username, one-time Password (copyable, or rotatable via **Reset Wi-Fi Password**), active sessions, authentication history, and registered devices.

---

## 7. Gateway Configuration Guides

### A. MikroTik RouterOS (HotSpot + FreeRADIUS)
1. **Add FreeRADIUS server** on MikroTik:
   ```routeros
   /radius add service=hotspot address=<FREERADIUS_INTERNAL_IP> secret="<RADIUS_GATEWAY_SECRET>" authentication-port=1812 accounting-port=1813 timeout=3s
   ```
2. **Enable RADIUS & Accounting on HotSpot Profile**:
   ```routeros
   /ip hotspot profile set [find name=hsprof1] use-radius=yes radius-accounting=yes login-by=http-pap,https
   ```
3. **Allow Captive Portal & CampusAuth in Walled Garden** (pre-authentication):
   ```routeros
   /ip hotspot walled-garden ip add dst-host=wifi.mitsgwl.ac.in action=accept
   /ip hotspot walled-garden ip add dst-host=auth.mitsgwl.ac.in action=accept
   ```
4. **Configure External Login Redirect** (`login.html` on MikroTik HotSpot) to redirect to:
   `https://wifi.mitsgwl.ac.in/?mac=$(mac)&ip=$(ip)&session_id=$(session-id)&link_orig=$(link-orig)&link_login_only=$(link-login-only)`
5. **Backend `.env`**: Set `GATEWAY_TYPE=mikrotik`, `MIKROTIK_HOST`, `MIKROTIK_USER`, `MIKROTIK_PASSWORD` so Admin Dashboard can inspect `/rest/ip/hotspot/active` and disconnect devices.

### B. OpenWrt (`CoovaChilli` or `openNDS`)
- **Option 1: CoovaChilli (Native RADIUS UDP 1812/1813 + Accounting)**:
  - Install `coova-chilli`, set `HS_RADSERVER1=<FREERADIUS_INTERNAL_IP>`, `HS_RADSECRET=<RADIUS_GATEWAY_SECRET>`, `HS_UAMSERVER=https://wifi.mitsgwl.ac.in`, and add `wifi.mitsgwl.ac.in` to `HS_UAMALLOW`.
- **Option 2: openNDS (Forwarding Authentication Service + ubus)**:
  - Install `opennds`, configure `option fasport '443'`, `option faspath '/'`, `option fasremoteip '<PORTAL_IP>'`, `option fas_secure_enabled '1'`, and set `GATEWAY_TYPE=openwrt`, `OPENWRT_HOST`, `OPENWRT_RPC_USER`, `OPENWRT_RPC_PASSWORD`, `OPENNDS_FAS_KEY` in `backend/.env`.

---

## 8. Testing Captive Portal from Client Devices

> **Note:** Real Wi-Fi interception and internet unlocking require a physical or virtual Wi-Fi gateway (MikroTik / OpenWrt / enterprise AP) enforcing pre-auth walled-garden rules.

- **Windows**: Connect to the gateway SSID; Windows Network Connectivity Status Indicator (NCSI) detects captive portal and launches the portal in Edge/browser -> sign in with Wi-Fi Username & Password -> verify internet access.
- **Android**: Connect to the SSID; Android triggers "Sign in to Wi-Fi network" CaptiveNetworkLogin -> authenticate -> verify `Access-Accept` and device appears under `/profile` & `/admin/wifi-sessions`.
- **iPhone / iPad (iOS)**: Connect to the SSID; iOS Captive Network Assistant (CNA) sheet opens automatically (requires valid trusted HTTPS certificate on `wifi.mitsgwl.ac.in`) -> sign in -> tap **Done** once connected.

---

## 9. Production Deployment & Security Checklist

1. Generate unique 64-byte secrets for `JWT_SECRET`, `PASSKEY_SECRET`, `RADIUS_SHARED_SECRET`, `RADIUS_GATEWAY_SECRET`, and `RADIUS_DB_PASSWORD`. Never use `testing123`.
2. Set `REQUIRE_INSTITUTE_DOMAIN=true` and `REQUIRE_RADIUS_SQL=true`.
3. Terminate TLS via Nginx (`infrastructure/nginx/nginx.conf`) with valid certificates in `infrastructure/nginx/certs/`.
4. Keep MongoDB (`27017`) and PostgreSQL (`5432`) bound strictly to internal Docker networks.
5. Restrict UDP `1812`/`1813` (and TCP `2083` if RadSec is enabled) via `RADIUS_BIND_IP` and firewall rules strictly to authorized gateway IPs.
6. Run `docker compose up -d --build`.
