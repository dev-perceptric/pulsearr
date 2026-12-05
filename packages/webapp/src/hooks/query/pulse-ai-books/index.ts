// PulseARR B5: AI bookkeeping (server: modules/PulseAiBooks). Claude labels the bank lines the bank rules miss.
// The fetcher turns the server's snake_case keys into camelCase.
import { rawRequest } from '@bigcapital/sdk-ts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiFetcher } from '../../useRequest';

export interface PulseAiBooksOverview {
  settings: {
    enabled: boolean;
    autoLabel: boolean;
    threshold: number;
    lastRunAt: string | null;
    lastError: string | null;
  };
  ready: boolean;
  model: string;
  counts: {
    review: number;
    auto: number;
    accepted: number;
    corrected: number;
    undone: number;
    failed: number;
    ruleOffers: number;
  };
  lastRun: {
    startedAt: string | null;
    finishedAt: string | null;
    lines: number;
    auto: number;
    review: number;
    failed: number;
    error: string | null;
  } | null;
}

export interface PulseAiLine {
  id: number;
  date: string;
  amount: number;
  payee: string | null;
  description: string | null;
  currencyCode: string | null;
  bankAccount: { id: number; name: string | null };
  account: { id: number; name: string } | null;
  finalAccount: { id: number; name: string } | null;
  vendor: string;
  confidence: number;
  note: string | null;
  status: string;
  decidedAt: string | null;
}

export interface PulseAiRuleOffer {
  id: number;
  lineKey: string;
  direction: 'in' | 'out';
  account: { id: number; name: string | null };
  vendor: string;
  examples: number;
}

export const pulseAiBooksKeys = {
  all: ['pulse-ai-books'] as const,
  overview: ['pulse-ai-books', 'overview'] as const,
  review: ['pulse-ai-books', 'review'] as const,
  labeled: ['pulse-ai-books', 'labeled'] as const,
  offers: ['pulse-ai-books', 'offers'] as const,
};

export function usePulseAiBooks() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseAiBooksKeys.overview,
    queryFn: () =>
      rawRequest<PulseAiBooksOverview>(fetcher, 'GET', '/api/pulse-ai-books'),
  });
}

export function usePulseAiReview() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseAiBooksKeys.review,
    queryFn: () =>
      rawRequest<{ lines: PulseAiLine[] }>(
        fetcher,
        'GET',
        '/api/pulse-ai-books/review',
      ),
  });
}

export function usePulseAiLabeled() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseAiBooksKeys.labeled,
    queryFn: () =>
      rawRequest<{ lines: PulseAiLine[] }>(
        fetcher,
        'GET',
        '/api/pulse-ai-books/labeled',
      ),
  });
}

export function usePulseAiRuleOffers() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseAiBooksKeys.offers,
    queryFn: () =>
      rawRequest<{ offers: PulseAiRuleOffer[] }>(
        fetcher,
        'GET',
        '/api/pulse-ai-books/rule-offers',
      ),
  });
}

/** A mutation that refreshes everything on this page, and the bank screens, when it is done. */
function usePulseAiMutation<B, R>(fn: (fetcher: any, body: B) => Promise<R>) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: B) => fn(fetcher, body),
    // Labeling changes the bank screens and reports too.
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function usePulseAiSave() {
  return usePulseAiMutation(
    (
      fetcher,
      body: { enabled?: boolean; auto_label?: boolean; threshold?: number },
    ) =>
      rawRequest<PulseAiBooksOverview>(
        fetcher,
        'POST',
        '/api/pulse-ai-books/settings',
        body,
      ),
  );
}

export function usePulseAiRun() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      rawRequest<{ queued: boolean }>(
        fetcher,
        'POST',
        '/api/pulse-ai-books/run',
      ),
    onSuccess: () => {
      // The run happens in the background: look again in a little while.
      for (const ms of [8000, 25000, 60000])
        setTimeout(
          () =>
            queryClient.invalidateQueries({ queryKey: pulseAiBooksKeys.all }),
          ms,
        );
    },
  });
}

export function usePulseAiAccept() {
  return usePulseAiMutation((fetcher, ids: number[]) =>
    rawRequest<{ results: { id: number; ok: boolean; error?: string }[] }>(
      fetcher,
      'POST',
      '/api/pulse-ai-books/accept',
      { ids },
    ),
  );
}

export function usePulseAiLabel() {
  return usePulseAiMutation(
    (fetcher, body: { id: number; accountId: number }) =>
      rawRequest<{ id: number; status: string; offer: boolean }>(
        fetcher,
        'POST',
        `/api/pulse-ai-books/lines/${body.id}/label`,
        { account_id: body.accountId },
      ),
  );
}

export function usePulseAiUndo() {
  return usePulseAiMutation((fetcher, id: number) =>
    rawRequest(fetcher, 'POST', `/api/pulse-ai-books/lines/${id}/undo`),
  );
}

export function usePulseAiOfferAnswer() {
  return usePulseAiMutation((fetcher, body: { id: number; accept: boolean }) =>
    rawRequest(
      fetcher,
      'POST',
      `/api/pulse-ai-books/rule-offers/${body.id}/${body.accept ? 'accept' : 'dismiss'}`,
    ),
  );
}
