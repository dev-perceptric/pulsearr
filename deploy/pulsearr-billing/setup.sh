#!/usr/bin/env bash
# One-time setup of PulseARR on the OVH server, in /docker/pulsearr-billing. After this, every push deploys on its own
# through the shared autodeploy container, like the other apps.
#
# Run on the server:
#   curl -fsSL https://raw.githubusercontent.com/dev-perceptric/pulsearr/claude/lotus-base/deploy/pulsearr-billing/setup.sh | sudo bash
#
# Safe to run again: it never overwrites .env. Run it again after a change to docker-compose.yml.
# What it does:
#   1. Downloads docker-compose.yml into /docker/pulsearr-billing.
#   2. Makes .env with random passwords the first time (or reuses env/.env.prod from the earlier install).
#   3. Pulls the images from ghcr.io.
#   4. Stops the old PulseARR app (pulsearr-web, pulsearr-worker) so only the new one answers at app.pulsearr.com.
#      Its database (sb-pulsearr) and backups keep running.
#   5. Starts PulseARR.
#   6. Puts pulsearr-billing on the autodeploy list in place of pulsearr-web and pulsearr-worker, when it can.
set -euo pipefail

REPO=dev-perceptric/pulsearr
BRANCH=${BRANCH:-claude/lotus-base}
APP_DIR=${APP_DIR:-/docker/pulsearr-billing}
PROJECT=pulsearr-billing
DOMAIN=${PULSEARR_DOMAIN:-app.pulsearr.com}
RAW=https://raw.githubusercontent.com/$REPO/$BRANCH

say() { echo "==> $*"; }
warn() { echo "!!  $*" >&2; }
rand() { openssl rand -hex "${1:-24}"; }

mkdir -p "$APP_DIR"
cd "$APP_DIR"

say "Downloading docker-compose.yml ($BRANCH)"
curl -fsSL "$RAW/deploy/pulsearr-billing/docker-compose.yml" -o docker-compose.yml.new
mv docker-compose.yml.new docker-compose.yml

if [ ! -f .env ]; then
  if [ -f env/.env.prod ]; then
    say "Reusing env/.env.prod from the earlier install as .env"
    cp env/.env.prod .env
  else
    say "Making .env with new random passwords"
    curl -fsSL "$RAW/env/.env.prod.example" -o .env
    sed -i \
      -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rand)|" \
      -e "s|^SECRET_KEY=.*|SECRET_KEY=$(rand 32)|" \
      -e "s|^ADMIN_USERNAME=.*|ADMIN_USERNAME=admin|" \
      -e "s|^ADMIN_EMAIL=.*|ADMIN_EMAIL=admin@pulsearr.com|" \
      -e "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$(rand 12)|" \
      -e "s|^SVIX_JWT_SECRET=.*|SVIX_JWT_SECRET=$(rand 32)|" \
      .env
  fi
fi
# Let Django accept sign-ins from the public HTTPS address.
grep -v '^CSRF_TRUSTED_ORIGINS_EXTRA=' .env > .env.tmp || true
echo "CSRF_TRUSTED_ORIGINS_EXTRA=https://$DOMAIN" >> .env.tmp
mv .env.tmp .env
chmod 600 .env

say "Pulling images"
if ! docker compose -p "$PROJECT" pull; then
  warn "The pull was refused. Give the server's ghcr.io login read access to the pulsearr-backend, pulsearr-frontend,"
  warn "pulsearr-event-ingestion and pulsearr-event-guidance packages (GitHub > the package > Package settings),"
  warn "or make them public, then run this again."
  exit 1
fi

say "Stopping the old PulseARR app"
old=$(docker ps -a --format '{{.ID}} {{.Image}}' | awk '$2 ~ /^ghcr\.io\/dev-perceptric\/pulsearr-(web|worker)(:|@|$)/ {print $1}')
if [ -n "$old" ]; then
  # shellcheck disable=SC2086
  docker update --restart=no $old >/dev/null
  # shellcheck disable=SC2086
  docker stop $old >/dev/null
  echo "    Stopped: $(echo $old | xargs docker inspect -f '{{.Name}}' | tr -d / | xargs)"
else
  echo "    Not running."
fi

say "Starting PulseARR"
docker compose -p "$PROJECT" up -d --remove-orphans
docker image prune -f >/dev/null

say "Autodeploy list"
auto=$(docker ps -a --format '{{.ID}} {{.Names}}' | awk '$2 ~ /autodeploy/ {print $1}' | head -n 1)
dir=""
[ -n "$auto" ] && dir=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' "$auto")
if [ -z "$dir" ] || [ ! -d "$dir" ]; then
  warn "Couldn't find the autodeploy project. Add pulsearr-billing to its list, take pulsearr-web and pulsearr-worker off,"
  warn "and restart it."
else
  files=$(grep -lsE '(^|[^a-z-])pulsearr-(web|worker|billing)([^a-z-]|$)' "$dir"/* 2>/dev/null || true)
  if grep -qsE '(^|[^a-z-])pulsearr-billing([^a-z-]|$)' $files /dev/null; then
    echo "    pulsearr-billing is already on the list in $dir."
  elif [ -n "$files" ] && grep -qsE 'pulsearr-web pulsearr-worker' $files; then
    for f in $(grep -lsE 'pulsearr-web pulsearr-worker' $files); do
      cp "$f" "$f.bak-$(date +%Y%m%d%H%M%S)"
      sed -i 's/pulsearr-web pulsearr-worker/pulsearr-billing/g' "$f"
      echo "    Updated $f (backup next to it)."
    done
    # Recreate it from its own compose files, so a list kept in its environment is read again too.
    aproject=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$auto")
    aservice=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.service"}}' "$auto")
    afiles=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$auto")
    fargs=()
    IFS=',' read -ra parts <<< "$afiles"
    for p in "${parts[@]}"; do fargs+=(-f "$p"); done
    if docker compose --project-directory "$dir" -p "$aproject" "${fargs[@]}" up -d --force-recreate "$aservice" >/dev/null; then
      echo "    Restarted autodeploy."
    else
      docker restart "$auto" >/dev/null && echo "    Restarted autodeploy."
    fi
  else
    warn "Found autodeploy in $dir, but not where its list is. Add pulsearr-billing to the list, take pulsearr-web and"
    warn "pulsearr-worker off, and restart it."
  fi
fi

echo
docker compose -p "$PROJECT" ps
echo
say "PulseARR is starting at https://$DOMAIN (the first start runs database migrations, give it a minute or two)."
grep -E '^ADMIN_(USERNAME|PASSWORD)=' .env | sed 's/^/    /'
