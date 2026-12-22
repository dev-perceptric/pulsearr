#!/usr/bin/env bash
# Puts this app at app.pulsearr.com on the OVH server, in place of the bookkeeping app (Compose project pulsearr-books,
# branch claude/bigcapital-base). Run once, from your computer:
#   ssh ubuntu@149.56.19.140 'curl -fsSL https://raw.githubusercontent.com/dev-perceptric/pulsearr/main/deploy/switch-app.sh | sudo bash'
#
# The old app keeps running until the new one has passed its checks, and comes back by itself if the switch fails.
# Safe to run again. It never overwrites a setting that's already there, and never prints one.
#   1. Checks that this app's database (sb-pulsearr) is up.
#   2. Fills in missing settings for /docker/pulsearr-web and /docker/pulsearr-worker, from the database's own containers.
#   3. Pulls the images and waits for the database migrations.
#   4. Starts the new app where visitors can't reach it, and checks it.
#   5. Stops the old app. Its containers and data stay on the server.
#   6. Starts the new app at the address, checks it from outside, then starts the worker.
set -euo pipefail

RAW=${RAW:-https://raw.githubusercontent.com/dev-perceptric/pulsearr/main}
ROOT=${ROOT:-/docker}
APP_URL=${APP_URL:-https://app.pulsearr.com}
DB_URL=${DB_URL:-https://db.pulsearr.com}
HOST=${HOST:-${APP_URL#https://}}
OLD_PROJECTS="pulsearr-books pulsearr-billing"
# The newest migration this version of the app needs.
MIGRATION=014
CHECK=pulsearr-web-check
WAIT=${WAIT:-60} # tries, 3 seconds apart

say() { echo "==> $*"; }
warn() { echo "!!  $*" >&2; }
die() { warn "$*"; exit 1; }

project() { docker ps "${@:2}" -q --filter "label=com.docker.compose.project=$1"; }
service() { docker ps -q --filter "label=com.docker.compose.project=$1" --filter "label=com.docker.compose.service=$2" | head -n 1; }
# The value of $2 in container $1, or nothing.
env_of() { [ -z "$1" ] || docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$1" | sed -n "s/^$2=//p" | head -n 1; }
# The value of $2 in the file $1, or nothing.
get() { [ ! -f "$1" ] || sed -n "s/^$2=//p" "$1" | tail -n 1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"; }
# Fill in $2 in the file $1 with $3, unless it already has a value.
fill() {
  [ -z "$(get "$1" "$2")" ] && [ -n "$3" ] || return 0
  sed -i "/^$2=/d" "$1"
  [ -z "$(tail -c 1 "$1")" ] || echo >> "$1"
  printf '%s=%s\n' "$2" "$3" >> "$1"
  echo "    Set $2 in $1"
}
dc() { (cd "$ROOT/$1" && docker compose -p "$1" "${@:2}" </dev/null); }
db() { docker exec -i "$DB" psql -X -At -U postgres -d postgres -c "$1" </dev/null; }

folder() {
  mkdir -p "$ROOT/$1"
  if [ ! -f "$ROOT/$1/docker-compose.yml" ]; then
    curl -fsSL "$RAW/deploy/$1/docker-compose.yml" -o "$ROOT/$1/docker-compose.yml.new"
    mv "$ROOT/$1/docker-compose.yml.new" "$ROOT/$1/docker-compose.yml"
    echo "    Added $ROOT/$1/docker-compose.yml"
  fi
  [ -f "$ROOT/$1/.env" ] || (umask 077 && touch "$ROOT/$1/.env")
  chmod 600 "$ROOT/$1/.env"
}

# What the app says about its own settings, asked from inside container $1.
setup_of() { docker exec "$1" node -e 'fetch("http://127.0.0.1:3000/api/health/setup").then(async r=>{console.log(await r.text());process.exit(r.ok?0:1)},()=>process.exit(1))' 2>/dev/null; }

check_down() { docker rm -f "$CHECK" >/dev/null 2>&1 || true; rm -f "${OVERRIDE:-}"; }

STOPPED=""
back() {
  local code=$?
  check_down
  if [ "$code" -ne 0 ] && [ -n "$STOPPED" ]; then
    warn "Putting the old app back"
    dc pulsearr-web stop web >/dev/null 2>&1 || true
    # shellcheck disable=SC2086
    docker update --restart=unless-stopped $STOPPED >/dev/null || true
    # shellcheck disable=SC2086
    docker start $STOPPED >/dev/null || warn "The old app didn't start. Run: cd $ROOT/pulsearr-books && sudo docker compose up -d"
  fi
  [ "$code" -eq 0 ] || warn "Not switched. Send this whole output to Claude."
  exit "$code"
}

# Everything runs inside main, so bash has read the whole script before it starts ("curl | bash" gives it on stdin).
main() {
[ "$(id -u)" = 0 ] || die "Run it with sudo."
trap back EXIT

say "Checking the database"
DB=$(service sb-pulsearr db)
GW=$(service sb-pulsearr api-gw)
[ -n "$DB" ] && [ -n "$GW" ] || die "sb-pulsearr isn't running. This app's database lives there."
db "select 1" >/dev/null || die "The database doesn't answer."

say "Settings"
folder pulsearr-web
folder pulsearr-worker
WEB=$ROOT/pulsearr-web/.env
WORKER=$ROOT/pulsearr-worker/.env
# This key opens stored Stripe tokens, so it's kept wherever it already is, and only made when nothing was stored yet.
key=$(get "$WEB" SECRETS_KEY)
wkey=$(get "$WORKER" SECRETS_KEY)
[ -z "$key" ] || [ -z "$wkey" ] || [ "$key" = "$wkey" ] || die "SECRETS_KEY is different in $WEB and $WORKER. They have to match."
key=${key:-$wkey}
if [ -z "$key" ]; then
  used=0
  [ "$(db "select to_regclass('public.sources') is not null")" != t ] || used=$(db "select count(*) from public.sources where access_token is not null or refresh_token is not null or api_key is not null")
  [ "$used" = 0 ] || die "$used Stripe accounts are stored, but the SECRETS_KEY that opens them isn't on this server. Find it in your password manager and put it in $WEB."
  key=$(openssl rand -base64 32)
fi
pass=$(env_of "$DB" POSTGRES_PASSWORD)
mail=$(env_of "$(service sb-pulsearr auth)" GOTRUE_SMTP_PASS)
from=$(env_of "$(service sb-pulsearr auth)" GOTRUE_SMTP_ADMIN_EMAIL)
fill "$WEB" SUPABASE_URL "$DB_URL"
fill "$WEB" SUPABASE_PUBLISHABLE_KEY "$(env_of "$GW" ANON_KEY)"
fill "$WEB" SUPABASE_SECRET_KEY "$(env_of "$GW" SERVICE_ROLE_KEY)"
fill "$WEB" SITE_ORIGINS "https://pulsearr.com,https://www.pulsearr.com"
fill "$WORKER" DATABASE_URL "postgres://postgres:$pass@db:5432/postgres"
for f in "$WEB" "$WORKER"; do
  fill "$f" SECRETS_KEY "$key"
  fill "$f" APP_URL "$APP_URL"
  fill "$f" RESEND_API_KEY "$mail"
  fill "$f" EMAIL_FROM "PulseARR <${from:-hello@pulsearr.com}>"
done

say "Pulling the images"
dc pulsearr-web pull -q && dc pulsearr-worker pull -q || die "The pull was refused. Make the pulsearr-web and pulsearr-worker packages public (GitHub, the package, Package settings), then run this again."

say "Waiting for the database migrations"
if [ -z "$(project pulsearr-migrate)" ]; then
  folder pulsearr-migrate
  fill "$ROOT/pulsearr-migrate/.env" PGPASSWORD "$pass"
  dc pulsearr-migrate up -d
fi
migrated() { [ "$(db "select count(*) from ops.schema_migrations where filename >= '$MIGRATION'" 2>/dev/null)" -gt 0 ] 2>/dev/null; }
for _ in $(seq 1 $((WAIT * 2))); do migrated && break; sleep 3; done
if ! migrated; then
  docker logs --tail 25 "$(project pulsearr-migrate | head -n 1)" >&2 || true
  die "The database migrations didn't finish."
fi

say "Checking the new app before visitors see it"
check_down
OVERRIDE=$(mktemp)
printf 'services:\n  web:\n    container_name: %s\n    restart: "no"\n    labels:\n      - traefik.enable=false\n' "$CHECK" > "$OVERRIDE"
(cd "$ROOT/pulsearr-web" && docker compose -p "$CHECK" -f docker-compose.yml -f "$OVERRIDE" up -d </dev/null)
report=""
for _ in $(seq 1 "$WAIT"); do report=$(setup_of "$CHECK") && break; sleep 3; done
if ! setup_of "$CHECK" >/dev/null; then
  echo "${report:-No answer from the new app.}" >&2
  docker logs --tail 25 "$CHECK" >&2 || true
  die "The new app isn't ready."
fi
echo "    $report"
(cd "$ROOT/pulsearr-web" && docker compose -p "$CHECK" -f docker-compose.yml -f "$OVERRIDE" down </dev/null >/dev/null 2>&1) || true
check_down

say "Stopping the old app"
for id in $(docker ps -q); do
  rule=$(docker inspect -f '{{range $k, $v := .Config.Labels}}{{println $v}}{{end}}' "$id" | grep -F "Host(\`$HOST\`)" || true)
  name=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$id")
  [ -z "$rule" ] || [ "$name" = pulsearr-web ] || [[ " $OLD_PROJECTS " == *" $name "* ]] || die "Something else also answers at $HOST: ${name:-container $id}. Nothing was changed."
done
for p in $OLD_PROJECTS; do STOPPED="$STOPPED $(project "$p" | tr '\n' ' ')"; done
STOPPED=$(echo $STOPPED)
if [ -n "$STOPPED" ]; then
  # restart=no: it stays off after a server restart too. autodeploy leaves apps with no running containers alone.
  # shellcheck disable=SC2086
  docker update --restart=no $STOPPED >/dev/null
  # shellcheck disable=SC2086
  docker stop -t 45 $STOPPED >/dev/null # time for its database to close properly
  echo "    Stopped $(echo "$STOPPED" | wc -w) containers. Their data stays on the server."
else
  echo "    Not running."
fi

say "Starting the new app"
dc pulsearr-web up -d
outside() { curl -fsS -m 10 "$APP_URL/api/version" 2>/dev/null | grep -q '"build"'; }
for _ in $(seq 1 "$WAIT"); do outside && break; sleep 3; done
if ! outside; then
  dc pulsearr-web logs --tail 25 >&2 || true
  curl -sS -m 10 -o /dev/null -w "    $APP_URL answered %{http_code}\n" "$APP_URL/api/version" >&2 || true
  die "$APP_URL doesn't answer with the new app."
fi
STOPPED="" # From here on the new app is live, so nothing puts the old one back.
dc pulsearr-worker up -d || warn "The worker didn't start. The app is live, but it won't load Stripe data or the demo yet."

say "Filling the demo"
demo() { curl -fsS -m 15 -o /dev/null -X POST -H 'Content-Type: application/json' -d '{}' "$APP_URL/api/demo/rest/v1/rpc/feed" 2>/dev/null; }
for _ in $(seq 1 "$WAIT"); do demo && break; sleep 3; done
if demo; then
  echo "    Ready."
else
  warn "The demo isn't ready yet. The worker's log:"
  dc pulsearr-worker logs --tail 25 >&2 || true
fi

echo
curl -sS -m 15 "$APP_URL/api/health/setup" || true
echo
say "Live: $APP_URL and $APP_URL/demo"
}

main "$@" </dev/null
