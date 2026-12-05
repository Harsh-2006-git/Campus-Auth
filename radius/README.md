# FreeRADIUS Server (`radius/`)

This directory configures FreeRADIUS 3.x backed by PostgreSQL (`rlm_sql_postgresql`) for the MITS Gwalior Institute Wi-Fi Captive Portal.

## Security Highlights
- **No plaintext passwords in `radcheck`**: The Node.js backend provisions `Password-With-Header` using `{SSHA256}` (`rlm_pap` verifies hashes directly).
- **Fail-closed policies**: Suspended/blocked/revoked accounts get `Auth-Type := Reject`; expired accounts are rejected by `expiration`; concurrent sessions are bounded by `Simultaneous-Use`.
- **Network isolation**: `UDP 1812` (auth) and `UDP 1813` (acct) must only be reachable on the internal management/RADIUS VLAN/subnet (`RADIUS_BACKEND_SUBNET`, `RADIUS_GATEWAY_SUBNET`), never exposed to the public internet or student Wi-Fi client subnet.
- **RadSec (RADIUS over TLS)**: For cross-campus or untrusted network links, enable `sites-available/tls` (TCP port `2083`) with mutual TLS client/server certificates between your gateway/controller and FreeRADIUS.

## Debugging Locally (Linux / Docker)
```bash
docker compose up -d radius-postgres freeradius
docker compose logs -f freeradius
# Test Access-Request from inside the private network:
docker compose exec freeradius radtest BTIT24O1058 "<GENERATED_WIFI_PASSWORD>" 127.0.0.1 0 "$RADIUS_SHARED_SECRET"
```
