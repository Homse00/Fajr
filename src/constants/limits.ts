/** Kortaste och längsta intervall mellan larm, i minuter. */
export const MIN_INTERVAL_MINUTES = 1;
export const MAX_INTERVAL_MINUTES = 30;

/**
 * iOS behåller högst 64 väntande lokala notiser per app; resten släpps tyst av systemet.
 * FAJR schemalägger aldrig fler än SCHEDULE_BUDGET åt gången och lämnar marginal.
 */
export const IOS_PENDING_NOTIFICATION_LIMIT = 64;
export const SCHEDULE_BUDGET = 60;

/** Längsta tillåtna Fajr-fönster (start till slut), som skydd mot felinmatning. */
export const MAX_WINDOW_MINUTES = 6 * 60;

export const WEEK_LENGTH_DAYS = 7;
