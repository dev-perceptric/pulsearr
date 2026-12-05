// PulseARR B6: month-end close. A checklist of automatic checks for a month; when every check passes, one click locks
// the month (Bigcapital's own transactions locking, up to the month's last day). The last locked month can be opened
// again.
import {
  Alert,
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
import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { money, niceDay } from '../PulseMetrics/format';
import mstyles from '../PulseMetrics/PulseMetrics.module.scss';
import styles from './PulseClose.module.scss';
import { DashboardInsider } from '@/components/Dashboard';
import { useUploadAttachments } from '@/hooks/query/attachments';
import {
  CloseCheck,
  CloseCheckItem,
  CloseMonth,
  useLinkReceipt,
  usePulseClose,
  usePulseCloseLock,
  usePulseCloseMonth,
  usePulseCloseReopen,
} from '@/hooks/query/pulse-close';

/** How many items a check shows before "Show all". */
const SHOWN = 8;

const ICONS = {
  pass: 'tick-circle',
  fail: 'error',
  skip: 'disable',
} as const;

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

/** Upload a file and attach it to the expense or bank transaction. */
function AttachReceipt({ item }: { item: CloseCheckItem }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadAttachments();
  const link = useLinkReceipt();
  const [error, setError] = useState<string | null>(null);
  const busy = upload.isPending || link.isPending;

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !item.modelRef) return;
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const uploaded = (await upload.mutateAsync(form)) as { key?: string };
      if (!uploaded?.key) throw new Error('The file could not be uploaded.');
      await link.mutateAsync({
        key: uploaded.key,
        modelRef: item.modelRef,
        modelId: item.id,
      });
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*,application/pdf"
        className={styles.fileInput}
        onChange={onFile}
      />
      <Button
        small
        icon="paperclip"
        text="Attach receipt"
        loading={busy}
        onClick={() => input.current?.click()}
      />
      {error && <div className={styles.error}>{error}</div>}
    </>
  );
}

function Items({ check, currency }: { check: CloseCheck; currency: string }) {
  const [all, setAll] = useState(false);
  const shown = all ? check.items : check.items.slice(0, SHOWN);
  const hasDates = check.items.some((i) => i.date);
  const hasAmounts = check.items.some((i) => i.amount != null);
  const hidden = check.count - shown.length;
  return (
    <>
      <HTMLTable
        striped
        compact
        className={classNames(mstyles.table, styles.items)}
      >
        <tbody>
          {shown.map((item) => (
            <tr key={`${item.kind}-${item.id}`}>
              {hasDates && (
                <td className={styles.nowrap}>{niceDay(item.date ?? null)}</td>
              )}
              <td>
                {item.text}
                {item.detail && (
                  <div className={mstyles.sub}>{item.detail}</div>
                )}
              </td>
              {hasAmounts && (
                <td className={classNames(mstyles.num, styles.nowrap)}>
                  {item.amount != null ? money(item.amount, currency) : ''}
                </td>
              )}
              <td className={classNames(mstyles.num, styles.nowrap)}>
                {item.modelRef && <AttachReceipt item={item} />}{' '}
                {item.href && (
                  <Link to={item.href}>
                    <Button small minimal rightIcon="arrow-right" text="Open" />
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </HTMLTable>
      {hidden > 0 && (
        <div className={styles.more}>
          {check.items.length > shown.length ? (
            <Button
              small
              minimal
              text={`Show all ${check.items.length}`}
              onClick={() => setAll(true)}
            />
          ) : (
            <span className={mstyles.note}>
              {hidden} more not shown. Fix these first, then check again.
            </span>
          )}
        </div>
      )}
    </>
  );
}

function CheckRow({
  check,
  currency,
}: {
  check: CloseCheck;
  currency: string;
}) {
  return (
    <div className={styles.check}>
      <div className={styles.checkHead}>
        <Icon
          icon={ICONS[check.status]}
          size={20}
          className={classNames(styles.icon, styles[check.status])}
        />
        <div className={styles.checkText}>
          <span className={styles.checkTitle}>{check.title}</span>
          <span className={mstyles.note}>{check.summary}</span>
        </div>
        <div className={styles.actions}>
          {check.status === 'skip' && <Tag minimal>Not needed</Tag>}
          {check.status === 'fail' && check.fix && (
            <Link to={check.fix.href}>
              <Button small text={check.fix.label} rightIcon="arrow-right" />
            </Link>
          )}
        </div>
      </div>
      {check.status === 'fail' && check.items.length > 0 && (
        <Items check={check} currency={currency} />
      )}
    </div>
  );
}

function Summary({ data }: { data: CloseMonth }) {
  const lock = usePulseCloseLock();
  const reopen = usePulseCloseReopen();
  const [confirm, setConfirm] = useState<'lock' | 'reopen' | null>(null);
  const passing = data.checks.filter((c) => c.status !== 'fail').length;
  const error = lock.error || reopen.error;

  let head: string;
  if (data.locked) head = `${data.name} is locked.`;
  else if (!data.ended) head = `${data.name} has not ended yet.`;
  else if (data.passed)
    head = `Every check passes. ${data.name} is ready to lock.`;
  else head = `${passing} of ${data.checks.length} checks pass.`;

  return (
    <div className={styles.summary}>
      <div className={styles.summaryText}>
        <span className={styles.summaryHead}>{head}</span>
        <span className={mstyles.note}>
          {data.locked
            ? data.closedAt
              ? `Closed on ${niceDay(data.closedAt.slice(0, 10))}. Nothing dated on or before ${niceDay(data.lock.lockToDate)} can be added, changed or deleted.`
              : `The books are locked through ${niceDay(data.lock.lockToDate)}.`
            : data.start !== `${data.month}-01`
              ? `The checks cover ${niceDay(data.start)} to ${niceDay(data.end)}: everything since the books were last locked.`
              : data.whyNot || 'Locking stops anyone from changing this month.'}
        </span>
        {data.locked && !data.canReopen && (
          <span className={mstyles.note}>
            Only the last locked month can be opened again.
          </span>
        )}
        {error && <span className={styles.error}>{errorText(error)}</span>}
      </div>
      {data.locked ? (
        <Button
          icon="unlock"
          text="Open the month again"
          disabled={!data.canReopen}
          loading={reopen.isPending}
          onClick={() => setConfirm('reopen')}
        />
      ) : (
        <Button
          large
          intent={Intent.PRIMARY}
          icon="lock"
          text={`Lock ${data.name}`}
          disabled={!data.canLock}
          loading={lock.isPending}
          onClick={() => setConfirm('lock')}
        />
      )}
      <Alert
        isOpen={confirm === 'lock'}
        icon="lock"
        intent={Intent.PRIMARY}
        confirmButtonText={`Lock ${data.name}`}
        cancelButtonText="Cancel"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          lock.mutate(data.month);
        }}
      >
        <p>
          Lock {data.name}? No one will be able to add, change or delete
          anything dated on or before {niceDay(data.end)}. You can open it again
          later.
        </p>
      </Alert>
      <Alert
        isOpen={confirm === 'reopen'}
        icon="unlock"
        intent={Intent.WARNING}
        confirmButtonText="Open it again"
        cancelButtonText="Cancel"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null);
          reopen.mutate(data.month);
        }}
      >
        <p>
          Open {data.name} again? Anyone will be able to change it until you
          lock it again.
        </p>
      </Alert>
    </div>
  );
}

