# PulseARR Stripe App

Companies install this app to connect their Stripe to PulseARR with read-only access (Settings → Stripe). It has
no screens inside Stripe. It only grants the read permissions in `stripe-app.json`. The server side is
`packages/server/src/modules/PulseStripe`.

## Upload (once, from the PulseARR Stripe account)

```bash
stripe login
stripe plugin install apps
cd stripe-app && stripe apps upload
```

Then in the Stripe Dashboard, open the app:

1. **External test** tab: turn on "Anyone with the link". Up to 25 accounts can install before review.
2. Copy the client id (`ca_…`, inside any install link) into `PULSE_STRIPE_APP_CLIENT_ID`. Until the app is
   published, also set `PULSE_STRIPE_APP_TEST_LINK` to the `chnlink_…` part of the External test install link.
   Clear it once the app is live.
3. `PULSE_STRIPE_SECRET_KEY`: the PulseARR account's live secret key. It trades install codes for tokens and
   refreshes them.
4. **Webhooks:** Developers → Webhooks → Add destination → "Connected and v2 accounts",
   URL `https://app.pulsearr.com/api/pulse-stripe/webhook`, events:
   `customer.*`, `customer.subscription.*`, `invoice.*`, `invoiceitem.*`, `charge.*`, `charge.dispute.*`,
   `payout.*`, `price.*`, `plan.*`, `product.*`, `coupon.*`, and `account.application.deauthorized`
   (removing the app marks the connection so the company reconnects).
   Put its signing secret into `PULSE_STRIPE_WEBHOOK_SECRET`.
5. Submit for review (about 4 business days) to get the public install link.

All `PULSE_STRIPE_*` settings go in `/docker/pulsearr-books/.env` on the server. The restricted key option on
Settings → Stripe works without any of them.

After changing `stripe-app.json`, raise `version` and upload again.
