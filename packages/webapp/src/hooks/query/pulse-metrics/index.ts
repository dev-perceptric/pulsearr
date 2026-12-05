// PulseARR B3: SaaS metrics for the home dashboard and the customer pages (server: modules/PulseMetrics).
// The fetcher turns the server's snake_case keys into camelCase. Money is in whole currency units.
import { rawRequest } from '@bigcapital/sdk-ts';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useApiFetcher } from '../../useRequest';

export type PulseMetricId =
  | 'mrr'
  | 'arr'
  | 'netNewMrr'
  | 'newMrr'
  | 'expansionMrr'
  | 'reactivationMrr'
  | 'contractionMrr'
  | 'churnedMrr'
  | 'activeCustomers'
  | 'newCustomers'
  | 'arpu'
  | 'customerChurnRate'
  | 'revenueChurnRate'
  | 'nrr'
  | 'grr'
  | 'ltv'
  | 'quickRatio';

export interface PulseMetricValue {
  value: number | null;
  previous: number | null;
}

export interface PulseMetricsMonth {
  period: string;
  mrr: number;
  newMrr: number;
  expansionMrr: number;
  reactivationMrr: number;
  contractionMrr: number;
  churnedMrr: number;
  activeCustomers: number | null;
}

export interface PulseCash {
  cash: number;
  burn: number | null;
  runwayMonths: number | null;
}

export interface PulseMetricsOverview {
  connected: boolean;
  importing?: boolean;
  currency: string;
  from: string;
  to: string;
  previous: { from: string; to: string };
  metrics?: Record<PulseMetricId, PulseMetricValue>;
  series?: PulseMetricsMonth[];
  cash: PulseCash;
  builtAt?: string | null;
  error?: string | null;
  customersNotCounted?: number;
}

export interface PulseMetricsCustomerRow {
  id: string;
  name: string | null;
  email: string | null;
  mrr: number;
  nativeCurrency: string | null;
  mrrNative: number | null;
  firstDay: string | null;
  lastChange: string | null;
  error: string | null;
}

export interface PulseMetricsCustomerList {
  currency: string;
  total: number;
  page: number;
  pageSize: number;
  customers: PulseMetricsCustomerRow[];
}

export interface PulseMetricsMovement {
  day: string;
  kind: 'new' | 'expansion' | 'contraction' | 'churn' | 'reactivation';
  amount: number;
  mrrBefore: number;
  mrrAfter: number;
  originalAmount: number;
  originalCurrency: string;
  rate: string;
  subscriptionId: string;
  cause: { type: string; id: string };
}

export interface PulseMetricsCustomer {
  currency: string;
  id: string;
  name: string | null;
  email: string | null;
  mrr: number;
  nativeCurrency: string | null;
  mrrNative: number | null;
  firstDay: string | null;
  error: string | null;
  history: { from: string; to: string | null; mrr: number }[];
  movements: PulseMetricsMovement[];
  subscriptions: {
    id: string;
    status: string;
    currency: string | null;
    startDay: string | null;
    endedDay: string | null;
    renews: string | null;
    cancelAtPeriodEnd: boolean;
  }[];
}

export const pulseMetricsKeys = {
  all: ['pulse-metrics'] as const,
  overview: (from: string, to: string) =>
    ['pulse-metrics', 'overview', from, to] as const,
  customers: (search: string, page: number) =>
    ['pulse-metrics', 'customers', search, page] as const,
  customer: (id: string) => ['pulse-metrics', 'customer', id] as const,
};

const qs = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== '') s.set(k, String(v));
  const t = s.toString();
  return t ? `?${t}` : '';
};

export function usePulseMetrics(from: string, to: string) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseMetricsKeys.overview(from, to),
    queryFn: () =>
      rawRequest<PulseMetricsOverview>(
        fetcher,
        'GET',
        `/api/pulse-metrics${qs({ from, to })}`,
      ),
    placeholderData: keepPreviousData,
    // While Stripe history loads, the numbers fill in.
    refetchInterval: (query) => (query.state.data?.importing ? 10000 : false),
  });
}

export function usePulseMetricsCustomers(search: string, page: number) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseMetricsKeys.customers(search, page),
    queryFn: () =>
      rawRequest<PulseMetricsCustomerList>(
        fetcher,
        'GET',
        `/api/pulse-metrics/customers${qs({ search, page })}`,
      ),
    placeholderData: keepPreviousData,
  });
}

export function usePulseMetricsCustomer(id: string) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseMetricsKeys.customer(id),
    queryFn: () =>
      rawRequest<PulseMetricsCustomer>(
        fetcher,
        'GET',
        `/api/pulse-metrics/customers/${encodeURIComponent(id)}`,
      ),
    enabled: !!id,
  });
}

export function usePulseMetricsRebuild() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      rawRequest<{ queued: boolean }>(
        fetcher,
        'POST',
        '/api/pulse-metrics/rebuild',
      ),
    onSuccess: () =>
      setTimeout(
        () => queryClient.invalidateQueries({ queryKey: pulseMetricsKeys.all }),
        35000,
      ),
  });
}
