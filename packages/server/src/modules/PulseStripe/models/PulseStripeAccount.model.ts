import { BaseModel } from '@/models/Model';

/** PulseARR (system database): which company each connected Stripe account belongs to, for webhooks. */
export class PulseStripeAccount extends BaseModel {
  id!: number;
  accountId!: string;
  livemode!: boolean;
  tenantId!: number;

  static get tableName() {
    return 'pulse_stripe_accounts';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}
