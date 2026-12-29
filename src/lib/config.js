// Optional features that need real accounts behind them. Each is off until configured.

/** Where estimate requests are sent. Without it the landing page does not show the form. */
export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';

/** Selling Pro also needs STRIPE_SECRET_KEY on the server and something that grants the plan. */
export const BILLING_ENABLED = import.meta.env.VITE_BILLING_ENABLED === 'true';
