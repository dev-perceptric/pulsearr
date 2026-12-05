import { Knex } from 'knex';

// PulseARR B4: revenue recognition. Each paid Stripe invoice line is spread over the months it pays for
// (PulseRevRec/lib/schedule.ts). Money is whole cents in the company's base currency.
//   pulse_rev_rec_lines     every counted invoice line: when it was paid, how much, how much was refunded
//   pulse_rev_rec_months    each line's revenue by month (month is the first day of the month)
//   pulse_rev_rec_refunds   refunds on counted invoices (revenue part, tax taken out)
//   pulse_rev_rec_credits   credit on each customer's Stripe balance from each day on
//   pulse_rev_rec_postings  the monthly deferred revenue journals, with a fingerprint like B2's bookings
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('pulse_rev_rec_lines', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('invoice_id', 64).notNullable();
    table.string('line_id', 64).notNullable();
    table.string('customer_id', 64).notNullable();
    table.string('subscription_id', 64).nullable();
    table.date('billed_day').notNullable();
    table.bigInteger('amount').notNullable();
    table.bigInteger('refunded').notNullable().defaultTo(0);
    table.primary(['source_id', 'invoice_id', 'line_id']);
    table.index(['source_id', 'customer_id']);
    table.index(['source_id', 'billed_day']);
  });
  await knex.schema.createTable('pulse_rev_rec_months', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('invoice_id', 64).notNullable();
    table.string('line_id', 64).notNullable();
    table.string('customer_id', 64).notNullable();
    table.date('billed_month').notNullable();
    table.date('month').notNullable();
    table.bigInteger('amount').notNullable();
    table.primary(['source_id', 'invoice_id', 'line_id', 'month']);
    table.index(['source_id', 'month']);
    table.index(['source_id', 'customer_id']);
  });
  await knex.schema.createTable('pulse_rev_rec_refunds', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('refund_id', 64).notNullable();
    table.string('invoice_id', 64).notNullable();
    table.string('customer_id', 64).notNullable();
    table.date('day').notNullable();
    table.bigInteger('amount').notNullable();
    table.primary(['source_id', 'refund_id']);
    table.index(['source_id', 'customer_id']);
  });
  await knex.schema.createTable('pulse_rev_rec_credits', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('customer_id', 64).notNullable();
    table.date('day').notNullable();
    table.bigInteger('credit').notNullable();
    table.primary(['source_id', 'customer_id', 'day']);
  });
  await knex.schema.createTable('pulse_rev_rec_postings', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('posting_key', 32).notNullable();
    table.date('date').notNullable();
    table.bigInteger('amount').notNullable();
    table.integer('manual_journal_id').unsigned().nullable();
    table.string('hash', 64).notNullable();
    table.dateTime('posted_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'posting_key']);
  });
  await knex.schema.alterTable('pulse_stripe_sources', (table) => {
    table.json('revrec').nullable();
    table.dateTime('revrec_built_at', { precision: 3 }).nullable();
    table.dateTime('revrec_posted_at', { precision: 3 }).nullable();
    table.text('revrec_error').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable('pulse_stripe_sources', (table) => {
    table.dropColumn('revrec');
    table.dropColumn('revrec_built_at');
    table.dropColumn('revrec_posted_at');
    table.dropColumn('revrec_error');
  });
  for (const t of [
    'pulse_rev_rec_postings',
    'pulse_rev_rec_credits',
    'pulse_rev_rec_refunds',
    'pulse_rev_rec_months',
    'pulse_rev_rec_lines',
  ])
    await knex.schema.dropTableIfExists(t);
}
