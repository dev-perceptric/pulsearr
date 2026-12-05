/**
 * PulseARR: which company each connected Stripe account belongs to, so a Stripe webhook (which names only the
 * account) reaches the right company database. One account can be connected to more than one company.
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  await knex.schema.createTable('pulse_stripe_accounts', (table) => {
    table.increments('id');
    table.string('account_id', 64).notNullable();
    table.boolean('livemode').notNullable().defaultTo(false);
    table.integer('tenant_id').unsigned().notNullable();
    table.timestamps();
    table.unique(['account_id', 'livemode', 'tenant_id']);
    table.index('tenant_id');
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('pulse_stripe_accounts');
};
