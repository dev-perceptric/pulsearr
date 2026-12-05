# Deploy PulseARR to OVHCloud

GitHub Actions copies the code to the server over SSH and runs Docker Compose there.
Caddy sits in front and gets a free HTTPS certificate for your domain.

## 1. Prepare the server (once)

Use an OVHCloud VPS with Ubuntu 22.04/24.04 or Debian 12, at least 4 GB RAM (8 GB is better).

```sh
scp deploy/ovh/setup-server.sh root@SERVER_IP:/root/
ssh root@SERVER_IP 'bash /root/setup-server.sh'
```

This installs Docker, opens ports 22, 80 and 443, adds swap and creates `/opt/pulsearr`.

## 2. Make a deploy key

On your computer:

```sh
ssh-keygen -t ed25519 -f pulsearr_deploy -N "" -C "pulsearr-deploy"
ssh-copy-id -i pulsearr_deploy.pub root@SERVER_IP
```

## 3. Add GitHub settings

In the repo: **Settings → Secrets and variables → Actions**.

Secrets:

| Name | Value |
|---|---|
| `OVH_HOST` | Server IP or hostname |
| `OVH_USER` | `root` (or a user in the `docker` group that owns `/opt/pulsearr`) |
| `OVH_SSH_KEY` | Contents of the `pulsearr_deploy` private key file |
| `OVH_PORT` | Optional. SSH port if not 22 |
| `OVH_KNOWN_HOSTS` | Optional. Output of `ssh-keyscan SERVER_IP`, to pin the server's key |

Variables:

| Name | Value |
|---|---|
| `PULSEARR_DOMAIN` | Optional. For example `app.pulsearr.com`. Leave unset to use plain HTTP on the IP. |

If you set a domain, point its DNS A record at the server IP first.

## 4. Deploy

Every push to `main` or `claude/lotus-base` deploys. You can also run **Actions → Deploy to OVHCloud → Run workflow**.

The first deploy creates `/opt/pulsearr/env/.env.prod` with random passwords. Read the admin login with:

```sh
ssh root@SERVER_IP 'grep -E "^ADMIN_(USERNAME|PASSWORD)=" /opt/pulsearr/env/.env.prod'
```

Edit that file on the server for Stripe keys, email and other settings, then run the deploy again. Deploys never overwrite it.

## Manual deploy (without GitHub)

```sh
rsync -az --delete --exclude .git --exclude node_modules --exclude env/.env.prod --exclude deploy/ovh/.env ./ root@SERVER_IP:/opt/pulsearr/
ssh root@SERVER_IP 'cd /opt/pulsearr && PULSEARR_DOMAIN=app.pulsearr.com bash deploy/ovh/deploy.sh'
```

## Useful commands on the server

```sh
cd /opt/pulsearr
docker compose -p pulsearr ps
docker compose -p pulsearr logs -f backend
```
