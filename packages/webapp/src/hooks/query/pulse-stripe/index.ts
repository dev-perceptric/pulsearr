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
