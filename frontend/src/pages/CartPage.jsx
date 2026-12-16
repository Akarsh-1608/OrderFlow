import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/formatters.js';

export function CartPage() {
  const { cart, loading, updateQuantity, removeItem, clear } = useCart();
  const navigate = useNavigate();

  const [busyProductId, setBusyProductId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');

  async function handleQuantityChange(productId, nextQty) {
    setBusyProductId(productId);
    setError('');
    try {
      await updateQuantity(productId, nextQty);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleRemove(productId) {
    setBusyProductId(productId);
    setError('');
    try {
      await removeItem(productId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleClear() {
    setClearing(true);
    setError('');
    try {
      await clear();
    } catch (err) {
      setError(err.message);
    } finally {
      setClearing(false);
    }
  }

  if (loading && cart.items.length === 0) {
    return <p className="text-sm text-slate-500">Loading your cart...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shopping Cart</h1>
          <p className="text-sm text-slate-600">
            Totals are calculated server-side from live catalog prices.
          </p>
        </div>

        {cart.items.length > 0 && (
          <button
            type="button"
            disabled={clearing}
            onClick={handleClear}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {clearing ? 'Clearing...' : 'Clear Cart'}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">Your cart is empty.</p>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Browse Storefront
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.items.map((item) => {
              const isBusy = busyProductId === item.productId;
              const unavailable = !item.isActive || item.stock <= 0;

              return (
                <div
                  key={item.productId}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <Link
                      to={`/products/${item.productId}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      SKU: {item.sku} &middot; Unit: {formatCurrency(item.priceCents)}
                    </p>
                    {unavailable ? (
                      <p className="mt-1 text-xs font-medium text-rose-600">
                        Currently out of stock or archived
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">{item.stock} available</p>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="flex items-center rounded-lg border border-slate-300">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuantityChange(item.productId, item.quantity - 1)}
                        className="px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="min-w-[2.25rem] text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isBusy || item.quantity >= item.stock}
                        onClick={() => handleQuantityChange(item.productId, item.quantity + 1)}
                        className="px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>

                    <span className="w-24 text-right text-sm font-bold text-slate-900">
                      {formatCurrency(item.lineTotalCents)}
                    </span>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemove(item.productId)}
                      className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
            <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items ({cart.totalItems})</span>
                <span>{formatCurrency(cart.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>Free</span>
              </div>
            </div>
            <div className="mt-4 flex justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span>{formatCurrency(cart.subtotalCents)}</span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="mt-5 w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
