// PulseARR B7: the monthly "what changed" notes (server: modules/PulseAnalyst). The fetcher turns the server's
// snake_case keys into camelCase.
import { rawRequest } from '@bigcapital/sdk-ts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiFetcher } from '../../useRequest';

export interface AnalystDriver {
  metric: 'profit' | 'cash' | 'mrr';
  label: string;
  current: number;
  previous: number;
  change: number;
}

export interface AnalystFacts {
  month: string;
  previousMonth: string;
  currency: string;
  basis?: 'cash' | 'accrual';
  profit: {
    current: number;
    previous: number;
    change: number;
    revenue: { current: number; previous: number };
    costs: { current: number; previous: number };
    drivers: AnalystDriver[];
  };
  burn: {
    current: number;
    previous: number;
    change: number;
    cashAtEnd: number;
    drivers: AnalystDriver[];
  };
  mrr: {
    current: number;
    previous: number;
    change: number;
    kinds: Record<string, number>;
    customers: {
      customerId: string;
      name: string | null;
      change: number;
      kinds: string[];
    }[];
  } | null;
  reasons: AnalystDriver[];
}

export interface AnalystNote {
  month: string;
  note: string;
  source: 'claude' | 'plain';
  model: string | null;
  facts: AnalystFacts;
  checked: number;
  unverified: string[];
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalystNotes {
  lastMonth: string;
  aiOn: boolean;
  notes: Omit<AnalystNote, 'facts'>[];
}

export const pulseAnalystKeys = {
  all: ['pulse-analyst'] as const,
  list: ['pulse-analyst', 'list'] as const,
  note: (month: string) => ['pulse-analyst', 'note', month] as const,
};

export function usePulseAnalystNotes() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseAnalystKeys.list,
    queryFn: () =>
      rawRequest<AnalystNotes>(fetcher, 'GET', '/api/pulse-analyst/notes'),
  });
}

export function usePulseAnalystNote(month: string | null) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseAnalystKeys.note(month ?? ''),
    enabled: !!month,
    queryFn: () =>
      rawRequest<{ note: AnalystNote | null }>(
        fetcher,
        'GET',
        `/api/pulse-analyst/notes/${month}`,
      ).then((r) => r.note),
  });
}

/** Write the note for a month (again). Claude can take up to a minute. */
export function useWritePulseAnalystNote() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (month: string) =>
      rawRequest<{ note: AnalystNote }>(
        fetcher,
        'POST',
        `/api/pulse-analyst/notes/${month}`,
      ).then((r) => r.note),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: pulseAnalystKeys.all }),
  });
}
