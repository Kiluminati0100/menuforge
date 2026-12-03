"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface BasketItem {
  key: string; itemId: string; name: string; imageUrl?: string;
  qty: number; unitPrice: number; variantIndex?: number; variantName?: string;
  addonIndexes: number[]; addons: { name: string; price: number }[];
  instructions?: string; isVeg: boolean;
}

interface BasketState {
  restaurantId: string | null; restaurantSlug: string | null;
  tablePublicId: string | null; tableName: string | null;
  items: BasketItem[];
  setRestaurant: (id: string, slug: string) => void;
  setTable: (publicId: string, name: string) => void;
  add: (item: BasketItem) => void;
  updateQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setInstructions: (key: string, instructions: string) => void;
}

export const useBasket = create<BasketState>()(
  persist((set, get) => ({
    restaurantId: null, restaurantSlug: null, tablePublicId: null, tableName: null, items: [],
    setRestaurant: (id, slug) => set((s) => (s.restaurantId && s.restaurantId !== id ? { restaurantId: id, restaurantSlug: slug, items: [] } : { restaurantId: id, restaurantSlug: slug })),
    setTable: (publicId, name) => set({ tablePublicId: publicId, tableName: name }),
    add: (item) => set((s) => {
      const existing = s.items.find((i) => i.key === item.key);
      if (existing) return { items: s.items.map((i) => i.key === item.key ? { ...i, qty: i.qty + item.qty } : i) };
      return { items: [...s.items, item] };
    }),
    updateQty: (key, qty) => set((s) => ({ items: s.items.map((i) => i.key === key ? { ...i, qty: Math.max(0, qty) } : i).filter((i) => i.qty > 0) })),
    remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
    clear: () => set({ items: [] }),
    setInstructions: (key, instructions) => set((s) => ({ items: s.items.map((i) => i.key === key ? { ...i, instructions } : i) })),
  }), { name: "menuforge-basket" })
);