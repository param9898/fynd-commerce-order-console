import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, listOrders } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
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

  return (
    <div>
      <h2>Orders</h2>
      <ErrorBanner message={error} />

      <form
        onSubmit={handleSearchSubmit}
        style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', alignItems: 'center' }}
      >
        <input
          type="text"
          placeholder="Search by order reference (e.g. ORD-ABCD1234)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '6px 10px', flex: 1, border: '1px solid #ccc', borderRadius: '4px' }}
        />
        <button
          type="submit"
          style={{
            padding: '6px 14px',
            backgroundColor: '#1565c0',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          Search
        </button>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus | '')}
          style={{ padding: '6px 10px', border: '1px solid #ccc', borderRadius: '4px' }}
        >
          <option value="">All statuses</option>
          <option value="PLACED">Placed</option>
          <option value="PACKED">Packed</option>
          <option value="SHIPPED">Shipped</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </form>

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p style={{ color: '#888' }}>No orders found.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>
              <th style={{ padding: '10px' }}>Reference</th>
              <th style={{ padding: '10px' }}>Status</th>
              <th style={{ padding: '10px' }}>Items</th>
              <th style={{ padding: '10px', textAlign: 'right' }}>Total</th>
              <th style={{ padding: '10px' }}>Created</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr
                key={order.id}
                style={{ borderBottom: '1px solid #f0f0f0' }}
              >
                <td style={{ padding: '10px' }}>
                  <Link to={`/orders/${order.id}`} style={{ color: '#1565c0' }}>
                    {order.reference}
                  </Link>
                </td>
                <td style={{ padding: '10px' }}>
                  <StatusBadge status={order.status} />
                </td>
                <td style={{ padding: '10px' }}>{order.items.length}</td>
                <td style={{ padding: '10px', textAlign: 'right' }}>
                  ₹{order.totalAmount.toFixed(2)}
                </td>
                <td style={{ padding: '10px', color: '#666', fontSize: '0.9rem' }}>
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
