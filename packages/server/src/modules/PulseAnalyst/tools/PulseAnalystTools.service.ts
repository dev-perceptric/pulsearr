// PulseARR B7: the analyst's extra read-only tools, added to the AI assistant's own (AiAssistant/tools). They cover
// the SaaS metrics, "what changed" in a month, deferred revenue, the month-end close, and a calculator, so every number
// in an answer can come from a tool.
//
// Tools run while the answer streams, so each one runs in its own CLS context for the company and the user.
import { Injectable, Logger } from '@nestjs/common';
import { tool, type ToolSet } from 'ai';
import { ClsService } from 'nestjs-cls';
import { z } from 'zod';
import { isMonth } from '@/modules/PulseClose/lib/period';
import { PulseCloseService } from '@/modules/PulseClose/services/PulseClose.service';
import { PulseMetricsReadService } from '@/modules/PulseMetrics/services/PulseMetricsRead.service';
import { PulseRevRecReadService } from '@/modules/PulseRevRec/services/PulseRevRecRead.service';
import { calculate } from '../lib/calc';
import { PulseAnalystDataService } from '../services/PulseAnalystData.service';

export interface AnalystToolsContext {
  organizationId: string;
  userId: number;
  /** Whether the user can read the profit and loss report (money by account). */
  canReadProfitLoss: boolean;
}

const monthField = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .describe('A month as YYYY-MM.');

const dayField = (what: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .describe(`${what} in YYYY-MM-DD format.`);

@Injectable()
export class PulseAnalystToolsService {
  private readonly logger = new Logger(PulseAnalystToolsService.name);

  constructor(
    private readonly cls: ClsService,
    private readonly data: PulseAnalystDataService,
    private readonly metrics: PulseMetricsReadService,
    private readonly revrec: PulseRevRecReadService,
    private readonly close: PulseCloseService,
  ) {}

  /** Run a tool in the company's context and turn errors into a message the model can pass on. */
  private run<T>(ctx: AnalystToolsContext, name: string, fn: () => Promise<T>) {
    return this.cls.run(async () => {
      this.cls.set('organizationId', ctx.organizationId);
      this.cls.set('userId', ctx.userId);
      try {
        await this.cls.resolveProxyProviders();
        return await fn();
      } catch (e) {
        this.logger.warn(`${name}: ${(e as Error).message}`);
        return { error: (e as Error).message || 'The data could not be read.' };
      }
    });
  }

  build(ctx: AnalystToolsContext): ToolSet {
    const tools: ToolSet = {};

    tools.calculate = tool({
      description:
        'Work out arithmetic on numbers from other tool results: differences, sums, percent changes, shares, averages. Use it for every number in your answer that a tool did not return. Numbers and + - * / ( ) only, for example "(51000 - 47500) / 47500 * 100".',
      inputSchema: z.object({
        expression: z.string().min(1).max(500),
        what: z
          .string()
          .max(120)
          .optional()
          .describe('What the number is, in a few words.'),
      }),
      execute: async ({ expression, what }) => {
        try {
          return {
            expression,
            what: what ?? null,
            result: calculate(expression),
          };
        } catch (e) {
          return { expression, error: (e as Error).message };
        }
      },
    });

    tools.get_saas_metrics = tool({
      description:
        'SaaS metrics from Stripe for a date range and the same-length range before it: MRR, ARR, net new MRR, new, expansion, reactivation, contraction and churned MRR, active customers, customer churn rate, net and gross revenue retention, ARPU, LTV. Also MRR month by month for the last 12 months, and cash, monthly net burn (average of the last 3 months) and runway. Money is in currency units; rates are fractions (0.05 = 5%). Defaults to the last 30 days.',
      inputSchema: z.object({
        fromDate: dayField('Start date (inclusive)'),
        toDate: dayField('End date (inclusive)'),
      }),
      execute: async ({ fromDate, toDate }) =>
        this.run(ctx, 'get_saas_metrics', () =>
          this.metrics.overview(fromDate, toDate),
        ),
    });

    tools.get_customers_by_mrr = tool({
      description:
        'Customers by their MRR today, largest first, with when they started and when their MRR last changed. Pass search to find a customer by name, email or Stripe id.',
      inputSchema: z.object({
        search: z.string().max(100).optional(),
        limit: z
          .number()
          .int()
          .min(1)
          .max(50)
          .optional()
          .describe('Defaults to 10.'),
      }),
      execute: async ({ search, limit }) =>
        this.run(ctx, 'get_customers_by_mrr', async () => {
          const r = await this.metrics.customers(search ?? '', 1);
          return { ...r, customers: r.customers.slice(0, limit ?? 10) };
        }),
    });

    if (ctx.canReadProfitLoss)
      tools.get_month_changes = tool({
        description:
          'What changed in a month compared with the month before, and why: profit (with revenue and costs), net burn (cash out minus cash in; positive means cash went down) and cash at the end of the month, MRR with its movements (new, upgrades, came back, downgrades, cancellations) and the customers who moved it most, the accounts that moved profit and cash most, and the three biggest reasons. Use it for "why did profit / burn / MRR change" questions.',
        inputSchema: z.object({ month: monthField }),
        execute: async ({ month }) =>
          this.run(ctx, 'get_month_changes', () => this.data.facts(month)),
      });

    tools.get_deferred_revenue = tool({
      description:
        'Deferred revenue from Stripe: money customers paid for service they have not received yet. Month by month totals (billed, refunded, recognized, deferred, credit), and for one month the customers with the most deferred revenue and when it will be earned (next 3 months, next 12, later). Defaults to this month.',
      inputSchema: z.object({ month: monthField.optional() }),
      execute: async ({ month }) =>
        this.run(ctx, 'get_deferred_revenue', async () => {
          const summary = await this.revrec.summary();
          if (!summary.connected) return { connected: false };
          const d = await this.revrec.deferred(month);
          return {
            ...summary,
            report: {
              ...d,
              customers: (d.customers as unknown[]).slice(0, 15),
            },
          };
        }),
    });

    tools.get_month_end_close = tool({
      description:
        'The month-end close checklist for a month: whether it is locked, and each check (bank lines labeled, accounts reconciled, receipts over $75, Stripe Clearing, revenue recognition, balances) with its status and what is left to fix. Defaults to the next month to close.',
      inputSchema: z.object({ month: monthField.optional() }),
      execute: async ({ month }) =>
        this.run(ctx, 'get_month_end_close', async () => {
          const m =
            month && isMonth(month)
              ? month
              : (await this.close.overview()).suggested;
          const s = await this.close.month(m);
          return {
            month: s.month,
            name: s.name,
            from: s.start,
            to: s.end,
            ended: s.ended,
            locked: s.locked,
            lockedThrough: s.lock.lockToDate,
            allChecksPass: s.passed,
            checks: s.checks.map((c) => ({
              title: c.title,
              status: c.status,
              summary: c.summary,
              count: c.count,
              items: c.items.slice(0, 5).map((i) => ({
                date: i.date ?? null,
                amount: i.amount ?? null,
                text: i.text,
                detail: i.detail ?? null,
              })),
            })),
          };
        }),
    });

    return tools;
  }
}
