import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';

/**
 * Formats a populated Cart document into a consistent structure with
 * server-calculated subtotalCents and totalItems.
 */
function formatCart(cartDoc) {
  if (!cartDoc) {
    return { items: [], subtotalCents: 0, totalItems: 0 };
  }

  let subtotalCents = 0;
  let totalItems = 0;
  const items = [];

  for (const item of cartDoc.items) {
    const product = item.productId;
    if (!product || !product._id) {
      continue;
    }

    const lineTotalCents = product.priceCents * item.quantity;
    if (product.isActive) {
      subtotalCents += lineTotalCents;
      totalItems += item.quantity;
    }

    items.push({
      productId: product._id.toString(),
      name: product.name,
      sku: product.sku,
      priceCents: product.priceCents,
      stock: product.stock,
      isActive: product.isActive,
      imageUrl: product.imageUrl,
      quantity: item.quantity,
      lineTotalCents,
    });
  }

  return { items, subtotalCents, totalItems };
}

async function loadPopulatedCart(userId) {
  const cart = await Cart.findOne({ userId }).populate(
    'items.productId',
    'name sku priceCents stock isActive imageUrl'
  );
  return formatCart(cart);
}

/**
 * Fetches the authenticated user's cart with current product pricing and stock info.
 */
export async function getCart(userId) {
  try {
    return await loadPopulatedCart(userId);
  } catch (err) {
    throw new AppError(`Failed to load cart: ${err.message}`, 500, 'CART_FETCH_ERROR');
  }
}

/**
 * Adds a quantity of an active product to the user's cart, checking stock bounds.
 */
export async function addCartItem(userId, { productId, quantity = 1 }) {
  try {
    if (!productId) {
      throw new AppError('productId is required', 400, 'VALIDATION_ERROR');
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new AppError('quantity must be an integer >= 1', 400, 'VALIDATION_ERROR');
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      throw new AppError('Product not found or unavailable', 404, 'PRODUCT_NOT_FOUND');
    }

    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }

    const existingItem = cart.items.find((item) => item.productId.toString() === productId);
    const nextQuantity = (existingItem ? existingItem.quantity : 0) + quantity;

    if (nextQuantity > product.stock) {
      throw new AppError(
        `Cannot add ${quantity} unit(s). Only ${product.stock} available in stock`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }

    if (existingItem) {
      existingItem.quantity = nextQuantity;
    } else {
      cart.items.push({ productId, quantity });
    }

    await cart.save();
    return await loadPopulatedCart(userId);
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError' || err.name === 'ValidationError') {
      throw err;
    }
    throw new AppError(`Failed to add item to cart: ${err.message}`, 500, 'CART_ADD_ERROR');
  }
}

/**
 * Sets an exact quantity for a cart item (quantity 0 removes the item).
 */
export async function updateCartItemQuantity(userId, productId, quantity) {
  try {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new AppError('quantity must be an integer >= 0', 400, 'VALIDATION_ERROR');
    }

    if (quantity === 0) {
      return await removeCartItem(userId, productId);
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      throw new AppError('Product not found or unavailable', 404, 'PRODUCT_NOT_FOUND');
    }

    if (quantity > product.stock) {
      throw new AppError(
        `Requested quantity (${quantity}) exceeds available stock (${product.stock})`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      throw new AppError('Cart not found', 404, 'CART_NOT_FOUND');
    }

    const item = cart.items.find((entry) => entry.productId.toString() === productId);
    if (!item) {
      throw new AppError('Item not found in cart', 404, 'CART_ITEM_NOT_FOUND');
    }

    item.quantity = quantity;
    await cart.save();
    return await loadPopulatedCart(userId);
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError' || err.name === 'ValidationError') {
      throw err;
    }
    throw new AppError(`Failed to update cart item: ${err.message}`, 500, 'CART_UPDATE_ERROR');
  }
}

/**
 * Removes a single product line from the user's cart.
 */
export async function removeCartItem(userId, productId) {
  try {
    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return { items: [], subtotalCents: 0, totalItems: 0 };
    }

    cart.items = cart.items.filter((entry) => entry.productId.toString() !== productId);
    await cart.save();
    return await loadPopulatedCart(userId);
  } catch (err) {
    if (err instanceof AppError || err.name === 'CastError') {
      throw err;
    }
    throw new AppError(`Failed to remove cart item: ${err.message}`, 500, 'CART_REMOVE_ERROR');
  }
}

/**
 * Clears all items from the user's cart (called after payment confirmation).
 */
export async function clearCart(userId) {
  try {
    await Cart.updateOne({ userId }, { $set: { items: [] } });
    return { items: [], subtotalCents: 0, totalItems: 0 };
  } catch (err) {
    throw new AppError(`Failed to clear cart: ${err.message}`, 500, 'CART_CLEAR_ERROR');
  }
}
