// PulseARR B3: ported from the old PulseARR app (src/lib/mrr) without changes to the rules.
// The MRR engine (docs/m1-plan.md section 3). Pure TypeScript that Node runs directly, for the tests and the worker.
//
//   fromStripe(data, { currency, asOf, fx })  Stripe objects for one customer → MrrInput
//   buildCustomer(input)                       → { mrr, segments, days, movements }
//   feedItems(input, result)                   → the customer's live feed items

export {
  buildCustomer,
  monthlyFactor,
  periodAmount,
  uniqueById,
  MissingDataError,
  MRR_FIELDS,
  UNPAID_CHURN_DAYS,
} from './engine';
export { feedItems } from './feed';
export { rateFinder, MissingRateError, MAX_STALE_DAYS } from './fx';
export {
  fromStripe,
  mapCoupon,
  mapPrice,
  referencedIds,
  type StripeData,
} from './stripe';
export { dayText, parseDay, dayOf } from './days';
export type * from './types';
