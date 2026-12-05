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

/** Books settings (B2): booking on or off, from which day, and the account for each role (lib/books.ts). */
export type BooksSettings = {
  enabled?: boolean;
  from?: string | null;
  accounts?: Partial<
    Record<
      | 'clearing'
      | 'revenue'
      | 'refunds'
      | 'disputes'
      | 'fees'
      | 'other'
      | 'payout',
      number
    >
  >;
};

/** Revenue recognition settings (B4): on or off, and the deferred revenue account. */
export type RevRecSettings = {
  enabled?: boolean;
  deferredAccountId?: number | null;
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
  books!: BooksSettings | null;
  booksRunAt!: Date | string | null;
  booksError!: string | null;
  /** B3: when the metrics were last built, and why some customers could not be counted. */
  metricsBuiltAt!: Date | string | null;
  metricsError!: string | null;
  /** B4: revenue recognition settings, and when it was last built and posted. */
  revrec!: RevRecSettings | null;
  revrecBuiltAt!: Date | string | null;
  revrecPostedAt!: Date | string | null;
  revrecError!: string | null;
  createdAt!: Date | string;
  updatedAt!: Date | string;

  static get tableName() {
    return 'pulse_stripe_sources';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }

  static get jsonAttributes() {
    return ['backfill', 'books', 'revrec'];
  }
}
