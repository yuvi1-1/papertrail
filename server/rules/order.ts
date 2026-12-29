export const STAGES = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'] as const;
/** One of the five stages an order moves through. */
export type Stage = (typeof STAGES)[number];
/** Where an order is now: one of the five stages, or on hold. */
export type Status = Stage | 'ON_HOLD';

export const TARGET_WORKING_DAYS = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
} as const;
export type Service = keyof typeof TARGET_WORKING_DAYS;

export interface Order {
  reference: string;
  customerName: string;
  email: string;
  service: Service;
  receivedOn: string;
  stage: Status;
  stageSince: string;
  neededBy: string | null;
  heldFrom: Stage | null;
  holdReason: string | null;
}
