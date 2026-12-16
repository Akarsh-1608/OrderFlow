import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderStatusBadge } from '../components/OrderStatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { createOrderRequest } from '../services/orderApi.js';
import { simulatePaymentRequest } from '../services/paymentApi.js';
import { formatCurrency } from '../utils/formatters.js';

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();

  const [address, setAddress] = useState({
    fullName: user?.name || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: '',
  });
  const [simulatedOutcome, setSimulatedOutcome] = useState('SUCCEEDED');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);

  function updateField(field, value) {
    setAddress((prev) => ({ ...prev, [field]: value }));
  }

  async function handleCheckout(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const orderData = await createOrderRequest(address);
      const idempotencyKey = crypto.randomUUID();

      const paymentResult = await simulatePaymentRequest({
        orderId: orderData.order._id,
        idempotencyKey,
        simulatedOutcome,
        method: 'SIMULATED_CARD',
      });

      setCompletedOrder(paymentResult.order);
      await refreshCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (completedOrder) {
    const succeeded = completedOrder.status === 'PAID';

    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-900">
            {succeeded ? 'Payment Confirmed!' : 'Payment Declined'}
          </h1>
          <OrderStatusBadge status={completedOrder.status} />
        </div>

        <p className="text-sm text-slate-600">
          Order <span className="font-semibold text-slate-900">{completedOrder.orderNumber}</span>
          {succeeded
            ? ` was paid (${completedOrder.payment?.transactionRef}) and your cart has been cleared.`
            : ' failed payment authorization. Reserved stock was released back to inventory and your cart items remain saved so you can retry.'}
        </p>

        <div className="rounded-lg bg-slate-50 p-4 text-sm">
          <div className="flex justify-between font-semibold text-slate-900">
            <span>Total</span>
            <span>{formatCurrency(completedOrder.totalCents)}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {!succeeded && (
            <button
              type="button"
              onClick={() => setCompletedOrder(null)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Retry Checkout
            </button>
          )}
          <Link
            to="/orders"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            View My Orders
          </Link>
          <Link
            to="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-sm font-medium text-slate-700">Your cart is empty.</p>
        <Link to="/" className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline">
          Return to Storefront
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleCheckout}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
          <p className="text-sm text-slate-600">
            Reserves stock atomically on order creation, then runs server-side payment simulation.
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={address.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Street Address</label>
            <input
              type="text"
              required
              value={address.street}
              onChange={(e) => updateField('street', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">City</label>
            <input
              type="text"
              required
              value={address.city}
              onChange={(e) => updateField('city', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">State / Province</label>
            <input
              type="text"
              required
              value={address.state}
              onChange={(e) => updateField('state', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Postal Code</label>
            <input
              type="text"
              required
              value={address.postalCode}
              onChange={(e) => updateField('postalCode', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Country</label>
            <input
              type="text"
              required
              value={address.country}
              onChange={(e) => updateField('country', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-slate-700">Phone</label>
            <input
              type="tel"
              required
              value={address.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
          <p className="text-sm font-semibold text-slate-900">Payment Gateway Simulator</p>
          <p className="mt-0.5 text-xs text-slate-600">
            Test both success (clears cart) and failure (releases reserved stock &amp; preserves cart).
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name="outcome"
                value="SUCCEEDED"
                checked={simulatedOutcome === 'SUCCEEDED'}
                onChange={(e) => setSimulatedOutcome(e.target.value)}
              />
              Simulate Approved Card
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="radio"
                name="outcome"
                value="FAILED"
                checked={simulatedOutcome === 'FAILED'}
                onChange={(e) => setSimulatedOutcome(e.target.value)}
              />
              Simulate Declined Card
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300"
        >
          {submitting
            ? 'Reserving Stock & Processing Payment...'
            : `Place Order & Pay (${formatCurrency(cart.subtotalCents)})`}
        </button>
      </form>

      <div className="h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Items ({cart.totalItems})</h2>
        <ul className="mt-4 space-y-3 border-b border-slate-100 pb-4 text-sm">
          {cart.items.map((item) => (
            <li key={item.productId} className="flex justify-between gap-2">
              <span className="text-slate-700">
                {item.name} &times; {item.quantity}
              </span>
              <span className="font-medium text-slate-900">
                {formatCurrency(item.lineTotalCents)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex justify-between text-base font-bold text-slate-900">
          <span>Total</span>
          <span>{formatCurrency(cart.subtotalCents)}</span>
        </div>
      </div>
    </div>
  );
}
