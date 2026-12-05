# CampusAuth MITS — Institute Wi-Fi Authentication System (Captive Portal + FreeRADIUS)

## 1. Architecture Overview

1. **Identity & Credential Provisioning** (`backend/`, `frontend/`, `mobile/`):
   - Students authenticate via Google OAuth (`POST /api/auth/google`), preserving existing CampusAuth identity extraction (`BTIT24O1058 Harsh Manmode` -> `enrollmentNumber` + `fullName` + `email` + `picture`) and issuing a 256-bit HMAC-SHA256-hashed **Authorized Passkey** (`ca_pk_...`).
   - Verified students receive a unique Wi-Fi username (`BTIT24O1058` or `MITS<year><suffix>`) and a high-entropy random password hashed with **Argon2id** in MongoDB and provisioned as `{SSHA256}` `Password-With-Header` in FreeRADIUS PostgreSQL (`radcheck`).
2. **Captive Portal & FreeRADIUS** (`captive-portal/`, `radius/`):
   - Unauthenticated student Wi-Fi clients are redirected by the Wi-Fi gateway to the Captive Portal (`https://wifi.mitsgwl.ac.in`), preserving gateway query parameters (`session_id`, `mac`, `ip`, `nas_id`, `link_orig`).
   - **Approach A (Gateway -> FreeRADIUS direct)**: The gateway collects portal credentials and sends a RADIUS `Access-Request` (UDP `1812` or RadSec TCP `2083`) directly to FreeRADIUS.
   - **Approach B (Portal -> Backend -> FreeRADIUS + Gateway API)**: The Captive Portal submits credentials over HTTPS to `POST /api/portal/authenticate`, the backend verifies against FreeRADIUS (`Access-Request`), checks device limits/account status, and calls `GatewayAdapter.authorizeDevice()` to unlock the client on the gateway.
   - **Fail-closed guarantee**: If FreeRADIUS or the gateway is unreachable or rejects, access is always denied.

## 2. Environment Variables

Copy `.env.example` to `.env` (and configure `backend/.env`, `frontend/.env`, `captive-portal/.env`, `mobile/.env`):

- `MONGO_URI`: MongoDB connection string (`mongodb://127.0.0.1:27017/hmsnew` in local dev, `mongodb://mongodb:27017/hmsnew` in Docker).
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ADMIN_EMAIL`: Existing Google OAuth & admin email list.
- `JWT_SECRET`, `PASSKEY_SECRET`: Strong 64-byte random secrets.
- `REQUIRE_INSTITUTE_DOMAIN`: Set `true` in production to enforce `@mitsgwl.ac.in` for students.
- `RADIUS_DB_HOST`, `RADIUS_DB_PORT`, `RADIUS_DB_NAME`, `RADIUS_DB_USER`, `RADIUS_DB_PASSWORD`: PostgreSQL credentials for FreeRADIUS SQL tables. Set `REQUIRE_RADIUS_SQL=true` in production so provisioning fails safely if SQL sync fails.
- `RADIUS_HOST`, `RADIUS_AUTH_PORT`, `RADIUS_SHARED_SECRET`: FreeRADIUS UDP server address and shared secret.
- `GATEWAY_TYPE`, `GATEWAY_API_URL`, `GATEWAY_API_SECRET`, `PORTAL_GATEWAY_MODE`: Configure your Wi-Fi gateway (`generic-http`, `mikrotik`, `unifi`, `omada`, `openwrt`).
- `PORTAL_ALLOWED_REDIRECT_HOSTS`, `CORS_ORIGINS`: Strict host allowlists preventing open redirects and unauthorized cross-origin access.

## 3. Local Development Startup

1. **Databases**: Ensure local MongoDB (`27017`) and PostgreSQL (`5432` initialized with `radius/sql/schema.sql`) are running.
2. **Backend**:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. **Frontend (CampusAuth + Admin Dashboard)**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. **Captive Portal**:
   ```bash
   cd captive-portal
   npm install
   npm run dev
   ```
5. **Mobile App (Expo)**:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```

## 4. Production Docker Deployment (Linux)

1. Place TLS certificates (`fullchain.pem`, `privkey.pem`) in `infrastructure/nginx/certs/`.
2. Create a production `.env` from `.env.example` with strong random secrets (`openssl rand -hex 32`).
3. Start the full stack:
   ```bash
   docker compose up -d --build
   ```
4. Restrict firewall access:
   - Expose only TCP `80`/`443` publicly via Nginx.
   - Restrict UDP `1812`/`1813` (and TCP `2083` if RadSec is enabled) strictly to the Wi-Fi gateway/management VLAN via `RADIUS_BIND_IP` and host firewall rules (`ufw`/`nftables`).
   - Keep MongoDB (`27017`) and PostgreSQL (`5432`) bound strictly to internal Docker networks.

## 5. Hardware Integration Notes (Pending Deployment Details)

Before switching to production Wi-Fi hardware, configure the matching adapter in `backend/services/gateway/index.js` and supply vendor credentials:
- **MikroTik RouterOS**: Enable Hotspot RADIUS (`use-radius=yes`) or REST/API user-manager credentials (`MIKROTIK_HOST`, `MIKROTIK_USER`, `MIKROTIK_PASSWORD`).
- **Ubiquiti UniFi**: Configure External Captive Portal + RADIUS profile + Controller API (`UNIFI_CONTROLLER_URL`, `UNIFI_USERNAME`, `UNIFI_PASSWORD`, `UNIFI_SITE`).
- **TP-Link Omada**: Configure External Portal Server + RADIUS profile + Open API (`OMADA_CONTROLLER_URL`, `OMADA_CLIENT_ID`, `OMADA_CLIENT_SECRET`).
- **OpenWrt (`opennds` / `nodogsplash` / `chilli`)**: Configure CoovaChilli/openNDS Forwarding Authentication Service (FAS) with `GATEWAY_API_URL` + `GATEWAY_API_SECRET`.
