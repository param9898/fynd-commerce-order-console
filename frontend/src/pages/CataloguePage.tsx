import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createOrder, extractErrorMessage, fetchProducts } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import type { CartItem, Product } from '../types';

export default function CataloguePage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      const created = await createOrder({
        items: cart.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
      });
      setCart([]);
      await loadProducts();
      navigate(`/orders/${created.id}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p>Loading catalogue...</p>;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
      <section>
        <h2>Catalogue</h2>
        <ErrorBanner message={error} />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: '1rem',
          }}
        >
          {products.map((product) => {
            const outOfStock = product.stock === 0;
            return (
              <div
                key={product.id}
                style={{
                  border: '1px solid #e0e0e0',
                  borderRadius: '6px',
                  padding: '1rem',
                  backgroundColor: 'white',
                }}
              >
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1rem' }}>
                  {product.name}
                </h3>
                <p style={{ margin: '0 0 0.25rem', color: '#555' }}>
                  ₹{product.price.toFixed(2)}
                </p>
                <p
                  style={{
                    margin: '0 0 0.75rem',
                    color: outOfStock ? '#c62828' : '#2e7d32',
                    fontSize: '0.9rem',
                  }}
                >
                  {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
                </p>
                <button
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  style={{
                    width: '100%',
                    padding: '6px',
                    backgroundColor: outOfStock ? '#eeeeee' : '#1565c0',
                    color: outOfStock ? '#999' : 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: outOfStock ? 'not-allowed' : 'pointer',
                  }}
                >
                  Add to cart
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <aside>
        <h2>Cart</h2>
        {cart.length === 0 ? (
          <p style={{ color: '#888' }}>Cart is empty. Add items from the catalogue.</p>
        ) : (
          <>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '1rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>
                  <th style={{ padding: '6px 4px' }}>Item</th>
                  <th style={{ padding: '6px 4px' }}>Qty</th>
                  <th style={{ padding: '6px 4px', textAlign: 'right' }}>Total</th>
                  <th style={{ padding: '6px 4px' }}></th>
                </tr>
              </thead>
              <tbody>
                {cart.map((item) => (
                  <tr key={item.product.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '6px 4px' }}>{item.product.name}</td>
                    <td style={{ padding: '6px 4px' }}>
                      <input
                        type="number"
                        min="1"
                        max={item.product.stock}
                        value={item.quantity}
                        onChange={(e) =>
                          updateQuantity(item.product.id, Number(e.target.value))
                        }
                        style={{ width: '60px', padding: '2px 4px' }}
                      />
                    </td>
                    <td style={{ padding: '6px 4px', textAlign: 'right' }}>
                      ₹{(item.product.price * item.quantity).toFixed(2)}
                    </td>
                    <td style={{ padding: '6px 4px' }}>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#c62828',
                          cursor: 'pointer',
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginBottom: '1rem', fontWeight: 600, textAlign: 'right' }}>
              Total: ₹{cartTotal.toFixed(2)}
            </div>
            <button
              onClick={submitOrder}
              disabled={submitting}
              style={{
                width: '100%',
                padding: '10px',
                backgroundColor: submitting ? '#90caf9' : '#1565c0',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '1rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Placing order...' : 'Place order'}
            </button>
          </>
        )}
      </aside>
    </div>
  );
}
