# PulseARR on the OVH server

PulseARR runs on the shared OVH server (`149.56.19.140`) in `/docker/pulsearr-books`, as the Compose project
`pulsearr-books`, the same way as the other apps:

- GitHub Actions (`.github/workflows/build-images.yml`) builds the images on every push to `main` or
  `claude/bigcapital-base` and publishes them to ghcr.io: `pulsearr-server`, `pulsearr-webapp`, `pulsearr-migrate` and
  `pulsearr-mariadb`.
- The shared `autodeploy` container pulls `:latest` every 5 minutes and restarts what changed. When the migrate image
  changes, the migrations run again before the server starts.
- Traefik sends `app.pulsearr.com/api` to the server and everything else to the webapp, and gets the certificate from
  Let's Encrypt.
- The run's `live` job waits until `https://app.pulsearr.com/version.json` shows the new commit, so a red run means the
  push isn't live.

No SSH keys or GitHub secrets are needed.

## First setup (once)

From your Mac, run this one line:

```sh
ssh ubuntu@149.56.19.140 'curl -fsSL https://raw.githubusercontent.com/dev-perceptric/pulsearr/claude/bigcapital-base/deploy/pulsearr-books/setup.sh | sudo bash'
```

It:

1. Downloads `docker-compose.yml` and `garage.toml` into `/docker/pulsearr-books`.
2. Makes `/docker/pulsearr-books/.env` with random passwords the first time. It never overwrites `.env`.
3. Pulls the images.
4. Stops the Lotus app (`pulsearr-billing`). Its containers and data stay on the server.
5. Starts PulseARR. The database migrations run first, so give it a few minutes.
6. Makes the file storage bucket and key (Garage) the first time.
7. Puts `pulsearr-books` on the autodeploy list in place of `pulsearr-billing`, and restarts autodeploy. If it can't find
   the list, it says so: add `pulsearr-books` by hand, take `pulsearr-billing` off, and restart autodeploy.

Then open https://app.pulsearr.com and sign up to make the first account.

If the image pull is refused, open each package in GitHub (the repo's Packages list), then Package settings, and make it
public. Then run the setup line again.

## Settings

The Claude key (`ANTHROPIC_API_KEY`), Stripe, Plaid, email and other settings go in `/docker/pulsearr-books/.env`.
After editing it, run from your Mac:

```sh
ssh ubuntu@149.56.19.140 'cd /docker/pulsearr-books && sudo docker compose up -d'
```

## Changing docker-compose.yml

Autodeploy only pulls new images. After a change to `docker-compose.yml` or `garage.toml` in the repo, run the setup line
again: it downloads the new files and restarts what changed.

Once this is merged to `main`, change `claude/bigcapital-base` to `main` in the setup line and in `setup.sh`.

## Useful commands

```sh
ssh ubuntu@149.56.19.140 'cd /docker/pulsearr-books && sudo docker compose ps'
```

```sh
ssh ubuntu@149.56.19.140 'cd /docker/pulsearr-books && sudo docker compose logs --tail 100 server migrate'
```

```sh
curl -s https://app.pulsearr.com/version.json
```

## Bring the Lotus app back

```sh
ssh ubuntu@149.56.19.140 'cd /docker/pulsearr-books && sudo docker compose stop webapp server && cd /docker/pulsearr-billing && sudo docker compose up -d'
```

Then put `pulsearr-billing` back on the autodeploy list in place of `pulsearr-books` (the setup script left a `.bak-`
copy of the file it changed next to it).
