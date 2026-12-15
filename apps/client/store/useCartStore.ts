"use client";

import { create } from "zustand";
import type { Filament, FulfillmentType, Model3D } from "@/lib/types";

export interface CartItem {
  key: string;
  model: Model3D;
  fulfillmentType: FulfillmentType;
  filament: Filament | null;
  quantity: number;
  scalePercent: number;
  infillPercent: number;
  layerHeightMm: number;
  unitPriceCents: number;
  estimatedWeightGrams: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "key">) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  isOpen: false,
  openDrawer: () => set({ isOpen: true }),
  closeDrawer: () => set({ isOpen: false }),
  addItem: (item) =>
    set((state) => {
      const key = `${item.model.id}:${item.fulfillmentType}:${item.filament?.id ?? "digital"}:${item.scalePercent}:${item.infillPercent}:${item.layerHeightMm}`;
      const existing = state.items.find((i) => i.key === key);
      if (existing) {
        return {
          isOpen: true,
          items: state.items.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(50, i.quantity + item.quantity) } : i,
          ),
        };
      }
      return {
        isOpen: true,
        items: [...state.items, { ...item, key }],
      };
    }),
  updateQuantity: (key, quantity) =>
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter((i) => i.key !== key)
          : state.items.map((i) =>
              i.key === key ? { ...i, quantity: Math.min(50, quantity) } : i,
            ),
    })),
  removeItem: (key) =>
    set((state) => ({
      items: state.items.filter((i) => i.key !== key),
    })),
  clearCart: () => set({ items: [] }),
}));
