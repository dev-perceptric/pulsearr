// PulseARR B7: the monthly "what changed" note. Why profit, burn and MRR moved, with the top three reasons. The numbers
// come from queries on the books and Stripe; Claude writes them up, and every number in the note is checked.
import {
  Button,
  Callout,
  HTMLSelect,
  HTMLTable,
  Icon,
  Intent,
  Spinner,
  Tag,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React, { useState } from 'react';
import { AiMarkdown } from '../AiAssistant/AiMarkdown';
import { addMonths, longMonth, money } from '../PulseMetrics/format';
import mstyles from '../PulseMetrics/PulseMetrics.module.scss';
import styles from './WhatChanged.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import {
  AnalystDriver,
  AnalystFacts,
  AnalystNote,
  usePulseAnalystNote,
  usePulseAnalystNotes,
  useWritePulseAnalystNote,
} from '@/hooks/query/pulse-analyst';

const MONTHS_LISTED = 12;

function errorText(e: unknown): string {
  const any = e as {
    response?: { data?: { message?: string; errors?: { message?: string }[] } };
    message?: string;
  };
  return (
    any?.response?.data?.message ||
    any?.response?.data?.errors?.[0]?.message ||
    any?.message ||
    'Something went wrong.'
  );
}

/** +$1,800 or −$200. */
const signed = (v: number, currency: string) =>
  `${v > 0 ? '+' : v < 0 ? '−' : ''}${money(Math.abs(v), currency)}`;

function Change({
  value,
  currency,
  up,
}: {
  value: number;
  currency: string;
  /** Whether a rise is good news. */
  up: boolean;
}) {
  const rose = value > 0;
  const good = value === 0 ? null : rose === up;
  return (
    <span
      className={classNames(styles.change, {
        [styles.good]: good === true,
        [styles.bad]: good === false,
      })}
    >
      {signed(value, currency)}
    </span>
  );
}

function Tile({
  label,
  current,
  previous,
  change,
  currency,
  up,
  hint,
}: {
  label: string;
  current: number;
  previous: number;
  change: number;
  currency: string;
  up: boolean;
  hint?: string;
}) {
  return (
    <div className={mstyles.tile}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue}>{money(current, currency)}</div>
      <div className={styles.tileFoot}>
        <Change value={change} currency={currency} up={up} />
        <span className={mstyles.note}>from {money(previous, currency)}</span>
      </div>
      {hint ? <div className={styles.hint}>{hint}</div> : null}
    </div>
  );
}

