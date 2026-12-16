import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/cartService.js';

export async function getCartHandler(req, res) {
  const cart = await getCart(req.user.id);
  res.status(200).json({ success: true, data: { cart } });
}

export async function addCartItemHandler(req, res) {
  const { productId, quantity } = req.body || {};
  const cart = await addCartItem(req.user.id, { productId, quantity });
  res.status(200).json({ success: true, data: { cart } });
}

export async function updateCartItemHandler(req, res) {
  const { quantity } = req.body || {};
  const cart = await updateCartItemQuantity(req.user.id, req.params.productId, quantity);
  res.status(200).json({ success: true, data: { cart } });
}

export async function removeCartItemHandler(req, res) {
  const cart = await removeCartItem(req.user.id, req.params.productId);
  res.status(200).json({ success: true, data: { cart } });
}

export async function clearCartHandler(req, res) {
  const cart = await clearCart(req.user.id);
  res.status(200).json({ success: true, data: { cart } });
}
