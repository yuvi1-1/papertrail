/**
 * The date the whole app treats as "today".
 * Change it here, or run e.g. `TODAY=2027-01-14 npm start`.
 * Set it to 'real' to use the actual date in India.
 */
export const TODAY = process.env.TODAY ?? '2027-01-11';

export const PORT = Number(process.env.PORT ?? 3000);
export const DB_FILE = process.env.DB_FILE ?? 'papertrail.db';
export const ORDERS_FILE = 'data/orders.json';
