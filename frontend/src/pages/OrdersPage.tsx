import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, listOrders } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import type { OrderResponse, OrderStatus } from '../types';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, [status]);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      const data = await listOrders(
        search.trim() || undefined,
        status || undefined
      );
      setOrders(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    load();
  }

  function clearSearch() {
    setSearch('');
    setStatus('');
    setTimeout(load, 0);
  }

  return (
    <div>
      <h2>Orders</h2>
      <ErrorBanner message={error} />

      <form
        onSubmit={handleSearchSubmit}
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.25rem',
          alignItems: 'center',
          background: 'var(--color-surface)',
          padding: '1rem',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--color-border)',
        }}
      >
        <input
          type="text"
          placeholder="Search by order reference (e.g. ORD-ABCD1234)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: '8px 12px',
            flex: 1,
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
          }}
        />
        <button type="submit" className="btn btn-primary">
          Search
        </button>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus | '')}
          style={{
            padding: '8px 12px',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            background: 'white',
          }}
        >
          <option value="">All statuses</option>
          <option value="PLACED">Placed</option>
          <option value="PACKED">Packed</option>
          <option value="SHIPPED">Shipped</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        {(search || status) && (
          <button
            type="button"
            onClick={clearSearch}
            style={{
              background: 'none',
              border: '1px solid var(--color-border)',
              color: 'var(--color-text-muted)',
              padding: '8px 12px',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            Clear
          </button>
        )}
      </form>

      {loading ? (
        <Spinner label="Loading orders..." />
      ) : orders.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '3rem 1rem',
            background: 'var(--color-surface)',
            borderRadius: 'var(--radius-md)',
            border: '1px dashed var(--color-border)',
            color: 'var(--color-text-muted)',
          }}
        >
          <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</div>
          <p style={{ margin: 0, fontWeight: 500 }}>No orders found</p>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
            Try clearing filters or place an order from the catalogue.
          </p>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Status</th>
              <th>Items</th>
              <th style={{ textAlign: 'right' }}>Total</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <Link to={`/orders/${order.id}`} style={{ fontWeight: 500 }}>
                    {order.reference}
                  </Link>
                </td>
                <td>
                  <StatusBadge status={order.status} />
                </td>
                <td>{order.items.length}</td>
                <td style={{ textAlign: 'right', fontWeight: 500 }}>
                  ₹{order.totalAmount.toFixed(2)}
                </td>
                <td style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
                  {new Date(order.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
