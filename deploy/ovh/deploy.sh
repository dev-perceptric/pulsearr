#!/usr/bin/env bash
# Builds and starts PulseARR on the server. Safe to run again on every deploy.
# Usage (on the server):  PULSEARR_DOMAIN=app.example.com bash deploy/ovh/deploy.sh
# Leave PULSEARR_DOMAIN empty to serve plain HTTP on the server's IP.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/pulsearr}"
cd "$APP_DIR"

ENV_FILE="env/.env.prod"
rand() { openssl rand -hex "${1:-24}"; }

# First deploy only: create the env file with random secrets.
# Never overwritten afterwards, so secrets and the database password stay put.
if [ ! -f "$ENV_FILE" ]; then
  echo "Creating $ENV_FILE with new random secrets"
  cp env/.env.prod.example "$ENV_FILE"
  sed -i \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rand)|" \
    -e "s|^SECRET_KEY=.*|SECRET_KEY=$(rand 32)|" \
    -e "s|^ADMIN_USERNAME=.*|ADMIN_USERNAME=admin|" \
    -e "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$(rand 12)|" \
    -e "s|^SVIX_JWT_SECRET=.*|SVIX_JWT_SECRET=$(rand 32)|" \
    "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  echo "Admin login is in $ENV_FILE (ADMIN_USERNAME / ADMIN_PASSWORD)."
fi

# Let Django accept logins from the public domain (HTTPS via Caddy).
grep -v '^CSRF_TRUSTED_ORIGINS_EXTRA=' "$ENV_FILE" > "$ENV_FILE.tmp" || true
if [ -n "${PULSEARR_DOMAIN:-}" ]; then
  echo "CSRF_TRUSTED_ORIGINS_EXTRA=https://${PULSEARR_DOMAIN}" >> "$ENV_FILE.tmp"
fi
mv "$ENV_FILE.tmp" "$ENV_FILE"
chmod 600 "$ENV_FILE"

# The domain (if any) is read by Caddy for automatic HTTPS.
touch deploy/ovh/.env
grep -v '^PULSEARR_DOMAIN=' deploy/ovh/.env > deploy/ovh/.env.tmp || true
echo "PULSEARR_DOMAIN=${PULSEARR_DOMAIN:-}" >> deploy/ovh/.env.tmp
mv deploy/ovh/.env.tmp deploy/ovh/.env

COMPOSE=(docker compose
  --project-name pulsearr
  -f docker-compose.prod.yaml
  -f deploy/ovh/docker-compose.ovh.yaml
  --env-file "$ENV_FILE"
  --env-file deploy/ovh/.env)

"${COMPOSE[@]}" build
"${COMPOSE[@]}" up -d --remove-orphans
docker image prune -f >/dev/null

echo
"${COMPOSE[@]}" ps
if [ -n "${PULSEARR_DOMAIN:-}" ]; then
  echo "PulseARR is starting at https://${PULSEARR_DOMAIN}"
else
  echo "PulseARR is starting at http://$(curl -fsS -4 https://ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')"
fi
