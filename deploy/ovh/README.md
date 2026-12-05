# Deploy PulseARR to the OVHCloud server

PulseARR runs on the shared server (`149.56.19.140`) next to the other apps, in
`/docker/pulsearr-billing`, as the Compose project `pulsearr-billing`.
Traefik (already running, ports 80/443) routes the domain to it and gets the HTTPS
certificate from Let's Encrypt. No service publishes a host port.

## 1. DNS

`app.pulsearr.com` already points to `149.56.19.140`. Nothing to change.

The old PulseARR app (`pulsearr-web`, `pulsearr-worker`) used the same domain.
Stop it after the first deploy so Traefik only routes to the new one:

```sh
docker update --restart=no pulsearr-web-web-1 pulsearr-worker-worker-1
docker stop pulsearr-web-web-1 pulsearr-worker-worker-1
```

Its database (`sb-pulsearr`) and backups keep running. To bring it back:
`docker update --restart=unless-stopped pulsearr-web-web-1 pulsearr-worker-worker-1 && docker start pulsearr-web-web-1 pulsearr-worker-worker-1`
and stop `pulsearr-billing-frontend-1`.

## 2. Deploy from the server

SSH in (`ssh ubuntu@149.56.19.140`) and run:

```sh
read -rsp "GitHub token: " GITHUB_TOKEN && echo && export GITHUB_TOKEN && \
curl -fsSL -H "Authorization: Bearer $GITHUB_TOKEN" -H "Accept: application/vnd.github.raw" \
  "https://api.github.com/repos/dev-perceptric/pulsearr/contents/deploy/ovh/install.sh?ref=claude/lotus-base" \
  -o ~/install-pulsearr.sh && PULSEARR_DOMAIN=app.pulsearr.com bash ~/install-pulsearr.sh
```

The token needs read access to `dev-perceptric/pulsearr`. It's used for the download only.
Run the same command again to deploy a newer version.

The first deploy creates `/docker/pulsearr-billing/env/.env.prod` with random passwords.
Read the admin login with:

```sh
grep -E "^ADMIN_(USERNAME|PASSWORD)=" /docker/pulsearr-billing/env/.env.prod
```

Edit that file for Stripe keys, email and other settings, then run the deploy again.
Deploys never overwrite it.

## 3. Optional: deploy from GitHub Actions

`.github/workflows/deploy-ovh.yml` deploys on every push to `main` or
`claude/lotus-base` once these are set in **Settings → Secrets and variables → Actions**:

- Secrets: `OVH_HOST` (`149.56.19.140`), `OVH_USER` (`ubuntu`), `OVH_SSH_KEY` (a private
  key whose public key is in `~/.ssh/authorized_keys` on the server)
- Variable: `PULSEARR_DOMAIN` (`app.pulsearr.com`)

Until then the workflow skips.

## Useful commands on the server

```sh
cd /docker/pulsearr-billing
docker compose -p pulsearr-billing ps
docker compose -p pulsearr-billing logs -f backend
docker compose -p pulsearr-billing down      # stop (keeps data)
```
