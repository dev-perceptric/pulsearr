// PulseARR B4: deferred revenue. What customers have paid for and not received yet, at the end of a month, and when
// it will be earned. Below it, billed, earned and deferred revenue month by month.
import {
  Button,
  Callout,
  HTMLTable,
  InputGroup,
  Intent,
  NonIdealState,
  Spinner,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React, { useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { longMonth, money, monthText, niceDay } from './format';
import styles from './PulseMetrics.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import {
  usePulseRevRec,
  usePulseRevRecDeferred,
} from '@/hooks/query/pulse-rev-rec';

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.tile}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue}>{value}</div>
    </div>
  );
}

/** Shown in place of a report until revenue recognition is on. */
export function RevRecNotReady({ connected }: { connected: boolean }) {
  return (
    <NonIdealState
      icon="calendar"
      title={connected ? 'Turn on revenue recognition' : 'Connect Stripe first'}
      description={
        connected
          ? 'Turn it on in Settings → Stripe. PulseARR then spreads each payment over the months it pays for.'
          : 'Deferred revenue comes from your Stripe invoices.'
      }
      action={
        <Link to="/preferences/stripe">
          <Button intent={Intent.PRIMARY} text="Go to Settings → Stripe" />
        </Link>
      }
    />
  );
}

export function PulseDeferredRevenue() {
  const history = useHistory();
  const [month, setMonth] = useState(monthText(new Date()));
  const overview = usePulseRevRec();
  const { data, isLoading, isError, isFetching } =
    usePulseRevRecDeferred(month);
  const settings = overview.data?.settings;
  const ready = !!settings?.connected && !!settings?.enabled;
  const currency = data?.currency ?? 'usd';
  const m = (v: number | null | undefined) => money(v ?? 0, currency);
  const months = (overview.data?.summary.months ?? [])
    .filter((x) => x.month <= month)
    .slice(-12)
    .reverse();

  return (
    <DashboardInsider name="saas-deferred-revenue">
      <div className={classNames(styles.root, styles.page)}>
        {overview.isLoading ? (
          <Spinner size={24} />
        ) : !ready ? (
          <RevRecNotReady connected={!!settings?.connected} />
        ) : (
          <>
            <div className={styles.toolbar}>
              <InputGroup
                type="month"
                value={month}
                onChange={(e) =>
                  e.target.value && setMonth(e.target.value.slice(0, 7))
                }
                style={{ width: 180 }}
                aria-label="Month"
              />
              {isFetching && <Spinner size={16} />}
              <span className={styles.spacer} />
              {data?.asOf && (
                <span className={styles.note}>
                  At the end of {niceDay(data.asOf)}
                </span>
              )}
            </div>
            {isLoading && <Spinner size={24} />}
            {isError && (
              <Callout intent={Intent.WARNING}>
                Deferred revenue could not load. Refresh the page to try again.
              </Callout>
            )}
            {settings?.error && (
              <Callout intent={Intent.WARNING} className={styles.tableToggle}>
                {settings.error}
              </Callout>
            )}
            {data?.totals && (
              <div className={styles.tiles}>
                <Tile
                  label="Deferred revenue"
                  value={m(data.totals.deferred)}
                />
                <Tile
                  label="Earned in the next 3 months"
                  value={m(data.totals.nextThreeMonths)}
                />
                <Tile
                  label="Earned in months 4 to 12"
                  value={m(data.totals.monthsFourToTwelve)}
                />
                <Tile
                  label="Earned after 12 months"
                  value={m(data.totals.later)}
                />
                <Tile label="Customer credit" value={m(data.totals.credit)} />
              </div>
            )}

            {data && !data.customers.length && (
              <NonIdealState
                icon="calendar"
                title="Nothing deferred"
                description={`At the end of ${longMonth(month)}, every payment had been earned.`}
              />
            )}
            {data && !!data.customers.length && (
              <>
                <div className={styles.groupLabel}>By customer</div>
                <HTMLTable interactive striped compact className={styles.table}>
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th className={styles.num}>Deferred</th>
                      <th className={styles.num}>Next 3 months</th>
                      <th className={styles.num}>Months 4 to 12</th>
                      <th className={styles.num}>Later</th>
                      <th className={styles.num}>Refunded later</th>
                      <th className={styles.num}>Credit</th>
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
                          <div className={styles.sub}>{c.id}</div>
                        </td>
                        <td className={styles.num}>{m(c.deferred)}</td>
                        <td className={styles.num}>{m(c.nextThreeMonths)}</td>
                        <td className={styles.num}>
                          {m(c.monthsFourToTwelve)}
                        </td>
                        <td className={styles.num}>{m(c.later)}</td>
                        <td className={styles.num}>{m(c.refundedLater)}</td>
                        <td className={styles.num}>{m(c.credit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </HTMLTable>
                {(data.count ?? 0) > data.customers.length && (
                  <div className={styles.note}>
                    Showing the {data.customers.length} largest of {data.count}{' '}
                    customers. The totals count all of them.
                  </div>
                )}
              </>
            )}

            {!!months.length && (
              <>
                <div className={styles.groupLabel} style={{ marginTop: 20 }}>
                  Month by month
                </div>
                <HTMLTable striped compact className={styles.table}>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th className={styles.num}>Billed</th>
                      <th className={styles.num}>Refunded</th>
                      <th className={styles.num}>Earned</th>
                      <th className={styles.num}>Deferred at month end</th>
                      <th className={styles.num}>Credit at month end</th>
                    </tr>
                  </thead>
                  <tbody>
                    {months.map((x) => (
                      <tr key={x.month}>
                        <td>{longMonth(x.month)}</td>
                        <td className={styles.num}>{m(x.billed)}</td>
                        <td className={styles.num}>{m(x.refunded)}</td>
                        <td className={styles.num}>{m(x.recognized)}</td>
                        <td className={styles.num}>{m(x.deferred)}</td>
                        <td className={styles.num}>{m(x.credit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </HTMLTable>
              </>
            )}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
