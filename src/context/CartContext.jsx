import { createContext, useCallback, useContext, useState } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [kitchenNote, setKitchenNote] = useState('');
  const [cartWarnings, setCartWarnings] = useState([]);

  const addItem = useCallback((menuItem, qty = 1) => {
    if (!menuItem.isAvailable) return;
    setItems((prev) => {
      const existing = prev.find((i) => i.menuItemId === menuItem.id);
      if (existing) {
        return prev.map((i) =>
          i.menuItemId === menuItem.id
            ? { ...i, quantity: Math.min(25, i.quantity + qty), price: Number(menuItem.price) }
            : i
        );
      }
      return [
        ...prev,
        {
          menuItemId: menuItem.id,
          name: menuItem.name,
          price: Number(menuItem.price),
          isVeg: menuItem.isVeg,
          imageUrl: menuItem.imageUrl,
          quantity: qty,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((menuItemId, delta) => {
    setItems((prev) =>
      prev
        .map((i) =>
          i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const replaceCartFromOrder = useCallback((orderItems, liveMenuMap) => {
    const warnings = [];
    const next = [];
    orderItems.forEach((oi) => {
      const live = liveMenuMap.get(oi.menuItemId);
      if (!live || live.isArchived || !live.isAvailable) {
        warnings.push(`${oi.itemNameSnapshot} is currently unavailable and was skipped.`);
        return;
      }
      if (Number(live.price) !== Number(oi.unitPriceAtPurchase)) {
        warnings.push(
          `${live.name} price updated from ₹${oi.unitPriceAtPurchase} to ₹${live.price}.`
        );
      }
      next.push({
        menuItemId: live.id,
        name: live.name,
        price: Number(live.price),
        isVeg: live.isVeg,
        imageUrl: live.imageUrl,
        quantity: oi.quantity,
      });
    });
    setItems(next);
    setCartWarnings(warnings);
    return warnings;
  }, []);

  // Re-sync cart against latest server prices & availability (PDF 7.4 & 15)
  const syncWithServerMenu = useCallback((liveMenu) => {
    if (!liveMenu?.length) return [];
    const liveMap = new Map(liveMenu.map((m) => [m.id, m]));
    const warnings = [];

    setItems((prev) => {
      if (prev.length === 0) return prev;
      const next = [];
      for (const entry of prev) {
        const live = liveMap.get(entry.menuItemId);
        if (!live || live.isArchived || !live.isAvailable) {
          warnings.push(`${entry.name} became sold out and was removed from your cart.`);
          continue;
        }
        const livePrice = Number(live.price);
        if (Math.abs(livePrice - entry.price) > 0.001) {
          warnings.push(
            `${live.name} price changed from ₹${entry.price.toFixed(2)} to ₹${livePrice.toFixed(2)}.`
          );
        }
        next.push({ ...entry, name: live.name, price: livePrice, isVeg: live.isVeg });
      }
      return next;
    });

    if (warnings.length) {
      setCartWarnings(warnings);
    }
    return warnings;
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setKitchenNote('');
    setCartWarnings([]);
  }, []);

  const totalCount = items.reduce((s, i) => s + i.quantity, 0);
  const totalAmount =
    Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;

  return (
    <CartContext.Provider
      value={{
        items,
        kitchenNote,
        setKitchenNote,
        cartWarnings,
        setCartWarnings,
        addItem,
        updateQuantity,
        replaceCartFromOrder,
        syncWithServerMenu,
        clearCart,
        totalCount,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
