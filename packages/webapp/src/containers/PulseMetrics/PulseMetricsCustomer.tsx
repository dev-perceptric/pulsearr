// PulseARR B3: one customer's MRR history, its MRR movements and its Stripe subscriptions.
import {
  Button,
  Callout,
  HTMLTable,
  Intent,
  NonIdealState,
  Spinner,
  Tag,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { CustomerMrrChart } from './charts';
import { KIND_LABELS, dayText, money, niceDay } from './format';
import styles from './PulseMetrics.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import { usePulseMetricsCustomer } from '@/hooks/query/pulse-metrics';

const KIND_INTENT: Record<string, Intent> = {
  new: Intent.SUCCESS,
  expansion: Intent.SUCCESS,
  reactivation: Intent.SUCCESS,
  contraction: Intent.WARNING,
  churn: Intent.DANGER,
};

export function PulseMetricsCustomer() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error } = usePulseMetricsCustomer(id);
  const missing = (error as { status?: number } | null)?.status === 404;

  return (
    <DashboardInsider name="saas-customer">
      <div className={classNames(styles.root, styles.page)}>
        <div className={styles.toolbar}>
          <Link to="/saas-metrics/customers">
            <Button minimal icon="arrow-left" text="All customers" />
          </Link>
        </div>
        {isLoading && <Spinner size={24} />}
        {error && (
          <NonIdealState
            icon="person"
            title={missing ? 'No such customer' : 'The customer could not load'}
            description={
              missing
                ? 'This customer has no billing history in Stripe.'
                : 'Refresh the page to try again.'
            }
          />
        )}
        {data && (
          <>
            <div className={styles.customerHead}>
              <div>
                <h1>{data.name || data.email || data.id}</h1>
                <div className={styles.sub}>
                  {data.name && data.email ? `${data.email} · ` : ''}
                  {data.id}
                </div>
              </div>
              <div className={styles.tile} style={{ minHeight: 0 }}>
                <div className={styles.tileLabel}>MRR now</div>
                <div className={styles.tileValue}>
                  {money(data.mrr, data.currency)}
                </div>
                {data.nativeCurrency &&
                  data.nativeCurrency !== data.currency &&
                  data.mrrNative != null && (
                    <div className={styles.tileChange}>
                      Billed {money(data.mrrNative, data.nativeCurrency)}
                    </div>
                  )}
              </div>
              <div className={styles.tile} style={{ minHeight: 0 }}>
                <div className={styles.tileLabel}>Paying since</div>
                <div className={styles.tileValue}>{niceDay(data.firstDay)}</div>
              </div>
            </div>

            {data.error && (
              <Callout intent={Intent.WARNING} style={{ marginBottom: 12 }}>
                This customer is not counted yet: {data.error}. The numbers
                below are from the last time it could be counted.
              </Callout>
            )}

            {data.history.length > 0 && (
              <div className={styles.card} style={{ marginBottom: 16 }}>
                <div className={styles.cardTitle}>MRR over time</div>
                <CustomerMrrChart
                  history={data.history}
                  currency={data.currency}
                  today={dayText(new Date())}
                />
              </div>
            )}

            <div className={styles.groupLabel}>MRR changes</div>
            {data.movements.length ? (
              <HTMLTable compact striped className={styles.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Change</th>
                    <th className={styles.num}>Amount</th>
                    <th className={styles.num}>MRR after</th>
                    <th>Why</th>
                  </tr>
                </thead>
                <tbody>
                  {data.movements.map((m, i) => (
                    <tr key={i}>
                      <td>{niceDay(m.day)}</td>
                      <td>
                        <Tag minimal intent={KIND_INTENT[m.kind]}>
                          {KIND_LABELS[m.kind] ?? m.kind}
                        </Tag>
                      </td>
                      <td className={styles.num}>
                        {money(m.amount, data.currency)}
                        {m.originalCurrency &&
                          m.originalCurrency !== data.currency && (
                            <div className={styles.sub}>
                              {money(m.originalAmount, m.originalCurrency)} at{' '}
                              {Number(m.rate).toFixed(4)}
                            </div>
                          )}
                      </td>
                      <td className={styles.num}>
                        {money(m.mrrAfter, data.currency)}
                      </td>
                      <td className={styles.sub}>
                        {m.cause.type} {m.cause.id}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </HTMLTable>
            ) : (
              <p className={styles.note}>No MRR yet.</p>
            )}

            <div className={styles.groupLabel}>Subscriptions</div>
            {!data.subscriptions.length && (
              <p className={styles.note}>
                No subscriptions stored for this customer.
              </p>
            )}
            {!!data.subscriptions.length && (
              <HTMLTable compact striped className={styles.table}>
                <thead>
                  <tr>
                    <th>Subscription</th>
                    <th>Status</th>
                    <th>Started</th>
                    <th>Renews</th>
                    <th>Ended</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subscriptions.map((s) => (
                    <tr key={s.id}>
                      <td>{s.id}</td>
                      <td>
                        {s.status.replace(/_/g, ' ')}
                        {s.cancelAtPeriodEnd && (
                          <Tag
                            minimal
                            intent={Intent.WARNING}
                            style={{ marginLeft: 6 }}
                          >
                            Cancels at period end
                          </Tag>
                        )}
                      </td>
                      <td>{niceDay(s.startDay)}</td>
                      <td>{s.endedDay ? '–' : niceDay(s.renews)}</td>
                      <td>{niceDay(s.endedDay)}</td>
                    </tr>
                  ))}
                </tbody>
              </HTMLTable>
            )}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
