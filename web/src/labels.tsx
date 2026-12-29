import type { OrderView } from './api';

export const STAGE_LABELS: Record<OrderView['stage'], string> = {
  RECEIVED: 'Received',
  DOCS_CHECKED: 'Documents checked',
  SUBMITTED: 'Submitted',
  ISSUED: 'Issued',
  DELIVERED: 'Delivered',
  ON_HOLD: 'On hold',
};

export const SERVICE_LABELS: Record<OrderView['service'], string> = {
  POLICE_CERT: 'Police certificate',
  APOSTILLE: 'Apostille',
  FINGERPRINT: 'Fingerprinting',
};

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function RiskBadge({ order }: { order: OrderView }) {
  if (order.risk === 'LATE') return <span className="badge late">Late</span>;
  if (order.risk === 'AT_RISK') return <span className="badge at-risk">At risk</span>;
  return null;
}
