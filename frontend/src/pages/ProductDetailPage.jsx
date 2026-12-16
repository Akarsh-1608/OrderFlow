import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { fetchProductById } from '../services/productApi.js';
import { formatCurrency } from '../utils/formatters.js';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchProductById(id, controller.signal)
      .then((data) => {
        setProduct(data.product);
        setQuantity(1);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [id]);

  async function handleAdd() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }

    setAdding(true);
    setError('');
    setSuccessMsg('');
    try {
      await addItem(product._id, quantity);
      setSuccessMsg(`Added ${quantity} unit(s) to your cart.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading product...</p>;
  }

  if (!product) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
        <p className="text-sm text-rose-700">{error || 'Product not found'}</p>
        <Link to="/" className="mt-3 inline-block text-sm font-medium text-indigo-600">
          Back to storefront
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
        &larr; Back to catalog
      </Link>

      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-2">
        <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-slate-100">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <span className="text-sm font-medium uppercase tracking-wider text-slate-400">
              {product.category}
            </span>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
                {product.category}
              </span>
              <span className="text-xs text-slate-400">SKU: {product.sku}</span>
            </div>

            <h1 className="text-3xl font-bold text-slate-900">{product.name}</h1>
            <p className="text-2xl font-bold text-indigo-600">
              {formatCurrency(product.priceCents)}
            </p>
            <p className="text-sm leading-relaxed text-slate-600">
              {product.description || 'No description provided.'}
            </p>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <p className="text-sm font-medium text-slate-700">
              Availability:{' '}
              <span className={outOfStock ? 'text-rose-600' : 'text-emerald-600'}>
                {outOfStock ? 'Out of stock' : `${product.stock} unit(s) available`}
              </span>
            </p>

            {!outOfStock && (
              <div className="flex items-center gap-3">
                <label htmlFor="qty" className="text-sm font-medium text-slate-700">
                  Quantity
                </label>
                <input
                  id="qty"
                  type="number"
                  min={1}
                  max={product.stock}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10) || 1;
                    setQuantity(Math.min(product.stock, Math.max(1, parsed)));
                  }}
                  className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                <button
                  type="button"
                  disabled={adding}
                  onClick={handleAdd}
                  className="flex-1 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300"
                >
                  {adding ? 'Adding...' : 'Add to Cart'}
                </button>
              </div>
            )}

            {error && <p className="text-sm text-rose-600">{error}</p>}
            {successMsg && <p className="text-sm font-medium text-emerald-600">{successMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
