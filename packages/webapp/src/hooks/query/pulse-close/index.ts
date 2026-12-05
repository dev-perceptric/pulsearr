// PulseARR B6: month-end close (server: modules/PulseClose). A checklist of automatic checks; when they all pass, one
// click locks the month. The fetcher turns the server's snake_case keys into camelCase.
import { rawRequest } from '@bigcapital/sdk-ts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiFetcher } from '../../useRequest';

export type CloseCheckStatus = 'pass' | 'fail' | 'skip';

export interface CloseCheckItem {
  kind: 'bank_line' | 'account' | 'expense' | 'bank_transaction';
  id: number;
  date?: string | null;
  amount?: number | null;
  text: string;
  detail?: string | null;
  href?: string | null;
  modelRef?: 'Expense' | 'BankTransaction';
}

export interface CloseCheck {
  id:
    | 'unlabeled'
    | 'reconciled'
    | 'receipts'
    | 'stripe_clearing'
    | 'revenue_recognition'
    | 'balances';
  title: string;
  status: CloseCheckStatus;
  summary: string;
  count: number;
  items: CloseCheckItem[];
  fix?: { label: string; href: string } | null;
}

export interface CloseLock {
  enabled: boolean;
  lockToDate: string | null;
}

export interface CloseOverview {
  today: string;
  lock: CloseLock;
  months: {
    month: string;
    name: string;
    end: string;
    ended: boolean;
    locked: boolean;
    closedAt: string | null;
    reopenedAt: string | null;
  }[];
  suggested: string;
}

export interface CloseMonth {
  month: string;
  name: string;
  start: string;
  end: string;
  today: string;
  currency: string;
  ended: boolean;
  locked: boolean;
  lock: CloseLock;
  checks: CloseCheck[];
  passed: boolean;
  canLock: boolean;
  canReopen: boolean;
  closedAt: string | null;
  closedBy: number | null;
  reopenedAt: string | null;
  whyNot: string | null;
}

export const pulseCloseKeys = {
  all: ['pulse-close'] as const,
  overview: ['pulse-close', 'overview'] as const,
  month: (month: string) => ['pulse-close', 'month', month] as const,
};

export function usePulseClose() {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseCloseKeys.overview,
    queryFn: () =>
      rawRequest<CloseOverview>(fetcher, 'GET', '/api/pulse-close'),
  });
}

export function usePulseCloseMonth(month: string | null) {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  return useQuery({
    queryKey: pulseCloseKeys.month(month ?? ''),
    enabled: !!month,
    queryFn: () =>
      rawRequest<CloseMonth>(fetcher, 'GET', `/api/pulse-close/${month}`),
  });
}

/** Locking or opening a month changes what can be edited everywhere: refresh it all. */
function useCloseAction(action: 'lock' | 'reopen') {
  const fetcher = useApiFetcher({ enableCamelCaseTransform: true });
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (month: string) =>
      rawRequest<CloseMonth>(
        fetcher,
        'POST',
        `/api/pulse-close/${month}/${action}`,
      ),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export const usePulseCloseLock = () => useCloseAction('lock');
export const usePulseCloseReopen = () => useCloseAction('reopen');

/** Links an uploaded file (by its key) to an expense or a bank transaction. */
export function useLinkReceipt() {
  const fetcher = useApiFetcher();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      key: string;
      modelRef: 'Expense' | 'BankTransaction';
      modelId: number;
    }) =>
      rawRequest(fetcher, 'POST', `/api/attachments/${body.key}/link`, {
        model_ref: body.modelRef,
        model_id: body.modelId,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: pulseCloseKeys.all }),
  });
}
