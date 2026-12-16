import {
  cancelOrder,
  createOrderFromCart,
  getMyOrders,
  getOrderById,
  listAllOrders,
  updateOrderStatus,
} from '../services/orderService.js';

export async function createOrderHandler(req, res) {
  const { shippingAddress } = req.body || {};
  const order = await createOrderFromCart(req.user.id, shippingAddress);

  res.status(201).json({
    success: true,
    data: { order },
  });
}

export async function getMyOrdersHandler(req, res) {
  const result = await getMyOrders(req.user.id, req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getAllOrdersHandler(req, res) {
  const result = await listAllOrders(req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
}

export async function getOrderHandler(req, res) {
  const order = await getOrderById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    data: { order },
  });
}

export async function cancelOrderHandler(req, res) {
  const order = await cancelOrder(req.params.id, req.user);
  res.status(200).json({
    success: true,
    data: { order },
  });
}

export async function updateOrderStatusHandler(req, res) {
  const { status } = req.body || {};
  const order = await updateOrderStatus(req.params.id, status, req.user);
  res.status(200).json({
    success: true,
    data: { order },
  });
}