function MonthView({ month }: { month: string }) {
  const { data, isLoading, isError, isFetching, refetch } =
    usePulseCloseMonth(month);
  if (isLoading) return <Spinner size={24} />;
  if (isError || !data)
    return (
      <Callout intent={Intent.WARNING}>
        The checks could not run. Refresh the page to try again.
      </Callout>
    );
  return (
    <>
      <Summary data={data} />
      <div className={mstyles.toolbar}>
        <span className={mstyles.note}>
          Checked against the books as they stand on {niceDay(data.end)}.
        </span>
        <span className={mstyles.spacer} />
        <Button
          small
          minimal
          icon="refresh"
          text="Check again"
          loading={isFetching}
          onClick={() => refetch()}
        />
      </div>
      <div className={styles.checks}>
        {data.checks.map((c) => (
          <CheckRow key={c.id} check={c} currency={data.currency} />
        ))}
      </div>
    </>
  );
}

export function PulseClose() {
  const { data, isLoading, isError } = usePulseClose();
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? data?.suggested ?? null;

  return (
    <DashboardInsider name="month-end-close">
      <div className={classNames(mstyles.root, mstyles.page)}>
        {isLoading ? (
          <Spinner size={24} />
        ) : isError || !data ? (
          <Callout intent={Intent.WARNING}>
            Month-end close could not load. Refresh the page to try again.
          </Callout>
        ) : (
          <>
            <div className={styles.header}>
              <HTMLSelect
                value={month ?? ''}
                onChange={(e) => setPicked(e.target.value)}
                options={data.months.map((m) => ({
                  value: m.month,
                  label: `${m.name}${m.locked ? ' · locked' : !m.ended ? ' · not over yet' : ''}`,
                }))}
              />
              <span className={mstyles.spacer} />
              <span className={mstyles.note}>
                {data.lock.enabled
                  ? `Books locked through ${niceDay(data.lock.lockToDate)}`
                  : 'No months are locked yet'}
              </span>
            </div>
            {month && <MonthView month={month} />}
          </>
        )}
      </div>
    </DashboardInsider>
  );
}
