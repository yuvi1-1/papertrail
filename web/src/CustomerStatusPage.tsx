import { useState, type FormEvent } from 'react';
import { api, type CustomerStatus } from './api';

export function CustomerStatusPage() {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<CustomerStatus | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function lookUp(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setStatus(null);
    setError('');
    try {
      setStatus(await api<CustomerStatus>('/status', { reference, email }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="customer">
      <h1>Where is my order?</h1>
      <form className="stacked" onSubmit={lookUp}>
        <label>
          Order reference
          <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="PT-1234" required />
        </label>
        <label>
          Email you ordered with
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <button disabled={loading}>{loading ? 'Checking…' : 'Check status'}</button>
      </form>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {status && (
          <section className="status">
            <p className="muted">{status.service}, order {status.reference}</p>
            <h2>{status.headline}</h2>
            <p>{status.detail}</p>
            {status.timing && <p>{status.timing}</p>}
            <progress value={status.stepsDone} max={status.totalSteps} aria-label="Progress" />
            <p className="muted">Step {status.stepsDone} of {status.totalSteps}</p>
          </section>
        )}
      </div>
    </main>
  );
}
