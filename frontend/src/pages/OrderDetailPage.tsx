import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage, getOrder, transitionOrder } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import StatusBadge from '../components/StatusBadge';
import type { OrderResponse, TransitionAction } from '../types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    if (!id) return;
    load(Number(id));
  }, [id]);

  async function load(orderId: number) {
    try {
      setLoading(true);
      setError(null);
      const data = await getOrder(orderId);
      setOrder(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function act(action: TransitionAction) {
    if (!order) return;
    try {
      setActing(true);
      setError(null);
      const updated = await transitionOrder(order.id, action);
      setOrder(updated);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setActing(false);
    }
  }

  if (loading) return <p>Loading order...</p>;
  if (!order) return <ErrorBanner message={error ?? 'Order not found'} />;

  const canPack = order.status === 'PLACED';
  const canShip = order.status === 'PACKED';
  const canCancel = order.status === 'PLACED' || order.status === 'PACKED';

  return (
    <div>
      <Link to="/orders" style={{ color: '#1565c0' }}>
        ← Back to orders
      </Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
        <h2 style={{ margin: 0 }}>{order.reference}</h2>
        <StatusBadge status={order.status} />
      </div>

      <p style={{ color: '#666', marginTop: '0.25rem' }}>
        Placed on {new Date(order.createdAt).toLocaleString()}
      </p>

      <ErrorBanner message={error} />

      <section
        style={{
          backgroundColor: 'white',
          border: '1px solid #e0e0e0',
          borderRadius: '6px',
          padding: '1rem',
          marginTop: '1rem',
        }}
      >
        <h3 style={{ marginTop: 0 }}>Line items</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>
              <th style={{ padding: '6px 4px' }}>Product</th>
              <th style={{ padding: '6px 4px', textAlign: 'right' }}>Price</th>
              <th style={{ padding: '6px 4px', textAlign: 'right' }}>Qty</th>
              <th style={{ padding: '6px 4px', textAlign: 'right' }}>Line total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.productId} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '6px 4px' }}>{item.productName}</td>
                <td style={{ padding: '6px 4px', textAlign: 'right' }}>
                  ₹{item.priceAtOrder.toFixed(2)}
                </td>
                <td style={{ padding: '6px 4px', textAlign: 'right' }}>{item.quantity}</td>
                <td style={{ padding: '6px 4px', textAlign: 'right' }}>
                  ₹{item.lineTotal.toFixed(2)}
                </td>
              </tr>
            ))}
            <tr style={{ fontWeight: 600 }}>
              <td colSpan={3} style={{ padding: '10px 4px', textAlign: 'right' }}>Order total</td>
              <td style={{ padding: '10px 4px', textAlign: 'right' }}>
                ₹{order.totalAmount.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section style={{ marginTop: '1.5rem', display: 'flex', gap: '0.5rem' }}>
        <button
          disabled={!canPack || acting}
          onClick={() => act('PACK')}
          style={actionButtonStyle(!canPack || acting, '#ef6c00')}
        >
          Mark as Packed
        </button>
        <button
          disabled={!canShip || acting}
          onClick={() => act('SHIP')}
          style={actionButtonStyle(!canShip || acting, '#2e7d32')}
        >
          Mark as Shipped
        </button>
        <button
          disabled={!canCancel || acting}
          onClick={() => act('CANCEL')}
          style={actionButtonStyle(!canCancel || acting, '#c62828')}
        >
          Cancel order
        </button>
      </section>
    </div>
  );
}

function actionButtonStyle(disabled: boolean, color: string): React.CSSProperties {
  return {
    padding: '8px 16px',
    backgroundColor: disabled ? '#eeeeee' : color,
    color: disabled ? '#999' : 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: disabled ? 'not-allowed' : 'pointer',
  };
}
