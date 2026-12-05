import { BaseModel } from '@/models/Model';

/** PulseARR B3 (system database): one day's European Central Bank rate, 1 `base` (EUR) buys `rate` of `quote`. */
export class PulseFxRate extends BaseModel {
  day!: string;
  base!: string;
  quote!: string;
  rate!: string;

  static get tableName() {
    return 'pulse_fx_rates';
  }

  static get idColumn() {
    return ['day', 'base', 'quote'];
  }
}
