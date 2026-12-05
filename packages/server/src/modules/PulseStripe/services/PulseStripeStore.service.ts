// PulseARR: writing Stripe objects with their children: a subscription and its items, an invoice and its lines, a
// charge and its refunds, a payout and its balance transactions. A list Stripe cut short (has_more) is fetched in
// full; with the full list in hand, children Stripe no longer has are removed (when they weren't written later).
// Ported from the old PulseARR app (worker/stripe/store.ts).
import { Injectable } from '@nestjs/common';
import type { StripeClient, StripeObject } from '../lib/client';
import {
  balanceTransactionRow,
  chargeRow,
  couponRow,
  customerRow,
  disputeRow,
  expandedCharge,
  invoiceLineRow,
  invoiceRow,
  invoiceSubscription,
  mysqlTime,
  payoutRow,
  priceRow,
  productRow,
  refundRow,
  subscriptionItemRow,
  subscriptionRow,
} from '../lib/rows';
import { PulseStripeSourceService } from './PulseStripeSource.service';

type Obj = Record<string, unknown>;
export type StoreCtx = { sourceId: number; stripe: StripeClient };

const isObj = (v: unknown): v is Obj =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null =>
  typeof v === 'string' && v !== '' ? v : null;
const idOf = (v: unknown): string | null =>
  str(v) ?? (isObj(v) ? str(v.id) : null);
const inline = (v: unknown): { data: Obj[]; hasMore: boolean } =>
  isObj(v) && Array.isArray(v.data)
    ? { data: v.data.filter(isObj), hasMore: v.has_more === true }
    : { data: [], hasMore: false };

/** The customers these objects belong to. */
export const customersOf = (objs: Obj[]): string[] =>
  objs
    .map((o) => (o.object === 'customer' ? str(o.id) : idOf(o.customer)))
    .filter((c): c is string => !!c && c.startsWith('cus_'));

@Injectable()
export class PulseStripeStoreService {
  constructor(private readonly sources: PulseStripeSourceService) {}

  private up(
    c: StoreCtx,
    table: Parameters<PulseStripeSourceService['upsertRows']>[1],
    rows: Obj[],
    at: string,
  ) {
    return this.sources.upsertRows(c.sourceId, table, rows, at);
  }

  /** Remove children of `parent` that Stripe no longer lists (and that weren't written after `at`). */
  private async prune(
    c: StoreCtx,
    table: string,
    parentCol: string,
    parent: string,
    keep: string[],
    at: string,
  ) {
    const q = this.sources
      .knex()(table)
      .where('source_id', c.sourceId)
      .where(parentCol, parent)
      .where('updated_at', '<=', mysqlTime(at));
    if (keep.length) q.whereNotIn('id', keep);
    await q.delete();
  }

  customers = (c: StoreCtx, objs: Obj[], at: string) =>
    this.up(c, 'customers', objs.map(customerRow), at);
  products = (c: StoreCtx, objs: Obj[], at: string) =>
    this.up(c, 'products', objs.map(productRow), at);
  prices = (c: StoreCtx, objs: Obj[], at: string) =>
    this.up(c, 'prices', objs.map(priceRow), at);
  coupons = (c: StoreCtx, objs: Obj[], at: string) =>
    this.up(c, 'coupons', objs.map(couponRow), at);
  charges = (c: StoreCtx, objs: Obj[], at: string) =>
    this.up(c, 'charges', objs.map(chargeRow), at);

  subscriptions = async (
    c: StoreCtx,
    subs: Obj[],
    at: string,
  ): Promise<number> => {
    const n = await this.up(c, 'subscriptions', subs.map(subscriptionRow), at);
    for (const s of subs) {
      const id = str(s.id);
      if (!id) continue;
      const list = inline(s.items);
      const items = list.hasMore
        ? await c.stripe.listAll('/v1/subscription_items', { subscription: id })
        : list.data;
      await this.up(
        c,
        'subscription_items',
        items.map((it) => subscriptionItemRow(it, id)),
        at,
      );
      await this.prune(
        c,
        'pulse_stripe_subscription_items',
        'subscription_id',
        id,
        items.map((it) => str(it.id)).filter(Boolean),
        at,
      );
    }
    return n;
  };

  invoices = async (
    c: StoreCtx,
    invoices: Obj[],
    at: string,
  ): Promise<number> => {
    const ok = invoices.filter((inv) => str(inv.id) && idOf(inv.customer));
    const n = await this.up(c, 'invoices', ok.map(invoiceRow), at);
    for (const inv of ok) {
      const id = str(inv.id)!;
      const list = inline(inv.lines);
      const lines: StripeObject[] = list.hasMore
        ? await c.stripe.listAll(`/v1/invoices/${encodeURIComponent(id)}/lines`)
        : list.data;
      const head = {
        id,
        customerId: idOf(inv.customer)!,
        subscriptionId: invoiceSubscription(inv),
      };
      await this.up(
        c,
        'invoice_lines',
        lines.map((l) => invoiceLineRow(l, head)),
        at,
      );
      await this.prune(
        c,
        'pulse_stripe_invoice_lines',
        'invoice_id',
        id,
        lines.map((l) => str(l.id)).filter(Boolean),
        at,
      );
    }
    return n;
  };

  /** Refunds fetched with `expand[]=charge` (or given their charge's customer): the charges are fresh too, so kept. */
  refunds = async (
    c: StoreCtx,
    refunds: Obj[],
    at: string,
    customerId: string | null = null,
  ): Promise<number> => {
    const charges = refunds.map(expandedCharge).filter((x): x is Obj => !!x);
    if (charges.length) await this.charges(c, charges, at);
    return this.up(
      c,
      'refunds',
      refunds.map((r) => refundRow(r, customerId)),
      at,
    );
  };

  /** Disputes, with the balance transactions embedded in them (the amount taken and any returned). */
  disputes = async (
    c: StoreCtx,
    disputes: Obj[],
    at: string,
  ): Promise<number> => {
    const bts = disputes.flatMap((d) =>
      Array.isArray(d.balance_transactions)
        ? d.balance_transactions.filter(isObj)
        : [],
    );
    if (bts.length) await this.balanceTransactions(c, bts, at);
    return this.up(c, 'disputes', disputes.map(disputeRow), at);
  };

  balanceTransactions = (
    c: StoreCtx,
    objs: Obj[],
    at: string,
    payoutId: string | null = null,
  ) =>
    this.up(
      c,
      'balance_transactions',
      objs.map((b) => balanceTransactionRow(b, payoutId)),
      at,
    );

  /** Payouts, and for each paid automatic payout the balance transactions it paid out (B2 matches it to the bank). */
  payouts = async (
    c: StoreCtx,
    payouts: Obj[],
    at: string,
  ): Promise<number> => {
    const n = await this.up(c, 'payouts', payouts.map(payoutRow), at);
    for (const p of payouts) {
      const id = str(p.id);
      if (!id || p.automatic !== true || p.status !== 'paid') continue;
      const bts = await c.stripe.listAll(
        '/v1/balance_transactions',
        { payout: id },
        100_000,
      );
      await this.balanceTransactions(c, bts, at, id);
    }
    return n;
  };
}

/** Customers of refunds, through their expanded charges. */
export const refundCustomers = (refunds: Obj[]) =>
  customersOf(refunds.map(expandedCharge).filter((x): x is Obj => !!x));
