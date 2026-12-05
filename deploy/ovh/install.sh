#!/usr/bin/env bash
# Downloads PulseARR from GitHub into /docker/pulsearr-billing and deploys it.
# Run on the server:
#   read -rsp "GitHub token: " GITHUB_TOKEN && echo && export GITHUB_TOKEN && \
#   curl -fsSL -H "Authorization: Bearer $GITHUB_TOKEN" -H "Accept: application/vnd.github.raw" \
#     "https://api.github.com/repos/dev-perceptric/pulsearr/contents/deploy/ovh/install.sh?ref=claude/lotus-base" \
#     -o ~/install-pulsearr.sh && PULSEARR_DOMAIN=billing.pulsearr.com bash ~/install-pulsearr.sh
# The token is used for the download only and is not saved anywhere.
set -euo pipefail

REPO="${REPO:-dev-perceptric/pulsearr}"
REF="${REF:-claude/lotus-base}"
APP_DIR="${APP_DIR:-/docker/pulsearr-billing}"

if [ -z "${GITHUB_TOKEN:-}" ]; then
  echo "GITHUB_TOKEN is not set." >&2
  exit 1
fi

if [ ! -d "$APP_DIR" ]; then
  echo "==> Creating $APP_DIR"
  sudo mkdir -p "$APP_DIR"
  sudo chown "$(id -u):$(id -g)" "$APP_DIR"
fi

echo "==> Downloading $REPO@$REF"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
curl -fsSL -H "Authorization: Bearer $GITHUB_TOKEN" \
  "https://api.github.com/repos/$REPO/tarball/$REF" | tar -xz -C "$STAGE" --strip-components=1

echo "==> Copying files to $APP_DIR (keeping env/.env.prod and deploy/ovh/.env)"
if command -v rsync >/dev/null 2>&1; then
  rsync -a --delete \
    --exclude 'env/.env.prod' \
    --exclude 'deploy/ovh/.env' \
    "$STAGE"/ "$APP_DIR"/
else
  find "$APP_DIR" -mindepth 1 -maxdepth 1 ! -name env ! -name deploy -exec rm -rf {} +
  cp -a "$STAGE"/. "$APP_DIR"/
fi

bash "$APP_DIR/deploy/ovh/deploy.sh"
