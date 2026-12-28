#!/usr/bin/env bash
# Sends PulseARR's emails through Claritia, our own email service, sign-in codes included. Claritia runs on this server
# too, so this makes everything there: a workspace of its own, the sender, the sending domain, the key and the webhook.
# It lists the DNS records to add, waits until they're found and sends one email to try. Then it saves the key for the
# app and the worker, restarts them, has the sign-in service (sb-pulsearr's auth) ask the app to send its emails, and
# sends one real sign-in code. Safe to stop and run again: it goes on where it was. On the server:
#   docker run --rm --entrypoint cat ghcr.io/dev-perceptric/pulsearr-web:latest emails.sh > pulsearr-emails.sh && sudo bash pulsearr-emails.sh
#   sudo bash pulsearr-emails.sh new-keys     replaces the key and the secrets
set -euo pipefail

main() {
  umask 077
  exec 7< "${EMAILS_ANSWERS:-/dev/tty}"
  site=${SITE:-https://app.pulsearr.com}
  api=${CLARITIA_URL:-https://app.tryclaritia.com}
  claritia=$(container claritia-intel)
  [ -n "$claritia" ] || stop "Claritia isn't running on this server (no claritia-intel container)."
  docker exec "$claritia" test -f worker-intel/product.ts || stop "Claritia here is too old for this. Update it, then run this again."
  web=$(container pulsearr-web)
  worker=$(container pulsearr-worker)
  auth=$(docker ps -q --filter label=com.docker.compose.project=sb-pulsearr --filter label=com.docker.compose.service=auth | head -n 1)
  [ -n "$web" ] && [ -n "$worker" ] && [ -n "$auth" ] || stop "PulseARR isn't all running here (its app, worker and sb-pulsearr's auth)."
  webenv=$(folder "$web")/.env
  workerenv=$(folder "$worker")/.env
  for file in "$webenv" "$workerenv" "$(files "$auth")"; do
    [ -f "$file" ] && [ -w "$file" ] || stop "this user can't write $file. Run this with sudo."
  done
  # An app from before this has no address for the sign-in service to call. It answers a call with no signature with 401.
  [ "$(status "$site/api/email/signin")" = 401 ] || stop "the app at $site is too old for this, or isn't up. Deploy it, then run this again."
  docker exec "$auth" wget -q -O /dev/null "$site/api/version" || stop "the sign-in service can't reach $site from its container."

  account=$(ask "Email you sign in to Claritia with")
  from=$(ask "Address the emails come from" pulse@pulsearr.com)

  say "Setting up Claritia"
  shown=
  started=$SECONDS
  while :; do
    # A moment without an answer is no reason to stop waiting, but the first answer has to come.
    if ! told=$(docker exec "$claritia" node worker-intel/product.ts connect PulseARR "$account" "$from" 2>&1 7<&-); then
      [ -n "$shown" ] || stop "$(tail -n 1 <<< "$told")"
      told=
    fi
    [ "$(one ready)" != yes ] || break
    now=$(grep -P '^(record|error)\t' <<< "$told" || true)
    if [ -n "$now" ] && [ "$now" != "$shown" ]; then
      shown=$now
      records
    fi
    [ $((SECONDS - started)) -lt "${LIMIT:-7200}" ] || stop "the records weren't found within two hours. New ones can take a day. Run this again later: it goes on from here."
    sleep "${EVERY:-20}"
  done
  echo "Verified: $(one domain)"

  key=$(setting "$webenv" CLARITIA_API_KEY)
  secret=$(setting "$webenv" CLARITIA_WEBHOOK_SECRET)
  hook=$(setting "$webenv" SEND_EMAIL_HOOK_SECRET)
  if [ -z "$key" ] || [ -z "$secret" ] || [ -z "$hook" ] || [ "${1:-}" = new-keys ]; then
    say "Making the key"
    told=$(docker exec "$claritia" node worker-intel/product.ts keys PulseARR "$account" "$site/api/email/events" 2>&1 7<&-) || stop "$(tail -n 1 <<< "$told")"
    key=$(one key)
    secret=$(one secret)
    hook="v1,whsec_$(openssl rand -base64 32)"
    [ -n "$key" ] && [ -n "$secret" ] || stop "Claritia gave no key. Run this again with new-keys."
  fi

  say "Sending an email to $account"
  answer=$(printf 'Authorization: Bearer %s\n' "$key" | curl -sS -m 30 -H @- -H 'Content-Type: application/json' -w '\n%{http_code}' \
    -d "{\"email\":\"product\",\"from_name\":\"PulseARR\",\"to\":\"$account\",\"subject\":\"PulseARR emails are on\",\"html\":\"<p>This is a test. PulseARR can send through Claritia.</p>\",\"text\":\"This is a test. PulseARR can send through Claritia.\"}" \
    "$api/api/v1/emails/send") || stop "Claritia at $api didn't answer. Run this again."
  case "$(tail -n 1 <<< "$answer")" in 2*) ;; *) stop "the test didn't go: $(head -n 1 <<< "$answer" | cut -c1-300) Run this again with new-keys." ;; esac
  ! grep -q '"status":"suppressed"' <<< "$answer" || stop "Claritia has $account on its blocked list, so nothing was sent."

  # Only a key that works is saved.
  say "Turning emails on"
  save "$webenv" CLARITIA_WEBHOOK_SECRET "$secret"
  save "$webenv" SEND_EMAIL_HOOK_SECRET "$hook"
  save "$webenv" CLARITIA_API_KEY "$key"
  save "$workerenv" CLARITIA_API_KEY "$key"
  up "$web"
  up "$worker"
  for _ in $(seq 30); do
    [ "$(status "$site/api/email/signin")" != 401 ] || break
    sleep "${EVERY:-3}"
  done
  [ "$(status "$site/api/email/signin")" = 401 ] || stop "the app didn't come back after its restart. Read: docker logs --tail 50 \$(docker ps -aqf name=pulsearr-web)"

  # A file next to the stack's own, which docker compose reads with it from now on.
  stack=$(files "$auth")
  override="${stack%.*}.override.${stack##*.}"
  [ ! -f "$override" ] || grep -q 'Made by PulseARR' "$override" || stop "$override is there already and isn't ours. Add the three GOTRUE_HOOK_SEND_EMAIL settings to it by hand (deploy/README.md)."
  cat > "$override" <<YAML
# Made by PulseARR's deploy/emails.sh. The app sends the sign-in emails, through Claritia.
services:
  auth:
    environment:
      GOTRUE_HOOK_SEND_EMAIL_ENABLED: "true"
      GOTRUE_HOOK_SEND_EMAIL_URI: $site/api/email/signin
      GOTRUE_HOOK_SEND_EMAIL_SECRETS: "$hook"
YAML
  chown --reference="$stack" "$override"
  up "$auth" "$override"

  say "Asking for a sign-in code for $account"
  url=$(setting "$webenv" SUPABASE_URL)
  public=$(setting "$webenv" SUPABASE_PUBLISHABLE_KEY)
  for _ in $(seq 20); do
    [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' -H "apikey: $public" "${url%/}/auth/v1/health" || true)" != 200 ] || break
    sleep "${EVERY:-3}"
  done
  # Never makes an account: only an address that has one gets a code.
  answer=$(curl -sS -m 30 -H "apikey: $public" -H 'Content-Type: application/json' -w '\n%{http_code}' -d "{\"email\":\"$account\",\"create_user\":false}" "${url%/}/auth/v1/otp") || stop "the sign-in service didn't answer. Run this again."
  case "$(tail -n 1 <<< "$answer")" in
    2*) echo "Sent. It should be in your inbox within a minute. If it isn't, look in spam." ;;
    *)
      if grep -qE 'otp_disabled|not allowed for otp|user_not_found' <<< "$answer"; then
        echo "$account has no PulseARR account, so no code was sent. Try signing in at $site with one that does."
      else
        stop "emails are on, but the sign-in code didn't go: $(head -n 1 <<< "$answer" | cut -c1-300)"
      fi
      ;;
  esac
  say "Emails are on."
}

