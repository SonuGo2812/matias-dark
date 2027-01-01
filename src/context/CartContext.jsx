import React, { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext();

// v2: items carry their billing period
const CART_KEY = "nexastudio_cart_v2";

const sumFor = (cart, billing) =>
  cart
    .filter((item) => item.billing === billing)
    .reduce((total, item) => total + item.price * item.quantity, 0);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {
      console.error("Failed to save cart to localStorage", e);
    }
  }, [cart]);

  // Lets the styles hide the chat widgets while the cart covers the page
  useEffect(() => {
    document.body.classList.toggle("nexa-cart-open", isCartOpen);
    return () => document.body.classList.remove("nexa-cart-open");
  }, [isCartOpen]);

  const addToCart = (tool, tier) => {
    const selectedTier = tier || tool.licenseTiers[0];
    const billing = selectedTier.billing || "monthly";
    const cartItemId = `${tool.id}-${selectedTier.id}-${billing}`;

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.cartItemId === cartItemId);
      if (existingItem) {
        return prevCart.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [
          ...prevCart,
          {
            cartItemId,
            toolId: tool.id,
            name: tool.name,
            tierName: selectedTier.tierName || selectedTier.name,
            billing,
            tierId: selectedTier.id,
            price: selectedTier.price,
            originalPrice: selectedTier.originalPrice,
            image: tool.bannerImage,
            quantity: 1,
          },
        ];
      }
    });

    setIsCartOpen(true);
  };

  const removeFromCart = (cartItemId) => {
    setCart((prevCart) => prevCart.filter((item) => item.cartItemId !== cartItemId));
  };

  const updateQuantity = (cartItemId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: newQty } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const monthlyTotal = sumFor(cart, "monthly");
  const yearlyTotal = sumFor(cart, "yearly");

  return (
    <CartContext.Provider
      value={{
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        monthlyTotal,
        yearlyTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
