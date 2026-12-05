// PulseARR: Settings → Stripe (server: modules/PulseStripe).
import { rawRequest } from '@bigcapital/sdk-ts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiFetcher } from '../../useRequest';

export const pulseStripeKeys = {
  status: () => ['pulse-stripe', 'status'] as const,
};

export interface PulseStripeStep {
  done: boolean;
  count: number;
}

export interface PulseStripeSource {
  kind: 'stripe_app' | 'stripe_key';
  accountId: string;
  accountName: string | null;
  livemode: boolean;
  currency: string | null;
  status: 'importing' | 'live' | 'error';
  lastError: string | null;
  lastSyncedAt: string | null;
  lastEventAt: string | null;
  connectedAt: string;
  import: {
    done: number;
    total: number;
    steps: Record<string, PulseStripeStep>;
  };
}

export interface PulseStripeStatus {
  connected: boolean;
  appAvailable: boolean;
  source?: PulseStripeSource;
  counts?: Record<string, number>;
}

/** The browser keeps the nonce while it is away at Stripe; the callback page sends it back. */
export const PULSE_STRIPE_NONCE = 'pulsearr-stripe-nonce';

/** The server's message from a failed request. */
export function pulseStripeError(error: unknown): string {
  const data = (
    error as { data?: { message?: unknown; errors?: { message?: string }[] } }
  )?.data;
  const message = Array.isArray(data?.message)
    ? data?.message[0]
    : data?.message;
  if (typeof message === 'string' && message) return message;
  const first = data?.errors?.[0]?.message;
  return typeof first === 'string' && first
    ? first
    : 'Something went wrong. Try again.';
}

export function usePulseStripeStatus() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseStripeKeys.status(),
    queryFn: () =>
      rawRequest<PulseStripeStatus>(fetcher, 'GET', '/api/pulse-stripe'),
    // While the history loads, show its progress.
    refetchInterval: (query) =>
      query.state.data?.source?.status === 'importing' ? 3000 : false,
  });
}

function useStatusMutation<TArgs>(
  run: (
    fetcher: ReturnType<typeof useApiFetcher>,
    args: TArgs,
  ) => Promise<PulseStripeStatus>,
) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: TArgs) => run(fetcher, args),
    onSuccess: (data) =>
      queryClient.setQueryData(pulseStripeKeys.status(), data),
  });
}

export const usePulseStripeSaveKey = () =>
  useStatusMutation<{ key: string }>((f, body) =>
    rawRequest(f, 'POST', '/api/pulse-stripe/key', body),
  );

export const usePulseStripeCallback = () =>
  useStatusMutation<{ code: string; state: string; nonce: string }>((f, body) =>
    rawRequest(f, 'POST', '/api/pulse-stripe/callback', body),
  );

export const usePulseStripeDisconnect = () =>
  useStatusMutation<void>((f) => rawRequest(f, 'DELETE', '/api/pulse-stripe'));

export function usePulseStripeConnectUrl() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useMutation({
    mutationFn: () =>
      rawRequest<{ url: string; nonce: string }>(
        fetcher,
        'POST',
        '/api/pulse-stripe/connect',
      ),
  });
}

// ---------- B2: Stripe into the books ----------

export type PulseStripeBookRole =
  | 'clearing'
  | 'revenue'
  | 'refunds'
  | 'disputes'
  | 'fees'
  | 'other'
  | 'payout';

export interface PulseStripeBooksCheckRow {
  role: string;
  stripe: number;
  books: number;
  matches: boolean;
}

export interface PulseStripeBooks {
  connected: boolean;
  enabled?: boolean;
  from?: string | null;
  accounts?: Partial<Record<PulseStripeBookRole, number>>;
  runAt?: string | null;
  error?: string | null;
  problem?: string | null;
  queued?: boolean;
  check?: {
    currency: string;
    rows: PulseStripeBooksCheckRow[];
    matches: boolean;
    balance: {
      stripe: number | null;
      imported: number;
      matches: boolean | null;
    };
  } | null;
}

const booksKey = () => ['pulse-stripe', 'books'] as const;

export function usePulseStripeBooks(enabled = true) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: booksKey(),
    queryFn: () =>
      rawRequest<PulseStripeBooks>(fetcher, 'GET', '/api/pulse-stripe/books'),
    enabled,
  });
}

function useBooksMutation<TArgs>(
  run: (
    fetcher: ReturnType<typeof useApiFetcher>,
    args: TArgs,
  ) => Promise<PulseStripeBooks>,
) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: TArgs) => run(fetcher, args),
    onSuccess: (data) => {
      queryClient.setQueryData(booksKey(), data);
      // The booked journals show in reports and the bank feed.
      queryClient.invalidateQueries({ queryKey: ['pulse-stripe', 'books'] });
    },
  });
}

export const usePulseStripeSaveBooks = () =>
  useBooksMutation<{
    enabled?: boolean;
    from?: string | null;
    accounts?: Partial<Record<PulseStripeBookRole, number | null>>;
  }>((f, body) => rawRequest(f, 'PUT', '/api/pulse-stripe/books', body));

export const usePulseStripeBookNow = () =>
  useBooksMutation<void>((f) =>
    rawRequest(f, 'POST', '/api/pulse-stripe/books/run'),
  );