# The records as a registrar asks for them, with how each one is doing.
records() {
  problem=$(one error)
  [ -z "$problem" ] || say "Claritia says: $problem"
  grep -q '^record' <<< "$now" || return 0
  servers=$(one nameservers)
  say "Add these DNS records for $(one zone)${servers:+ (its DNS is run by $servers)}. Keep the ones that are there already:"
  while IFS=$'\x1f' read -r _ state type name value priority seen; do
    case "$state" in verified) state=found ;; wrong) state="wrong, now: $seen" ;; *) state="not found yet" ;; esac
    printf '\n  %-9s %s\n  %-9s %s\n' Type "$type" Name "$name"
    [ -z "$priority" ] || printf '  %-9s %s\n' Priority "$priority"
    printf '  %-9s %s\n  %-9s %s\n' Value "$value" Status "$state"
  done < <(grep '^record' <<< "$now" | tr '\t' '\037')
  printf '\nLooking for them every %s seconds. Leave this open, or press Ctrl+C and run this again later.\n' "${EVERY:-20}"
}

# The running container of an image.
container() {
  docker ps -q | xargs -r docker inspect -f '{{.Id}} {{.Config.Image}}' | awk -v image="$1" '$2 ~ "(^|/)" image "([:@]|$)" { print $1; exit }'
}
label() { docker inspect -f "{{index .Config.Labels \"com.docker.compose.$2\"}}" "$1"; }
folder() { label "$1" project.working_dir; }
# The first compose file a container was started from.
files() { label "$1" project.config_files | cut -d, -f1; }
# Starts one container's service again with its settings as they are now, and nothing else in its project.
up() {
  local dir project service list args=()
  dir=$(folder "$1"); project=$(label "$1" project); service=$(label "$1" service)
  IFS=, read -r -a list <<< "$(label "$1" project.config_files)"
  for file in "${list[@]}"; do [ "$file" = "${2:-}" ] || args+=(-f "$file"); done
  [ -z "${2:-}" ] || args+=(-f "$2")
  (cd "$dir" && docker compose -p "$project" "${args[@]}" up -d --no-deps "$service" 7<&-) || stop "$service in $dir didn't restart. The lines above say why."
}
status() { curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST -d '{}' "$1" || true; }
setting() { sed -n "s/^$2=//p" "$1" | tail -n 1 | sed "s/^[\"']\(.*\)[\"']\$/\1/"; }
# Written over the same file, so its owner and permissions stay.
save() {
  local rest
  rest=$(grep -v "^$2=" "$1" || true)
  printf '%s\n%s=%s\n' "$rest" "$2" "$3" > "$1"
}
one() { sed -n "s/^$1\t//p" <<< "$told" | head -n 1; }
ask() {
  while :; do
    printf '%s%s: ' "$1" "${2:+ [$2]}" >&2
    read -r answer <&7 || stop "an answer is needed."
    answer=$(tr -d '[:space:]' <<< "${answer:-${2:-}}")
    # No quotes or backslashes: the address also goes in the test email.
    [[ "$answer" =~ ^[^@\'\"\\]+@[^@\'\"\\]+[.][^@\'\"\\]+$ ]] && { echo "$answer"; return; }
    echo "That isn't an email address." >&2
  done
}
say() { printf '\n%s\n' "$*"; }
stop() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
main "$@"
