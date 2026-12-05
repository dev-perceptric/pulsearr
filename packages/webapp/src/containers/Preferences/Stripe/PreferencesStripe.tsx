// PulseARR: Settings → Stripe. Connect Stripe (the PulseARR Stripe App, or a read-only restricted key), watch the
// history import, and disconnect. B2: book Stripe activity into journals and check them against Stripe.
// B4: revenue recognition (deferred revenue journals).
import {
  Alert,
  Button,
  Callout,
  FormGroup,
  HTMLSelect,
  HTMLTable,
  InputGroup,
  Intent,
  ProgressBar,
  Switch,
  Tag,
} from '@blueprintjs/core';
import classNames from 'classnames';
import * as FF from 'fp-ts/function';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import type { WithDashboardActionsProps } from '@/containers/Dashboard/withDashboardActions';
import { AppToaster, Card } from '@/components';
import { CLASSES } from '@/constants/classes';
import { withDashboardActions } from '@/containers/Dashboard/withDashboardActions';
import { longMonth } from '@/containers/PulseMetrics/format';
import { useAccounts } from '@/hooks/query/accounts/queries';
import {
  usePulseRevRec,
  usePulseRevRecRun,
  usePulseRevRecSave,
} from '@/hooks/query/pulse-rev-rec';
import {
  PULSE_STRIPE_NONCE,
  PulseStripeBookRole,
  PulseStripeStatus,
  pulseStripeError,
  usePulseStripeBookNow,
  usePulseStripeBooks,
  usePulseStripeConnectUrl,
  usePulseStripeSaveBooks,
  usePulseStripeDisconnect,
  usePulseStripeSaveKey,
  usePulseStripeStatus,
} from '@/hooks/query/pulse-stripe';

const COUNT_LABELS: [string, string][] = [
  ['customers', 'Customers'],
  ['subscriptions', 'Subscriptions'],
  ['invoices', 'Invoices'],
  ['charges', 'Charges'],
  ['refunds', 'Refunds'],
  ['disputes', 'Disputes'],
  ['payouts', 'Payouts'],
  ['balanceTransactions', 'Balance transactions'],
];

const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString() : 'Not yet';

