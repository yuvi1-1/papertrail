import { useCallback, useEffect, useState } from 'react';
// Types only, so none of the server's code ends up in the browser.
import type { OrderView } from '../../server/orders/order-view';
import type { HistoryEntry } from '../../server/orders/orders.service';
import type { CustomerStatus } from '../../server/status/customer-status';

export type { CustomerStatus, HistoryEntry, OrderView };
export type OrderList = { today: string; orders: OrderView[] };
export type OrderDetail = OrderView & { history: HistoryEntry[] };

/** Calls the API and throws an Error with a readable message when it says no. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("We couldn't reach the server. Check your connection and try again.");
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error([data?.message ?? 'Something went wrong. Try again.'].flat().join(' '));
  return data;
}

/** Loads data when the page opens. `reload` fetches it again. */
export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, [path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, reload };
}
