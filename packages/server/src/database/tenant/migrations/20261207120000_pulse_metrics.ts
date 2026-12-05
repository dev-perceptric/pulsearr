import { Knex } from 'knex';

// PulseARR B3: SaaS metrics. The MRR engine (PulseMetrics/lib/mrr) turns each Stripe customer's billing history into
// movements (new, expansion, contraction, churn, reactivation) and MRR levels over time. Money is whole cents in the
// company's base currency.
//   pulse_mrr_movements      every change in a customer's MRR
//   pulse_mrr_customer_days  each customer's MRR from from_day until the day before to_day (null: still)
//   pulse_mrr_customers      each customer's MRR now, and why it couldn't be built when it couldn't
//   pulse_mrr_daily          the company's totals for every day, rebuilt from the movements
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('pulse_mrr_movements', (table) => {
    table.increments('id');
    table.integer('source_id').unsigned().notNullable();
    table.string('customer_id', 64).notNullable();
    table.string('subscription_id', 64).nullable();
    table.date('day').notNullable();
    table.dateTime('at').notNullable();
    table.string('kind', 16).notNullable();
    table.bigInteger('amount').notNullable();
    table.bigInteger('mrr_before').notNullable();
    table.bigInteger('mrr_after').notNullable();
    table.string('currency', 3).notNullable();
    table.bigInteger('original_amount').notNullable();
    table.string('original_currency', 3).notNullable();
    table.string('rate', 32).notNullable();
    table.string('cause_type', 16).notNullable();
    table.string('cause_id', 64).notNullable();
    table.index(['source_id', 'day']);
    table.index(['source_id', 'customer_id']);
  });
  await knex.schema.createTable('pulse_mrr_customer_days', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('customer_id', 64).notNullable();
    table.date('from_day').notNullable();
    table.date('to_day').nullable();
    table.bigInteger('mrr').notNullable();
    table.bigInteger('mrr_native').notNullable();
    table.string('native_currency', 3).notNullable();
    table.string('rate', 32).notNullable();
    table.primary(['source_id', 'customer_id', 'from_day']);
    table.index(['source_id', 'from_day']);
  });
  await knex.schema.createTable('pulse_mrr_customers', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('customer_id', 64).notNullable();
    table.bigInteger('mrr').notNullable().defaultTo(0);
    table.string('native_currency', 3).nullable();
    table.bigInteger('mrr_native').notNullable().defaultTo(0);
    table.date('first_day').nullable();
    table.date('last_change').nullable();
    table.text('error').nullable();
    table.dateTime('built_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'customer_id']);
    table.index(['source_id', 'mrr']);
  });
  await knex.schema.createTable('pulse_mrr_daily', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.date('day').notNullable();
    table.bigInteger('mrr').notNullable();
    table.bigInteger('new_mrr').notNullable();
    table.bigInteger('expansion_mrr').notNullable();
    table.bigInteger('reactivation_mrr').notNullable();
    table.bigInteger('contraction_mrr').notNullable();
    table.bigInteger('churned_mrr').notNullable();
    table.integer('active_customers').notNullable();
    table.integer('new_customers').notNullable();
    table.integer('reactivated_customers').notNullable();
    table.integer('churned_customers').notNullable();
    table.primary(['source_id', 'day']);
  });
  await knex.schema.alterTable('pulse_stripe_sources', (table) => {
    table.dateTime('metrics_built_at', { precision: 3 }).nullable();
    table.text('metrics_error').nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  for (const t of [
    'pulse_mrr_daily',
    'pulse_mrr_customers',
    'pulse_mrr_customer_days',
    'pulse_mrr_movements',
  ])
    await knex.schema.dropTableIfExists(t);
  await knex.schema.alterTable('pulse_stripe_sources', (table) => {
    table.dropColumn('metrics_built_at');
    table.dropColumn('metrics_error');
  });
}
