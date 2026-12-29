import { dueDate, riskOf } from '../rules/due-date.js';
import { STAGES, type Order, type Service, type Stage } from '../rules/order.js';

const SERVICE_NAMES: Record<Service, string> = {
  POLICE_CERT: 'Police certificate',
  APOSTILLE: 'Apostille',
  FINGERPRINT: 'Fingerprinting',
};

const STAGE_TEXT: Record<Stage, { headline: string; detail: string }> = {
  RECEIVED: { headline: 'We have your order', detail: "Next, we'll check your documents." },
  DOCS_CHECKED: { headline: 'Your documents are checked', detail: "Next, we'll submit your application." },
  SUBMITTED: { headline: 'Your application is submitted', detail: "We're waiting for your document to be issued." },
  ISSUED: { headline: 'Your document is ready', detail: "Next, we'll deliver it to you." },
  DELIVERED: { headline: 'Your order is delivered', detail: "There's nothing more you need to do." },
};

export interface CustomerStatus {
  reference: string;
  service: string;
  headline: string;
  detail: string;
  timing: string | null;
  stepsDone: number;
  totalSteps: number;
}

/**
 * Builds the customer's view field by field instead of removing private fields
 * from the order. A column added later stays private unless someone adds it here.
 */
export function toCustomerStatus(order: Order, today: string): CustomerStatus {
  const onHold = order.stage === 'ON_HOLD';
  const stage = onHold ? order.heldFrom! : (order.stage as Stage);
  const text = onHold
    ? {
        headline: 'Your order is paused',
        // The typed reason is an internal note, so it isn't shown.
        detail: 'We need to sort something out before we can continue. Contact us and quote your order reference to find out more.',
      }
    : STAGE_TEXT[stage];

  return {
    reference: order.reference,
    service: SERVICE_NAMES[order.service],
    ...text,
    timing: timing(order, today),
    stepsDone: STAGES.indexOf(stage) + 1,
    totalSteps: STAGES.length,
  };
}

function timing(order: Order, today: string): string | null {
  if (order.stage === 'DELIVERED') return null;
  const due = formatDate(dueDate(order));
  if (riskOf(order, today) === 'LATE') return `We aimed to finish by ${due}. We're sorry this is taking longer.`;
  if (order.stage === 'ON_HOLD') return `We were aiming for ${due}, but the pause may change this.`;
  return `We aim to finish by ${due}.`;
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}
