// PulseARR B4: the revenue waterfall. One row for each month money was billed, one column for each month it is
// earned. Reading down a column gives that month's revenue; reading across a row shows how one month's billing is
// earned over time.
import {
  Callout,
  HTMLTable,
  InputGroup,
  Intent,
  Spinner,
} from '@blueprintjs/core';
import classNames from 'classnames';
import React, { useState } from 'react';
import { addMonths, money, monthText, shortMonth } from './format';
import { RevRecNotReady } from './PulseDeferredRevenue';
import styles from './PulseMetrics.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import {
  PulseRevRecWaterfallRow,
  usePulseRevRec,
  usePulseRevRecWaterfall,
} from '@/hooks/query/pulse-rev-rec';

export function PulseRevenueWaterfall() {
  const now = monthText(new Date());
  const [to, setTo] = useState(now);
  const [from, setFrom] = useState(addMonths(now, -11));
  const overview = usePulseRevRec();
  const { data, isLoading, isError, error, isFetching } =
    usePulseRevRecWaterfall(from, to);
  const settings = overview.data?.settings;
  const ready = !!settings?.connected && !!settings?.enabled;
  const currency = data?.currency ?? 'usd';
  const cell = (v: number | null | undefined) => (v ? money(v, currency) : '');
  const message = (error as { data?: { message?: string } } | null)?.data
    ?.message;

  const row = (r: PulseRevRecWaterfallRow, label: string, key: string) => (
    <tr key={key}>
      <th className={styles.wfHead}>{label}</th>
      <td className={styles.num}>{cell(r.billed)}</td>
      <td className={styles.num}>{cell(r.refunded)}</td>
      {r.cells.map((v, i) => (
        <td
          key={data!.columns[i]}
          className={classNames(styles.num, {
            [styles.wfSame]: data!.columns[i] === r.billedMonth,
          })}
        >
          {cell(v)}
        </td>
      ))}
      <td className={styles.num}>{cell(r.later)}</td>
    </tr>
  );

  return (
    <DashboardInsider name="saas-revenue-waterfall">
      <div className={classNames(styles.root, styles.page)}>
        {overview.isLoading ? (
          <Spinner size={24} />
        ) : !ready ? (
          <RevRecNotReady connected={!!settings?.connected} />
        ) : (
          <>
            <div className={styles.toolbar}>
              <span className={styles.note}>Billed from</span>
              <InputGroup
                type="month"
                value={from}
                onChange={(e) =>
                  e.target.value && setFrom(e.target.value.slice(0, 7))
                }
                style={{ width: 170 }}
                aria-label="First month billed"
              />
              <span className={styles.note}>to</span>
              <InputGroup
                type="month"
                value={to}
                onChange={(e) =>
                  e.target.value && setTo(e.target.value.slice(0, 7))
                }
                style={{ width: 170 }}
                aria-label="Last month billed"
              />
              {isFetching && <Spinner size={16} />}
              <span className={styles.spacer} />
              <span className={styles.note}>
                Rows: month billed. Columns: month earned.
              </span>
            </div>
            {isLoading && <Spinner size={24} />}
            {isError && (
              <Callout intent={Intent.WARNING}>
                {message || 'The waterfall could not load. Refresh the page.'}
              </Callout>
            )}
            {data && data.connected && (
              <div className={styles.wfScroll}>
                <HTMLTable compact className={styles.table}>
                  <thead>
                    <tr>
                      <th className={styles.wfHead}>Billed in</th>
                      <th className={styles.num}>Billed</th>
                      <th className={styles.num}>Refunded</th>
                      {data.columns.map((c) => (
                        <th key={c} className={styles.num}>
                          {shortMonth(c)}
                        </th>
                      ))}
                      <th className={styles.num}>Later</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.earlier &&
                      data.earlier.cells.some(Boolean) &&
                      row(data.earlier, 'Earlier', 'earlier')}
                    {data.rows.map((r) =>
                      row(r, shortMonth(r.billedMonth), r.billedMonth),
                    )}
                  </tbody>
                  <tfoot>
                    <tr className={styles.wfTotal}>
                      <th className={styles.wfHead}>Revenue</th>
                      <td />
                      <td />
                      {(data.totals ?? []).map((v, i) => (
                        <td key={data.columns[i]} className={styles.num}>
                          {cell(v)}
                        </td>
                      ))}
                      <td className={styles.num}>{cell(data.totalsLater)}</td>
                    </tr>
                  </tfoot>
                </HTMLTable>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