function Drivers({
  title,
  rows,
  currency,
  up,
}: {
  title: string;
  rows: AnalystDriver[];
  currency: string;
  up: boolean;
}) {
  if (!rows.length) return null;
  return (
    <div className={mstyles.card}>
      <div className={styles.cardTitle}>{title}</div>
      <HTMLTable compact className={styles.table}>
        <thead>
          <tr>
            <th>What</th>
            <th className={styles.num}>Last month</th>
            <th className={styles.num}>This month</th>
            <th className={styles.num}>Effect</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.metric}:${r.label}`}>
              <td>{r.label}</td>
              <td className={styles.num}>
                {money(Math.abs(r.previous), currency)}
              </td>
              <td className={styles.num}>
                {money(Math.abs(r.current), currency)}
              </td>
              <td className={styles.num}>
                <Change value={r.change} currency={currency} up={up} />
              </td>
            </tr>
          ))}
        </tbody>
      </HTMLTable>
    </div>
  );
}

function Facts({ facts }: { facts: AnalystFacts }) {
  const c = facts.currency;
  return (
    <>
      <div className={styles.tiles}>
        <Tile
          label="Profit"
          current={facts.profit.current}
          previous={facts.profit.previous}
          change={facts.profit.change}
          currency={c}
          up
          hint={`Revenue ${money(facts.profit.revenue.current, c)}, costs ${money(facts.profit.costs.current, c)}`}
        />
        <Tile
          label="Net burn"
          current={facts.burn.current}
          previous={facts.burn.previous}
          change={facts.burn.change}
          currency={c}
          up={false}
          hint={`Cash out minus cash in. Cash at month end: ${money(facts.burn.cashAtEnd, c)}`}
        />
        {facts.mrr ? (
          <Tile
            label="MRR"
            current={facts.mrr.current}
            previous={facts.mrr.previous}
            change={facts.mrr.change}
            currency={c}
            up
            hint="At the end of the month"
          />
        ) : null}
      </div>
      <div className={styles.grid}>
        <Drivers
          title="What moved profit"
          rows={facts.profit.drivers}
          currency={c}
          up
        />
        <Drivers
          title="What moved cash"
          rows={facts.burn.drivers}
          currency={c}
          up
        />
        {facts.mrr && facts.mrr.customers.length ? (
          <div className={mstyles.card}>
            <div className={styles.cardTitle}>Customers who moved MRR most</div>
            <HTMLTable compact className={styles.table}>
              <tbody>
                {facts.mrr.customers.map((m) => (
                  <tr key={m.customerId}>
                    <td>{m.name || m.customerId}</td>
                    <td className={styles.num}>
                      <Change value={m.change} currency={c} up />
                    </td>
                  </tr>
                ))}
              </tbody>
            </HTMLTable>
          </div>
        ) : null}
      </div>
    </>
  );
}

function Source({ note }: { note: AnalystNote }) {
  if (note.source === 'claude')
    return (
      <div className={classNames(styles.source, styles.good)}>
        <Icon icon="tick-circle" size={12} />
        Written by Claude. All {note.checked} numbers match your books.
      </div>
    );
  return (
    <div className={styles.source}>
      <Icon icon="calculator" size={12} />
      Written from the numbers alone.
    </div>
  );
}

function NoteView({ month }: { month: string }) {
  const { data: note, isLoading, isError } = usePulseAnalystNote(month);
  const write = useWritePulseAnalystNote();

  if (isLoading) return <Spinner size={24} />;
  if (isError)
    return (
      <Callout intent={Intent.WARNING}>
        The note could not load. Refresh the page to try again.
      </Callout>
    );
  return (
    <>
      {write.isError ? (
        <Callout intent={Intent.DANGER} className={styles.callout}>
          {errorText(write.error)}
        </Callout>
      ) : null}
      {!note ? (
        <div className={styles.empty}>
          <p>There is no note for {longMonth(month)} yet.</p>
          <Button
            intent={Intent.PRIMARY}
            text="Write it now"
            loading={write.isPending}
            onClick={() => write.mutate(month)}
          />
        </div>
      ) : (
        <>
          <div className={classNames(mstyles.card, styles.noteCard)}>
            <div className={styles.noteHead}>
              <span className={styles.cardTitle}>
                What changed in {longMonth(month)}
              </span>
              <span className={mstyles.spacer} />
              <Button
                small
                minimal
                icon="refresh"
                text="Write again"
                loading={write.isPending}
                onClick={() => write.mutate(month)}
              />
            </div>
            <AiMarkdown>{note.note}</AiMarkdown>
            <Source note={note} />
            {note.error ? (
              <div className={styles.hint}>{note.error}</div>
            ) : null}
          </div>
          <Facts facts={note.facts} />
          <div className={mstyles.note}>
            Compared with {longMonth(note.facts.previousMonth)}.{' '}
            {note.facts.basis === 'cash'
              ? 'Profit is on the cash basis.'
              : 'Profit is on the accrual basis.'}{' '}
            Ask the AI assistant to dig into any of these numbers.
          </div>
        </>
      )}
    </>
  );
}

export function WhatChanged() {
  const { data, isLoading, isError } = usePulseAnalystNotes();
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? data?.lastMonth ?? null;
  const written = new Set((data?.notes ?? []).map((n) => n.month));

  return (
    <DashboardInsider name="what-changed">
      <div className={classNames(mstyles.root, mstyles.page)}>
        {isLoading ? (
          <Spinner size={24} />
        ) : isError || !data ? (
          <Callout intent={Intent.WARNING}>
            What changed could not load. Refresh the page to try again.
          </Callout>
        ) : (
          <>
            <div className={styles.header}>
              <HTMLSelect
                value={month ?? ''}
                onChange={(e) => setPicked(e.target.value)}
                options={Array.from({ length: MONTHS_LISTED }, (_, i) =>
                  addMonths(data.lastMonth, -i),
                ).map((m) => ({
                  value: m,
                  label: `${longMonth(m)}${written.has(m) ? '' : ' · no note yet'}`,
                }))}
              />
              <span className={mstyles.spacer} />
              {!data.aiOn ? (
                <Tag minimal>AI is off: notes are written from the numbers</Tag>
              ) : (
                <span className={mstyles.note}>
                  A new note is written on the 2nd of each month.
                </span>
              )}
            </div>
            {month && <NoteView month={month} />}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
