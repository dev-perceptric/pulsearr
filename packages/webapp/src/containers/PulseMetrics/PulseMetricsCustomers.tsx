// PulseARR B3: customers by MRR, largest first.
import {
  Button,
  Callout,
  HTMLTable,
  InputGroup,
  Intent,
  NonIdealState,
  Spinner,
  Tag,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React, { useEffect, useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { count, money, niceDay } from './format';
import { dayText } from './format';
import styles from './PulseMetrics.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import {
  usePulseMetrics,
  usePulseMetricsCustomers,
} from '@/hooks/query/pulse-metrics';

export function PulseMetricsCustomers() {
  const history = useHistory();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(text.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [text]);
  const today = dayText(new Date());
  const overview = usePulseMetrics(today, today);
  const { data, isLoading, isError, isFetching } = usePulseMetricsCustomers(
    search,
    page,
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const connected = overview.data?.connected !== false;

  return (
    <DashboardInsider name="saas-customers">
      <div className={classNames(styles.root, styles.page)}>
        {!connected ? (
          <NonIdealState
            icon="chart"
            title="Connect Stripe first"
            description="Customer MRR comes from your Stripe subscriptions."
            action={
              <Link to="/preferences/stripe">
                <Button
                  intent={Intent.PRIMARY}
                  text="Go to Settings → Stripe"
                />
              </Link>
            }
          />
        ) : (
          <>
            <div className={styles.toolbar}>
              <InputGroup
                leftIcon="search"
                placeholder="Search by name, email or Stripe ID"
                value={text}
                onChange={(e) => setText(e.target.value)}
                style={{ width: 320 }}
              />
              {isFetching && <Spinner size={16} />}
              <span className={styles.spacer} />
              {data && (
                <span className={styles.note}>
                  {count(data.total)} customer{data.total === 1 ? '' : 's'}
                </span>
              )}
            </div>
            {isLoading && <Spinner size={24} />}
            {isError && (
              <Callout intent={Intent.WARNING}>
                The customers could not load. Refresh the page to try again.
              </Callout>
            )}
            {data && !data.customers.length && (
              <NonIdealState
                icon="people"
                title={search ? 'No customers match' : 'No customers yet'}
                description={
                  search
                    ? 'Try another name, email or Stripe ID.'
                    : 'Customers show up here once your Stripe history has loaded.'
                }
              />
            )}
            {data && !!data.customers.length && (
              <HTMLTable interactive striped className={styles.table}>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th className={styles.num}>MRR</th>
                    <th>Paying since</th>
                    <th>Last change</th>
                  </tr>
                </thead>
                <tbody>
                  {data.customers.map((c) => (
                    <tr
                      key={c.id}
                      className={styles.rowLink}
                      onClick={() =>
                        history.push(
                          `/saas-metrics/customers/${encodeURIComponent(c.id)}`,
                        )
                      }
                    >
                      <td>
                        <div>{c.name || c.email || c.id}</div>
                        <div className={styles.sub}>
                          {c.name && c.email ? `${c.email} · ` : ''}
                          {c.id}
                        </div>
                      </td>
                      <td className={styles.num}>
                        {money(c.mrr, data.currency)}
                        {c.nativeCurrency &&
                          c.nativeCurrency !== data.currency &&
                          c.mrrNative != null && (
                            <div className={styles.sub}>
                              {money(c.mrrNative, c.nativeCurrency)}
                            </div>
                          )}
                      </td>
                      <td>{niceDay(c.firstDay)}</td>
                      <td>
                        {niceDay(c.lastChange)}{' '}
                        {c.error && (
                          <Tag minimal intent={Intent.WARNING}>
                            Not counted yet
                          </Tag>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </HTMLTable>
            )}
            {data && pages > 1 && (
              <div className={styles.pager}>
                <Button
                  small
                  icon="chevron-left"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                  aria-label="Previous page"
                />
                <span className={styles.note}>
                  Page {page} of {pages}
                </span>
                <Button
                  small
                  icon="chevron-right"
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                  aria-label="Next page"
                />
              </div>
            )}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
