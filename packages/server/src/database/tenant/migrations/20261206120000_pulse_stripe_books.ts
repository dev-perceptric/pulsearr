import { Knex } from 'knex';

// PulseARR B2: Stripe activity in the books. The source keeps the books settings (which accounts, from when) and the
// last run; pulse_stripe_bookings links each planned journal (a day of activity, or a payout) to the manual journal
// that books it, with a fingerprint of its lines so a run only rewrites journals whose Stripe data changed.
export async function up(knex: Knex): Promise<void> {
  await knex.schema.alterTable('pulse_stripe_sources', (table) => {
    table.json('books').nullable();
    table.dateTime('books_run_at', { precision: 3 }).nullable();
    table.text('books_error').nullable();
  });
  await knex.schema.createTable('pulse_stripe_bookings', (table) => {
    table.integer('source_id').unsigned().notNullable();
    table.string('booking_key', 120).notNullable();
    table.string('kind', 16).notNullable();
    table.date('date').notNullable();
    table.string('currency', 3).notNullable();
    table.integer('manual_journal_id').unsigned().nullable();
    table.string('hash', 64).notNullable();
    table.string('payout_id', 64).nullable();
    table.dateTime('booked_at', { precision: 3 }).notNullable();
    table.primary(['source_id', 'booking_key']);
    table.index(['source_id', 'kind']);
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('pulse_stripe_bookings');
  await knex.schema.alterTable('pulse_stripe_sources', (table) => {
    table.dropColumn('books');
    table.dropColumn('books_run_at');
    table.dropColumn('books_error');
  });
}
