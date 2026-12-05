// PulseARR B3: the SaaS metrics at the top of the homepage, next to cash, burn and runway from the books.
import {
  Button,
  Callout,
  HTMLSelect,
  HTMLTable,
  Icon,
  Intent,
  Spinner,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MovementsChart, MrrChart } from './charts';
import {
  PERIODS,
  PeriodId,
  count,
  money,
  months,
  niceMonthYear,
  percent,
  periodWindow,
} from './format';
import styles from './PulseMetrics.module.scss';
import {
  PulseMetricId,
  PulseMetricValue,
  PulseMetricsOverview,
  usePulseMetrics,
} from '@/hooks/query/pulse-metrics';

type Kind = 'money' | 'count' | 'rate';

const TILES: {
  id: PulseMetricId;
  label: string;
  kind: Kind;
  /** Whether a rise is good news. */
  up: boolean;
}[] = [
  { id: 'mrr', label: 'MRR', kind: 'money', up: true },
  { id: 'arr', label: 'ARR', kind: 'money', up: true },
  { id: 'netNewMrr', label: 'Net new MRR', kind: 'money', up: true },
  { id: 'activeCustomers', label: 'Paying customers', kind: 'count', up: true },
  { id: 'arpu', label: 'ARPU', kind: 'money', up: true },
  { id: 'customerChurnRate', label: 'Customer churn', kind: 'rate', up: false },
  { id: 'revenueChurnRate', label: 'Revenue churn', kind: 'rate', up: false },
  { id: 'nrr', label: 'Net revenue retention', kind: 'rate', up: true },
  { id: 'ltv', label: 'LTV', kind: 'money', up: true },
];

const MOVEMENTS: { id: PulseMetricId; label: string; up: boolean }[] = [
  { id: 'newMrr', label: 'New', up: true },
  { id: 'expansionMrr', label: 'Expansion', up: true },
  { id: 'reactivationMrr', label: 'Reactivation', up: true },
  { id: 'contractionMrr', label: 'Contraction', up: false },
  { id: 'churnedMrr', label: 'Churn', up: false },
];

function show(v: number | null, kind: Kind, currency: string) {
  return kind === 'money'
    ? money(v, currency)
    : kind === 'rate'
      ? percent(v)
      : count(v);
}

/** "▲ 12.5% from $4,000" (rates move in points). Green when the move is good news. */
function Change({
  m,
  kind,
  up,
  currency,
}: {
  m: PulseMetricValue;
  kind: Kind;
  up: boolean;
  currency: string;
}) {
  if (m.value == null || m.previous == null)
    return (
      <div className={styles.tileChange}>No earlier period to compare</div>
    );
  const diff = m.value - m.previous;
  if (Math.abs(diff) < 1e-9)
    return (
      <div className={styles.tileChange}>
        Same as before ({show(m.previous, kind, currency)})
      </div>
    );
  const rose = diff > 0;
  const good = rose === up;
  const size =
    kind === 'rate'
      ? `${Math.abs(diff * 100).toFixed(1)} pts`
      : m.previous !== 0
        ? `${Math.abs((diff / Math.abs(m.previous)) * 100).toFixed(1)}%`
        : show(Math.abs(diff), kind, currency);
  return (
    <div className={styles.tileChange}>
      <span className={good ? styles.good : styles.bad}>
        <Icon icon={rose ? 'arrow-up' : 'arrow-down'} size={11} /> {size}
      </span>{' '}
      from {show(m.previous, kind, currency)}
    </div>
  );
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className={styles.tile}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue}>{value}</div>
      {children}
    </div>
  );
}

function CashTiles({ data }: { data: PulseMetricsOverview }) {
  const { cash, currency } = data;
  return (
    <>
      <div className={styles.groupLabel}>From your books</div>
      <div className={styles.tiles}>
        <Tile label="Cash in bank" value={money(cash.cash, currency)}>
          <div className={styles.tileChange}>Bank and cash accounts today</div>
        </Tile>
        <Tile
          label="Monthly burn"
          value={cash.burn == null ? 'Not burning' : money(cash.burn, currency)}
        >
          <div className={styles.tileChange}>
            Average drop in cash over the last 3 months
          </div>
        </Tile>
        <Tile
          label="Runway"
          value={
            cash.runwayMonths == null ? 'No limit' : months(cash.runwayMonths)
          }
        >
          <div className={styles.tileChange}>
            {cash.runwayMonths == null
              ? 'Cash did not go down'
              : 'Cash in bank divided by monthly burn'}
          </div>
        </Tile>
      </div>
    </>
  );
}

