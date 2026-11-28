import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage, getOrder, transitionOrder } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import type { OrderResponse, TransitionAction } from '../types';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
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

  async function act(action: TransitionAction, label: string) {
    if (!order) return;
    try {
      setActing(true);
      setError(null);
      setSuccess(null);
      const updated = await transitionOrder(order.id, action);
      setOrder(updated);
      setSuccess(`Order ${label.toLowerCase()} successfully.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setActing(false);
    }
  }

  if (loading) return <Spinner label="Loading order..." />;
  if (!order) return <ErrorBanner message={error ?? 'Order not found'} />;

  const canPack = order.status === 'PLACED';
  const canShip = order.status === 'PACKED';
  const canCancel = order.status === 'PLACED' || order.status === 'PACKED';

  return (
    <div>
      <Link to="/orders" style={{ color: 'var(--color-primary)', fontSize: '0.9rem' }}>
        ← Back to orders
      </Link>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.75rem',
          marginBottom: '0.25rem',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{order.reference}</h2>
        <StatusBadge status={order.status} />
      </div>

      <p style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
        Placed on {new Date(order.createdAt).toLocaleString()}
      </p>

      <ErrorBanner message={error} />
      {success && <div className="success-banner">{success}</div>}

      <section
        style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          boxShadow: 'var(--shadow-sm)',
          padding: '1.25rem',
          marginTop: '1rem',
        }}
      >
        <h3 style={{ marginTop: 0, fontSize: '1rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Line items
        </h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--color-border)', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
              <th style={{ padding: '10px 4px' }}>Product</th>
              <th style={{ padding: '10px 4px', textAlign: 'right' }}>Price</th>
              <th style={{ padding: '10px 4px', textAlign: 'right' }}>Qty</th>
              <th style={{ padding: '10px 4px', textAlign: 'right' }}>Line total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.productId} style={{ borderBottom: '1px solid #f1f3f6' }}>
                <td style={{ padding: '10px 4px' }}>{item.productName}</td>
                <td style={{ padding: '10px 4px', textAlign: 'right' }}>
                  ₹{item.priceAtOrder.toFixed(2)}
                </td>
                <td style={{ padding: '10px 4px', textAlign: 'right' }}>{item.quantity}</td>
                <td style={{ padding: '10px 4px', textAlign: 'right' }}>
                  ₹{item.lineTotal.toFixed(2)}
                </td>
              </tr>
            ))}
            <tr style={{ fontWeight: 700 }}>
              <td colSpan={3} style={{ padding: '12px 4px', textAlign: 'right', fontSize: '0.95rem' }}>
                Order total
              </td>
              <td style={{ padding: '12px 4px', textAlign: 'right', fontSize: '1.1rem' }}>
                ₹{order.totalAmount.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section
        style={{
          marginTop: '1.5rem',
          padding: '1rem 1.25rem',
          background: 'var(--color-surface)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <h3 style={{ marginTop: 0, fontSize: '1rem', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Fulfilment actions
        </h3>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            disabled={!canPack || acting}
            onClick={() => act('PACK', 'Packed')}
            style={actionButtonStyle(!canPack || acting, 'var(--color-warning)')}
          >
            Mark as Packed
          </button>
          <button
            disabled={!canShip || acting}
            onClick={() => act('SHIP', 'Shipped')}
            style={actionButtonStyle(!canShip || acting, 'var(--color-success)')}
          >
            Mark as Shipped
          </button>
          <button
            disabled={!canCancel || acting}
            onClick={() => act('CANCEL', 'Cancelled')}
            style={actionButtonStyle(!canCancel || acting, 'var(--color-danger)')}
          >
            Cancel order
          </button>
        </div>
        {!canPack && !canShip && !canCancel && (
          <p style={{ marginTop: '0.75rem', marginBottom: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
            No further actions available for an order in status {order.status}.
          </p>
        )}
      </section>
    </div>
  );
}

function actionButtonStyle(disabled: boolean, color: string): React.CSSProperties {
  return {
    padding: '9px 18px',
    backgroundColor: disabled ? '#eceff1' : color,
    color: disabled ? '#9aa0a6' : 'white',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    fontWeight: 500,
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'opacity 120ms ease',
    opacity: disabled ? 1 : 1,
  };
}