function ConnectCard({ status }: { status: PulseStripeStatus }) {
  const [key, setKey] = useState('');
  const connectUrl = usePulseStripeConnectUrl();
  const saveKey = usePulseStripeSaveKey();

  const connect = () =>
    connectUrl.mutate(undefined, {
      onSuccess: ({ url, nonce }) => {
        sessionStorage.setItem(PULSE_STRIPE_NONCE, nonce);
        window.location.assign(url);
      },
      onError: (e) =>
        AppToaster.show({
          message: pulseStripeError(e),
          intent: Intent.DANGER,
        }),
    });

  const submitKey = (e: React.FormEvent) => {
    e.preventDefault();
    saveKey.mutate(
      { key: key.trim() },
      {
        onSuccess: () => {
          setKey('');
          AppToaster.show({
            message: 'Stripe is connected. Your history is loading.',
            intent: Intent.SUCCESS,
          });
        },
        onError: (err) =>
          AppToaster.show({
            message: pulseStripeError(err),
            intent: Intent.DANGER,
          }),
      },
    );
  };

  return (
    <StripeCard>
      <h3>Connect Stripe</h3>
      <p className="muted">
        PulseARR reads your Stripe customers, subscriptions, invoices, charges,
        refunds, disputes, payouts and balance. It never changes anything in
        Stripe.
      </p>
      {status.appAvailable && (
        <>
          <Button
            intent={Intent.PRIMARY}
            large
            onClick={connect}
            loading={connectUrl.isPending}
          >
            Connect with Stripe
          </Button>
          <OrLine>Or use a restricted key</OrLine>
        </>
      )}
      <form onSubmit={submitKey}>
        <FormGroup
          label="Restricted key"
          labelFor="pulse-stripe-key"
          helperText="In Stripe, go to Developers → API keys → Create restricted key. Give it Read access and nothing else, then paste it here."
        >
          <InputGroup
            id="pulse-stripe-key"
            placeholder="rk_live_..."
            value={key}
            onChange={(e) => setKey(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
        </FormGroup>
        <Button
          type="submit"
          intent={status.appAvailable ? Intent.NONE : Intent.PRIMARY}
          loading={saveKey.isPending}
          disabled={!key.trim()}
        >
          Save key
        </Button>
      </form>
    </StripeCard>
  );
}

function ConnectedCard({ status }: { status: PulseStripeStatus }) {
  const [confirm, setConfirm] = useState(false);
  const disconnect = usePulseStripeDisconnect();
  const source = status.source!;
  const importing = source.status === 'importing';

  const onDisconnect = () =>
    disconnect.mutate(undefined, {
      onSuccess: () => {
        setConfirm(false);
        AppToaster.show({
          message: 'Stripe is disconnected and its data is deleted.',
          intent: Intent.SUCCESS,
        });
      },
      onError: (e) =>
        AppToaster.show({
          message: pulseStripeError(e),
          intent: Intent.DANGER,
        }),
    });

  return (
    <StripeCard>
      <Header>
        <div>
          <h3>{source.accountName || source.accountId}</h3>
          <div className="muted">
            {source.accountId} ·{' '}
            {source.kind === 'stripe_app' ? 'Stripe App' : 'Restricted key'}
          </div>
        </div>
        <div className="tags">
          <Tag
            minimal
            intent={source.livemode ? Intent.SUCCESS : Intent.WARNING}
          >
            {source.livemode ? 'Live mode' : 'Test mode'}
          </Tag>
          <Tag
            minimal
            intent={
              source.status === 'error'
                ? Intent.DANGER
                : importing
                  ? Intent.PRIMARY
                  : Intent.SUCCESS
            }
          >
            {source.status === 'error'
              ? 'Needs attention'
              : importing
                ? 'Importing'
                : 'Up to date'}
          </Tag>
        </div>
      </Header>

      {source.status === 'error' && (
        <Callout intent={Intent.DANGER} className="gap">
          {source.lastError || 'Stripe stopped answering.'} Disconnect, then
          connect again.
        </Callout>
      )}
      {source.status !== 'error' && source.lastError && (
        <Callout intent={Intent.WARNING} className="gap">
          {source.lastError}
        </Callout>
      )}

      {importing && (
        <div className="gap">
          <div className="muted">
            Loading your Stripe history: {source.import.done} of{' '}
            {source.import.total} parts done.
          </div>
          <ProgressBar
            intent={Intent.PRIMARY}
            value={
              source.import.total ? source.import.done / source.import.total : 0
            }
          />
        </div>
      )}

      <HTMLTable compact className="gap counts">
        <tbody>
          {COUNT_LABELS.map(([k, label]) => (
            <tr key={k}>
              <td>{label}</td>
              <td className="num">
                {(status.counts?.[k] ?? 0).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </HTMLTable>

      <div className="muted gap">
        Connected {when(source.connectedAt)} · Last checked{' '}
        {when(source.lastSyncedAt)} · Last Stripe event{' '}
        {when(source.lastEventAt)}
      </div>

      <Button intent={Intent.DANGER} minimal onClick={() => setConfirm(true)}>
        Disconnect Stripe
      </Button>
      <Alert
        isOpen={confirm}
        intent={Intent.DANGER}
        icon="trash"
        confirmButtonText="Disconnect and delete"
        cancelButtonText="Cancel"
        loading={disconnect.isPending}
        onConfirm={onDisconnect}
        onCancel={() => setConfirm(false)}
      >
        <p>
          This deletes every Stripe record PulseARR loaded. Nothing in Stripe
          changes. You can connect again later.
        </p>
      </Alert>
    </StripeCard>
  );
}

const BOOK_ROLES: {
  role: PulseStripeBookRole;
  label: string;
  types: string[];
}[] = [
  {
    role: 'clearing',
    label: 'Stripe balance (clearing)',
    types: ['other-current-asset', 'bank', 'cash'],
  },
  { role: 'revenue', label: 'Charges', types: ['income', 'other-income'] },
  {
    role: 'refunds',
    label: 'Refunds',
    types: ['income', 'other-income', 'expense', 'other-expense'],
  },
  {
    role: 'disputes',
    label: 'Disputes',
    types: ['income', 'other-income', 'expense', 'other-expense'],
  },
  {
    role: 'fees',
    label: 'Stripe fees',
    types: ['expense', 'other-expense', 'cost-of-goods-sold'],
  },
  {
    role: 'other',
    label: 'Other Stripe activity',
    types: ['expense', 'other-expense', 'income', 'other-income'],
  },
  { role: 'payout', label: 'Payouts go to', types: ['bank', 'cash'] },
];

const money = (n: number | null | undefined, currency: string) =>
  n == null
    ? '—'
    : n.toLocaleString(undefined, {
        style: 'currency',
        currency: currency.toUpperCase(),
      });

const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  BOOK_ROLES.map((r) => [r.role, r.label]),
);

/** B2: Stripe activity into the books. */
function BooksCard() {
  const { data, isLoading, error } = usePulseStripeBooks();
  const { data: accountList } = useAccounts();
  const save = usePulseStripeSaveBooks();
  const bookNow = usePulseStripeBookNow();
  const [from, setFrom] = useState<string>('');

  useEffect(() => setFrom(data?.from ?? ''), [data?.from]);

  if (isLoading) return <StripeCard>Loading…</StripeCard>;
  if (error || !data)
    return (
      <StripeCard>
        <Callout intent={Intent.DANGER}>{pulseStripeError(error)}</Callout>
      </StripeCard>
    );

  const accounts =
    (accountList as unknown as {
      id: number;
      name: string;
      code?: string;
      accountType: string;
    }[]) ?? [];
  const onError = (e: unknown) =>
    AppToaster.show({ message: pulseStripeError(e), intent: Intent.DANGER });
  const change = (body: Parameters<typeof save.mutate>[0]) =>
    save.mutate(body, { onError });
  const check = data.check;

  return (
    <StripeCard className="gap">
      <Header>
        <div>
          <h3>Stripe in your books</h3>
          <div className="muted">
            Each day of Stripe activity becomes one journal, and each payout
            another, through a Stripe clearing account. Payouts are matched to
            the deposit in your bank feed.
          </div>
        </div>
        <Switch
          large
          checked={!!data.enabled}
          disabled={save.isPending}
          label={data.enabled ? 'On' : 'Off'}
          onChange={(e) =>
            change({ enabled: (e.target as HTMLInputElement).checked })
          }
        />
      </Header>

      {data.problem && (
        <Callout intent={Intent.WARNING}>{data.problem}</Callout>
      )}
      {data.error && (
        <Callout intent={Intent.DANGER} className="gap">
          {data.error}
        </Callout>
      )}

      {data.enabled && (
        <>
          <FormGroup
            label="Book from"
            helperText="Leave empty to book all of your Stripe history."
            className="gap"
          >
            <InputGroup
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              onBlur={() =>
                from !== (data.from ?? '') && change({ from: from || null })
              }
            />
          </FormGroup>

          <HTMLTable compact className="gap counts">
            <tbody>
              {BOOK_ROLES.map(({ role, label, types }) => (
                <tr key={role}>
                  <td>{label}</td>
                  <td>
                    <HTMLSelect
                      fill
                      value={data.accounts?.[role] ?? ''}
                      disabled={save.isPending}
                      onChange={(e) =>
                        change({
                          accounts: { [role]: Number(e.target.value) || null },
                        })
                      }
                    >
                      {accounts
                        .filter(
                          (a) =>
                            types.includes(a.accountType) ||
                            a.id === data.accounts?.[role],
                        )
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.code ? `${a.code} · ${a.name}` : a.name}
                          </option>
                        ))}
                    </HTMLSelect>
                  </td>
                </tr>
              ))}
            </tbody>
          </HTMLTable>

          {check && (
            <>
              <h4>Check against Stripe</h4>
              <HTMLTable compact className="gap counts">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th className="num">Stripe</th>
                    <th className="num">Books</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {check.rows.map((r) => (
                    <tr key={r.role}>
                      <td>
                        {r.role
                          .split('+')
                          .map((x) => ROLE_LABELS[x] ?? x)
                          .join(', ')}
                      </td>
                      <td className="num">{money(r.stripe, check.currency)}</td>
                      <td className="num">{money(r.books, check.currency)}</td>
                      <td>
                        <Tag
                          minimal
                          intent={r.matches ? Intent.SUCCESS : Intent.WARNING}
                        >
                          {r.matches ? 'Matches' : 'Differs'}
                        </Tag>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td>Stripe balance now (Stripe, imported)</td>
                    <td className="num">
                      {money(check.balance.stripe, check.currency)}
                    </td>
                    <td className="num">
                      {money(check.balance.imported, check.currency)}
                    </td>
                    <td>
                      {check.balance.matches != null && (
                        <Tag
                          minimal
                          intent={
                            check.balance.matches
                              ? Intent.SUCCESS
                              : Intent.WARNING
                          }
                        >
                          {check.balance.matches ? 'Matches' : 'Differs'}
                        </Tag>
                      )}
                    </td>
                  </tr>
                </tbody>
              </HTMLTable>
            </>
          )}

          <div className="muted gap">Last booked {when(data.runAt)}</div>
          <Button
            intent={Intent.PRIMARY}
            loading={bookNow.isPending}
            onClick={() =>
              bookNow.mutate(undefined, {
                onSuccess: () =>
                  AppToaster.show({
                    message: 'Booking started. This takes a few seconds.',
                    intent: Intent.SUCCESS,
                  }),
                onError,
              })
            }
          >
            Book now
          </Button>
        </>
      )}
    </StripeCard>
  );
}

/** B4: annual and other prepaid plans earned month by month, through a Deferred Revenue account. */
function RevRecCard() {
  const { data, isLoading, error } = usePulseRevRec();
  const { data: accountList } = useAccounts();
  const save = usePulseRevRecSave();
  const run = usePulseRevRecRun();

  if (isLoading) return <StripeCard className="gap">Loading…</StripeCard>;
  if (error || !data)
    return (
      <StripeCard className="gap">
        <Callout intent={Intent.DANGER}>{pulseStripeError(error)}</Callout>
      </StripeCard>
    );

  const s = data.settings;
  const currency = data.summary.currency ?? 'usd';
  const accounts = (
    (accountList as unknown as {
      id: number;
      name: string;
      code?: string;
      accountType: string;
    }[]) ?? []
  ).filter(
    (a) =>
      a.accountType === 'other-current-liability' ||
      a.accountType === 'long-term-liability' ||
      a.id === s.deferredAccountId,
  );
  const onError = (e: unknown) =>
    AppToaster.show({ message: pulseStripeError(e), intent: Intent.DANGER });
  const check = s.check;

  return (
    <StripeCard className="gap">
      <Header>
        <div>
          <h3>Revenue recognition</h3>
          <div className="muted">
            When a customer pays for a year up front, the payment goes to
            Deferred Revenue. Each month, the part earned that month moves into
            revenue. Plan changes, refunds and cancellations are handled too.
          </div>
        </div>
        <Switch
          large
          checked={!!s.enabled}
          disabled={save.isPending || (!s.enabled && !s.booksEnabled)}
          label={s.enabled ? 'On' : 'Off'}
          onChange={(e) =>
            save.mutate(
              { enabled: (e.target as HTMLInputElement).checked },
              { onError },
            )
          }
        />
      </Header>

      {!s.booksEnabled && (
        <Callout intent={Intent.PRIMARY}>
          Turn on Stripe in your books first. Revenue recognition moves revenue
          out of the accounts those journals use.
        </Callout>
      )}
      {s.error && (
        <Callout intent={Intent.WARNING} className="gap">
          {s.error}
        </Callout>
      )}

      {s.enabled && (
        <>
          <FormGroup
            label="Deferred revenue account"
            helperText="A liability account. PulseARR made one for you."
            className="gap"
          >
            <HTMLSelect
              fill
              value={s.deferredAccountId ?? ''}
              disabled={save.isPending}
              onChange={(e) =>
                save.mutate(
                  { deferred_account_id: Number(e.target.value) || null },
                  { onError },
                )
              }
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code ? `${a.code} · ${a.name}` : a.name}
                </option>
              ))}
            </HTMLSelect>
          </FormGroup>

          <HTMLTable compact className="gap counts">
            <tbody>
              <tr>
                <td>Deferred revenue now</td>
                <td className="num">
                  {money(data.summary.deferred, currency)}
                </td>
              </tr>
              <tr>
                <td>Customer credit now</td>
                <td className="num">{money(data.summary.credit, currency)}</td>
              </tr>
              {check && (
                <tr>
                  <td>
                    Owed to customers at the end of {longMonth(check.month)},
                    against the books
                  </td>
                  <td className="num">
                    {money(check.owed, currency)} ·{' '}
                    {money(check.inBooks, currency)}{' '}
                    <Tag
                      minimal
                      intent={check.matches ? Intent.SUCCESS : Intent.WARNING}
                    >
                      {check.matches ? 'Matches' : 'Differs'}
                    </Tag>
                  </td>
                </tr>
              )}
            </tbody>
          </HTMLTable>

          <div className="muted gap">
            Journals cover each month once it ends. Last posted{' '}
            {when(s.postedAt)}.
          </div>
          <Button
            intent={Intent.PRIMARY}
            loading={run.isPending}
            onClick={() =>
              run.mutate(undefined, {
                onSuccess: () =>
                  AppToaster.show({
                    message: 'Started. This takes a few seconds.',
                    intent: Intent.SUCCESS,
                  }),
                onError,
              })
            }
          >
            Update now
          </Button>
        </>
      )}
    </StripeCard>
  );
}

function PreferencesStripePage({
  changePreferencesPageTitle,
}: Pick<WithDashboardActionsProps, 'changePreferencesPageTitle'>) {
  const { data, isLoading, error } = usePulseStripeStatus();

  useEffect(() => {
    changePreferencesPageTitle('Stripe');
  }, [changePreferencesPageTitle]);

  return (
    <div className={classNames(CLASSES.PREFERENCES_PAGE_INSIDE_CONTENT)}>
      {isLoading && <StripeCard>Loading…</StripeCard>}
      {error && (
        <StripeCard>
          <Callout intent={Intent.DANGER}>{pulseStripeError(error)}</Callout>
        </StripeCard>
      )}
      {data &&
        (data.connected ? (
          <>
            <ConnectedCard status={data} />
            {data.source?.status !== 'importing' && (
              <>
                <BooksCard />
                <RevRecCard />
              </>
            )}
          </>
        ) : (
          <ConnectCard status={data} />
        ))}
    </div>
  );
}

const StripeCard = styled(Card)`
  max-width: 720px;
  padding: 24px;
  h3 {
    margin: 0 0 6px;
  }
  .muted {
    color: var(--color-muted-text, #738091);
    margin-bottom: 14px;
  }
  .gap {
    margin: 14px 0;
  }
  .counts {
    width: 100%;
  }
  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  .tags {
    display: flex;
    gap: 6px;
  }
`;

const OrLine = styled.div`
  margin: 20px 0 12px;
  color: var(--color-muted-text, #738091);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
`;

export const PreferencesStripe = FF.pipe(
  PreferencesStripePage,
  withDashboardActions,
);
