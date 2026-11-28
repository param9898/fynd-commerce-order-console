import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder, extractErrorMessage, fetchProducts } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import Spinner from '../components/Spinner';
import type { CartItem, Product } from '../types';

export default function CataloguePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchProducts();
      setProducts(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function addToCart(product: Product) {
    const existing = cart.find((item) => item.product.id === product.id);
    const currentQty = existing?.quantity ?? 0;
    if (currentQty + 1 > product.stock) {
      setError(`Only ${product.stock} units of ${product.name} available`);
      return;
    }
    setError(null);
    setSuccess(null);
    setCart((prev) => {
      const existingInPrev = prev.find((item) => item.product.id === product.id);
      if (existingInPrev) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function updateQuantity(productId: number, quantity: number) {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const clamped = Math.min(quantity, product.stock);
    if (clamped < quantity) {
      setError(`Only ${product.stock} units of ${product.name} available`);
    } else {
      setError(null);
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: clamped } : item
      )
    );
  }

  function removeFromCart(productId: number) {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  async function submitOrder() {
    if (cart.length === 0) return;
    try {
      setSubmitting(true);
      setError(null);
      setSuccess(null);
      const created = await createOrder({
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      setCart([]);
      await loadProducts();
      setSuccess(`Order ${created.reference} placed. Redirecting...`);
      setTimeout(() => navigate(`/orders/${created.id}`), 600);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner label="Loading catalogue..." />;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
      <section>
        <h2>Catalogue</h2>
        <ErrorBanner message={error} />
        {success && <div className="success-banner">{success}</div>}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          {products.map((product) => {
            const outOfStock = product.stock === 0;
            const lowStock = product.stock > 0 && product.stock <= 5;
            return (
              <div key={product.id} className="card">
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.05rem', fontWeight: 600 }}>
                  {product.name}
                </h3>
                <p style={{ margin: '0 0 0.25rem', color: 'var(--color-text)', fontSize: '1.1rem', fontWeight: 600 }}>
                  ₹{product.price.toFixed(2)}
                </p>
                <p
                  style={{
                    margin: '0 0 0.85rem',
                    color: outOfStock ? 'var(--color-danger)' : lowStock ? 'var(--color-warning)' : 'var(--color-success)',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                  }}
                >
                  {outOfStock
                    ? 'Out of stock'
                    : lowStock
                      ? `Only ${product.stock} left`
                      : `${product.stock} in stock`}
                </p>
                <button
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  {outOfStock ? 'Unavailable' : 'Add to cart'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <aside>
        <div
          style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-sm)',
            padding: '1.25rem',
            position: 'sticky',
            top: '1rem',
          }}
        >
          <h2 style={{ marginTop: 0 }}>Cart</h2>
          {cart.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '1.5rem 0',
                color: 'var(--color-text-muted)',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🛒</div>
              <p style={{ margin: 0 }}>Your cart is empty</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem' }}>
                Add items from the catalogue to get started.
              </p>
            </div>
          ) : (
            <>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
                <thead>
                  <tr
                    style={{
                      textAlign: 'left',
                      borderBottom: '1px solid var(--color-border)',
                      fontSize: '0.8rem',
                      color: 'var(--color-text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <th style={{ padding: '8px 4px', fontWeight: 600 }}>Item</th>
                    <th style={{ padding: '8px 4px', fontWeight: 600 }}>Qty</th>
                    <th style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 600 }}>Total</th>
                    <th style={{ padding: '8px 4px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.product.id} style={{ borderBottom: '1px solid #f1f3f6' }}>
                      <td style={{ padding: '8px 4px', fontSize: '0.9rem' }}>{item.product.name}</td>
                      <td style={{ padding: '8px 4px' }}>
                        <input
                          type="number"
                          min="1"
                          max={item.product.stock}
                          value={item.quantity}
                          onChange={(e) => updateQuantity(item.product.id, Number(e.target.value))}
                          style={{
                            width: '60px',
                            padding: '4px 6px',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        />
                      </td>
                      <td style={{ padding: '8px 4px', textAlign: 'right', fontSize: '0.9rem' }}>
                        ₹{(item.product.price * item.quantity).toFixed(2)}
                      </td>
                      <td style={{ padding: '8px 4px', textAlign: 'right' }}>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-danger)',
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                          }}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.75rem 0',
                  borderTop: '1px solid var(--color-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>Total</span>
                <span style={{ fontWeight: 700, fontSize: '1.15rem' }}>₹{cartTotal.toFixed(2)}</span>
              </div>
              <button
                onClick={submitOrder}
                disabled={submitting}
                className="btn btn-primary"
                style={{ width: '100%', padding: '10px', fontSize: '1rem' }}
              >
                {submitting ? 'Placing order...' : 'Place order'}
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
