import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { api, useApi, type HistoryEntry, type OrderDetail } from './api';
import { RiskBadge, SERVICE_LABELS, STAGE_LABELS, formatDate } from './labels';
import { useStaffName } from './StaffLayout';

export function OrderPage() {
  const { reference } = useParams();
  const { data: order, error, reload } = useApi<OrderDetail>(`/orders/${reference}`);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!order) return <p>Loading…</p>;

  return (
    <>
      <h1>{order.reference} <RiskBadge order={order} /></h1>
      {order.possibleDuplicates.length > 0 && (
        <p className="notice">
          Possible duplicate of{' '}
          {order.possibleDuplicates.map((other) => <Link key={other} to={`/orders/${other}`}>{other}</Link>)}
          : same customer, service and date. Check with the customer before doing the work twice.
        </p>
      )}
      <dl>
        <dt>Customer</dt><dd>{order.customerName} ({order.email})</dd>
        <dt>Service</dt><dd>{SERVICE_LABELS[order.service]}</dd>
        <dt>Received</dt><dd>{formatDate(order.receivedOn)}</dd>
        <dt>Due</dt><dd>{formatDate(order.dueDate)}</dd>
        <dt>Customer needs it by</dt><dd>{order.neededBy ? formatDate(order.neededBy) : 'Not given'}</dd>
        <dt>Stage</dt><dd>{STAGE_LABELS[order.stage]} since {formatDate(order.stageSince)}</dd>
        {order.heldFrom && <><dt>Held from</dt><dd>{STAGE_LABELS[order.heldFrom]}</dd></>}
        {order.heldFrom && <><dt>Hold reason</dt><dd>{order.holdReason ?? 'None recorded'}</dd></>}
      </dl>
      {/* The key clears the hold form once the stage changes. */}
      <Actions key={order.stage} order={order} onChanged={reload} />
      <History entries={order.history} />
    </>
  );
}

function Actions({ order, onChanged }: { order: OrderDetail; onChanged: () => Promise<void> }) {
  const by = useStaffName();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function send(action: string, body: object = {}) {
    setSaving(true);
    setError('');
    try {
      await api(`/orders/${order.reference}/${action}`, { ...body, by });
      await onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function submitHold(event: FormEvent) {
    event.preventDefault();
    void send('hold', { reason });
  }

  if (order.stage === 'DELIVERED') return null;

  return (
    <section>
      <h2>Update this order</h2>
      {!by.trim() && <p className="notice">Type your name at the top of the page to make changes.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <fieldset disabled={saving || !by.trim()}>
        {order.nextStage && (
          <button onClick={() => send('move', { to: order.nextStage })}>Move to {STAGE_LABELS[order.nextStage]}</button>
        )}
        {order.heldFrom ? (
          <button onClick={() => send('resume')}>Take off hold, back to {STAGE_LABELS[order.heldFrom]}</button>
        ) : (
          <form onSubmit={submitHold}>
            <label>
              Reason for hold
              <input value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={500} />
            </label>
            <button className="secondary">Put on hold</button>
          </form>
        )}
      </fieldset>
    </section>
  );
}

function History({ entries }: { entries: HistoryEntry[] }) {
  return (
    <section>
      <h2>History</h2>
      {entries.length === 0 && <p className="muted">No changes made in this app yet.</p>}
      <ul className="history">
        {entries.map((entry) => (
          <li key={entry.id}>
            <strong>{STAGE_LABELS[entry.fromStage]} → {STAGE_LABELS[entry.toStage]}</strong>
            {entry.reason && <> (“{entry.reason}”)</>}
            <div className="muted">
              {entry.changedBy}, {formatDate(entry.changedAt.slice(0, 10))} at {entry.changedAt.slice(11, 16)}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
