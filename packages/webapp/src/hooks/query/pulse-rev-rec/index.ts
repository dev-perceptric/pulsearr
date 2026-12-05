// PulseARR B4: revenue recognition settings and reports (server: modules/PulseRevRec).
// The fetcher turns the server's snake_case keys into camelCase. Money is in whole currency units.
import { rawRequest } from '@bigcapital/sdk-ts';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useApiFetcher } from '../../useRequest';

export interface PulseRevRecSettings {
  connected: boolean;
  enabled?: boolean;
  booksEnabled?: boolean;
  booksFrom?: string | null;
  deferredAccountId?: number | null;
  deferredAccountName?: string | null;
  builtAt?: string | null;
  postedAt?: string | null;
  error?: string | null;
  check?: {
    month: string;
    owed: number;
    inBooks: number;
    matches: boolean;
  } | null;
}

export interface PulseRevRecMonth {
  month: string;
  billed: number;
  refunded: number;
  recognized: number;
  deferred: number;
  credit: number;
}

export interface PulseRevRecSummary {
  connected: boolean;
  currency: string;
  month?: string;
  deferred?: number;
  credit?: number;
  months?: PulseRevRecMonth[];
  builtAt?: string | null;
}

export interface PulseRevRecOverview {
  settings: PulseRevRecSettings;
  summary: PulseRevRecSummary;
}

export interface PulseRevRecDeferredAmounts {
  deferred: number;
  nextThreeMonths: number;
  monthsFourToTwelve: number;
  later: number;
  refundedLater: number;
  credit: number;
}

export interface PulseRevRecDeferredRow extends PulseRevRecDeferredAmounts {
  id: string;
  name: string | null;
  email: string | null;
}

export interface PulseRevRecDeferred {
  connected: boolean;
  currency: string;
  month: string;
  asOf?: string;
  count?: number;
  totals: PulseRevRecDeferredAmounts | null;
  customers: PulseRevRecDeferredRow[];
}

export interface PulseRevRecWaterfallRow {
  billedMonth: string;
  billed: number | null;
  refunded: number | null;
  cells: number[];
  later: number;
}

export interface PulseRevRecWaterfall {
  connected: boolean;
  currency: string;
  from: string;
  to: string;
  columns: string[];
  earlier?: PulseRevRecWaterfallRow;
  rows: PulseRevRecWaterfallRow[];
  totals?: number[];
  totalsLater?: number;
}

export const pulseRevRecKeys = {
  all: ['pulse-rev-rec'] as const,
  overview: ['pulse-rev-rec', 'overview'] as const,
  deferred: (month: string) => ['pulse-rev-rec', 'deferred', month] as const,
  waterfall: (from: string, to: string) =>
    ['pulse-rev-rec', 'waterfall', from, to] as const,
};

const qs = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const t = s.toString();
  return t ? `?${t}` : '';
};

export function usePulseRevRec() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseRevRecKeys.overview,
    queryFn: () =>
      rawRequest<PulseRevRecOverview>(fetcher, 'GET', '/api/pulse-rev-rec'),
  });
}

/** Deferred revenue by customer at the end of a month (YYYY-MM, empty for this month). */
export function usePulseRevRecDeferred(month: string) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseRevRecKeys.deferred(month),
    queryFn: () =>
      rawRequest<PulseRevRecDeferred>(
        fetcher,
        'GET',
        `/api/pulse-rev-rec/deferred${qs({ month })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePulseRevRecWaterfall(from: string, to: string) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseRevRecKeys.waterfall(from, to),
    queryFn: () =>
      rawRequest<PulseRevRecWaterfall>(
        fetcher,
        'GET',
        `/api/pulse-rev-rec/waterfall${qs({ from, to })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePulseRevRecSave() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      enabled?: boolean;
      deferred_account_id?: number | null;
    }) =>
      rawRequest<PulseRevRecSettings>(
        fetcher,
        'POST',
        '/api/pulse-rev-rec/settings',
        body,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pulseRevRecKeys.all });
      // The first build and post run in the background.
      setTimeout(
        () => queryClient.invalidateQueries({ queryKey: pulseRevRecKeys.all }),
        35000,
      );
    },
  });
}

export function usePulseRevRecRun() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      rawRequest<{ queued: boolean }>(
        fetcher,
        'POST',
        '/api/pulse-rev-rec/run',
      ),
    onSuccess: () =>
      setTimeout(
        () => queryClient.invalidateQueries({ queryKey: pulseRevRecKeys.all }),
        35000,
      ),
  });
}
