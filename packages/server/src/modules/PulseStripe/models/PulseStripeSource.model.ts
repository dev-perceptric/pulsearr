import { BaseModel } from '@/models/Model';

export type BackfillState = {
  cursor?: string | null;
  count?: number;
  done?: boolean;
  boundary?: number;
  parts?: string[];
  part?: string | null;
  finished_at?: string;
};

/** PulseARR: the company's Stripe connection. Keys and tokens are sealed (lib/seal.ts). */
export class PulseStripeSource extends BaseModel {
  id!: number;
  kind!: 'stripe_app' | 'stripe_key';
  accountId!: string;
  accountName!: string | null;
  livemode!: boolean;
  currency!: string | null;
  status!: 'importing' | 'live' | 'error';
  apiKey!: string | null;
  accessToken!: string | null;
  refreshToken!: string | null;
  tokenExpiresAt!: Date | string | null;
  backfill!: Record<string, BackfillState> | null;
  lastEventId!: string | null;
  lastEventAt!: Date | string | null;
  lastSyncedAt!: Date | string | null;
  lastError!: string | null;
  connectedBy!: number | null;
  createdAt!: Date | string;
  updatedAt!: Date | string;

  static get tableName() {
    return 'pulse_stripe_sources';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }

  static get jsonAttributes() {
    return ['backfill'];
  }
}
