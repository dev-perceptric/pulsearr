import { Knex } from 'knex';

// PulseARR B5: AI bookkeeping. Bank lines the bank rules miss are labeled by Claude (PulseAiBooks/lib/prompt.ts).
//   pulse_ai_books_settings  one row: on or off, label on its own above the bar, the bar, the last run
//   pulse_ai_suggestions     Claude's suggestion for each bank line and what became of it
//   pulse_ai_rule_offers     "make a bank rule?" offers, after the same kind of line is corrected twice
//   pulse_ai_runs            each run: how many lines, how they went, and the tokens used
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('pulse_ai_books_settings', (table) => {
    table.increments('id');
    table.boolean('enabled').notNullable().defaultTo(false);
    table.boolean('auto_label').notNullable().defaultTo(true);
    table.decimal('threshold', 4, 3).notNullable().defaultTo(0.9);
    table.integer('updated_by').unsigned().nullable();
    table.dateTime('last_run_at', { precision: 3 }).nullable();
    table.string('last_error', 500).nullable();
    table.dateTime('updated_at', { precision: 3 }).nullable();
  });
  await knex.schema.createTable('pulse_ai_suggestions', (table) => {
    table.integer('uncategorized_transaction_id').unsigned().primary();
    table.integer('bank_account_id').unsigned().notNullable();
    table.string('line_key', 80).notNullable().defaultTo('');
    table.string('direction', 3).notNullable();
    table.integer('account_id').unsigned().nullable();
    table.string('transaction_type', 32).nullable();
    table.string('vendor', 120).notNullable().defaultTo('');
    table.decimal('confidence', 4, 3).notNullable().defaultTo(0);
    table.decimal('model_confidence', 4, 3).notNullable().defaultTo(0);
    table.string('note', 255).nullable();
    // review | auto | accepted | corrected | undone | failed
    table.string('status', 12).notNullable();
    table.string('model', 64).nullable();
    table.integer('cashflow_transaction_id').unsigned().nullable();
    table.integer('final_account_id').unsigned().nullable();
    table.integer('attempts').unsigned().notNullable().defaultTo(0);
    table.string('error', 500).nullable();
    table.dateTime('created_at', { precision: 3 }).notNullable();
    table.dateTime('decided_at', { precision: 3 }).nullable();
    table.integer('decided_by').unsigned().nullable();
    table.index(['status']);
    table.index(['line_key', 'direction']);
  });
  await knex.schema.createTable('pulse_ai_rule_offers', (table) => {
    table.increments('id');
    table.string('line_key', 80).notNullable();
    table.string('direction', 3).notNullable();
    table.integer('account_id').unsigned().notNullable();
    table.string('vendor', 120).notNullable().defaultTo('');
    // open | created | dismissed
    table.string('status', 12).notNullable().defaultTo('open');
    table.integer('bank_rule_id').unsigned().nullable();
    table.integer('examples').unsigned().notNullable().defaultTo(0);
    table.dateTime('created_at', { precision: 3 }).notNullable();
    table.dateTime('decided_at', { precision: 3 }).nullable();
    table.unique(['line_key', 'direction', 'account_id']);
  });
  await knex.schema.createTable('pulse_ai_runs', (table) => {
    table.increments('id');
    table.string('model', 64).notNullable();
    table.dateTime('started_at', { precision: 3 }).notNullable();
    table.dateTime('finished_at', { precision: 3 }).nullable();
    table.integer('lines').unsigned().notNullable().defaultTo(0);
    table.integer('auto').unsigned().notNullable().defaultTo(0);
    table.integer('review').unsigned().notNullable().defaultTo(0);
    table.integer('failed').unsigned().notNullable().defaultTo(0);
    table.integer('input_tokens').unsigned().notNullable().defaultTo(0);
    table.integer('output_tokens').unsigned().notNullable().defaultTo(0);
    table.integer('cache_read_tokens').unsigned().notNullable().defaultTo(0);
    table.integer('cache_write_tokens').unsigned().notNullable().defaultTo(0);
    table.string('error', 500).nullable();
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTableIfExists('pulse_ai_runs');
  await knex.schema.dropTableIfExists('pulse_ai_rule_offers');
  await knex.schema.dropTableIfExists('pulse_ai_suggestions');
  await knex.schema.dropTableIfExists('pulse_ai_books_settings');
}
