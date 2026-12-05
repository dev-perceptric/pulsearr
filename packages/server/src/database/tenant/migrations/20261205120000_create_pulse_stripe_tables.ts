// PulseARR: the company's Stripe connection and the Stripe data it imports (B1). The data tables follow
// TABLES in modules/PulseStripe/lib/rows.ts: typed columns for lookups and `raw`, the object as Stripe returned it.
import type { Knex } from 'knex';

const DATA_TABLES = [
  'pulse_stripe_customers',
  'pulse_stripe_products',
  'pulse_stripe_prices',
  'pulse_stripe_coupons',
  'pulse_stripe_subscriptions',
  'pulse_stripe_subscription_items',
  'pulse_stripe_invoices',
  'pulse_stripe_invoice_lines',
  'pulse_stripe_charges',
  'pulse_stripe_refunds',
  'pulse_stripe_disputes',
  'pulse_stripe_payouts',
  'pulse_stripe_balance_transactions',
];

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('pulse_stripe_sources', (table) => {
    table.increments('id');
    table.string('kind', 16).notNullable(); // stripe_app | stripe_key
    table.string('account_id', 64).notNullable();
    table.string('account_name', 255).nullable();
    table.boolean('livemode').notNullable().defaultTo(false);
    table.string('currency', 3).nullable();
    table.string('status', 16).notNullable(); // importing | live | error
    table.text('api_key').nullable(); // sealed
    table.text('access_token').nullable(); // sealed
    table.text('refresh_token').nullable(); // sealed
    table.dateTime('token_expires_at', { precision: 3 }).nullable();
    table.json('backfill').nullable();
    table.string('last_event_id', 64).nullable();
    table.dateTime('last_event_at', { precision: 3 }).nullable();
    table.dateTime('last_synced_at', { precision: 3 }).nullable();
    table.text('last_error').nullable();
    table.integer('connected_by').unsigned().nullable();
    table.timestamps();
  });
  await knex.schema.createTable('pulse_stripe_events', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('type', 128).notNullable();
    table.dateTime('created', { precision: 3 }).notNullable();
    table.string('object_id', 64).nullable();
    table.string('customer_id', 64).nullable();
    table.json('changed').nullable();
    table.string('sync_type', 32).nullable();
    table.string('sync_id', 64).nullable();
    table.dateTime('received_at', { precision: 3 }).notNullable();
    table.dateTime('processed_at', { precision: 3 }).nullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'sync_id', 'processed_at']);
  });
  await knex.schema.createTable('pulse_stripe_customers', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('email', 255).nullable();
    table.string('name', 255).nullable();
    table.string('currency', 64).nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.boolean('deleted').nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_products', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('name', 255).nullable();
    table.boolean('active').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_prices', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('product_id', 64).nullable();
    table.string('currency', 64).nullable();
    table.string('type', 64).nullable();
    table.string('billing_scheme', 64).nullable();
    table.string('tiers_mode', 64).nullable();
    table.bigInteger('unit_amount').nullable();
    table.decimal('unit_amount_decimal', 30, 12).nullable();
    table.string('interval', 64).nullable();
    table.integer('interval_count').nullable();
    table.string('usage_type', 64).nullable();
    table.boolean('active').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_coupons', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('name', 255).nullable();
    table.decimal('percent_off', 30, 12).nullable();
    table.bigInteger('amount_off').nullable();
    table.string('currency', 64).nullable();
    table.string('duration', 64).nullable();
    table.integer('duration_in_months').nullable();
    table.boolean('valid').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_subscriptions', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('customer_id', 64).nullable();
    table.string('status', 64).nullable();
    table.string('currency', 64).nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.dateTime('start_date', { precision: 3 }).nullable();
    table.dateTime('current_period_start', { precision: 3 }).nullable();
    table.dateTime('current_period_end', { precision: 3 }).nullable();
    table.dateTime('trial_start', { precision: 3 }).nullable();
    table.dateTime('trial_end', { precision: 3 }).nullable();
    table.dateTime('cancel_at', { precision: 3 }).nullable();
    table.boolean('cancel_at_period_end').nullable();
    table.dateTime('canceled_at', { precision: 3 }).nullable();
    table.dateTime('ended_at', { precision: 3 }).nullable();
    table.json('pause_collection').nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'customer_id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_subscription_items', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('subscription_id', 64).nullable();
    table.string('price_id', 64).nullable();
    table.bigInteger('quantity').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'subscription_id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_invoices', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('customer_id', 64).nullable();
    table.string('subscription_id', 64).nullable();
    table.string('status', 64).nullable();
    table.string('billing_reason', 64).nullable();
    table.string('collection_method', 64).nullable();
    table.string('currency', 64).nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.dateTime('due_date', { precision: 3 }).nullable();
    table.dateTime('finalized_at', { precision: 3 }).nullable();
    table.dateTime('paid_at', { precision: 3 }).nullable();
    table.bigInteger('amount_due').nullable();
    table.bigInteger('amount_paid').nullable();
    table.bigInteger('amount_remaining').nullable();
    table.bigInteger('subtotal').nullable();
    table.bigInteger('total').nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'customer_id']);
    table.index(['source_id', 'subscription_id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_invoice_lines', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('invoice_id', 64).notNullable();
    table.string('id', 64).notNullable();
    table.string('customer_id', 64).nullable();
    table.string('subscription_id', 64).nullable();
    table.string('subscription_item_id', 64).nullable();
    table.string('price_id', 64).nullable();
    table.string('type', 64).nullable();
    table.boolean('proration').nullable();
    table.bigInteger('quantity').nullable();
    table.bigInteger('amount').nullable();
    table.bigInteger('discount_amount').nullable();
    table.string('currency', 64).nullable();
    table.dateTime('period_start', { precision: 3 }).nullable();
    table.dateTime('period_end', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'invoice_id', 'id']);
    table.index(['source_id', 'customer_id']);
    table.index(['source_id', 'subscription_id']);
  });
  await knex.schema.createTable('pulse_stripe_charges', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('customer_id', 64).nullable();
    table.string('invoice_id', 64).nullable();
    table.string('payment_intent_id', 64).nullable();
    table.string('status', 64).nullable();
    table.bigInteger('amount').nullable();
    table.bigInteger('amount_refunded').nullable();
    table.string('currency', 64).nullable();
    table.boolean('paid').nullable();
    table.boolean('refunded').nullable();
    table.string('failure_code', 64).nullable();
    table.text('failure_message').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'customer_id']);
    table.index(['source_id', 'invoice_id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_refunds', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('charge_id', 64).nullable();
    table.string('customer_id', 64).nullable();
    table.bigInteger('amount').nullable();
    table.string('currency', 64).nullable();
    table.string('status', 64).nullable();
    table.text('reason').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'charge_id']);
    table.index(['source_id', 'customer_id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_disputes', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.string('charge_id', 64).nullable();
    table.bigInteger('amount').nullable();
    table.string('currency', 64).nullable();
    table.string('status', 64).nullable();
    table.text('reason').nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'charge_id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable('pulse_stripe_payouts', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('id', 64).notNullable();
    table.bigInteger('amount').nullable();
    table.string('currency', 64).nullable();
    table.string('status', 64).nullable();
    table.string('type', 64).nullable();
    table.string('method', 64).nullable();
    table.dateTime('arrival_date', { precision: 3 }).nullable();
    table.boolean('automatic').nullable();
    table.string('balance_transaction_id', 64).nullable();
    table.dateTime('created', { precision: 3 }).nullable();
    table.json('raw').nullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'id']);
    table.index(['source_id', 'created']);
  });
  await knex.schema.createTable(
    'pulse_stripe_balance_transactions',
    (table) => {
      table.integer('source_id').unsigned().notNullable();
      table.string('id', 64).notNullable();
      table.string('type', 64).nullable();
      table.string('reporting_category', 64).nullable();
      table.string('source_id_ref', 64).nullable();
      table.string('payout_id', 64).nullable();
      table.bigInteger('amount').nullable();
      table.bigInteger('fee').nullable();
      table.bigInteger('net').nullable();
      table.string('currency', 64).nullable();
      table.decimal('exchange_rate', 30, 12).nullable();
      table.string('status', 64).nullable();
      table.dateTime('available_on', { precision: 3 }).nullable();
      table.dateTime('created', { precision: 3 }).nullable();
      table.json('raw').nullable();
      table.dateTime('updated_at', { precision: 3 }).notNullable();
      table.primary(['source_id', 'id']);
      table.index(['source_id', 'payout_id']);
      table.index(['source_id', 'created']);
    },
  );
}

export async function down(knex: Knex): Promise<void> {
  for (const t of [
    ...DATA_TABLES,
    'pulse_stripe_events',
    'pulse_stripe_sources',
  ]) {
    await knex.schema.dropTableIfExists(t);
  }
}
