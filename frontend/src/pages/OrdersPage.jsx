import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../components/OrderStatusBadge.jsx';
import { cancelOrderRequest, fetchMyOrdersRequest } from '../services/orderApi.js';
import { formatCurrency } from '../utils/formatters.js';

const CANCELLABLE = new Set(['PENDING_PAYMENT', 'PAID', 'PROCESSING']);

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetchMyOrdersRequest({ page: 1, limit: 20 }, controller.signal)
      .then((data) => {
        setOrders(data.items);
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
  }, []);

  async function handleCancel(orderId) {
    setCancellingId(orderId);
    setError('');
    try {
      const data = await cancelOrderRequest(orderId);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-500">Loading your orders...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
        <p className="text-sm text-slate-600">
          Historical prices and item names stay frozen exactly as purchased.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">You haven&apos;t placed any orders yet.</p>
          <Link to="/" className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline">
            Explore Storefront
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-base font-bold text-slate-900">{order.orderNumber}</p>
                  <p className="text-xs text-slate-500">
                    Placed on {new Date(order.createdAt).toLocaleString()}
                    {order.payment?.transactionRef && ` · Ref: ${order.payment.transactionRef}`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <OrderStatusBadge status={order.status} />
                  {CANCELLABLE.has(order.status) && (
                    <button
                      type="button"
                      disabled={cancellingId === order._id}
                      onClick={() => handleCancel(order._id)}
                      className="rounded-lg border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {cancellingId === order._id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  )}
                </div>
              </div>

              <ul className="mt-3 space-y-2 text-sm">
                {order.items.map((item, idx) => (
                  <li key={`${order._id}-${idx}`} className="flex justify-between">
                    <span className="text-slate-700">
                      {item.nameSnapshot} ({item.skuSnapshot}) &times; {item.quantity}
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatCurrency(item.unitPriceCents * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm">
                <span className="text-xs text-slate-500">
                  Ship to: {order.shippingAddress?.fullName}, {order.shippingAddress?.city},{' '}
                  {order.shippingAddress?.country}
                </span>
                <span className="font-bold text-slate-900">
                  Total: {formatCurrency(order.totalCents)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
