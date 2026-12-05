<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./design_resources/pulsearr-logo-dark.png">
  <img alt="PulseARR" src="./design_resources/pulsearr-logo-light.png" width="260">
</picture>

# PulseARR

Pricing, billing and revenue analytics for SaaS. Usage-based, per-seat and custom plans, with invoices, subscriptions and revenue dashboards in one place.

## Features

- **Usage-based pricing and prorations.** Charge per API call, per token, per GB, per seat, or any mix.
- **Plan management.** Plans, versions, add-ons and credits without code changes.
- **Experiments.** Backtest a price change against past revenue before you ship it.
- **Integrations.** Stripe and Braintree for payments, Salesforce for CRM, Segment for events, plus a REST API and webhooks.

## Run it locally

1. Install Docker and start it.
2. Clone the repo:
   ```sh
   git clone https://github.com/dev-perceptric/pulsearr.git && cd pulsearr
   ```
3. Run the self-host script (run `chmod 755 ./scripts/self-host.sh` first if needed):
   ```sh
   ./scripts/self-host.sh
   ```
4. Open [localhost](http://localhost/) and sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD` from `env/.env.prod`. The defaults are `change_me` / `change_me`. Change them before going live.

Settings live in `env/.env.prod` (copy from `env/.env.prod.example`).

## Deploy

Production runs on the OVH server at [app.pulsearr.com](https://app.pulsearr.com). Every push to `main` or `claude/lotus-base` builds the images and publishes them to ghcr.io; the server's autodeploy picks them up within 5 minutes. First setup and server commands: [`deploy/pulsearr-billing/README.md`](deploy/pulsearr-billing/README.md).

## Tech stack

- React + TypeScript (Vite, Ant Design, Tailwind)
- Python (Django) and Celery for background jobs
- Postgres (TimescaleDB), Redis, Redpanda
- Go services for event ingestion

## Brand

- Tokens: `frontend/src/styles/pulsearr-tokens.css`
- Logos: `design_resources/`
- Fonts: Geist and Geist Mono (SIL Open Font License)

## License

PulseARR is built on [Lotus](https://github.com/uselotus/lotus), used under the MIT License. The original copyright notice is kept in `LICENSE`.
