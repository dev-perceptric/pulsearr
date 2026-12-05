// PulseARR: Settings → Stripe. Connect Stripe (the PulseARR Stripe App, or a read-only restricted key), watch the
// history import, and disconnect.
import {
  Alert,
  Button,
  Callout,
  FormGroup,
  HTMLTable,
  InputGroup,
  Intent,
  ProgressBar,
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
import {
  PULSE_STRIPE_NONCE,
  PulseStripeStatus,
  pulseStripeError,
  usePulseStripeConnectUrl,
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
          <ConnectedCard status={data} />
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
