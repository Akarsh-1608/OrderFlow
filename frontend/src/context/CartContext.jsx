import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  addCartItemRequest,
  clearCartRequest,
  fetchCartRequest,
  removeCartItemRequest,
  updateCartItemRequest,
} from '../services/cartApi.js';
import { useAuth } from './AuthContext.jsx';

const EMPTY_CART = { items: [], subtotalCents: 0, totalItems: 0 };
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }

    setLoading(true);
    try {
      const data = await fetchCartRequest();
      setCart(data.cart);
      return data.cart;
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    fetchCartRequest(controller.signal)
      .then((data) => {
        setCart(data.cart);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setCart(EMPTY_CART);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isAuthenticated]);

  const addItem = useCallback(async (productId, quantity = 1) => {
    const data = await addCartItemRequest({ productId, quantity });
    setCart(data.cart);
    return data.cart;
  }, []);

  const updateQuantity = useCallback(async (productId, quantity) => {
    const data = await updateCartItemRequest(productId, quantity);
    setCart(data.cart);
    return data.cart;
  }, []);

  const removeItem = useCallback(async (productId) => {
    const data = await removeCartItemRequest(productId);
    setCart(data.cart);
    return data.cart;
  }, []);

  const clear = useCallback(async () => {
    const data = await clearCartRequest();
    setCart(data.cart);
    return data.cart;
  }, []);

  const value = {
    cart,
    loading,
    refreshCart,
    addItem,
    updateQuantity,
    removeItem,
    clear,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return ctx;
}
