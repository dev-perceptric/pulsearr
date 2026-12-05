/**
 * PulseARR B3: daily currency rates from the European Central Bank (1 EUR buys `rate` of `quote`), shared by every
 * company. The MRR engine converts a customer's MRR into the company currency at that day's rate.
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function (knex) {
  await knex.schema.createTable('pulse_fx_rates', (table) => {
    table.date('day').notNullable();
    table.string('base', 3).notNullable();
    table.string('quote', 3).notNullable();
    table.string('rate', 32).notNullable();
    table.primary(['day', 'base', 'quote']);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function (knex) {
  await knex.schema.dropTableIfExists('pulse_fx_rates');
};
