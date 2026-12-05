# PulseARR on the OVH server

PulseARR runs on the shared OVH server (`149.56.19.140`) in `/docker/pulsearr-billing`, as the Compose project
`pulsearr-billing`, the same way as the other apps:

- GitHub Actions (`.github/workflows/build-images.yml`) builds the images on every push to `main` or
  `claude/lotus-base` and publishes them to ghcr.io: `pulsearr-backend`, `pulsearr-frontend`,
  `pulsearr-event-ingestion` and `pulsearr-event-guidance`.
- The shared `autodeploy` container pulls `:latest` every 5 minutes and restarts what changed.
- Traefik routes `app.pulsearr.com` to the `frontend` container and gets the certificate from Let's Encrypt.
- The run's `live` job waits until `https://app.pulsearr.com/version.json` shows the new commit, so a red run means the
  push isn't live.

No SSH keys or GitHub secrets are needed.

## First setup (once)

SSH in to the server and run:

```sh
curl -fsSL https://raw.githubusercontent.com/dev-perceptric/pulsearr/claude/lotus-base/deploy/pulsearr-billing/setup.sh | sudo bash
```

It:

1. Downloads `docker-compose.yml` into `/docker/pulsearr-billing`.
2. Makes `/docker/pulsearr-billing/.env` with random passwords the first time (or reuses `env/.env.prod` if the earlier
   install made one). It never overwrites `.env`.
3. Pulls the images.
4. Stops the old app (`pulsearr-web`, `pulsearr-worker`) so only PulseARR answers at `app.pulsearr.com`. The old
   database (`sb-pulsearr`) and its backups keep running.
5. Starts PulseARR. The first start runs the database migrations, so give it a minute or two.
6. Puts `pulsearr-billing` on the autodeploy list in place of `pulsearr-web pulsearr-worker` and restarts autodeploy. If
   it can't find the list, it says so: add `pulsearr-billing` to the list by hand, take the two old names off, and
   restart autodeploy.

At the end it prints the admin login (`ADMIN_USERNAME`, `ADMIN_PASSWORD` in `.env`).

If the image pull is refused, the server's ghcr.io login can't read the new packages yet. In GitHub, open each
package (the repo's Packages list), then Package settings, and give the same access the other apps' packages have (or
make them public). Then run the setup command again.

## Settings

Stripe keys, email and other settings go in `/docker/pulsearr-billing/.env`. After editing it:

```sh
cd /docker/pulsearr-billing && sudo docker compose up -d
```

## Changing docker-compose.yml

Autodeploy only pulls new images. After a change to `docker-compose.yml` in the repo, run the setup command again: it
downloads the new file and restarts what changed.

Once this is merged to `main`, change `claude/lotus-base` to `main` in the setup command.

## Useful commands

```sh
cd /docker/pulsearr-billing
sudo docker compose ps
sudo docker compose logs -f backend
curl -s https://app.pulsearr.com/version.json
```

## Bring the old app back

```sh
cd /docker/pulsearr-billing && sudo docker compose stop frontend
sudo docker update --restart=unless-stopped pulsearr-web-web-1 pulsearr-worker-worker-1
sudo docker start pulsearr-web-web-1 pulsearr-worker-worker-1
```

Then put `pulsearr-web pulsearr-worker` back on the autodeploy list in place of `pulsearr-billing` (the setup script left
a `.bak` copy of the file it changed next to it).
