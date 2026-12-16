import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/formatters.js';

export function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= product.lowStockThreshold;

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${product._id}` } });
      return;
    }

    setAdding(true);
    setFeedback(null);
    try {
      await addItem(product._id, 1);
      setFeedback({ type: 'ok', text: 'Added to cart' });
    } catch (err) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link to={`/products/${product._id}`} className="block aspect-[4/3] bg-slate-100">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-medium uppercase tracking-wider text-slate-400">
            {product.category}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
            {product.category}
          </span>

          {outOfStock ? (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
              Out of stock
            </span>
          ) : lowStock ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              Only {product.stock} left
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {product.stock} in stock
            </span>
          )}
        </div>

        <Link
          to={`/products/${product._id}`}
          className="text-base font-semibold text-slate-900 hover:text-indigo-600"
        >
          {product.name}
        </Link>

        <p className="mt-1 line-clamp-2 flex-1 text-sm text-slate-500">
          {product.description || `SKU: ${product.sku}`}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-lg font-bold text-slate-900">
            {formatCurrency(product.priceCents)}
          </span>

          <button
            type="button"
            disabled={outOfStock || adding}
            onClick={handleAddToCart}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {adding ? 'Adding...' : outOfStock ? 'Unavailable' : 'Add to Cart'}
          </button>
        </div>

        {feedback && (
          <p
            className={`mt-2 text-xs font-medium ${
              feedback.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    </div>
  );
}
