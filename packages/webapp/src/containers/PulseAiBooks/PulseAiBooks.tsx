// PulseARR B5: AI bookkeeping. The bank rules run first; Claude labels the lines they miss. Lines it is sure about are
// labeled on their own (and can be undone); the rest wait here for review. Two corrections of the same kind of line
// offer a bank rule.
import {
  Button,
  Callout,
  Checkbox,
  HTMLSelect,
  HTMLTable,
  Intent,
  NonIdealState,
  Spinner,
  Switch,
  Tab,
  Tabs,
  Tag,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React, { useMemo, useState } from 'react';
import { money, niceDay } from '../PulseMetrics/format';
import mstyles from '../PulseMetrics/PulseMetrics.module.scss';
import styles from './PulseAiBooks.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import { useAccounts } from '@/hooks/query/accounts';
import {
  PulseAiLine,
  PulseAiRuleOffer,
  usePulseAiAccept,
  usePulseAiBooks,
  usePulseAiLabel,
  usePulseAiLabeled,
  usePulseAiOfferAnswer,
  usePulseAiReview,
  usePulseAiRuleOffers,
  usePulseAiRun,
  usePulseAiSave,
  usePulseAiUndo,
} from '@/hooks/query/pulse-ai-books';

interface ChartAccount {
  id: number;
  name: string;
  code?: string;
  accountType: string;
}

/** Account types a line can be labeled to, by direction (the same as the server's lib/accounts.ts). */
const TYPES = {
  out: [
    'expense',
    'other-expense',
    'cost-of-goods-sold',
    'equity',
    'bank',
    'cash',
    'credit-card',
  ],
  in: ['income', 'other-income', 'equity', 'bank', 'cash', 'credit-card'],
};

const BARS = [0.8, 0.85, 0.9, 0.95];

const pct = (v: number) => `${Math.round(v * 100)}%`;

const when = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '–';

function errorText(e: unknown): string {
  const any = e as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return (
    any?.response?.data?.message || any?.message || 'Something went wrong.'
  );
}

function SettingsCard() {
  const { data } = usePulseAiBooks();
  const save = usePulseAiSave();
  const run = usePulseAiRun();
  if (!data) return null;
  const s = data.settings;
  const last = data.lastRun;
  return (
    <div className={styles.card}>
      <div className={styles.cardRow}>
        <Switch
          large
          checked={s.enabled}
          disabled={save.isPending}
          label="Label new bank lines with AI"
          onChange={(e) =>
            save.mutate({ enabled: (e.target as HTMLInputElement).checked })
          }
          className={styles.switch}
        />
        <span className={mstyles.spacer} />
        <Button
          icon="refresh"
          text="Run now"
          disabled={!s.enabled || !data.ready}
          loading={run.isPending}
          onClick={() => run.mutate()}
        />
      </div>
      <div className={styles.cardRow}>
        <Switch
          checked={s.autoLabel}
          disabled={!s.enabled || save.isPending}
          label="Label on its own when it is at least"
          onChange={(e) =>
            save.mutate({ auto_label: (e.target as HTMLInputElement).checked })
          }
          className={styles.switch}
        />
        <HTMLSelect
          value={String(s.threshold)}
          disabled={!s.enabled || !s.autoLabel || save.isPending}
          onChange={(e) => save.mutate({ threshold: Number(e.target.value) })}
          options={[...new Set([...BARS, s.threshold].map((b) => Number(b)))]
            .sort()
            .map((b) => ({ value: String(b), label: `${pct(b)} sure` }))}
        />
        <span className={mstyles.note}>
          Everything below that waits for you here. You can undo any line.
        </span>
      </div>
      {!data.ready && (
        <Callout intent={Intent.WARNING} className={styles.callout}>
          The server has no Anthropic API key yet. Add ANTHROPIC_API_KEY to the
          server settings, then come back.
        </Callout>
      )}
      {s.lastError && (
        <Callout intent={Intent.WARNING} className={styles.callout}>
          The last run had a problem: {s.lastError}
        </Callout>
      )}
      {save.isError && (
        <Callout intent={Intent.DANGER} className={styles.callout}>
          {errorText(save.error)}
        </Callout>
      )}
      {run.isSuccess && (
        <div className={mstyles.note}>
          Running. New labels show up here in a minute.
        </div>
      )}
      {last && (
        <div className={mstyles.note}>
          Last run {when(last.finishedAt || last.startedAt)}: {last.lines}{' '}
          {last.lines === 1 ? 'line' : 'lines'}, {last.auto} labeled on their
          own, {last.review} for review
          {last.failed ? `, ${last.failed} could not be labeled` : ''}. Model:{' '}
          {data.model}.
        </div>
      )}
    </div>
  );
}

function RuleOffers() {
  const { data } = usePulseAiRuleOffers();
  const answer = usePulseAiOfferAnswer();
  const offers = data?.offers ?? [];
  if (!offers.length) return null;
  return (
    <div className={styles.offers}>
      {offers.map((o: PulseAiRuleOffer) => (
        <Callout
          key={o.id}
          intent={Intent.PRIMARY}
          icon="lightbulb"
          className={styles.offer}
        >
          <div className={styles.offerText}>
            You moved lines with “{o.lineKey}” to{' '}
            <b>{o.account.name ?? `account ${o.account.id}`}</b> {o.examples}{' '}
            times. Make a bank rule so these are labeled the same way from now
            on?
          </div>
          <Button
            intent={Intent.PRIMARY}
            text="Make the rule"
            loading={answer.isPending}
            onClick={() => answer.mutate({ id: o.id, accept: true })}
          />
          <Button
            minimal
            text="No thanks"
            disabled={answer.isPending}
            onClick={() => answer.mutate({ id: o.id, accept: false })}
          />
        </Callout>
      ))}
      {answer.isError && (
        <Callout intent={Intent.DANGER}>{errorText(answer.error)}</Callout>
      )}
    </div>
  );
}

function Amount({ line }: { line: PulseAiLine }) {
  return (
    <span className={line.amount > 0 ? styles.moneyIn : undefined}>
      {money(line.amount, line.currencyCode || 'usd')}
    </span>
  );
}

function What({ line }: { line: PulseAiLine }) {
  return (
    <>
      <div>{line.description || line.payee || '–'}</div>
      {line.payee && line.description && (
        <div className={mstyles.sub}>{line.payee}</div>
      )}
    </>
  );
}

function ReviewTable({ accounts }: { accounts: ChartAccount[] }) {
  const { data, isLoading, isError } = usePulseAiReview();
  const accept = usePulseAiAccept();
  const label = usePulseAiLabel();
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [chosen, setChosen] = useState<Record<number, number>>({});
  const lines = data?.lines ?? [];

  const optionsFor = (line: PulseAiLine) => {
    const types = line.amount > 0 ? TYPES.in : TYPES.out;
    return accounts
      .filter(
        (a) => types.includes(a.accountType) && a.id !== line.bankAccount.id,
      )
      .map((a) => ({
        value: String(a.id),
        label: a.code ? `${a.code} · ${a.name}` : a.name,
      }));
  };

  if (isLoading) return <Spinner size={24} />;
  if (isError)
    return (
      <Callout intent={Intent.WARNING}>
        The review list could not load. Refresh the page to try again.
      </Callout>
    );
  if (!lines.length)
    return (
      <NonIdealState
        icon="tick-circle"
        title="Nothing to review"
        description="New bank lines show up here when the AI is not sure about them."
      />
    );

  const withSuggestion = lines.filter((l) => l.account);
  const all =
    withSuggestion.length > 0 && picked.size === withSuggestion.length;
  const toggle = (id: number) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <div className={mstyles.toolbar}>
        <Button
          intent={Intent.PRIMARY}
          icon="tick"
          text={`Accept ${picked.size || ''} selected`.replace('  ', ' ')}
          disabled={!picked.size}
          loading={accept.isPending}
          onClick={() =>
            accept.mutate([...picked], {
              onSuccess: () => setPicked(new Set()),
            })
          }
        />
        {accept.data?.results.some((r) => !r.ok) && (
          <span className={mstyles.note}>
            {accept.data.results.filter((r) => !r.ok).length} could not be
            accepted.
          </span>
        )}
        {label.isError && (
          <span className={styles.error}>{errorText(label.error)}</span>
        )}
      </div>
      <HTMLTable striped compact className={mstyles.table}>
        <thead>
          <tr>
            <th className={styles.check}>
              <Checkbox
                checked={all}
                indeterminate={picked.size > 0 && !all}
                onChange={() =>
                  setPicked(
                    all ? new Set() : new Set(withSuggestion.map((l) => l.id)),
                  )
                }
                aria-label="Select all"
              />
            </th>
            <th>Date</th>
            <th>Bank line</th>
            <th className={mstyles.num}>Amount</th>
            <th>Account</th>
            <th className={mstyles.num}>Sure</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => {
            const options = optionsFor(line);
            const value = chosen[line.id] ?? line.account?.id;
            return (
              <tr key={line.id}>
                <td className={styles.check}>
                  <Checkbox
                    checked={picked.has(line.id)}
                    disabled={!line.account}
                    onChange={() => toggle(line.id)}
                    aria-label="Select"
                  />
                </td>
                <td className={styles.nowrap}>{niceDay(line.date)}</td>
                <td>
                  <What line={line} />
                  <div className={mstyles.sub}>
                    {line.bankAccount.name}
                    {line.vendor ? ` · ${line.vendor}` : ''}
                    {line.status === 'undone' ? ' · undone' : ''}
                  </div>
                </td>
                <td className={mstyles.num}>
                  <Amount line={line} />
                </td>
                <td>
                  <HTMLSelect
                    value={value ? String(value) : ''}
                    onChange={(e) =>
                      setChosen((c) => ({
                        ...c,
                        [line.id]: Number(e.target.value),
                      }))
                    }
                    options={[
                      ...(value
                        ? []
                        : [{ value: '', label: 'Pick an account' }]),
                      ...options,
                    ]}
                    className={styles.accountSelect}
                  />
                  {line.note && <div className={mstyles.sub}>{line.note}</div>}
                </td>
                <td className={mstyles.num}>
                  {line.account ? (
                    <Tag
                      minimal
                      intent={
                        line.confidence >= 0.7 ? Intent.SUCCESS : Intent.NONE
                      }
                    >
                      {pct(line.confidence)}
                    </Tag>
                  ) : (
                    '–'
                  )}
                </td>
                <td className={styles.nowrap}>
                  <Button
                    small
                    intent={Intent.PRIMARY}
                    outlined
                    text={
                      value && value !== line.account?.id ? 'Save' : 'Accept'
                    }
                    disabled={!value}
                    loading={label.isPending && label.variables?.id === line.id}
                    onClick={() =>
                      value && label.mutate({ id: line.id, accountId: value })
                    }
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </HTMLTable>
    </>
  );
}

const HOW: Record<string, string> = {
  auto: 'Labeled by AI',
  accepted: 'You accepted',
  corrected: 'You changed it',
};

function LabeledTable() {
  const { data, isLoading } = usePulseAiLabeled();
  const undo = usePulseAiUndo();
  const lines = data?.lines ?? [];
  if (isLoading) return <Spinner size={24} />;
  if (!lines.length)
    return (
      <NonIdealState
        icon="history"
        title="Nothing labeled yet"
        description="Lines labeled here show up in this list. You can undo any of them."
      />
    );
  return (
    <>
      {undo.isError && (
        <Callout intent={Intent.DANGER} className={styles.callout}>
          {errorText(undo.error)}
        </Callout>
      )}
      <HTMLTable striped compact className={mstyles.table}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Bank line</th>
            <th className={mstyles.num}>Amount</th>
            <th>Account</th>
            <th>How</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.id}>
              <td className={styles.nowrap}>{niceDay(line.date)}</td>
              <td>
                <What line={line} />
                <div className={mstyles.sub}>{line.bankAccount.name}</div>
              </td>
              <td className={mstyles.num}>
                <Amount line={line} />
              </td>
              <td>{(line.finalAccount ?? line.account)?.name ?? '–'}</td>
              <td>
                {HOW[line.status] ?? line.status}
                {line.status === 'auto' && (
                  <span className={mstyles.sub}>
                    {' '}
                    · {pct(line.confidence)} sure
                  </span>
                )}
              </td>
              <td>
                <Button
                  small
                  minimal
                  icon="undo"
                  text="Undo"
                  loading={undo.isPending && undo.variables === line.id}
                  onClick={() => undo.mutate(line.id)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </HTMLTable>
    </>
  );
}

export function PulseAiBooks() {
  const { data, isLoading, isError } = usePulseAiBooks();
  const { data: accountList } = useAccounts();
  const [tab, setTab] = useState<'review' | 'labeled'>('review');
  const accounts = useMemo(
    () => (accountList as unknown as ChartAccount[]) ?? [],
    [accountList],
  );

  return (
    <DashboardInsider name="ai-bookkeeping">
      <div className={classNames(mstyles.root, mstyles.page)}>
        {isLoading ? (
          <Spinner size={24} />
        ) : isError || !data ? (
          <Callout intent={Intent.WARNING}>
            AI bookkeeping could not load. Refresh the page to try again.
          </Callout>
        ) : (
          <>
            <SettingsCard />
            <RuleOffers />
            {!data.settings.enabled && !data.counts.review ? (
              <NonIdealState
                icon="predictive-analysis"
                title="AI bookkeeping is off"
                description="Turn it on above. Your bank rules still run first. The AI labels the lines they miss, and you check the ones it is not sure about."
              />
            ) : (
              <Tabs
                id="ai-books-tabs"
                selectedTabId={tab}
                onChange={(t) => setTab(t as 'review' | 'labeled')}
                renderActiveTabPanelOnly
              >
                <Tab
                  id="review"
                  title={`To review (${data.counts.review})`}
                  panel={<ReviewTable accounts={accounts} />}
                />
                <Tab id="labeled" title="Labeled" panel={<LabeledTable />} />
              </Tabs>
            )}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
