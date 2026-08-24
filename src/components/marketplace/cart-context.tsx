"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export interface CartItem {
  doctorId: string;
  name: string;
  specialty: string;
  monthlyPriceCents: number;
}

interface CartContextValue {
  items: CartItem[];
  add: (item: CartItem) => { ok: true } | { ok: false; reason: string };
  remove: (doctorId: string) => void;
  clear: () => void;
  has: (doctorId: string) => boolean;
  totalSpecialistsCents: number;
}

const STORAGE_KEY = "apex_marketplace_cart_v1";
const Ctx = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items]);

  function add(item: CartItem): { ok: true } | { ok: false; reason: string } {
    if (items.some((i) => i.specialty === item.specialty)) {
      return { ok: false, reason: `Você só pode ter 1 ${item.specialty} no plano.` };
    }
    setItems((prev) => [...prev, item]);
    return { ok: true };
  }

  function remove(doctorId: string) {
    setItems((prev) => prev.filter((i) => i.doctorId !== doctorId));
  }

  function clear() {
    setItems([]);
  }

  function has(doctorId: string) {
    return items.some((i) => i.doctorId === doctorId);
  }

  const totalSpecialistsCents = items.reduce((acc, it) => acc + it.monthlyPriceCents, 0);

  return (
    <Ctx.Provider value={{ items, add, remove, clear, has, totalSpecialistsCents }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart deve estar dentro de <CartProvider>");
  return ctx;
}
