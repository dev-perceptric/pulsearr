import { Knex } from 'knex';

// PulseARR B7: Pulse, the analyst. One "what changed" note per month: why profit, burn and MRR moved, with the top
// three reasons. `facts` holds the numbers the note was written from (PulseAnalyst/lib/changes.ts); every number in
// the note was checked against them.
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('pulse_analyst_notes', (table) => {
    table.string('month', 7).primary();
    table.text('note').notNullable();
    // claude | plain (written from the facts without AI)
    table.string('source', 10).notNullable();
    table.string('model', 64).nullable();
    table.text('facts', 'longtext').notNullable();
    table.integer('checked').unsigned().notNullable().defaultTo(0);
    table.text('unverified').nullable();
    table.string('error', 500).nullable();
    table.dateTime('created_at', { precision: 3 }).notNullable();
    table.dateTime('updated_at', { precision: 3 }).notNullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('pulse_analyst_notes');
}
