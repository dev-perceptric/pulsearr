#!/usr/bin/env bash
# Builds and starts PulseARR on the shared OVHCloud server behind Traefik.
# Safe to run again on every deploy.
# Usage (on the server, from the app folder):
#   PULSEARR_DOMAIN=billing.pulsearr.com bash deploy/ovh/deploy.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/docker/pulsearr-billing}"
PROJECT="${PROJECT:-pulsearr-billing}"
cd "$APP_DIR"

DOMAIN_FILE="deploy/ovh/.env"
# Remember the domain between deploys.
if [ -z "${PULSEARR_DOMAIN:-}" ] && [ -f "$DOMAIN_FILE" ]; then
  PULSEARR_DOMAIN="$(sed -n 's/^PULSEARR_DOMAIN=//p' "$DOMAIN_FILE")"
fi
if [ -z "${PULSEARR_DOMAIN:-}" ]; then
  echo "Set PULSEARR_DOMAIN, for example: PULSEARR_DOMAIN=billing.pulsearr.com bash deploy/ovh/deploy.sh" >&2
  exit 1
fi
echo "PULSEARR_DOMAIN=${PULSEARR_DOMAIN}" > "$DOMAIN_FILE"

ENV_FILE="env/.env.prod"
rand() { openssl rand -hex "${1:-24}"; }

# First deploy only: create the env file with random secrets.
# Never overwritten afterwards, so secrets and the database password stay put.
if [ ! -f "$ENV_FILE" ]; then
  echo "==> Creating $ENV_FILE with new random secrets"
  cp env/.env.prod.example "$ENV_FILE"
  sed -i \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rand)|" \
    -e "s|^SECRET_KEY=.*|SECRET_KEY=$(rand 32)|" \
    -e "s|^ADMIN_USERNAME=.*|ADMIN_USERNAME=admin|" \
    -e "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$(rand 12)|" \
    -e "s|^SVIX_JWT_SECRET=.*|SVIX_JWT_SECRET=$(rand 32)|" \
    "$ENV_FILE"
  echo "    Admin login is in $APP_DIR/$ENV_FILE (ADMIN_USERNAME / ADMIN_PASSWORD)."
fi

# Let Django accept logins from the public HTTPS domain.
grep -v '^CSRF_TRUSTED_ORIGINS_EXTRA=' "$ENV_FILE" > "$ENV_FILE.tmp" || true
echo "CSRF_TRUSTED_ORIGINS_EXTRA=https://${PULSEARR_DOMAIN}" >> "$ENV_FILE.tmp"
mv "$ENV_FILE.tmp" "$ENV_FILE"
chmod 600 "$ENV_FILE"

COMPOSE=(docker compose
  --project-name "$PROJECT"
  -f docker-compose.prod.yaml
  -f deploy/ovh/docker-compose.ovh.yaml
  --env-file "$ENV_FILE"
  --env-file "$DOMAIN_FILE")

echo "==> Building images (first time takes several minutes)"
"${COMPOSE[@]}" build
echo "==> Starting containers"
"${COMPOSE[@]}" up -d --remove-orphans
docker image prune -f >/dev/null

echo
"${COMPOSE[@]}" ps
echo
echo "==> PulseARR is starting at https://${PULSEARR_DOMAIN}"
echo "    The backend runs database migrations on first start; give it a minute or two."
