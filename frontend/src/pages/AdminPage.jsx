import { useCallback, useEffect, useState } from 'react';
import { OrderStatusBadge } from '../components/OrderStatusBadge.jsx';
import { fetchAllOrdersRequest, updateOrderStatusRequest } from '../services/orderApi.js';
import {
  adjustProductStockRequest,
  archiveProductRequest,
  createProductRequest,
  fetchInventoryLogs,
  fetchLowStockProducts,
  fetchProducts,
  updateProductRequest,
} from '../services/productApi.js';
import { formatCurrency } from '../utils/formatters.js';

const ADMIN_TRANSITIONS = {
  PENDING_PAYMENT: ['CANCELLED'],
  PAID: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  PAYMENT_FAILED: [],
};

const EMPTY_PRODUCT_FORM = {
  name: '',
  sku: '',
  category: 'peripherals',
  priceDollars: '',
  stock: '10',
  lowStockThreshold: '5',
  description: '',
};

export function AdminPage() {
  const [activeTab, setActiveTab] = useState('products');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Products & Stock tab state
  const [products, setProducts] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [stockDeltas, setStockDeltas] = useState({});
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Orders tab state
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');

  // Inventory logs tab state
  const [logs, setLogs] = useState([]);

  const loadProductsData = useCallback(async () => {
    const [prodData, lowData] = await Promise.all([
      fetchProducts({ includeInactive: 'true', limit: 50 }),
      fetchLowStockProducts(),
    ]);
    setProducts(prodData.items);
    setLowStock(lowData.products);
  }, []);

  const loadOrdersData = useCallback(async (statusFilter) => {
    const data = await fetchAllOrdersRequest({ status: statusFilter || undefined, limit: 50 });
    setOrders(data.items);
  }, []);

  const loadLogsData = useCallback(async () => {
    const data = await fetchInventoryLogs({ limit: 50 });
    setLogs(data.items);
  }, []);

  useEffect(() => {
    setError('');
    if (activeTab === 'products') {
      loadProductsData().catch((err) => setError(err.message));
    } else if (activeTab === 'orders') {
      loadOrdersData(orderStatusFilter).catch((err) => setError(err.message));
    } else if (activeTab === 'logs') {
      loadLogsData().catch((err) => setError(err.message));
    }
  }, [activeTab, orderStatusFilter, loadProductsData, loadOrdersData, loadLogsData]);

  async function handleCreateProduct(e) {
    e.preventDefault();
    setCreatingProduct(true);
    setError('');
    setNotice('');

    try {
      const priceCents = Math.round(Number(productForm.priceDollars) * 100);
      await createProductRequest({
        name: productForm.name.trim(),
        sku: productForm.sku.trim(),
        category: productForm.category,
        priceCents,
        stock: Number.parseInt(productForm.stock, 10) || 0,
        lowStockThreshold: Number.parseInt(productForm.lowStockThreshold, 10) || 5,
        description: productForm.description.trim(),
      });
      setProductForm(EMPTY_PRODUCT_FORM);
      setNotice('Product created successfully.');
      await loadProductsData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingProduct(false);
    }
  }

  async function handleAdjustStock(productId) {
    const rawDelta = stockDeltas[productId];
    const delta = Number.parseInt(rawDelta, 10);
    if (!Number.isInteger(delta) || delta === 0) {
      setError('Enter a non-zero integer delta (e.g., 10 or -2).');
      return;
    }

    setError('');
    setNotice('');
    try {
      await adjustProductStockRequest(productId, { delta });
      setStockDeltas((prev) => ({ ...prev, [productId]: '' }));
      setNotice('Stock adjusted and audit log recorded.');
      await loadProductsData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleArchive(product) {
    setError('');
    setNotice('');
    try {
      if (product.isActive) {
        await archiveProductRequest(product._id);
        setNotice(`Archived ${product.name}.`);
      } else {
        await updateProductRequest(product._id, { isActive: true });
        setNotice(`Restored ${product.name}.`);
      }
      await loadProductsData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleTransitionOrder(orderId, nextStatus) {
    setError('');
    setNotice('');
    try {
      const data = await updateOrderStatusRequest(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      setNotice(`Order updated to ${nextStatus}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  const tabClass = (tab) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition ${
      activeTab === tab
        ? 'bg-indigo-600 text-white'
        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-600">
            Manage catalog, atomic stock adjustments, order fulfillment, and audit logs.
          </p>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => setActiveTab('products')} className={tabClass('products')}>
            Products &amp; Stock
          </button>
          <button type="button" onClick={() => setActiveTab('orders')} className={tabClass('orders')}>
            Orders
          </button>
          <button type="button" onClick={() => setActiveTab('logs')} className={tabClass('logs')}>
            Inventory Logs
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {activeTab === 'products' && (
        <div className="space-y-6">
          {lowStock.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Low-Stock Alerts ({lowStock.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {lowStock.map((item) => (
                  <span
                    key={item._id}
                    className="rounded-full bg-white px-3 py-1 text-xs font-medium text-amber-900 shadow-sm"
                  >
                    {item.name} ({item.stock} left / min {item.lowStockThreshold})
                  </span>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleCreateProduct}
            className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3"
          >
            <h2 className="text-base font-semibold text-slate-900 sm:col-span-3">
              Add New Product
            </h2>
            <input
              type="text"
              required
              placeholder="Product name"
              value={productForm.name}
              onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="SKU (e.g., KB-001)"
              value={productForm.sku}
              onChange={(e) => setProductForm((p) => ({ ...p, sku: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={productForm.category}
              onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="peripherals">Peripherals</option>
              <option value="electronics">Electronics</option>
              <option value="accessories">Accessories</option>
              <option value="audio">Audio</option>
            </select>

            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="Price ($ e.g. 89.99)"
              value={productForm.priceDollars}
              onChange={(e) => setProductForm((p) => ({ ...p, priceDollars: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Initial Stock"
              value={productForm.stock}
              onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Low Stock Threshold"
              value={productForm.lowStockThreshold}
              onChange={(e) =>
                setProductForm((p) => ({ ...p, lowStockThreshold: e.target.value }))
              }
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Short description"
              value={productForm.description}
              onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
            />
            <button
              type="submit"
              disabled={creatingProduct}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300"
            >
              {creatingProduct ? 'Creating...' : 'Create Product'}
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Adjust (+/-)</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{product.name}</p>
                      <p className="text-xs text-slate-500">
                        {product.sku} &middot; {product.category}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium">{formatCurrency(product.priceCents)}</td>
                    <td className="px-4 py-3 font-semibold">{product.stock}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          placeholder="+10 / -2"
                          value={stockDeltas[product._id] || ''}
                          onChange={(e) =>
                            setStockDeltas((prev) => ({ ...prev, [product._id]: e.target.value }))
                          }
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(product._id)}
                          className="rounded bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700"
                        >
                          Apply
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(product)}
                        className={`rounded px-2.5 py-1 text-xs font-medium ${
                          product.isActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        {product.isActive ? 'Active (Archive)' : 'Archived (Restore)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-700">Filter Status:</label>
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              <option value="">All Statuses</option>
              {Object.keys(ADMIN_TRANSITIONS).map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Allowed Transitions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const nextOptions = ADMIN_TRANSITIONS[order.status] || [];
                  return (
                    <tr key={order._id}>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {order.userId?.name || 'Customer'} ({order.userId?.email || '—'})
                      </td>
                      <td className="px-4 py-3 font-medium">{formatCurrency(order.totalCents)}</td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          {nextOptions.length === 0 ? (
                            <span className="text-xs text-slate-400">Terminal state</span>
                          ) : (
                            nextOptions.map((nextStatus) => (
                              <button
                                key={nextStatus}
                                type="button"
                                onClick={() => handleTransitionOrder(order._id, nextStatus)}
                                className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                              >
                                &rarr; {nextStatus}
                              </button>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Delta</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {log.productId?.name || 'Product'}{' '}
                    <span className="text-xs text-slate-500">({log.productId?.sku || '—'})</span>
                  </td>
                  <td
                    className={`px-4 py-3 font-bold ${
                      log.changeAmount > 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {log.changeAmount > 0 ? `+${log.changeAmount}` : log.changeAmount}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {log.previousStock} &rarr; {log.newStock}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-700">{log.reason}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{log.referenceId || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
