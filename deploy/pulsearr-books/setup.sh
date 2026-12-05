#!/usr/bin/env bash
# PulseARR change: one-time setup of PulseARR (Bigcapital based) on the OVH server, in /docker/pulsearr-books. After
# this, every push deploys on its own through the shared autodeploy container, like the other apps.
#
# Run from your Mac (one line):
#   ssh ubuntu@149.56.19.140 'curl -fsSL https://raw.githubusercontent.com/dev-perceptric/pulsearr/claude/bigcapital-base/deploy/pulsearr-books/setup.sh | sudo bash'
#
# Safe to run again: it never overwrites .env. Run it again after a change to docker-compose.yml.
# What it does:
#   1. Downloads docker-compose.yml and garage.toml into /docker/pulsearr-books.
#   2. Makes .env with random passwords the first time.
#   3. Pulls the images from ghcr.io.
#   4. Stops the Lotus app (Compose project pulsearr-billing) so only this one answers at app.pulsearr.com.
#      Its containers and data stay on the server.
#   5. Starts PulseARR (the database migrations run first).
#   6. Makes the file storage bucket and key the first time.
set -euo pipefail

REPO=dev-perceptric/pulsearr
BRANCH=${BRANCH:-claude/bigcapital-base}
APP_DIR=${APP_DIR:-/docker/pulsearr-books}
PROJECT=pulsearr-books
OLD_PROJECT=pulsearr-billing
DOMAIN=${PULSEARR_DOMAIN:-app.pulsearr.com}
RAW=https://raw.githubusercontent.com/$REPO/$BRANCH

say() { echo "==> $*"; }
warn() { echo "!!  $*" >&2; }
rand() { openssl rand -hex "${1:-24}"; }
setenv() { # setenv KEY VALUE: set or add a line in .env
  if grep -q "^$1=" .env; then sed -i "s|^$1=.*|$1=$2|" .env; else echo "$1=$2" >> .env; fi
}
dc() { docker compose -p "$PROJECT" "$@" </dev/null; }

# Everything runs inside main, so bash reads the whole script before it starts. With "curl | bash" the script comes in
# on stdin, and a command that reads stdin (docker compose exec) would otherwise swallow the rest of it.
main() {
mkdir -p "$APP_DIR"
cd "$APP_DIR"

say "Downloading docker-compose.yml and garage.toml ($BRANCH)"
curl -fsSL "$RAW/deploy/pulsearr-books/docker-compose.yml" -o docker-compose.yml.new
mv docker-compose.yml.new docker-compose.yml
curl -fsSL "$RAW/deploy/pulsearr-books/garage.toml" -o garage.toml.new
mv garage.toml.new garage.toml

if [ ! -f .env ]; then
  say "Making .env with new random passwords"
  curl -fsSL "$RAW/.env.example" -o .env
  setenv APP_JWT_SECRET "$(rand 48)"
  setenv TWO_FACTOR_ENCRYPTION_KEY "$(rand 32)"
  setenv TWO_FACTOR_ISSUER PulseARR
  setenv DB_USER pulsearr
  setenv DB_PASSWORD "$(rand)"
  setenv DB_ROOT_PASSWORD "$(rand)"
  setenv SYSTEM_DB_NAME pulsearr_system
  setenv TENANT_DB_NAME_PERFIX pulsearr_tenant_
  setenv GARAGE_RPC_SECRET "$(rand 32)"
  setenv GARAGE_ADMIN_TOKEN "$(rand 32)"
  setenv S3_BUCKET pulsearr
  setenv PLAID_CLIENT_NAME PulseARR
fi
setenv PULSEARR_DOMAIN "$DOMAIN"
setenv BASE_URL "https://$DOMAIN"
chmod 600 .env

say "Pulling images"
if ! dc pull; then
  warn "The pull was refused. Make the pulsearr-server, pulsearr-webapp, pulsearr-migrate and pulsearr-mariadb packages"
  warn "public (GitHub > the package > Package settings), or give the server's ghcr.io login read access. Then run this again."
  exit 1
fi

say "Stopping the Lotus app ($OLD_PROJECT)"
old=$(docker ps -q --filter "label=com.docker.compose.project=$OLD_PROJECT")
if [ -n "$old" ]; then
  # shellcheck disable=SC2086
  docker update --restart=no $old >/dev/null
  # shellcheck disable=SC2086
  docker stop $old >/dev/null
  echo "    Stopped $(echo "$old" | wc -l) containers. Its data stays on the server."
else
  echo "    Not running."
fi

say "Starting PulseARR (database migrations run first, give it a few minutes)"
if ! dc up -d --remove-orphans; then
  warn "Start failed. The migration log:"
  dc logs --tail 50 migrate >&2 || true
  exit 1
fi
docker image prune -f >/dev/null

say "File storage"
garage() { dc exec -T garage /garage "$@"; }
if grep -q '^S3_ACCESS_KEY_ID=.\+' .env; then
  echo "    Already set up."
else
  for _ in $(seq 1 30); do garage status >/dev/null 2>&1 && break; sleep 2; done
  node=$(garage node id 2>/dev/null | awk 'NR==1{print $1}' | cut -d@ -f1)
  # Both fail harmlessly when the layout is already in place.
  garage layout assign "$node" -z dc1 -c 10G >/dev/null 2>&1 || true
  garage layout apply --version 1 >/dev/null 2>&1 || true
  for _ in $(seq 1 30); do garage bucket list >/dev/null 2>&1 && break; sleep 2; done
  bucket=$(grep '^S3_BUCKET=' .env | cut -d= -f2)
  garage bucket create "$bucket" >/dev/null 2>&1 || true
  out=$(garage key create pulsearr)
  key=$(echo "$out" | awk '/Key ID/{print $NF}' | head -n1)
  secret=$(echo "$out" | awk '/Secret key/{print $NF}' | head -n1)
  garage bucket allow "$bucket" --key "$key" --owner --read --write >/dev/null
  setenv S3_ACCESS_KEY_ID "$key"
  setenv S3_SECRET_ACCESS_KEY "$secret"
  dc up -d server >/dev/null
  echo "    Made bucket $bucket and its key."
fi

# The shared autodeploy container finds every app in /docker/*/ on its own, so there is no list to change.
# It only updates apps with running containers, so the stopped Lotus app stays off.

echo
dc ps
echo
say "PulseARR is at https://$DOMAIN. Open it and sign up to make the first account."
}

main "$@" </dev/null
