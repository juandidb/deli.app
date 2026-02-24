import React, { createContext, useContext, useMemo, useReducer } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartState } from '../types/domain';
import { cartReducer, getCartTotal, initialCartState } from './cartReducer';

const CART_KEY = '9delivery:cart';

type AddResult = { ok: true } | { ok: false; error: string };

type CartContextValue = {
  state: CartState;
  addItem: (params: {
    restaurantId: string;
    item: {
      id: string;
      name: string;
      price: number;
      image?: string;
      extras?: { id: string; name: string; price: number }[];
    };
  }) => AddResult;
  removeItem: (itemId: string) => void;
  setQuantity: (itemId: string, quantity: number) => void;
  setNote: (itemId: string, note: string) => void;
  clear: () => void;
  total: number;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);

  // Persist cart on each change
  React.useEffect(() => {
    if (state.items.length === 0) {
      AsyncStorage.removeItem(CART_KEY);
    } else {
      AsyncStorage.setItem(CART_KEY, JSON.stringify(state));
    }
  }, [state]);

  const value = useMemo<CartContextValue>(() => {
    return {
      state,
      addItem: ({ restaurantId, item }) => {
        if (
          state.items.length > 0 &&
          state.restaurantId &&
          state.restaurantId !== restaurantId
        ) {
          return {
            ok: false,
            error: 'El carrito sólo puede contener ítems de un mismo restaurante',
          };
        }
        dispatch({ type: 'ADD_ITEM', payload: { restaurantId, item } });
        return { ok: true };
      },
      removeItem: (itemId) =>
        dispatch({ type: 'REMOVE_ITEM', payload: { itemId } }),
      setQuantity: (itemId, quantity) =>
        dispatch({ type: 'SET_QTY', payload: { itemId, quantity } }),
      setNote: (itemId, note) =>
        dispatch({ type: 'SET_NOTE', payload: { itemId, note } }),
      clear: () => dispatch({ type: 'CLEAR' }),
      total: getCartTotal(state),
    };
  }, [state]);

  return (
    <CartContext.Provider value={value}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
