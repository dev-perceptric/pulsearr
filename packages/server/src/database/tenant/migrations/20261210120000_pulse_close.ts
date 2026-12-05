import { Knex } from 'knex';

// PulseARR B6: month-end close. One row per month that was closed (and maybe opened again).
// The lock itself is Bigcapital's own transactions locking ("all"); this table keeps who closed the month, when, what
// the lock date was before, and what the checks said.
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('pulse_close_months', (table) => {
    table.string('month', 7).primary();
    // closed | reopened
    table.string('status', 10).notNullable();
    table.date('lock_to_date').notNullable();
    table.date('prev_lock_to').nullable();
    table.dateTime('closed_at', { precision: 3 }).notNullable();
    table.integer('closed_by').unsigned().nullable();
    table.text('checks').nullable();
    table.dateTime('reopened_at', { precision: 3 }).nullable();
    table.integer('reopened_by').unsigned().nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('pulse_close_months');
}
