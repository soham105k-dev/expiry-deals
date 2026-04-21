import { useState } from "react";

export const useCart = () => {
  const [cart, setCart] = useState([]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id
            ? { ...i, cartQty: Math.min(i.cartQty + 1, product.quantity_available) }
            : i
        );
      }
      return [...prev, { ...product, cartQty: 1 }];
    });
  };

  const removeFromCart = (productId) =>
    setCart((prev) => prev.filter((i) => i.id !== productId));

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.discounted_price * item.cartQty,
    0
  );

  const cartCount = cart.reduce((sum, item) => sum + item.cartQty, 0);

  return { cart, addToCart, removeFromCart, clearCart, cartTotal, cartCount };
};