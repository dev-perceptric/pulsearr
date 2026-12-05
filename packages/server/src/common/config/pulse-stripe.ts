import { registerAs } from '@nestjs/config';

// PulseARR: the Stripe connection (modules/PulseStripe). The Stripe App connect button shows only when the app's
// client id and the platform secret key are set; the restricted key path always works.
export default registerAs('pulseStripe', () => ({
  /** The PulseARR Stripe App's client id (ca_...). */
  appClientId: process.env.PULSE_STRIPE_APP_CLIENT_ID?.trim() || '',
  /** Before Stripe publishes the app: the External test link id (chnlink_...). */
  appTestLink: process.env.PULSE_STRIPE_APP_TEST_LINK?.trim() || '',
  /** The platform's secret key: trades install codes for tokens and refreshes them. */
  secretKey: process.env.PULSE_STRIPE_SECRET_KEY?.trim() || '',
  /** Signing secret of the "Connected accounts" webhook destination. */
  webhookSecret: process.env.PULSE_STRIPE_WEBHOOK_SECRET?.trim() || '',
}));
