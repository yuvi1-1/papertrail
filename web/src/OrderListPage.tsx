import { Link, useSearchParams } from 'react-router';
import { useApi, type OrderList, type OrderView } from './api';
import { RiskBadge, SERVICE_LABELS, STAGE_LABELS, formatDate } from './labels';

const RISK_FILTERS: Record<string, { label: string; matches: (order: OrderView) => boolean }> = {
  '': { label: 'All', matches: () => true },
  attention: { label: 'Late or at risk', matches: (order) => order.risk !== 'ON_TRACK' },
  late: { label: 'Late', matches: (order) => order.risk === 'LATE' },
  'at-risk': { label: 'At risk', matches: (order) => order.risk === 'AT_RISK' },
};

export function OrderListPage() {
  const { data, error } = useApi<OrderList>('/orders');
  // Filters live in the URL, so they survive opening an order and going back.
  const [params, setParams] = useSearchParams();
  const stage = params.get('stage') ?? '';
  const risk = params.get('risk') ?? '';

  function setFilter(name: string, value: string) {
    if (value) params.set(name, value);
    else params.delete(name);
    setParams(params, { replace: true });
  }

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p>Loading…</p>;

  const matchesRisk = (RISK_FILTERS[risk] ?? RISK_FILTERS['']).matches;
  const orders = data.orders.filter((order) => (!stage || order.stage === stage) && matchesRisk(order));

  return (
    <>
      <h1>All orders</h1>
      <p className="muted">Today is {formatDate(data.today)}. Earliest due date first.</p>
      <div className="filters">
        <label>
          Stage
          <select value={stage} onChange={(e) => setFilter('stage', e.target.value)}>
            <option value="">All</option>
            {Object.entries(STAGE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Late or at risk
          <select value={risk} onChange={(e) => setFilter('risk', e.target.value)}>
            {Object.entries(RISK_FILTERS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <span className="muted">{orders.length} of {data.orders.length} orders</span>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Service</th><th>Stage</th><th>Due</th><th>Customer needs it by</th></tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.reference}>
                <td><Link to={`/orders/${order.reference}`}>{order.reference}</Link></td>
                <td>{order.customerName}</td>
                <td>{SERVICE_LABELS[order.service]}</td>
                <td>{STAGE_LABELS[order.stage]}</td>
                <td className="nowrap">{formatDate(order.dueDate)} <RiskBadge order={order} /></td>
                <td>{order.neededBy ? formatDate(order.neededBy) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {orders.length === 0 && <p>No orders match these filters.</p>}
    </>
  );
}