function SeriesTable({ data }: { data: PulseMetricsOverview }) {
  const cur = data.currency;
  return (
    <HTMLTable compact striped className={styles.table}>
      <thead>
        <tr>
          <th>Month</th>
          <th className={styles.num}>MRR</th>
          <th className={styles.num}>New</th>
          <th className={styles.num}>Expansion</th>
          <th className={styles.num}>Reactivation</th>
          <th className={styles.num}>Contraction</th>
          <th className={styles.num}>Churn</th>
          <th className={styles.num}>Customers</th>
        </tr>
      </thead>
      <tbody>
        {(data.series ?? []).map((s) => (
          <tr key={s.period}>
            <td>{niceMonthYear(s.period)}</td>
            <td className={styles.num}>{money(s.mrr, cur)}</td>
            <td className={styles.num}>{money(s.newMrr, cur)}</td>
            <td className={styles.num}>{money(s.expansionMrr, cur)}</td>
            <td className={styles.num}>{money(s.reactivationMrr, cur)}</td>
            <td className={styles.num}>{money(-s.contractionMrr, cur)}</td>
            <td className={styles.num}>{money(-s.churnedMrr, cur)}</td>
            <td className={styles.num}>{count(s.activeCustomers)}</td>
          </tr>
        ))}
      </tbody>
    </HTMLTable>
  );
}

export function HomepageMetrics() {
  const [period, setPeriod] = useState<PeriodId>('30d');
  const [table, setTable] = useState(false);
  const { from, to } = useMemo(() => periodWindow(period), [period]);
  const { data, isLoading, isError, isFetching } = usePulseMetrics(from, to);

  return (
    <div className={classNames(styles.root, styles.section)}>
      <div className={styles.header}>
        <h2>SaaS metrics</h2>
        {data?.connected && (
          <HTMLSelect
            value={period}
            onChange={(e) => setPeriod(e.currentTarget.value as PeriodId)}
            options={PERIODS.map((p) => ({ value: p.id, label: p.label }))}
            aria-label="Period"
          />
        )}
        {isFetching && !isLoading && <Spinner size={16} />}
        <span className={styles.spacer} />
        {data?.connected && (
          <Link to="/saas-metrics/customers">
            <Button minimal rightIcon="arrow-right" text="Customers by MRR" />
          </Link>
        )}
      </div>

      {isLoading && <Spinner size={24} />}
      {isError && (
        <Callout intent={Intent.WARNING}>
          The metrics could not load. Refresh the page to try again.
        </Callout>
      )}

      {data && !data.connected && (
        <Callout
          intent={Intent.PRIMARY}
          icon="chart"
          style={{ marginBottom: 16 }}
        >
          Connect Stripe to see MRR, churn, retention and LTV here.{' '}
          <Link to="/preferences/stripe">Go to Settings → Stripe</Link>
        </Callout>
      )}

      {data?.connected && data.metrics && (
        <>
          {data.importing && (
            <Callout intent={Intent.PRIMARY} style={{ marginBottom: 12 }}>
              Your Stripe history is still loading. These numbers fill in when
              it finishes.
            </Callout>
          )}
          {!!data.customersNotCounted && (
            <Callout intent={Intent.WARNING} style={{ marginBottom: 12 }}>
              {data.error ??
                `${data.customersNotCounted} customer(s) could not be counted yet.`}
            </Callout>
          )}
          <div className={styles.tiles}>
            {TILES.map((t) => (
              <Tile
                key={t.id}
                label={t.label}
                value={show(data.metrics![t.id].value, t.kind, data.currency)}
              >
                <Change
                  m={data.metrics![t.id]}
                  kind={t.kind}
                  up={t.up}
                  currency={data.currency}
                />
              </Tile>
            ))}
          </div>

          <div className={styles.groupLabel}>Net new MRR, by kind</div>
          <div className={styles.tiles}>
            {MOVEMENTS.map((t) => (
              <Tile
                key={t.id}
                label={t.label}
                value={money(
                  (t.up ? 1 : -1) * (data.metrics![t.id].value ?? 0),
                  data.currency,
                )}
              >
                <Change
                  m={data.metrics![t.id]}
                  kind="money"
                  up={t.up}
                  currency={data.currency}
                />
              </Tile>
            ))}
          </div>

          <div className={styles.charts}>
            <div className={styles.card}>
              <div className={styles.cardTitle}>MRR, last 12 months</div>
              <MrrChart series={data.series ?? []} currency={data.currency} />
            </div>
            <div className={styles.card}>
              <div className={styles.cardTitle}>MRR gained and lost</div>
              <MovementsChart
                series={data.series ?? []}
                currency={data.currency}
              />
            </div>
          </div>
          <div className={styles.tableToggle}>
            <Button
              small
              minimal
              icon={table ? 'chart' : 'th'}
              text={table ? 'Hide the table' : 'Show as a table'}
              onClick={() => setTable(!table)}
            />
            {data.builtAt && (
              <span className={styles.note}>
                Updated {new Date(data.builtAt).toLocaleString()}
              </span>
            )}
          </div>
          {table && <SeriesTable data={data} />}
        </>
      )}

      {data && <CashTiles data={data} />}
    </div>
  );
}
