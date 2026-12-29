import { Link } from 'react-router';
import { useApi, type TodaysPicks } from './api';
import { SERVICE_LABELS, STAGE_LABELS, formatDate } from './labels';

export function TodayPage() {
  const { data, error } = useApi<TodaysPicks>('/orders/today');
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p>Loading…</p>;

  return (
    <>
      <h1>Today's 10</h1>
      <p className="muted">
        {formatDate(data.today)}: {data.picks.length} of {data.openOrders} open orders. Closest deadline first, using
        our due date or the customer's date, whichever is earlier. Submitted and held orders appear once they have
        waited 3 working days.
      </p>
      <div className="table-scroll">
        <table>
          <thead>
            <tr><th>#</th><th>Order</th><th>What to do</th><th>Why now</th></tr>
          </thead>
          <tbody>
            {data.picks.map((pick, index) => <PickRow key={pick.order.reference} pick={pick} position={index + 1} />)}
          </tbody>
        </table>
      </div>
      {data.picks.length === 0 && <p>Nothing needs work today.</p>}
    </>
  );
}

function PickRow({ pick, position }: { pick: TodaysPicks['picks'][number]; position: number }) {
  const { order } = pick;
  const waiting = order.stage === 'SUBMITTED' || order.stage === 'ON_HOLD';
  return (
    <tr>
      <td>{position}</td>
      <td>
        <Link to={`/orders/${order.reference}`}>{order.reference}</Link>
        <div className="muted">{order.customerName}, {SERVICE_LABELS[order.service]}</div>
      </td>
      <td>
        {pick.action}
        {order.stage === 'ON_HOLD' && <div className="muted">{order.holdReason ?? 'No reason recorded'}</div>}
        {order.possibleDuplicates.length > 0 && (
          <div className="muted">Possible duplicate of {order.possibleDuplicates.join(', ')}</div>
        )}
      </td>
      <td>
        {describeDeadline(pick)}
        {waiting && <div className="muted">{STAGE_LABELS[order.stage]} since {formatDate(order.stageSince)}</div>}
      </td>
    </tr>
  );
}

function describeDeadline({ order, deadline, daysLeft }: TodaysPicks['picks'][number]): string {
  const whose = deadline === order.dueDate ? 'Due' : 'Customer needs it by';
  const days = Math.abs(daysLeft) === 1 ? '1 working day' : `${Math.abs(daysLeft)} working days`;
  const when = daysLeft < 0 ? `${days} ago` : daysLeft === 0 ? 'today' : `in ${days}`;
  return `${whose} ${formatDate(deadline)} (${when})`;
}
