// What a pasted key has to be able to read, by the name Stripe gives each permission (docs.stripe.com/keys/permissions-reference).
// The setup lists these names (Stripe's own page can be searched by them) and the key check tries each one.

export const KEY_READS: { permission: string; path: string }[] = [
  { permission: "customer_read", path: "/v1/customers" },
  { permission: "product_read", path: "/v1/products" },
  { permission: "plan_read", path: "/v1/prices" },
  { permission: "coupon_read", path: "/v1/coupons" },
  { permission: "subscription_read", path: "/v1/subscriptions" },
  { permission: "invoice_read", path: "/v1/invoices" },
  { permission: "charge_read", path: "/v1/charges" },
  { permission: "event_read", path: "/v1/events" },
];

/** The permission Stripe's "not allowed" message asks for ("Having the 'rak_event_read' permission would allow this"), or null. */
export const askedFor = (message: string): string | null => /'(?:rak_)?([a-z][a-z_]*_read)'/.exec(message)?.[1] ?? null;
