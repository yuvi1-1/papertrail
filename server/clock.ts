import { TODAY } from './config.js';

// India has no daylight saving, so a fixed offset is safe.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Today as YYYY-MM-DD. */
export function today(): string {
  return TODAY === 'real' ? indiaTime().slice(0, 10) : TODAY;
}

/** Timestamp for history entries: the app's date with the real time of day in India. */
export function now(): string {
  return `${today()}T${indiaTime().slice(11, 19)}+05:30`;
}

function indiaTime(): string {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString();
}
